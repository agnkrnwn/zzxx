'use strict';

/* ================= Generator kartu konten ================= */
Q.gen = {
    templates: {
        'dark-gold': {
            label: 'Dark Gold',
            bg: 'linear-gradient(160deg,#0e1116 0%,#1c212b 55%,#12161d 100%)',
            accent: '#d4af37', text: '#f5f1e6', sub: '#b9b2a2',
            swatch: 'linear-gradient(160deg,#0e1116,#d4af37)'
        },
        mushaf: {
            label: 'Mushaf',
            bg: 'linear-gradient(160deg,#f7efdd 0%,#efe3c8 100%)',
            accent: '#8a6d2f', text: '#3a2f1c', sub: '#6b5a39',
            swatch: 'linear-gradient(160deg,#f7efdd,#8a6d2f)'
        },
        minimal: {
            label: 'Minimal',
            bg: '#ffffff',
            accent: '#111827', text: '#111827', sub: '#6b7280',
            swatch: 'linear-gradient(160deg,#ffffff,#111827)'
        },
        emerald: {
            label: 'Emerald',
            bg: 'linear-gradient(160deg,#04251c 0%,#0b3a2b 60%,#062018 100%)',
            accent: '#d4af37', text: '#eafaf1', sub: '#9cc7b1',
            swatch: 'linear-gradient(160deg,#04251c,#d4af37)'
        },
        midnight: {
            label: 'Midnight',
            bg: 'linear-gradient(160deg,#0a1228 0%,#132042 60%,#0a1228 100%)',
            accent: '#7dd3fc', text: '#eef2ff', sub: '#93a6d8',
            swatch: 'linear-gradient(160deg,#0a1228,#7dd3fc)'
        },
        rose: {
            label: 'Rose',
            bg: 'linear-gradient(160deg,#2b0a14 0%,#4a1220 60%,#26080f 100%)',
            accent: '#fbbf24', text: '#fdeef1', sub: '#d8a4af',
            swatch: 'linear-gradient(160deg,#2b0a14,#fbbf24)'
        }
    },

    ratios: {
        '9:16': { w: 1080, h: 1920 },
        '4:5': { w: 1080, h: 1350 },
        '1:1': { w: 1080, h: 1080 },
        '16:9': { w: 1920, h: 1080 }
    },

    state: {
        type: 'ayah',
        surahId: null,
        ayahNumber: null,
        rangeStart: null,
        rangeEnd: null,
        ratio: '9:16',
        template: 'dark-gold',
        bg: null, accent: null, text: null,
        fontId: 'fk',
        fontSize: 60,
        ornamentStyle: 'line',
        watermarkText: '@al.aafiya',
        layers: { latin: true, indonesian: true, title: true, watermark: true }
    },

    init() {
        this._bindControls();
        this._renderTemplateGrid();
        this._populateFonts();
    },

    /* ----- helpers ----- */
    _sleep(ms) { return new Promise((r) => setTimeout(r, ms)); },

    _maxAyat() {
        const ch = Q.getChapter(this.state.surahId);
        return ch ? ch.ayaCount : 1;
    },

    /* ----- open / close ----- */
    open(type, surahId, ayahNumber) {
        this.state.type = type || 'ayah';
        this.state.surahId = surahId;
        this.state.ayahNumber = ayahNumber || 1;
        this.state.rangeStart = this.state.ayahNumber;
        this.state.rangeEnd = this.state.ayahNumber;
        this._syncControls();
        this._updateTargetLabel();
        Q.$('studioOverlay').classList.remove('hidden');
        this.render();
    },

    close() {
        Q.$('studioOverlay').classList.add('hidden');
        Q.audio._clearHighlight();
    },

    _updateTargetLabel() {
        const ch = Q.getChapter(this.state.surahId);
        if (!ch) { Q.$('studioTargetLabel').textContent = 'Pilih ayat untuk mulai'; return; }
        if (this.state.type === 'surah') {
            Q.$('studioTargetLabel').textContent = `Kartu surah ${ch.surah}`;
        } else {
            Q.$('studioTargetLabel').textContent = `${ch.surah} · Ayat ${this.state.ayahNumber}`;
        }
    },

    /* ----- UI binding ----- */
    _bindControls() {
        Q.$('studioClose').onclick = () => this.close();
        Q.$('typeAyah').onclick = () => this._setType('ayah');
        Q.$('typeSurah').onclick = () => this._setType('surah');

        Q.$('studioPrev').onclick = () => this._stepAyah(-1);
        Q.$('studioNext').onclick = () => this._stepAyah(1);

        document.querySelectorAll('#ratioSelect .seg').forEach((btn) => {
            btn.onclick = () => this._setRatio(btn.dataset.ratio);
        });

        Q.$('bgColor').oninput = (e) => { this.state.bg = e.target.value; this.render(); };
        Q.$('accentColor').oninput = (e) => { this.state.accent = e.target.value; this.render(); };
        Q.$('textColor').oninput = (e) => { this.state.text = e.target.value; this.render(); };

        Q.$('fontSelect').onchange = (e) => { this.state.fontId = e.target.value; this.render(); };
        Q.$('fontSizeRange').oninput = (e) => { this.state.fontSize = +e.target.value; Q.$('fontSizeVal').textContent = e.target.value; this.render(); };

        Q.$('rangeFrom').onchange = (e) => { this.state.rangeStart = this._clampAyat(+e.target.value); this._syncControls(); };
        Q.$('rangeTo').onchange = (e) => { this.state.rangeEnd = this._clampAyat(+e.target.value); this._syncControls(); };

        Q.$('layerLatin').onchange = (e) => { this.state.layers.latin = e.target.checked; this.render(); };
        Q.$('layerIndonesian').onchange = (e) => { this.state.layers.indonesian = e.target.checked; this.render(); };
        Q.$('layerTitle').onchange = (e) => { this.state.layers.title = e.target.checked; this.render(); };
        Q.$('layerWatermark').onchange = (e) => { this.state.layers.watermark = e.target.checked; this.render(); };
        Q.$('ornamentStyle').onchange = (e) => { this.state.ornamentStyle = e.target.value; this.render(); };
        Q.$('watermarkText').oninput = (e) => { this.state.watermarkText = e.target.value; this.render(); };

        Q.$('downloadBtn').onclick = () => this.download();
    },

    _clampAyat(n) {
        return Math.max(1, Math.min(this._maxAyat(), Math.round(n) || 1));
    },

    _stepAyah(delta) {
        const wasSingle = this.state.rangeStart === this.state.rangeEnd;
        this.state.ayahNumber = this._clampAyat(this.state.ayahNumber + delta);
        if (wasSingle) {
            this.state.rangeStart = this.state.ayahNumber;
            this.state.rangeEnd = this.state.ayahNumber;
        }
        this._syncControls();
        this._updateTargetLabel();
        this.render();
    },

    _setType(type) {
        this.state.type = type;
        this._syncControls();
        this._updateTargetLabel();
        this.render();
    },

    _setRatio(ratio) {
        this.state.ratio = ratio;
        this._syncControls();
        this.render();
    },

    _syncControls() {
        Q.$('typeAyah').classList.toggle('active', this.state.type === 'ayah');
        Q.$('typeSurah').classList.toggle('active', this.state.type === 'surah');
        document.querySelectorAll('#ratioSelect .seg').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.ratio === this.state.ratio);
        });
        document.querySelectorAll('#templateGrid .template-item').forEach((el) => {
            el.classList.toggle('active', el.dataset.template === this.state.template);
        });

        const t = this.templates[this.state.template];
        Q.$('bgColor').value = this.state.bg || this._hexFromGradient(t.bg) || '#111111';
        Q.$('accentColor').value = this.state.accent || t.accent;
        Q.$('textColor').value = this.state.text || t.text;

        Q.$('fontSelect').value = this.state.fontId;
        Q.$('fontSizeRange').value = this.state.fontSize;
        Q.$('fontSizeVal').textContent = this.state.fontSize;
        Q.$('layerLatin').checked = this.state.layers.latin;
        Q.$('layerIndonesian').checked = this.state.layers.indonesian;
        Q.$('layerTitle').checked = this.state.layers.title;
        Q.$('layerWatermark').checked = this.state.layers.watermark;
        Q.$('ornamentStyle').value = this.state.ornamentStyle;
        Q.$('watermarkText').value = this.state.watermarkText;

        const showAyah = this.state.type === 'ayah';
        Q.$('rangeGroup').style.display = showAyah ? '' : 'none';
        Q.$('rangeFrom').value = this.state.rangeStart;
        Q.$('rangeTo').value = this.state.rangeEnd;
        Q.$('rangeFrom').max = this._maxAyat();
        Q.$('rangeTo').max = this._maxAyat();

        this._updateStudioNav();
        this._updateDownloadLabel();
    },

    _updateStudioNav() {
        if (this.state.type !== 'ayah') {
            Q.$('studioPrev').style.display = 'none';
            Q.$('studioNext').style.display = 'none';
            Q.$('studioAyahLabel').textContent = '';
            return;
        }
        Q.$('studioPrev').style.display = '';
        Q.$('studioNext').style.display = '';
        Q.$('studioAyahLabel').textContent = `Ayat ${this.state.ayahNumber}`;
    },

    _updateDownloadLabel() {
        const btn = Q.$('downloadBtn');
        if (this.state.type === 'surah') {
            btn.innerHTML = '<i class="fas fa-download"></i> Download PNG';
            return;
        }
        const count = Math.abs(this.state.rangeEnd - this.state.rangeStart) + 1;
        btn.innerHTML = count > 1
            ? `<i class="fas fa-download"></i> Download ${count} PNG`
            : '<i class="fas fa-download"></i> Download PNG';
    },

    _hexFromGradient(g) {
        const m = /#[0-9a-fA-F]{6}/.exec(g || '');
        return m ? m[0] : null;
    },

    _renderTemplateGrid() {
        const grid = Q.$('templateGrid');
        grid.innerHTML = '';
        Object.entries(this.templates).forEach(([id, tpl]) => {
            const btn = document.createElement('button');
            btn.className = 'template-item';
            btn.dataset.template = id;
            btn.innerHTML = `<div class="template-swatch" style="background:${tpl.swatch}; color:${tpl.accent}"><i class="fas fa-star-and-crescent"></i></div><span>${tpl.label}</span>`;
            btn.onclick = () => { this.state.template = id; this.state.bg = null; this.state.accent = null; this.state.text = null; this._syncControls(); this.render(); };
            grid.appendChild(btn);
        });
    },

    _populateFonts() {
        const sel = Q.$('fontSelect');
        sel.innerHTML = '';
        Q.getFontOptions().forEach((f) => {
            const o = document.createElement('option');
            o.value = f.id;
            o.textContent = f.label;
            sel.appendChild(o);
        });
        sel.value = this.state.fontId;
    },

    /* ----- render ----- */
    async render() {
        const fontName = await Q.loadArabicFont(this.state.fontId);
        if (this.state.type === 'surah') await Q.loadLocalFont('surah');
        const size = this.state.type === 'ayah'
            ? this._fitFontSize(fontName, this.state.ayahNumber)
            : this.state.fontSize;
        const card = this._buildCard(fontName, size, this.state.ayahNumber);
        this._mountPreview(card);
    },

    _mountPreview(card) {
        const box = Q.$('previewBox');
        const holder = Q.$('previewCard');
        holder.innerHTML = '';
        card.style.transformOrigin = 'top left';
        holder.appendChild(card);

        const ratio = this.ratios[this.state.ratio];
        const parentW = box.parentElement.clientWidth - 32;
        const availableW = Math.min(parentW > 0 ? parentW : 300, 360);
        const availableH = Math.min(window.innerHeight * 0.42, 520);
        const scale = Math.min(availableW / ratio.w, availableH / ratio.h);

        card.style.transform = `scale(${scale})`;
        box.style.width = Math.round(ratio.w * scale) + 'px';
        box.style.height = Math.round(ratio.h * scale) + 'px';
    },

    /* ----- auto-fit teks Arab untuk ayat panjang ----- */
    _fitFontSize(fontName, ayahNumber) {
        const ratio = this.ratios[this.state.ratio];
        const maxH = ratio.h * 0.58;
        let size = this.state.fontSize;

        for (let i = 0; i < 14; i++) {
            const card = this._buildCard(fontName, size, ayahNumber);
            card.style.position = 'fixed';
            card.style.left = '-10000px';
            card.style.top = '0';
            document.body.appendChild(card);
            const arabic = card.querySelector('[data-role="arabic"]');
            const h = arabic ? arabic.offsetHeight : 0;
            document.body.removeChild(card);

            if (!arabic || h <= maxH || size <= 24) return size;
            size = Math.max(24, Math.floor(size * Math.sqrt(maxH / h)));
        }
        return size;
    },

    /* ----- card builder (absolute positioning, html2canvas-safe) ----- */
    _buildCard(fontName, fontSize, ayahNumber) {
        const ratio = this.ratios[this.state.ratio];
        const tpl = this.templates[this.state.template];
        const bg = this.state.bg || tpl.bg;
        const accent = this.state.accent || tpl.accent;
        const text = this.state.text || tpl.text;
        const sub = tpl.sub;
        const u = ratio.w / 1080;

        const card = document.createElement('div');
        card.style.boxSizing = 'border-box';
        card.style.width = ratio.w + 'px';
        card.style.height = ratio.h + 'px';
        card.style.background = bg;
        card.style.color = text;
        card.style.position = 'relative';
        card.style.overflow = 'hidden';
        card.style.fontFamily = '"Segoe UI", system-ui, sans-serif';

        const arabicFont = fontName
            ? `'${fontName}', 'Scheherazade New', 'Amiri', serif`
            : "'Scheherazade New', 'Amiri', serif";

        this._renderOrnament(card, accent, u, ratio);

        const content = document.createElement('div');
        content.style.position = 'absolute';
        content.style.top = '50%';
        content.style.left = '50%';
        content.style.transform = 'translate(-50%, -50%)';
        content.style.width = Math.round(860 * u) + 'px';
        content.style.textAlign = 'center';
        card.appendChild(content);

        if (this.state.type === 'surah') {
            this._buildSurahContent(content, { accent, text, sub, u });
        } else {
            this._buildAyahContent(content, { accent, text, sub, arabicFont, u }, ayahNumber, fontSize);
        }

        if (this.state.layers.watermark && this.state.watermarkText) {
            const wm = document.createElement('div');
            wm.textContent = this.state.watermarkText;
            wm.style.position = 'absolute';
            wm.style.left = '50%';
            wm.style.bottom = this._wmBottom(u) + 'px';
            wm.style.transform = 'translateX(-50%)';
            wm.style.fontSize = Math.round(36 * u) + 'px';
            wm.style.color = sub;
            wm.style.letterSpacing = Math.round(2 * u) + 'px';
            wm.style.opacity = '0.6';
            card.appendChild(wm);
        }

        return card;
    },

    _ornamentLine(accent, u, top) {
        const line = document.createElement('div');
        line.style.position = 'absolute';
        line.style.left = '50%';
        line.style.top = top + 'px';
        line.style.transform = 'translateX(-50%)';
        line.style.width = Math.round(680 * u) + 'px';
        line.style.height = '2px';
        line.style.background = `linear-gradient(90deg, transparent, ${accent}, transparent)`;
        return line;
    },

    _renderOrnament(card, accent, u, ratio) {
        const style = this.state.ornamentStyle;
        if (style === 'none') return;

        if (style === 'frame') {
            const frame = document.createElement('div');
            frame.style.position = 'absolute';
            frame.style.left = Math.round(40 * u) + 'px';
            frame.style.top = Math.round(40 * u) + 'px';
            frame.style.width = Math.round((ratio.w - 80 * u)) + 'px';
            frame.style.height = Math.round((ratio.h - 80 * u)) + 'px';
            frame.style.border = Math.max(1, Math.round(2 * u)) + 'px solid ' + accent + '55';
            frame.style.borderRadius = Math.round(14 * u) + 'px';
            card.appendChild(frame);
            return;
        }

        const withDot = style === 'dot';
        this._appendOrnamentLine(card, accent, u, Math.round(70 * u), withDot);
        this._appendOrnamentLine(card, accent, u, ratio.h - Math.round(130 * u), withDot);
    },

    _appendOrnamentLine(card, accent, u, top, withDot) {
        card.appendChild(this._ornamentLine(accent, u, top));
        if (withDot) {
            const dot = document.createElement('div');
            dot.style.position = 'absolute';
            dot.style.left = '50%';
            dot.style.top = (top - Math.round(8 * u)) + 'px';
            dot.style.width = Math.round(16 * u) + 'px';
            dot.style.height = Math.round(16 * u) + 'px';
            dot.style.borderRadius = '50%';
            dot.style.background = accent;
            dot.style.transform = 'translateX(-50%)';
            card.appendChild(dot);
        }
    },

    _wmBottom(u) {
        switch (this.state.ornamentStyle) {
            case 'frame': return Math.round(72 * u);
            case 'line':
            case 'dot': return Math.round(24 * u);
            default: return Math.round(40 * u);
        }
    },

    _buildSurahContent(parent, { accent, text, sub, u }) {
        const ch = Q.getChapter(this.state.surahId);
        if (!ch) return;

        const hero = Q.surahHeroKaligrafi(parseInt(this.state.surahId, 10), Math.round(150 * u), text);
        hero.style.marginBottom = Math.round(44 * u) + 'px';
        parent.appendChild(hero);

        if (this.state.layers.latin) {
            const latin = document.createElement('div');
            latin.textContent = ch.surah;
            latin.style.fontSize = Math.round(56 * u) + 'px';
            latin.style.fontWeight = '700';
            latin.style.color = text;
            latin.style.marginBottom = Math.round(20 * u) + 'px';
            parent.appendChild(latin);
        }

        if (this.state.layers.indonesian) {
            const arti = document.createElement('div');
            arti.textContent = `"${ch.arti}"`;
            arti.style.fontSize = Math.round(38 * u) + 'px';
            arti.style.color = accent;
            arti.style.fontWeight = '600';
            arti.style.marginBottom = Math.round(28 * u) + 'px';
            parent.appendChild(arti);
        }

        if (this.state.layers.title) {
            const info = document.createElement('div');
            info.textContent = `${ch.ayaCount} ayat · ${ch.type}`;
            info.style.fontSize = Math.round(30 * u) + 'px';
            info.style.color = sub;
            info.style.marginBottom = Math.round(40 * u) + 'px';
            parent.appendChild(info);
        }

        const bismillah = Q.kaligrafiGlyph(115, Math.round(84 * u), accent);
        bismillah.style.display = 'block';
        bismillah.style.textAlign = 'center';
        parent.appendChild(bismillah);
    },

    _buildAyahContent(parent, { accent, text, sub, arabicFont, u }, ayahNumber, fontSize) {
        const ch = Q.getChapter(this.state.surahId);
        const data = Q.state.currentAyahData[`${this.state.surahId}:${ayahNumber}`];
        if (!ch || !data) return;

        if (this.state.layers.title) {
            const label = document.createElement('div');
            label.textContent = `${ch.surah} · Ayat ${ayahNumber}`;
            label.style.fontSize = Math.round(34 * u) + 'px';
            label.style.color = accent;
            label.style.fontWeight = '700';
            label.style.letterSpacing = '1px';
            label.style.marginBottom = Math.round(64 * u) + 'px';
            parent.appendChild(label);
        }

        const arabic = document.createElement('div');
        arabic.setAttribute('data-role', 'arabic');
        arabic.style.fontFamily = arabicFont;
        arabic.style.fontSize = Math.round(fontSize * u) + 'px';
        arabic.style.lineHeight = '2.05';
        arabic.style.direction = 'rtl';
        arabic.style.textAlign = 'right';
        arabic.style.color = text;
        arabic.style.marginBottom = Math.round(44 * u) + 'px';
        arabic.appendChild(document.createTextNode(data.text + ' '));
        const num = document.createElement('span');
        num.textContent = '\u06DD' + Q.toArabicNum(ayahNumber);
        num.style.fontFamily = "'fk', serif";
        num.style.color = accent;
        num.style.fontSize = '0.85em';
        arabic.appendChild(num);
        parent.appendChild(arabic);

        if (this.state.layers.latin) {
            const latin = document.createElement('div');
            latin.textContent = data.teksLatin;
            latin.style.fontSize = Math.round(32 * u) + 'px';
            latin.style.fontStyle = 'italic';
            latin.style.color = text;
            latin.style.marginBottom = Math.round(20 * u) + 'px';
            parent.appendChild(latin);
        }

        if (this.state.layers.indonesian) {
            const indo = document.createElement('div');
            indo.textContent = data.teksIndonesia;
            indo.style.fontSize = Math.round(30 * u) + 'px';
            indo.style.color = sub;
            indo.style.lineHeight = '1.65';
            parent.appendChild(indo);
        }
    },

    /* ----- download ----- */
    _fileName(ayahNumber) {
        const ratio = this.state.ratio.replace(':', 'x');
        if (this.state.type === 'surah') {
            return `quran-studio-surah-${this.state.surahId}-${ratio}.png`;
        }
        return `quran-studio-${this.state.surahId}-${ayahNumber}-${ratio}.png`;
    },

    async download() {
        const btn = Q.$('downloadBtn');
        btn.disabled = true;

        try {
            if (this.state.type === 'surah') {
                await this._downloadSingle(null);
            } else {
                const start = Math.min(this.state.rangeStart, this.state.rangeEnd);
                const end = Math.max(this.state.rangeStart, this.state.rangeEnd);
                for (let n = start; n <= end; n++) {
                    this._setBtnProgress(btn, n - start + 1, end - start + 1);
                    await this._downloadSingle(n);
                    if (n < end) await this._sleep(550);
                }
            }
            Q.toast(this.state.type === 'surah' || (this.state.rangeStart === this.state.rangeEnd)
                ? 'Gambar berhasil diunduh'
                : 'Semua gambar berhasil diunduh');
        } catch (e) {
            console.error(e);
            Q.toast('Gagal membuat gambar', 'error');
        } finally {
            btn.disabled = false;
            this._updateDownloadLabel();
        }
    },

    _setBtnProgress(btn, current, total) {
        btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Membuat ${current}/${total}...`;
    },

    async _downloadSingle(ayahNumber) {
        const fontName = await Q.loadArabicFont(this.state.fontId);
        if (this.state.type === 'surah') await Q.loadLocalFont('surah');
        const size = this.state.type === 'ayah'
            ? this._fitFontSize(fontName, ayahNumber)
            : this.state.fontSize;
        const card = this._buildCard(fontName, size, ayahNumber);
        card.style.position = 'fixed';
        card.style.left = '-10000px';
        card.style.top = '0';
        document.body.appendChild(card);
        await document.fonts.ready;

        const canvas = await html2canvas(card, {
            scale: 1,
            useCORS: true,
            backgroundColor: null,
            logging: false
        });
        document.body.removeChild(card);

        const link = document.createElement('a');
        link.download = this._fileName(ayahNumber);
        link.href = canvas.toDataURL('image/png');
        link.click();
    }
};
