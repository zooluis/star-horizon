// ============================================================
// 星之地平线 - 音效系统（WebAudio 合成，无外部文件）
// ============================================================
const Sfx = {
    ctx: null,
    enabled: true,
    bgmOn: true,
    _bgmTimer: null,

    init: function() {
        try {
            if (!this.ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return;
                this.ctx = new AC();
            }
            if (this.ctx.state === 'suspended') this.ctx.resume();
        } catch (e) { /* 音频不可用时静默 */ }
    },

    toggle: function() {
        this.enabled = !this.enabled;
        this.init();
        if (!this.enabled && this._bgmTimer) {
            clearInterval(this._bgmTimer); this._bgmTimer = null;
        }
        return this.enabled;
    },

    toggleBgm: function() {
        this.bgmOn = !this.bgmOn;
        if (this.bgmOn) this.playBgm(); else { clearInterval(this._bgmTimer); this._bgmTimer = null; }
        return this.bgmOn;
    },

    _tone: function(freq, dur, type, vol, delay) {
        if (!this.enabled || !this.ctx) return;
        try {
            const t = this.ctx.currentTime + (delay || 0);
            const o = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            o.type = type || 'sine';
            o.frequency.value = freq;
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(vol || 0.08, t + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            o.connect(g); g.connect(this.ctx.destination);
            o.start(t); o.stop(t + dur + 0.05);
        } catch (e) {}
    },

    attack: function()   { this._tone(220, 0.12, 'square', 0.06); this._tone(150, 0.16, 'sawtooth', 0.04, 0.02); },
    hit: function()      { this._tone(90, 0.12, 'triangle', 0.09); },
    crit: function()     { this._tone(660, 0.08, 'square', 0.07); this._tone(880, 0.12, 'square', 0.06, 0.06); },
    enemyDie: function() { this._tone(300, 0.25, 'sawtooth', 0.06); this._tone(120, 0.3, 'triangle', 0.07, 0.1); },
    gather: function()   { this._tone(520, 0.09, 'sine', 0.07); this._tone(780, 0.12, 'sine', 0.06, 0.07); },
    craft: function()    { this._tone(440, 0.1, 'triangle', 0.07); this._tone(554, 0.1, 'triangle', 0.07, 0.09); this._tone(659, 0.16, 'triangle', 0.07, 0.18); },
    levelup: function()  { [523, 659, 784, 1047].forEach((f, i) => this._tone(f, 0.18, 'triangle', 0.08, i * 0.12)); },
    gold: function()     { this._tone(880, 0.07, 'sine', 0.06); this._tone(1320, 0.12, 'sine', 0.05, 0.06); },
    heal: function()     { this._tone(392, 0.2, 'sine', 0.06); this._tone(523, 0.25, 'sine', 0.06, 0.1); this._tone(659, 0.3, 'sine', 0.06, 0.22); },
    event: function()    { this._tone(196, 0.15, 'sawtooth', 0.05); this._tone(262, 0.15, 'sawtooth', 0.05, 0.08); this._tone(330, 0.2, 'sawtooth', 0.05, 0.16); },
    click: function()    { this._tone(600, 0.05, 'sine', 0.04); },
    // 简单循环 BGM（幻想风旋律）
    playBgm: function() {
        if (!this.enabled || !this.bgmOn || !this.ctx) return;
        if (this._bgmTimer) return;
        const notes = [262, 330, 392, 523, 392, 330, 294, 330, 262, 330, 392, 523, 587, 523, 392, 330];
        let idx = 0;
        this._bgmTimer = setInterval(() => {
            if (!this.enabled || !this.bgmOn) return;
            const f = notes[idx % notes.length];
            this._tone(f, 0.45, 'triangle', 0.03);
            this._tone(f * 1.5, 0.4, 'sine', 0.015);
            idx++;
        }, 480);
    }
};
