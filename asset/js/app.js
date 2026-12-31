'use strict';

/* ================= App orchestrator ================= */
Q.app = {
    init() {
        this._applyTheme();
        this._bindStaticUI();
        Q.audio.init();
        this._boot();
    },

    _boot() {
        (async () => {
            try {
                await Promise.all([
                    Q.loadChapters(),
                    Q.loadReciters(),
                    Q.loadFonts(),
                    Q.loadJuz()
                ]);
            } catch (e) {
                console.error(e);
                Q.toast('Gagal memuat data. Muat ulang halaman.', 'error');
                return;
            }

            this._populateReciters();
            Q.gen.init();
            this.renderSurahList();
        })();
    },

    _applyTheme() {
        const theme = Q.storage.get('quranStudioTheme', Q.settings.theme);
        Q.settings.theme = theme;
        document.documentElement.dataset.theme = theme;
        Q.$('nightModeToggle').innerHTML = theme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    },

    _bindStaticUI() {
        Q.$('nightModeToggle').onclick = () => this._toggleTheme();
        Q.$('settingsToggle').onclick = () => this._openSettings();
        document.querySelectorAll('[data-close]').forEach((el) => {
            el.addEventListener('click', () => Q.$(el.dataset.close).classList.add('hidden'));
        });

        Q.$('navSurah').onclick = () => this.showSurahView();
        Q.$('navStudio').onclick = () => this._openStudioFromNav();

        Q.$('surahSearch').oninput = (e) => this.renderSurahList(e.target.value);

        Q.$('ayahBack').onclick = () => this.showSurahView();
        Q.$('playAllBtn').onclick = () => {
            if (Q.state.currentAyahs.length) Q.audio.playQueue(Q.state.currentAyahs, 0);
        };
        Q.$('generateSurahBtn').onclick = () => {
            if (Q.state.currentSurahId) Q.gen.open('surah', Q.state.currentSurahId, null);
        };

        Q.$('jumpBtn').onclick = () => this._jumpToAyah();
        Q.$('jumpAyah').addEventListener('keydown', (e) => { if (e.key === 'Enter') this._jumpToAyah(); });
        Q.$('copyDeskripsiBtn').onclick = () => this._copyDeskripsi();

        Q.$('audioPlayBtn').onclick = () => Q.audio.toggle();
        Q.$('audioCloseBtn').onclick = () => Q.audio.stop();

        Q.$('reciterSelect').onchange = (e) => {
            Q.settings.reciterLink = e.target.value;
            Q.storage.set('quranStudioSettings', Q.settings);
            if (Q.audio.isPlaying) Q.audio.stop();
        };

        Q.$('tajweedToggle').onchange = (e) => {
            Q.settings.showTajweed = e.target.checked;
            Q.storage.set('quranStudioSettings', Q.settings);
            Q.$('ayahList').classList.toggle('no-tajweed', !e.target.checked);
        };

        // Delegate aksi pada daftar ayat
        Q.$('ayahList').addEventListener('click', (e) => {
            const playBtn = e.target.closest('.ayah-play');
            const genBtn = e.target.closest('.ayah-gen');
            const copyTafsirBtn = e.target.closest('.ayah-copy-tafsir');
            if (playBtn) {
                Q.audio.playSingle(playBtn.dataset.surah, playBtn.dataset.ayah);
            } else if (genBtn) {
                Q.gen.open('ayah', genBtn.dataset.surah, genBtn.dataset.ayah);
            } else if (copyTafsirBtn) {
                this._copyTafsir(copyTafsirBtn.dataset.surah, copyTafsirBtn.dataset.ayah);
            }
        });
    },

    _toggleTheme() {
        Q.settings.theme = Q.settings.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = Q.settings.theme;
        Q.storage.set('quranStudioTheme', Q.settings.theme);
        Q.$('nightModeToggle').innerHTML = Q.settings.theme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    },

    _openSettings() {
        Q.$('reciterSelect').value = Q.settings.reciterLink;
        Q.$('tajweedToggle').checked = Q.settings.showTajweed;
        Q.$('settingsModal').classList.remove('hidden');
    },

    _populateReciters() {
        const sel = Q.$('reciterSelect');
        sel.innerHTML = '';
        Q.state.reciters.forEach((r) => {
            const o = document.createElement('option');
            o.value = r.link;
            o.textContent = r.judul;
            sel.appendChild(o);
        });
        sel.value = Q.settings.reciterLink;
    },

    /* ----- Navigation ----- */
    showSurahView() {
        Q.$('viewAyah').classList.add('hidden');
        Q.$('viewSurah').classList.remove('hidden');
        Q.$('navSurah').classList.add('active');
        Q.$('navStudio').classList.remove('active');
    },

    showAyahView() {
        Q.$('viewSurah').classList.add('hidden');
        Q.$('viewAyah').classList.remove('hidden');
        Q.$('navSurah').classList.add('active');
        Q.$('navStudio').classList.remove('active');
        window.scrollTo({ top: 0 });
    },

    _openStudioFromNav() {
        if (!Q.state.currentSurahId) { Q.toast('Pilih surah dulu', 'error'); return; }
        Q.$('navStudio').classList.add('active');
        Q.$('navSurah').classList.remove('active');
        Q.gen.open('ayah', Q.state.currentSurahId, Q.state.currentAyahs.length ? Q.state.currentAyahs[0].number : 1);
    },

    _jumpToAyah() {
        const input = Q.$('jumpAyah');
        const n = parseInt(input.value, 10);
        const ch = Q.getChapter(Q.state.currentSurahId);
        const max = ch ? ch.ayaCount : 1;
        if (!n || n < 1 || n > max) { Q.toast(`Masukkan ayat 1–${max}`, 'error'); return; }
        const el = document.querySelector(`.ayah-card[data-key="${Q.state.currentSurahId}:${n}"]`);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.classList.add('highlight');
            setTimeout(() => el.classList.remove('highlight'), 2200);
        }
        input.value = '';
    },

    async _copyDeskripsi() {
        const ch = Q.getChapter(Q.state.currentSurahId);
        if (!ch) return;
        await Q.loadDeskripsi();
        const d = Q.getDeskripsi(Q.state.currentSurahId);
        const text = d ? `${ch.surah}\n\n${d.deskripsi}` : `${ch.surah} — ${ch.arti} (${ch.ayaCount} ayat, ${ch.type})`;
        const ok = await Q.copyText(text);
        Q.toast(ok ? 'Deskripsi surah disalin' : 'Gagal menyalin', ok ? 'success' : 'error');
    },

    async _copyTafsir(surahId, ayahNumber) {
        const tafsir = await Q.getTafsir(surahId, ayahNumber);
        if (!tafsir) { Q.toast('Tafsir tidak tersedia', 'error'); return; }
        const ch = Q.getChapter(surahId);
        const text = `${ch ? ch.surah : 'Surah ' + surahId} : ${ayahNumber}\n\n${tafsir}`;
        const ok = await Q.copyText(text);
        Q.toast(ok ? 'Tafsir disalin' : 'Gagal menyalin', ok ? 'success' : 'error');
    },

    /* ----- Surah list ----- */
    renderSurahList(query = '') {
        const list = Q.$('surahList');
        const q = query.toLowerCase().trim();
        const chapters = Q.state.chapters.filter((c) => {
            if (!q) return true;
            return c.surah.toLowerCase().includes(q) ||
                c.arabicName.includes(q) ||
                c.arti.toLowerCase().includes(q) ||
                String(c.id) === q;
        });

        if (!chapters.length) {
            list.innerHTML = '<p class="field-hint" style="text-align:center;padding:24px 0">Tidak ada surah ditemukan.</p>';
            return;
        }

        list.innerHTML = '';
        const frag = document.createDocumentFragment();
        chapters.forEach((c) => {
            const item = document.createElement('div');
            item.className = 'surah-item';
            item.innerHTML = `
                <div class="surah-badge">${c.id}</div>
                <div class="surah-body">
                    <div class="surah-name">${Q.escapeHtml(c.surah)}</div>
                    <div class="surah-meta">${Q.escapeHtml(c.arti)} · ${c.ayaCount} ayat</div>
                </div>
            `;
            const kal = Q.kaligrafiGlyph(parseInt(c.id, 10), 30, null);
            kal.classList.add('surah-arabic');
            item.appendChild(kal);
            item.onclick = () => this.openSurah(c.id);
            frag.appendChild(item);
        });
        list.appendChild(frag);
    },

    /* ----- Ayah view ----- */
    async openSurah(surahId) {
        try {
            const data = await Q.loadSurah(surahId);
            Q.state.currentSurahId = String(surahId);
            Q.state.currentAyahs = [];
            Q.state.currentAyahData = {};

            const ch = Q.getChapter(surahId);
            Q.$('ayahTitle').textContent = ch ? ch.surah : `Surah ${surahId}`;
            Q.$('ayahSubtitle').textContent = ch ? `${ch.ayaCount} ayat · ${ch.type}` : '';

            // Bismillah (kaligrafi)
            const bismillah = Q.$('bismillah');
            if (surahId !== '1' && surahId !== '9') {
                bismillah.innerHTML = '';
                bismillah.appendChild(Q.kaligrafiGlyph(115, 44, null));
                bismillah.classList.remove('hidden');
            } else {
                bismillah.classList.add('hidden');
            }

            this.renderAyahList(data.ayah || []);
            this.showAyahView();
        } catch (e) {
            console.error(e);
            Q.toast('Gagal memuat surah', 'error');
        }
    },

    renderAyahList(ayahs) {
        const container = Q.$('ayahList');
        container.innerHTML = '';
        const frag = document.createDocumentFragment();

        ayahs.forEach((a) => {
            const number = String(a.number);
            if (number === '0') return;

            Q.state.currentAyahs.push({ surahId: Q.state.currentSurahId, number });
            Q.state.currentAyahData[`${Q.state.currentSurahId}:${number}`] = {
                text: a.text,
                teksLatin: a.teksLatin,
                teksIndonesia: a.teksIndonesia
            };

            const styled = Q.applyTajweed(a.text, a.tajweed || []);

            const card = document.createElement('div');
            card.className = 'ayah-card';
            card.dataset.key = `${Q.state.currentSurahId}:${number}`;
            card.innerHTML = `
                <div class="ayah-card-head">
                    <span class="ayah-number">${Q.toArabicNum(number)}</span>
                    <div class="ayah-actions">
                        <button class="icon-btn ayah-play" data-surah="${Q.state.currentSurahId}" data-ayah="${number}" title="Putar audio"><i class="fas fa-play"></i></button>
                        <button class="icon-btn ayah-copy-tafsir" data-surah="${Q.state.currentSurahId}" data-ayah="${number}" title="Salin tafsir"><i class="fas fa-book"></i></button>
                        <button class="icon-btn ayah-gen" data-surah="${Q.state.currentSurahId}" data-ayah="${number}" title="Buat gambar"><i class="fas fa-image"></i></button>
                    </div>
                </div>
                <div class="ayah-arabic tajweed-text">${styled}<span class="ayah-end">\u06DD${Q.toArabicNum(number)}</span></div>
                <p class="ayah-latin">${Q.escapeHtml(a.teksLatin || '')}</p>
                <p class="ayah-indo">${Q.escapeHtml(a.teksIndonesia || '')}</p>
            `;
            frag.appendChild(card);
        });

        container.appendChild(frag);
        container.classList.toggle('no-tajweed', !Q.settings.showTajweed);
    }
};

document.addEventListener('DOMContentLoaded', () => Q.app.init());
