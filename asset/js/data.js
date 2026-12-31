'use strict';

/* Global namespace */
const Q = {};

/* ================= Constants ================= */
const TAJWEED_COLORS = {
    idghaam_no_ghunnah: '#1a7f37',
    madd_munfasil: '#c62828',
    silent: '#9e9e9e',
    madd_6: '#c62828',
    ikhfa: '#00897b',
    lam_shamsiyyah: '#2e7d32',
    ikhfa_shafawi: '#26a69a',
    ghunnah: '#e65100',
    madd_muttasil: '#c62828',
    idghaam_ghunnah: '#d32f2f',
    iqlab: '#1565c0',
    madd_2: '#c62828',
    idghaam_shafawi: '#d32f2f',
    qalqalah: '#1565c0',
    idghaam_mutajanisayn: '#00838f',
    hamzat_wasl: '#4e342e',
    idghaam_mutaqaribayn: '#00838f',
    madd_246: '#c62828'
};

/* Font Arab pilihan untuk generator (subset dari fonts.json) */
const FONT_PRESETS = [
    'hafs_uthmanic_v14_full',
    'amiri_quran',
    'me_quran',
    'al_qalam_quran_majeed',
    'scheherazade_regular',
    'noto_naskh_arabic_regular'
];

/* Font lokal (sudah di-copy ke asset/font + dideklarasi @font-face di style.css) */
const LOCAL_FONTS = {
    fk: 'Mushaf KFGQPC',
    'aref-ruqaa': 'Aref Ruqaa',
    'nu-kaligrafi': 'NU Kaligrafi',
    'surah-quran-nu': 'Surah Quran NU'
};

const DEFAULT_SETTINGS = {
    theme: 'dark',
    reciterLink: 'https://everyayah.com/data/Alafasy_128kbps/',
    fontId: 'fk',
    showTajweed: false
};

/* ================= State ================= */
Q.state = {
    chapters: [],
    reciters: [],
    fonts: {},
    juz: [],
    currentSurahId: null,
    currentAyahs: [],
    currentAyahData: {},
    tafsirCache: {},
    surahCache: {}
};

Q.settings = { ...DEFAULT_SETTINGS };

/* ================= Storage ================= */
Q.storage = {
    get(k, d) {
        try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; }
    },
    set(k, v) {
        try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
    }
};

/* ================= Utils ================= */
Q.$ = (id) => document.getElementById(id);

Q.escapeHtml = (str) => String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

Q.toArabicNum = (n) => {
    const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(n).split('').map((d) => map[parseInt(d, 10)] ?? d).join('');
};

Q.toast = (msg, type = 'success') => {
    const el = document.createElement('div');
    el.textContent = msg;
    el.className = 'toast' + (type === 'error' ? ' toast-error' : '');
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2600);
};

Q.copyText = async (text) => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (e) {
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            return true;
        } catch (e2) {
            return false;
        }
    }
};

/* ================= Tajweed styling ================= */
Q.applyTajweed = (text, rules) => {
    if (!rules || !rules.length) return Q.escapeHtml(text);
    const events = [];
    rules.forEach((r) => {
        events.push({ idx: r.start, open: true, color: TAJWEED_COLORS[r.rule] });
        events.push({ idx: r.end, open: false });
    });
    events.sort((a, b) => a.idx - b.idx);

    let out = '';
    let cur = 0;
    let open = 0;
    events.forEach((ev) => {
        out += Q.escapeHtml(text.slice(cur, ev.idx));
        if (ev.open && ev.color) {
            out += `<span class="tajweed-span" style="color:${ev.color}">`;
            open++;
        } else if (!ev.open && open > 0) {
            out += '</span>';
            open--;
        }
        cur = ev.idx;
    });
    out += Q.escapeHtml(text.slice(cur));
    out += '</span>'.repeat(open);
    return out;
};

/* ================= Data fetching ================= */
Q.fetchJSON = async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
};

Q.loadChapters = async () => {
    if (Q.state.chapters.length) return Q.state.chapters;
    const data = await Q.fetchJSON('/api/everyayahapi/chapter.json');
    Q.state.chapters = data.chapters;
    return Q.state.chapters;
};

