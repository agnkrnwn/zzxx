'use strict';

/* ================= Audio player (EVERYAYAH streaming) ================= */
Q.audio = {
    el: null,
    isPlaying: false,
    queue: [],          // [{ surahId, number }]
    index: 0,

    audioUrl(surahId, number) {
        return `${Q.settings.reciterLink}${String(surahId).padStart(3, '0')}${String(number).padStart(3, '0')}.mp3`;
    },

    init() {
        this.el = new Audio();
        this.el.preload = 'none';
        this.el.addEventListener('ended', () => this._next());
        this.el.addEventListener('error', () => this._next());
        this.el.addEventListener('play', () => { this.isPlaying = true; this._updateBar(); });
        this.el.addEventListener('pause', () => { this.isPlaying = false; this._updateBar(); });
    },

    playSingle(surahId, number) {
        this.queue = [{ surahId, number }];
        this.index = 0;
        this._playAt(0);
    },

    playQueue(items, startIndex = 0) {
        if (!items.length) return;
        this.queue = items.slice();
        this.index = startIndex;
        this._playAt(startIndex);
    },

    toggle() {
        if (!this.el || !this.el.src) return;
        if (this.isPlaying) this.el.pause();
        else this.el.play();
    },

    stop() {
        if (this.el) { this.el.pause(); this.el.removeAttribute('src'); }
        this.isPlaying = false;
        this.queue = [];
        this._clearHighlight();
        this._updateBar();
        Q.$('audioBar').classList.add('hidden');
    },

    _playAt(i) {
        if (i < 0 || i >= this.queue.length) { this.stop(); return; }
        this.index = i;
        const item = this.queue[i];
        this.el.src = this.audioUrl(item.surahId, item.number);
        this.el.play().catch(() => {});
        this._updateBar();
        this._highlight(item);
    },

    _next() {
        this.index++;
        this._playAt(this.index);
    },

    _prev() {
        this.index--;
        this._playAt(this.index);
    },

    _highlight(item) {
        this._clearHighlight();
        const el = document.querySelector(`.ayah-card[data-key="${item.surahId}:${item.number}"]`);
        if (el) {
            el.classList.add('highlight');
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    },

    _clearHighlight() {
        document.querySelectorAll('.ayah-card.highlight').forEach((el) => el.classList.remove('highlight'));
    },

    _updateBar() {
        const bar = Q.$('audioBar');
        const btn = Q.$('audioPlayBtn');
        const title = Q.$('audioTitle');
        const sub = Q.$('audioSub');

        if (!this.el || !this.el.src || !this.queue.length) {
            bar.classList.add('hidden');
            return;
        }
        bar.classList.remove('hidden');

        const item = this.queue[this.index];
        const ch = Q.getChapter(item.surahId);
        title.textContent = ch ? `${ch.surah}` : `Surah ${item.surahId}`;
        sub.textContent = `Ayat ${item.number} · ${this.queue.length - this.index} tersisa`;
        btn.innerHTML = this.isPlaying ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
    }
};
