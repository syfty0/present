// 圧電ブザー風の音。100台がいっせいに鳴くので、同時発音数を絞る。
const Snd = {
  ctx: null, on: true, voices: 0,
  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C();
      this.out = this.ctx.createGain(); this.out.gain.value = .5;
      const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 700;
      const c = this.ctx.createDynamicsCompressor(); this.out.connect(f); f.connect(c); c.connect(this.ctx.destination); this.ctx.resume?.();
    } catch (e) { this.ctx = null; }
  },
  // notes: [周波数, 開始, 長さ]
  play(notes, vol = .1, pan = 0, tune = 1) {
    if (!this.ctx || !this.on || this.voices > 14) return;
    const t0 = this.ctx.currentTime + .01, g = this.ctx.createGain(), o = this.ctx.createOscillator(); o.type = 'square'; g.gain.value = 0;
    let end = 0;
    for (const [f, s, d] of notes) { o.frequency.setValueAtTime(f * tune, t0 + s); g.gain.setValueAtTime(vol, t0 + s); g.gain.setValueAtTime(0, t0 + s + d); end = Math.max(end, s + d); }
    if (this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); o.connect(g); g.connect(p); p.connect(this.out); } else { o.connect(g); g.connect(this.out); }
    this.voices++; o.onended = () => { this.voices--; }; o.start(t0); o.stop(t0 + end + .03);
  },
  // エンディングの曲(このゲームのためのもの)。1文字が半拍、- はのばす、. は休み
  tune: { mel: 'E-G-A-G-E-D-C---D-E-G-E-D-------E-G-A-c-A-G-E---D-E-D-a-C-------', bas: '1535153516461646153515352535253515351535164616462525253515351...', hz: { a: 880, C: 1046.5, D: 1174.7, E: 1318.5, G: 1568, A: 1760, c: 2093, 1: 523.3, 2: 587.3, 3: 659.3, 4: 698.5, 5: 784, 6: 880 } },
  song(on) {
    clearTimeout(this.songT); if (!on) return; const { mel, bas, hz } = this.tune, h = .21, bar = 16; let at = 0;
    const next = () => { const a = [], b = []; for (let i = 0; i < bar; i++) { const m = mel[at + i], v = bas[at + i]; if (hz[m]) { let n = 1; while (i + n < bar && mel[at + i + n] === '-') n++; a.push([hz[m], i * h, Math.min(n, 5) * h * .82]); } if (hz[v]) b.push([hz[v], i * h, h * .5]); } if (a.length) this.play(a, .05, .12); if (b.length) this.play(b, .035, -.15); at = (at + bar) % mel.length; this.songT = setTimeout(next, bar * h * 1000); }; next();
  },
  btn(k) { this.play([[k === 'C' ? 1900 : k === 'B' ? 2900 : 2400, 0, .045]], .12); },
  call(v, pan, tune) { this.play([[2730, 0, .07], [2730, .12, .07], [2730, .24, .07], [3280, .36, .1]], v, pan, tune); },
  munch() { this.play([[1500, 0, .03], [1900, .16, .03], [1500, .32, .03]], .07); },
  good() { this.play([[2093, 0, .07], [2637, .08, .07], [3136, .16, .07], [4186, .24, .14]], .09); },
  bad() { this.play([[900, 0, .09], [760, .11, .16]], .1); },
  sweep() { this.play([[1200, 0, .05], [1600, .06, .05], [2100, .12, .05], [2700, .18, .05]], .07); },
  evolve(v = .1, pan = 0) { this.play([[1568, 0, .08], [1976, .1, .08], [1760, .2, .08], [2349, .3, .08], [2093, .4, .08], [3136, .5, .2]], v, pan); },
  die(v = .1, pan = 0) { this.play([[2200, 0, .18], [2200, .3, .18], [2200, .6, .18], [1800, .9, .7]], v, pan, .92); },
};