Q.loadReciters = async () => {
    if (Q.state.reciters.length) return Q.state.reciters;
    const data = await Q.fetchJSON('/api/everyayahapi/reciter.json');
    Q.state.reciters = data.reciters;
    return Q.state.reciters;
};

Q.loadFonts = async () => {
    if (Object.keys(Q.state.fonts).length) return Q.state.fonts;
    const data = await Q.fetchJSON('/api/font/fonts.json');
    Q.state.fonts = data;
    return data;
};

Q.loadJuz = async () => {
    if (Q.state.juz.length) return Q.state.juz;
    const data = await Q.fetchJSON('/api/juz.json');
    Q.state.juz = data.juz;
    return data.juz;
};

Q.loadDeskripsi = async () => {
    if (Q.state.deskripsi) return Q.state.deskripsi;
    Q.state.deskripsi = await Q.fetchJSON('/api/deskripsi.json');
    return Q.state.deskripsi;
};

Q.getDeskripsi = (surahId) => {
    return (Q.state.deskripsi || {})[String(surahId)] || null;
};

Q.getChapter = (id) => Q.state.chapters.find((c) => c.id === String(id));

Q.loadSurah = async (surahId) => {
    const sid = String(surahId);
    if (Q.state.surahCache[sid]) return Q.state.surahCache[sid];
    const data = await Q.fetchJSON(`/api/everyayahapi/quranupdate/${sid.padStart(3, '0')}.json`);
    Q.state.surahCache[sid] = data;
    return data;
};

Q.getTafsir = async (surahId, ayahNumber) => {
    const sid = String(surahId);
    if (!Q.state.tafsirCache[sid]) {
        try {
            Q.state.tafsirCache[sid] = await Q.fetchJSON(`/api/everyayahapi/tafsir/${sid.padStart(3, '0')}.json`);
        } catch (e) {
            Q.state.tafsirCache[sid] = {};
        }
    }
    return Q.state.tafsirCache[sid][String(ayahNumber)] || '';
};

/* ================= Font loading ================= */
Q.loadLocalFont = async (family) => {
    try { await document.fonts.load(`16px "${family}"`); } catch (e) {}
    await document.fonts.ready;
    return family;
};

Q.loadArabicFont = async (fontId) => {
    if (LOCAL_FONTS[fontId]) return Q.loadLocalFont(fontId);
    const fd = Q.state.fonts[fontId];
    if (!fd || !fd.woff2) return '';
    try {
        const existing = document.fonts.check(`16px "${fd.font}"`);
        if (!existing) {
            const ff = new FontFace(fd.font, `url(${fd.woff2})`, { display: 'swap' });
            const loaded = await ff.load();
            document.fonts.add(loaded);
        }
        await document.fonts.ready;
        return fd.font;
    } catch (e) {
        return '';
    }
};

Q.getFontOptions = () => {
    const opts = Object.entries(LOCAL_FONTS).map(([id, label]) => ({ id, label }));
    FONT_PRESETS.filter((key) => Q.state.fonts[key]).forEach((key) => {
        opts.push({ id: key, label: Q.state.fonts[key].font || key });
    });
    return opts;
};

/* ================= Kaligrafi surah & bismillah (PUA font "surah") ================= */
Q.pua = (glyphIndex) => String.fromCodePoint(0xE800 + Number(glyphIndex));

Q.kaligrafiGlyph = (glyphIndex, sizePx, color) => {
    const el = document.createElement('span');
    el.textContent = Q.pua(glyphIndex);
    el.style.fontFamily = "'surah', serif";
    el.style.lineHeight = '1';
    if (sizePx) el.style.fontSize = sizePx + 'px';
    if (color) el.style.color = color;
    return el;
};

Q.surahHeroKaligrafi = (surahNumber, sizePx, color) => {
    const wrap = document.createElement('span');
    wrap.style.display = 'inline-flex';
    wrap.style.alignItems = 'center';
    wrap.style.justifyContent = 'center';
    wrap.style.direction = 'rtl';
    wrap.style.lineHeight = '1';
    const lbl = Q.kaligrafiGlyph(0, sizePx, color);
    lbl.style.marginLeft = '-0.14em';
    const name = Q.kaligrafiGlyph(surahNumber, sizePx, color);
    name.style.marginRight = '-0.14em';
    wrap.appendChild(lbl);
    wrap.appendChild(name);
    return wrap;
};
