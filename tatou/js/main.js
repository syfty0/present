{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k) { try { return JSON.parse(localStorage.getItem('kaisugi.' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('kaisugi.' + k, JSON.stringify(v)); } catch (e) {} } };
let story = null, dex = null, G = newGame(Date.now()), U = G.pets.map(newUI), running = false, focus = -1, S3 = null, acc = 0, clockT = 0, lcdT = 0, saveT = 0, hudT = 0;
let found = new Set(store.get('found') || []), ticker = ['', ''], filter = null;
const no = i => 'No.' + String(RANK[i] + 1).padStart(3, '0'), yen = n => '¥' + n.toLocaleString('ja-JP'), modal = () => !$('evo').hidden || !$('pause').hidden || !$('title').hidden || !$('res').hidden || !!story || !!dex;
const nameOf = p => CHARS[p.kind].name + (p.gold ? '(金)' : ''), living = p => p && !p.dead && !['pack', 'egg', 'adult'].includes(p.stage), ageOf = p => Math.min(20, p.age / (CFG.GROW * p.pace) * 20 | 0);

// ---- 小さなドット絵(UI用) ----
function spriteCanvas(kind, { solid = false, color = '#1c2fc4', size = 18, ex = 'normal', bit = false } = {}) {
  const s = bit ? SPR[kind] : pose(kind, ex), c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.fillStyle = color;
  const ox = (size - s.w) >> 1, oy = size - s.h - (size - s.h >> 1);
  s.d.forEach((r, j) => { if (solid) { const a = r.indexOf(1), b = r.lastIndexOf(1); if (a >= 0) x.fillRect(ox + a, oy + j, b - a + 1, 1); } else r.forEach((v, i) => v && x.fillRect(ox + i, oy + j, 1, 1)); });
  return c;
}

// ---- ボタン操作 ----
function anim(u, name, data) { u.mode = 'anim'; u.anim = name; u.data = data; u.t = 0; }
const LEN = { eat: 1.05, refuse: .75, happy: .9, clean: .85, med: 1, evolve: 2.6, die: 3.6, hatch: 1.1 };
const pulse = new Float32Array(100), PLAYBACK = { meal: ['eat'], clean: ['clean'], med: ['med'], play: ['happy'] };
// 世話をする。ケーブルがつながっていれば、まわりの端末にも同じ世話が届く
function tend(id, what, val) { const { r, hit } = careAll(G, id, what, val); for (const i of hit) { const u = U[i], a = PLAYBACK[what]; pulse[i] = .7; if (a && !(u.mode === 'anim' && ['evolve', 'hatch', 'die'].includes(u.anim))) { anim(u, a[0], a[1]); u.auto = 1; } } return r; }
function choose(i, p, u) { // メニュー決定
  const k = MENU[i]; u.sel = i; u.t = 0; u.opt = 0;
  if (!living(p)) return;
  if (k === 'status') { u.mode = 'status'; return; }
  if (k === 'light') { if (!p.asleep) { Snd.bad(); tell('まだ起きている', '電気は寝てから消す'); return; } tend(p.id, 'light', !p.light); Snd.play([[1200, 0, .03]], .1); return; } // 1回押すだけで消える
  if (k === 'clean') { if (tend(p.id, 'clean') === 'ok') { anim(u, 'clean'); Snd.sweep(); } else Snd.bad(); return; }
  if (k === 'med') { const r = tend(p.id, 'med'); anim(u, r === 'ok' ? 'med' : 'refuse'); r === 'ok' ? Snd.good() : Snd.bad(); return; }
  if (p.asleep) return Snd.bad();
  if (p.sick) { anim(u, 'refuse'); return Snd.bad(); }
  if (k === 'food') { const r = tend(p.id, 'meal'); anim(u, 'eat'); Snd.munch(); if (r === 'over') tell('食べすぎ', `太った(${p.weight}g)`); return; } // 押すたびに食べる
  if (k === 'play') { u.mode = 'play'; u.data = { bx: 30, v: 26 + Math.random() * 12, n: 0, hit: 0, jump: 0, end: 0 }; }
}
function press(id, q) {
  const p = G.pets[id], u = U[id]; Snd.btn('ABC'[q]);
  if (!running || !p) return; if (['pack', 'adult'].includes(p.stage) || p.dead) { collect(id); return; }
  if (p.stage === 'egg') { warm(G, id); fx[id] = fx[id] || { k: 'warm', t: 0 }; if (fx[id].k === 'warm') fx[id].t = 0; return; } // あたためる
  if (u.mode === 'anim') finish(p, u); // 演出中でも待たせない。押したらすぐ次へ
  if (!living(p)) return;
  if (u.mode === 'play') { const d = u.data; if (q === 2) u.mode = 'idle'; else if (!d.end && d.jump <= 0) d.jump = .62; return; }
  if (q === 2) { if (u.mode === 'idle') u.sel = -1; u.mode = 'idle'; return; }
  if (u.mode === 'status') { u.opt ^= 1; return; }
  if (q === 0) { u.sel = (u.sel + 1) % MENU_N; return; }
  if (u.sel >= 0) choose(u.sel, p, u);
}
function finish(p, u) { if (u.auto || u.anim === 'evolve' || u.anim === 'hatch') u.sel = -1; u.auto = 0; u.mode = 'idle'; u.t = 0; }
function uiStep(dt) {
  for (let i = 0; i < 100; i++) {
    const p = G.pets[i], u = U[i]; if (!p) continue; u.t += dt; if (pulse[i] > 0) pulse[i] -= dt;
    if (u.mode === 'anim' && u.t > (LEN[u.anim] || 1)) finish(p, u);
    else if (u.mode === 'play') {
      const d = u.data; d.jump -= dt;
      if (d.end) { if ((d.end += dt) > 1.7) { u.mode = 'idle'; } }
      else { d.bx -= d.v * dt; const w = SPR[p.kind].w; if (!d.chk && d.bx < w - 2) { d.chk = 1; d.n++; const t = .62 - d.jump; if (d.jump > 0 && t > .04) { d.hit++; Snd.play([[2637, 0, .05]], .08); } else Snd.play([[620, 0, .09]], .1); } if (d.bx < -6) { if (d.n >= 3) { d.end = .01; u.t = 0; tend(i, 'play', d.hit); d.hit >= 2 ? Snd.good() : Snd.bad(); } else { d.bx = 30; d.v = 25 + Math.random() * 20; d.chk = 0; } } }
    }
    if (p.asleep && u.mode === 'play') u.mode = 'idle';
    // 放置された画面は自動でもどる
    if (u.t > 14 && u.mode === 'status') { u.mode = 'idle'; u.sel = -1; }
  }
}

// ---- できごと ----
const WHY = { hungry: 'おなかがすいた', sad: 'さびしくて呼んでいる', light: '電気をけしてほしい' };
function near(id) { const v = S3.view, b = S3.base[id].position, z = S3.ppu(v.d), r = Math.hypot(b.x - v.x, b.y - v.y) * z / (v.w / 2 + 60); return [Math.max(.012, .1 / (1 + r * r * 5)) * (z < 60 ? .5 : 1), (b.x - v.x) / 5]; }
function say(a, b) { ticker = [a, b || '']; }
let notice = 0; function tell(a, b) { say(a, b); notice = 1.8; hud(); } // 端末に寄っていても見せたい知らせ
function handle(ev) {
  let ev1 = 0, dd = 0;
  for (const e of ev) {
    const u = U[e.id], p = G.pets[e.id];
    if (e.type === 'call' && Math.random() < .85) { const [v, pan] = near(e.id); setTimeout(() => running && Snd.call(v, pan, .94 + (e.id * 7 % 13) / 100), Math.random() * 300); }
    if (e.type === 'evolve' || e.type === 'free') {
      anim(u, e.from === 'egg' ? 'hatch' : 'evolve', e.from); u.sel = -1; u.auto = 0; if (e.from !== 'egg' && ev1++ < 3) Snd.evolve(...near(e.id));
      const isNew = !found.has(e.to); learn(e.to); if (e.gold) learn('*' + e.to);
      if (e.type === 'free') { fx[e.id] = { k: 'crack', t: -1.1, special: isRare(e.to) || e.gold, isNew }; say(`${no(e.id)} にひび…`, fx[e.id].special ? 'いつもとちがう!' : `${CHARS[e.to].name}が出てくる`); }
      else if (e.from !== 'egg') say(`${no(e.id)} が進化`, `${CHARS[e.from].name} → ${CHARS[e.to].name}`);
    }
    if (e.type === 'death') { anim(u, 'die'); u.sel = -1; u.auto = 0; if (dd++ < 3) Snd.die(...near(e.id)); say(`${no(e.id)} ${e.cause === 'hunger' ? '空腹' : '病気'}で死亡`, 'タップで片づける'); }
    if (e.type === 'sick') say(`${no(e.id)} が病気に`, 'うつる前に、くすりを');
    if (e.type === 'gift') { delete gone[e.id]; U[e.id] = newUI(); dress(e.id); fx[e.id] = { k: 'drop', t: -1.2 }; S3.device(e.id, null); S3.pack(e.id, null, null); refit(); say('おまけが届いた', 'かならずレアの子'); }
    if (e.type === 'over') setTimeout(showResult, 3800);
  }
}
const PACE_T = { fast: 'はやく育つ端末', normal: 'ふつうの端末', slow: 'ゆっくり育つ端末' };
const dexCount = () => DEXLIST.filter(k => found.has(k)).length;
const learn = k => { if (!found.has(k)) { found.add(k); store.set('found', [...found]); } };
const mmss = t => `${t / 60 | 0}分${String(Math.floor(t % 60)).padStart(2, '0')}秒`;

// ---- 端末の動き(置く・開封・割れる・片づけ) ----
const fx = {}, gone = {}, ease = k => 1 - (1 - k) ** 3, back = k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
function rest(i) { // 何も起きていないときの姿
  const p = G.pets[i], m = S3.mtx; S3.crack(i, 0); S3.broken(i, null, null);
  if (!p) { S3.device(i, null); S3.pack(i, null, null); return; }
  if (p.stage === 'pack') { S3.device(i, m(0, -.085, 0, .75)); S3.pack(i, m(), m()); return; }
  S3.pack(i, null, null); if (p.stage === 'adult') { S3.device(i, null); split(i, 1); } else S3.device(i, m());
}
function split(i, k) { const m = S3.mtx, r = (i * 37 % 10 - 5) / 40; S3.broken(i, m(-.05 * k, .15 * k, -.01, 1, .30 * k, .10 * k, (.13 + r) * k), m(.04 * k, -.13 * k, -.01, 1, -.24 * k, -.08 * k, (-.10 + r) * k)); }
function dress(i) { const p = G.pets[i]; lampOn[i] = -9; deadK[i] = 0; if (p) { S3.look(i, p.look, p.lucky, p.type); if (p.dead) { deadK[i] = 1; S3.dead(i, 1); } } rest(i); paint(i); }
function dressAll() { for (const k in fx) delete fx[k]; for (const k in gone) delete gone[k]; for (let i = 0; i < 100; i++) dress(i); cur.set(tgt); for (let i = 0; i < cur.length; i++) S3.dots[i] = cur[i] * 255; S3.trash(G.bought); bounds(); cords(); }
// 端末が置かれている範囲。全体表示は、ここがちょうど入る大きさで中央に合わせる
function bounds() { let x0 = 4, x1 = 5, y0 = 4, y1 = 5; for (const p of G.pets) if (p) { const x = p.id % 10, y = p.id / 10 | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } Object.assign(S3.view, { bw: x1 - x0 + 1, bh: y1 - y0 + 1, cx: ((x0 + x1) / 2 - 4.5) * PX, cy: (4.5 - (y0 + y1) / 2) * PY }); }
function wideView() { const v = S3.view; bounds(); v.tx = v.cx; v.ty = v.cy; v.td = S3.overview(); }
function fxStep(dt) {
  const m = S3.mtx;
  for (const k in fx) { const i = +k, f = fx[i], p = G.pets[i], t0 = f.t; f.t += dt; const t = f.t;
    if (f.k === 'drop') { if (t < 0) continue; const q = Math.min(1, t / .32), h = (1 - q * q) * 2.2, b = q < 1 ? 0 : Math.abs(Math.sin(Math.min(1, (t - .32) / .25) * Math.PI)) * .07, A = m(0, 0, h + b, 1, 0, 0, (1 - q) * .5), D = A.clone().multiply(m(0, -.085, 0, .75)); S3.device(i, D); S3.pack(i, A, A); if (t0 < .32 && t >= .32) Snd.play([[420, 0, .03], [300, .04, .03]], .09); if (t > .6) end(i); }
    else if (f.k === 'open') { const q = Math.min(1, t / .55), c = Math.max(0, Math.min(1, (t - .22) / .5)), d = Math.max(0, Math.min(1, (t - .25) / .45)); S3.pack(i, c < 1 ? m(-.2 * c, -.75 * ease(c), -.004, 1 - c * c, 0, 0, -.5 * c) : null, q < 1 ? m(.35 * q, .5 * ease(q), 1.5 * ease(q), 1 - q * q * .8, -1.2 * q, .5 * q, .5 * q) : null); S3.device(i, m(0, -.085 * (1 - d), Math.sin(d * Math.PI) * .28, .75 + .25 * back(d), 0, 0, Math.sin(d * 6) * .06 * (1 - d))); if (t > .8) end(i); }
    else if (f.k === 'crack') { if (t < 0) continue;
      if (t < 1.15) { const s = Math.floor(t / .38), z = (t % .38) / .38, a = (1 - z) * (.03 + s * .028), A = m(Math.sin(t * 70) * a, 0, .02 + a, 1, 0, 0, Math.sin(t * 52) * a * 1.3); S3.device(i, A); S3.crack(i, [.36, .7, 1][Math.min(2, s)], A); if (Math.floor(t0 / .38) !== s || t0 < 0) Snd.play([[240, 0, .02], [1700 + s * 300, .025, .015], [180, .05, .03]], .15); }
      else { if (t0 < 1.15) { S3.crack(i, 0); Snd.play([[150, 0, .03], [2400, .035, .02], [1568, .1, .07], [2093, .18, .07], [2637, .26, .07], [3136, .34, .16]], .13); } if (t0 < 1.15 && p && f.special) reveal(i, p); if (t0 < 1.15 && p && f.isNew) { popup(i, `NEW! 図鑑${dexCount()}/${DEXLIST.length}`, 46); if (dexCount() === DEXLIST.length && !(store.get('dexDone') >= DEXLIST.length)) { store.set('dexDone', DEXLIST.length); setTimeout(() => banner(`図鑑 ${DEXLIST.length}/${DEXLIST.length}`, 'ぜんぶ揃った。えらい。'), 1300); } } split(i, back(Math.min(1, (t - 1.15) / .34))); if (t > 1.6) { f.done = 1; delete fx[i]; } } }
    else if (f.k === 'sold') { const q = Math.min(1, t / .5); if (!G.pets[i]) { const s = Math.max(.001, 1 - q); S3.broken(i, m(-.05, .15 + q * .1, -.01, s, .3, .1, .13 + q), m(.04, -.13 - q * .1, -.01, s, -.24, -.08, -.1 - q)); } if (q >= 1) { delete gone[i]; end(i); } }
    else if (f.k === 'warm') { S3.device(i, m(0, 0, .015, 1, 0, 0, Math.sin(t * 40) * .07 * Math.max(0, 1 - t * 3))); if (t > .34) end(i); }
    else if (f.k === 'tidy') { const q = Math.min(1, t / .35); S3.device(i, m(0, -.2 * q, 0, Math.max(.001, 1 - q), 0, 0, q * .8)); if (q >= 1) end(i); }
  }
}
function reveal(i, p) { S3.burst(i, 14); popup(i, p.gold ? '金ぴか!' : ULTRAS.includes(p.kind) ? '激レア!!' : 'レア!'); Snd.play([[2093, .4, .07], [2637, .48, .07], [3136, .56, .07], [4186, .64, .07], [3136, .74, .07], [4186, .82, .3]], .13); say(nameOf(p), `${yen(priceOf(p))}で売れる`); navigator.vibrate?.([20, 40, 60]); }
function end(i) { delete fx[i]; rest(i); }
function critters() { // 出てきた子は、売られるまではねている
  const L = []; for (const p of G.pets) if (p && p.stage === 'adult') { const f = fx[p.id]; if (f && f.k === 'crack' && f.t < 1.15) continue; const q = f && f.k === 'crack' ? Math.min(1, (f.t - 1.15) / .42) : 1, w = clockT * 2.1 + p.id * 1.7, c = w % Math.PI, air = q < 1 ? Math.sin(q * Math.PI) * .55 : Math.max(0, Math.sin(c * 1.6)) * (c < Math.PI / 1.6 ? .2 : 0); L.push({ id: p.id, kind: p.kind, gold: p.gold, h: calm ? 0 : air, s: q < 1 ? back(q) : 1, sq: calm ? 1 : air > .01 ? 1.05 : 1 - Math.max(0, Math.sin((c - Math.PI / 1.6) * 2.7)) * .09, r: Math.sin(w * .43) * .45 }); }
  for (const i in gone) { const f = fx[i], q = f ? Math.min(1, f.t / .4) : 1; if (q < 1) L.push({ id: +i, kind: gone[i].kind, gold: gone[i].gold, h: q * 1.5, s: 1 - q * .85, sq: 1.08, r: q * 9 }); }
  S3.creatures(L);
}
function cords() { const P = []; if (G.link) for (let i = 0; i < 100; i++) { const a = i => { const p = G.pets[i]; return p && !p.dead && p.stage !== 'pack' && p.stage !== 'adult'; }; if (!a(i)) continue; if (i % 10 < 9 && a(i + 1)) P.push([i, i + 1]); if (G.link > 1 && i < 90 && a(i + 10)) P.push([i, i + 10]); } S3.cords(P); }

// ---- 買う・開ける・売る・片づける ----
function refit() { if (zoomedOut()) wideView(); else bounds(); }
const zoomedOut = () => S3.view.td > S3.overview() * .97;
function purchase() { const id = buy(G); if (id < 0) { Snd.bad(); tell(G.money < CFG.COST ? 'お金がたりない' : '置く場所がない', G.money < CFG.COST ? '育てて売ろう' : '畳がいっぱい'); hud(); return false; } if (!zoomedOut()) out(); delete gone[id]; U[id] = newUI(); dress(id); fx[id] = { k: 'drop', t: 0 }; S3.device(id, null); S3.pack(id, null, null); refit(); Snd.btn('B'); say(`${no(id)} を買った`, PACE_T[G.pets[id].type]); if (alive(G).length === 100 && !G.full) { G.full = 1; banner('100台達成', '畳がぜんぶうまった'); } hud(); return true; }
function collect(id) { // パックなら開封、出てきた子なら売却、死んでいたら片づけ
  const p = G.pets[id]; if (!p || !running) return false;
  if (p.stage === 'pack') { if (fx[id] && fx[id].k === 'open') return false; openPack(G, id); hideTip(); fx[id] = { k: 'open', t: 0 }; paint(id); S3.trash(G.bought); Snd.play([[900, 0, .02], [1400, .03, .02], [700, .06, .02], [1800, .1, .02], [2400, .25, .05], [3000, .32, .08]], .12); navigator.vibrate?.(12); say(`${no(id)} を開封した`, p.lucky ? 'かならずレアの子' : PACE_T[p.type]); hud(); return true; }
  if (p.stage === 'adult') { if (fx[id]) return false; const y = sell(G, id); gone[id] = { kind: p.kind, gold: p.gold }; fx[id] = { k: 'sold', t: 0 }; S3.burst(id, Math.min(40, 5 + y / 500 | 0)); Snd.play([[1976, 0, .05], [2637, .06, .05], [3951, .12, .16]], .13); navigator.vibrate?.(15); popup(id, '+' + yen(y)); say(`${nameOf(p)}を売った`, `+${yen(y)}`); if (focus === id) focus = -1; if (!zoomedOut()) setTimeout(() => { if (running && focus < 0) out(); }, 550); hud(); return true; }
  if (p.dead) { if (U[id].mode === 'anim' && U[id].t < 1.2) return false; tidy(G, id); fx[id] = { k: 'tidy', t: 0 }; Snd.sweep(); if (focus === id) focus = -1; hud(); return true; }
  return false;
}
function popup(id, t, dy = 0) { const [x, y] = S3.project(id), n = document.createElement('div'); n.className = dy ? 'pop new' : 'pop'; n.textContent = t; n.style.left = Math.max(dy ? 104 : 50, Math.min(innerWidth - (dy ? 104 : 50), x)) + 'px'; n.style.top = y + dy + 'px'; document.body.append(n); setTimeout(() => n.remove(), 1100); }
// はじめての場面でだけ出る道案内
let tipT; function guide(k, text, ms = 7000) { if (G.tips[k] || !running) return; G.tips[k] = 1; $('tip').textContent = text; $('tip').hidden = false; tipAt = performance.now(); clearTimeout(tipT); if (ms) tipT = setTimeout(hideTip, ms); }
// 1匹目を売って、次を買うまでは「いまやること」を出しつづけ、指で場所をさす。操作はいつでも全部できる
function firstStep() {
  const T = G.tips; if (T.loop || !running || G.over || story) return null; if (G.bought) { T.loop = T.care = T.sell = 1; return null; }
  const p = G.pets.find(q => q); const buyIt = t => ({ text: t, at: 'bBuy' }); if (!p) return buyIt(G.earned ? 'これをくり返して、欲しい物を買う。\n「買う」で次のパック' : '「買う」で次のパック');
  const on = (text, x, y) => ({ text, id: p.id, x, y }), icon = (text, k) => on(text, k < 3 ? -ICX : ICX, FACE.y + LCDY + ICH * (1 - k % 3));
  if (p.dead) return on('死んでしまった。\nタップで片づける', 0, 0); if (p.stage === 'pack') return on('パックをタップして開封', 0, 0); if (p.stage === 'egg') return on('タマゴをタップであたためる', 0, .05);
  if (p.stage === 'adult') return fx[p.id] ? { text: 'ひびが入った…!' } : on(`産まれた!\nタップで売る ${yen(priceOf(p))}`, 0, .05);
  if (p.asleep) return p.light ? icon('寝た。電気を消す', 4) : { text: 'すやすや寝ている' };
  if (p.sick) return icon('病気だ。くすりをタップ', 3); if (p.hunger <= 1) return icon('おなかがすいた。\nごはんをタップ', 0); if (p.happy <= 0) return icon('さびしそう。\nボールをタップして遊ぶ', 1); if (p.poop > 1) return icon('うんちをブラシで流す', 2);
  return { text: '育つのを見守る。\nランプが赤くなったら世話' };
}
let stepOn = false;
function showStep() { // 毎コマ。指マークの位置も合わせる
  const s = firstStep(), h = $('hand'); if (!s) { if (stepOn) { stepOn = false; hideTip(); h.hidden = true; } return false; }
  if ($('tip').textContent !== s.text) $('tip').textContent = s.text; $('tip').hidden = !$('banner').hidden || modal(); clearTimeout(tipT); stepOn = true; let q = null;
  if (s.at) { const r = $(s.at).getBoundingClientRect(); q = [r.left + r.width / 2, r.top + r.height / 2]; } else if (s.id !== undefined && U[s.id].mode !== 'play' && !(fx[s.id] && fx[s.id].k !== 'warm')) q = S3.local(s.id, s.x, s.y);
  h.hidden = !q || modal(); if (q) h.style.transform = `translate(${q[0] | 0}px,${q[1] | 0}px)`; return true;
}
function coach() { // 2台目からは、いまの状態を見て、本当にそうなっているときだけ1つ出す
  if (stepOn || !$('tip').hidden || !$('banner').hidden || modal() || G.over) return; const T = G.tips, L = G.pets.filter(living);
  if (!T.pace && G.pets.some(p => p && p.type !== 'normal')) return guide('pace', '番号ラベルの色は育つ速さ。\n黄はやい・青ゆっくり', 9000);
  if (!T.sick && L.some(p => p.sick)) return guide('sick', '病気になった子がいる。\n右上のくすりをタップ');
  if (!T.light && L.some(p => p.asleep && p.light)) return guide('light', '寝たら電気を消す。\n右の電球をタップ');
  if (!T.link && !G.link && G.bought >= 4 && G.money >= CFG.LINK[0] + CFG.COST) return guide('link', '「ケーブル」を買うと、\n1台の世話が左右にも届く', 9000);
}
let tipAt = 0; const hideTip = () => { if (!stepOn) $('tip').hidden = true; };
let bt; function banner(a, b) { const n = $('banner'); n.hidden = true; n.style.top = S3.view.top + 6 + 'px'; hideTip(); // 上のすみに小さく出すだけ。端末には重ねない
  n.textContent = a; const s = document.createElement('small'); s.textContent = b; n.append(s); void n.offsetWidth; n.hidden = false; clearTimeout(bt); bt = setTimeout(() => n.hidden = true, 3700); }

// ---- 液晶とランプの更新 ----
const cur = new Float32Array(280 * 240), tgt = new Uint8Array(280 * 240), icur = new Float32Array(800), itgt = new Uint8Array(800), lampOn = new Int8Array(100).fill(-1), deadK = new Float32Array(100);
let turn = 0, cY, cL, cR, cG, cOff, cB, k0;
function paint(i) {
  const p = G.pets[i], u = U[i], b = !p || p.stage === 'pack' ? B.fill(0) : drawLCD(p, u, Math.floor(clockT * 2 + (i * 13 % 10) / 10)), ox = i % 10 * 28, oy = (i / 10 | 0) * 24;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 28; x++) tgt[(oy + y) * 280 + ox + x] = b[y * 28 + x];
  for (let k = 0; k < MENU_N; k++) itgt[i * 8 + k] = !p || p.dead ? 0 : u.sel === k || 0;
}
function lcd(dt) {
  for (lcdT = Math.min(100, lcdT + dt * 640); lcdT >= 1; lcdT--) { paint(turn); turn = (turn + 37) % 100; } // 1台あたり毎秒6回ほど、順番に描きなおす
  for (let i = 0; i < 100; i++) if (i === focus || U[i].mode === 'play') paint(i);
  const e = 1 - Math.exp(-dt / .05), D = S3.dots; for (let i = 0; i < cur.length; i++) { const d = tgt[i] - cur[i]; if (d) { cur[i] = Math.abs(d) < .01 ? tgt[i] : cur[i] + d * e; D[i] = cur[i] * 255; } }
  for (let i = 0; i < 800; i++) { icur[i] += (itgt[i] - icur[i]) * e; S3.ics[i] = icur[i] * 255; }
  S3.reprint(); let ch = false; const far = S3.ppu(S3.view.d) < 90 ? 1 : .5;
  for (let i = 0; i < 100; i++) {
    const p = G.pets[i], s = !p || p.stage === 'pack' || p.stage === 'adult' ? (fx[i] && fx[i].special && fx[i].t < 1.15 && clockT * 8 & 1 ? 6 : 4) : p.dead ? 3 : pulse[i] > 0 ? 5 : p.call && (clockT * 2.4 + i * .13) % 1 < .6 ? 1 : p.sick && !p.asleep && (clockT + i * .1) % 1 < .5 ? 2 : 0, key = s * 2 + (far === 1);
    if (key !== lampOn[i]) { lampOn[i] = key; ch = true; S3.lamp(i, s === 1 ? cR : s === 2 ? cB : s === 5 ? cL : s === 6 ? cY : s >= 3 ? k0 : cOff, s === 1 ? cG : s === 2 ? cB : s === 5 ? cL : s === 6 ? cY : null, far === 1 ? 1.15 : .55); }
    if (p && p.dead && deadK[i] < 1) { deadK[i] = Math.min(1, deadK[i] + dt / 4); S3.dead(i, deadK[i]); }
  }
  if (ch) S3.lampDone();
}

// ---- 画面下の表示 ----
const NEEDS = {
  hungry: { t: 'はらぺこ', i: 'food', f: p => !p.asleep && p.hunger === 0, w: p => p.emptyT * 2 }, sick: { t: 'びょうき', i: 'med', f: p => p.sick, w: p => p.sickT },
  poop: { t: 'うんち', i: 'clean', f: p => p.poop > 0, w: p => p.poop * 20 }, sad: { t: 'さびしい', i: 'play', f: p => !p.asleep && p.happy === 0, w: () => 0 },
  light: { t: 'でんき', i: 'light', f: p => p.asleep && p.light, w: () => 0 },
};
// 下のパネルの高さが変わったら、端末が隠れないように合わせ直す
function refoot() { const v = S3.view, wide = zoomedOut(); v.bot = $('bot').offsetHeight; if (wide) wideView(); }
let order = [];
function chips() {
  const nt = isNight(G.t), o = ['hungry', 'sick', 'poop', nt ? 'light' : 'sad'];
  if (o.join() !== order.join()) { order = o; $('chips').replaceChildren(...o.map(k => { const b = document.createElement('button'); b.className = 'chip tape'; b.id = 'chip-' + k; b.innerHTML = `<strong><svg viewBox="0 0 64 64"><path d="${ICONS[NEEDS[k].i]}"/></svg><span></span></strong>${NEEDS[k].t}`; b.onclick = () => jump(k); return b; })); }
  for (const k of o) { const n = G.pets.filter(p => living(p) && NEEDS[k].f(p)).length, b = $('chip-' + k); b.querySelector('span').textContent = n; b.classList.toggle('zero', !n); b.classList.toggle('hot', n > 0 && (k === 'sick' || k === 'hungry')); b.classList.toggle('on', n > 0 && k === filter); b.setAttribute('aria-label', `${NEEDS[k].t} ${n}台。いちばん近い端末へ`); }
}
function jump(k) {
  filter = k; const v = S3.view, c = G.pets.filter(p => living(p) && NEEDS[k].f(p) && p.id !== focus); if (!c.length) { Snd.bad(); return; }
  const s = p => Math.hypot(S3.base[p.id].position.x - v.tx, S3.base[p.id].position.y - v.ty) - NEEDS[k].w(p) / 22; c.sort((a, b) => s(a) - s(b)); go(c[0].id);
}
function go(id, keep) { focus = id; const v = S3.view, b = S3.base[id].position, h = v.h - v.top - v.bot; v.tx = b.x; v.ty = b.y; if (!keep || zoomedOut()) v.td = Math.min(S3.overview() * .8, S3.distFor(Math.min(v.w * .72, h * .74, 430))); if (calm) snapView(); hud(); }
function out() { focus = -1; filter = null; wideView(); if (calm) snapView(); hud(); }
function snapView() { const v = S3.view; v.x = v.tx; v.y = v.ty; v.d = v.td; }
function hud() {
  const al = alive(G).length; $('money').textContent = yen(G.money); $('aliveN').textContent = al; $('day').textContent = `${dayOf(G.t)}日目 ${isNight(G.t) ? '夜' : '昼'}`;
  const none = G.goal >= CFG.WISH.length, can = !none && G.money >= wishPrice(G.goal); $('bar').firstElementChild.style.width = Math.min(100, (none ? dexCount() / DEXLIST.length : G.money / wishPrice(G.goal)) * 100) + '%'; // 欲しい物を買いおわったら、つぎの目標は図鑑
  $('goal').textContent = none ? `図鑑 ${dexCount()}/${DEXLIST.length}` : can ? '欲しい物が買える!' : `欲しい物まで ${yen(wishPrice(G.goal) - G.money)}`; if (!none) $('wishP').textContent = yen(wishPrice(G.goal)); if ($('bWish').hidden === can) { $('bWish').hidden = !can; refoot(); if (can) { Snd.evolve(.11); say('お金がたまった', '欲しい物が買える!'); } }
  const wide = zoomedOut(), c = CFG.LINK[G.link]; $('bBack').hidden = wide; $('linkP').textContent = c ? yen(c) : '最大'; $('bLink').classList.toggle('can', !!c && G.money >= c && G.bought > 2); $('bLink').classList.toggle('zero', !c || G.money < c || G.bought < 3); $('bLink').setAttribute('aria-label', c ? `つうしんケーブル レベル${G.link + 1} ${yen(c)}` : 'つうしんケーブル 最大'); $('bBuy').classList.toggle('no', G.money < CFG.COST || !G.pets.includes(null)); $('bBuy').classList.toggle('call', firstStep()?.at === 'bBuy');
  let a = ticker[0], b = ticker[1], red = false; const p = focus >= 0 ? G.pets[focus] : null;
  if (notice > 0) red = true; else if (p) { a = no(focus) + (p.stage === 'pack' ? ' 未開封' : ` ${nameOf(p)}`) + (living(p) ? ` ${ageOf(p)}さい` : '');
    if (p.dead) b = (p.dead === 'hunger' ? '空腹で死亡' : '病気で死亡') ; else if (p.stage === 'pack') b = p.lucky ? 'かならずレアの子' : PACE_T[p.type]; else if (p.stage === 'adult') b = fx[p.id] ? '端末にひびが…' : `タップで売る ${yen(priceOf(p))}`; else if (p.stage === 'egg') b = 'もうすぐかえる'; else if (p.sick) { b = '病気。くすりが必要'; red = true; } else if (p.call) { b = WHY[p.call]; red = true; } else if (p.asleep) b = 'すやすや寝ている'; else if (p.hunger === 0) { b = '空腹で死にそう'; red = true; } else if (p.poop > 1) { b = 'うんちがたまっている'; red = true; } else if (p.happy === 0) b = 'さびしそう'; else if (p.hunger <= 1) b = 'おなかがへってきた'; else b = p.poop ? 'うんちをした' : 'げんき'; }
  else if (focus >= 0) { a = no(focus); b = 'あき場所'; }
  $('i1').textContent = a; $('i2').textContent = b; $('i2').className = red ? 'alert' : ''; chips();
}

// ---- 進化図 ----
const KC = { tsunomo: ['k1', '#1c2fc4'], hanemo: ['k2', '#d4148a'], guzumo: ['k3', '#0b7a4b'] }, ORDER = {}; for (const f in KC) ORDER[f] = EVO[f].slice(1).concat(EVO[f][0]).map(r => r.to); // ヤングごとの進化先。重なりはない
function cond(k, i) { const r = EVO[k][i], o = [], ms = EVO[k].slice(0, i).filter(q => q.miss !== undefined && q.play === undefined).map(q => q.miss), lo = ms.length ? Math.max(...ms) + 1 : 0; if (r.weight) return `体重${r.weight}g以上`; o.push(r.miss === undefined ? `ミス${lo || EVO[k].reduce((m, q) => Math.max(m, q.miss ?? -1), 0) + 1}回〜` : r.miss === lo ? `ミス${lo}回` : `ミス${lo}〜${r.miss}回`); if (r.play) o.push(`あそぶ${r.play}回〜`); return o.map(t => `<span class="nw">${t}</span>`).join(' '); }
// data-k の付いた目印を、ドット絵に置きかえる
function fillSprites(root) { for (const e of root.querySelectorAll('.sp[data-k]')) { const { k, x, c } = e.dataset, bit = !CHARS[k]; e.replaceChildren(spriteCanvas(k, { color: c, ex: x, bit, size: bit ? SPR[k].w : 18 })); } }
const TABS = { evo: ['tEvo', 'pEvo'], dex: ['tDex', 'pDex'], man: ['tMan', 'pMan'] };
function page(k) { for (const q in TABS) { $(TABS[q][0]).setAttribute('aria-selected', q === k); $(TABS[q][1]).hidden = q !== k; } $('evo').scrollTop = 0; if (k === 'evo') requestAnimationFrame(lines); if (k === 'dex') dexPage(); if (k === 'man' && !$('man').firstChild) { $('man').innerHTML = manualHTML(); fillSprites($('man')); } }
// ---- 図鑑 ----
const shots = {}, shot = k => { const ok = found.has(k), key = k + ok; if (!shots[key]) shots[key] = S3.shot(k, false, !ok, 216); return shots[key]; };
function dexPage() {
  const n = dexCount(), N = DEXLIST.length, done = n === N; $('dxN').textContent = n; $('dxM').textContent = `/${N}`; $('dxBar').replaceChildren(...DEXLIST.map(k => { const e = document.createElement('i'); e.className = found.has(k) ? 'on' : ''; return e; })); $('dxDone').hidden = !done;
  $('dxG').replaceChildren(...DEXLIST.map((k, i) => { const b = document.createElement('button'), ok = found.has(k); b.className = 'dc' + (ok ? '' : ' no') + (isRare(k) ? ' ra' : '') + (ULTRAS.includes(k) ? ' ul' : ''); b.id = 'dex-' + k; b.append(shot(k)); const s = document.createElement('span'); s.innerHTML = `<small>${String(i + 1).padStart(2, '0')}${ULTRAS.includes(k) ? ' 激レア' : isRare(k) ? ' レア' : ''}</small>${ok ? CHARS[k].name : '???'}`; b.append(s); if (found.has('*' + k)) { const g = document.createElement('em'); g.textContent = '金'; b.append(g); } b.onclick = () => dexOpen(i); return b; }));
}
function dexOpen(i) { dex = { i, y: $('evo').scrollTop, yaw: .32, pitch: .16, vy: 0, t: 0, hop: 9, drag: null, all: i < 0 }; $('evo').hidden = true; $('dexv').hidden = false; document.body.classList.add('dexon'); dexShow(i); }
const dexStep = d => dexShow((dex.i + d + DEXLIST.length) % DEXLIST.length);
function dexShow(i) { // -1 は集合写真
  const k = DEXLIST[i], ok = i < 0 || found.has(k); Object.assign(dex, { i, k, sil: !ok, gold: false, yaw: .32, pitch: .16, vy: 0, hop: ok ? 0 : 9 });
  $('dvN').textContent = i < 0 ? '集合写真' : `No.${String(i + 1).padStart(2, '0')}`; $('dvH').textContent = i < 0 ? 'えらい。' : ok ? CHARS[k].name : '???'; $('dvP').textContent = i < 0 ? 'ぜんぶ揃った。なんか、すごいと思う。' : ok ? DEX[k] : dexHint(k); $('dvY').hidden = i < 0; $('dvY').textContent = ok && i >= 0 ? yen(PRICE[k]) : '¥?'; $('dvR').hidden = !(i >= 0 && isRare(k)); $('dvR').textContent = ULTRAS.includes(k) ? '激レア' : 'レア';
  $('dvG').hidden = !found.has('*' + k); $('dvG').setAttribute('aria-pressed', false); $('dvA').hidden = $('dvB').hidden = i < 0; dex.bot = $('dvC').offsetHeight; if (i >= 0 && ok) Snd.play([[1760, 0, .05], [2349, .06, .08]], .07);
}
function dexClose() { const y = dex.y; dex = null; document.body.classList.remove('dexon'); $('dexv').hidden = true; $('evo').hidden = false; $('evo').scrollTop = y; }
function dexTick(dt) { // まわす・はねる
  const d = dex; d.t += dt; d.hop += dt; if (!d.drag) { d.yaw += d.vy * dt; d.vy *= Math.exp(-dt * 2.4); if (!calm && !d.all && Math.abs(d.vy) < .35) d.yaw += dt * .45; } if (!calm && !d.sil && d.hop > 3.4) d.hop = 0; const q = d.hop / .5, air = q < 1 ? Math.sin(q * Math.PI) : 0, land = d.hop > .5 && d.hop < .72 ? Math.sin((d.hop - .5) / .22 * Math.PI) : 0;
  S3.dex({ k: d.k, gold: d.gold, sil: d.sil, yaw: d.yaw, pitch: d.pitch, h: air * .22, sq: 1 + air * .05 - land * .12, bot: d.bot, all: d.all ? DEXLIST : null, t: d.t });
}
function dexBind() {
  const s = $('dvS'); s.addEventListener('pointerdown', e => { s.setPointerCapture?.(e.pointerId); dex.drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp }; dex.vy = 0; });
  s.addEventListener('pointermove', e => { const g = dex?.drag; if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y, dt = Math.max(8, e.timeStamp - g.t) / 1000; dex.yaw += dx * .011; dex.pitch = Math.max(.02, Math.min(1.15, dex.pitch + dy * .006)); dex.vy = Math.max(-9, Math.min(9, dx * .011 / dt)); Object.assign(g, { x: e.clientX, y: e.clientY, t: e.timeStamp }); });
  const up = e => { const g = dex?.drag; if (!g) return; dex.drag = null; if (e.timeStamp - g.t > 90) dex.vy = 0; if (e.type === 'pointerup' && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 9 && !dex.sil && !dex.all) { dex.hop = 0; Snd.play([[1976, 0, .05], [2637, .07, .07]], .09); } }; s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
  $('dvX').onclick = dexClose; $('dvA').onclick = () => dexStep(-1); $('dvB').onclick = () => dexStep(1); $('dvG').onclick = () => { dex.gold = !dex.gold; dex.hop = 0; $('dvG').setAttribute('aria-pressed', dex.gold); }; $('dxAll').onclick = () => dexOpen(-1);
}
function showEvo(tab) { $('hand').hidden = true;
  $('zukan').textContent = `${dexCount()}/${DEXLIST.length}匹`;
  const cnt = {}; if (running) for (const p of G.pets) if (p && !p.dead && p.stage !== 'pack') { const k = slotOf(p.kind); cnt[k] = (cnt[k] || 0) + 1; } let me = running && focus >= 0 ? G.pets[focus] : null; if (me && me.stage === 'pack') me = null; const mine = me ? me.path.map(slotOf) : [];
  const el = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html || ''; return d; }, now = k => cnt[k] ? `<em>いま${cnt[k]}匹</em>` : '', pic = k => { const c = spriteCanvas(k, { solid: !found.has(k) && k !== 'egg' }); if (found.has('*' + k)) c.className = 'gold'; return c; };
  const card = (k, extra = '') => { const d = el('ch' + (mine.includes(k) ? ' me' : '')); d.id = 'e-' + k; d.append(pic(k), el('', `<b>${CHARS[k].name}</b>${extra}${now(k)}`)); return d; };
  const nm = (k, secret) => secret && !found.has(k) ? '???' : CHARS[k].name;
  const slot = (k, extra) => { const s = k === 'tanmatsu', d = el('ch ad' + (mine.includes(k) ? ' me' : '')), pics = el('pics'); d.id = 'e-' + k; for (const q of [k, PAIR[k]]) { const f = el('one'); f.append(pic(q), el('', `<b>${nm(q, s)}</b>`)); pics.append(f); } d.append(pics, el('', `<span class="rk">${s && !found.has(k) && !found.has(PAIR[k]) ? '¥?' : yen(PRICE[k])}</span>${extra}${now(k)}`)); return d; };
  $('c1').replaceChildren(...['egg', 'sizumo', 'tofumo'].map(k => card(k)));
  $('c2').replaceChildren(...['tsunomo', 'hanemo', 'guzumo'].map((k, i) => card(k, `<span class="${KC[k][0]}">${cond('tofumo', i)}</span>`)));
  $('c3').replaceChildren(...Object.keys(KC).flatMap(f => ORDER[f].map(k => slot(k, `<p>${cond(f, EVO[f].findIndex(r => r.to === k))}</p>`))));
  $('rares').replaceChildren(...[...RARES, ...ULTRAS].map(k => { const u = ULTRAS.includes(k), d = el('ch' + (mine.includes(k) ? ' me' : '')); d.id = 'e-' + k; d.append(pic(k), el('', `<b>${nm(k, true)}</b><span class="rk">${yen(PRICE[k])}</span><p>${u ? `${+(CFG.ULTRA * 100 / ULTRAS.length).toFixed(1)}%` : `${+(CFG.RARE * 100 / RARES.length).toFixed(1)}%`}</p>${now(k)}`)); return d; }));
  const cell = (k, t) => `<span class="nx">${`<i class="sp" data-k="${k}" data-x="normal" data-c="${INK}" style="width:54px"></i>`}<b>${t}</b></span>`; let h;
  if (!me) h = '<p>端末に寄ってから開くと、<b>その子の未来</b>が見える!</p>';
  else if (me.dead) h = `${cell(me.kind, CHARS[me.kind].name)}<p>${no(me.id)}<br><b>死んだ。</b></p>`;
  else if (me.stage === 'egg') h = `${cell('egg', 'タマゴ')}<p>${no(me.id)}<br>まだ、だれでもない。</p>`;
  else if (me.stage === 'adult') h = `${cell(me.kind, nameOf(me))}<p>産まれた!<br><b>${yen(priceOf(me))}</b>で売れる</p>`;
  else { const nx = evoPick(me), sure = me.lucky && me.stage === 'teen', ks = sure ? [] : PAIR[nx] ? [nx, PAIR[nx]] : [nx]; h = `${cell(me.kind, CHARS[me.kind].name)}<span class="st"><u>ミス<b>${me.miss}</b></u>${me.stage === 'teen' ? `<u>あそぶ<b>${me.play}</b></u>` : ''}<u><b>${me.weight}</b>g</u></span><em></em>${sure ? '<p><b>レア確定!</b></p>' : ks.map(k => nx === 'tanmatsu' && !found.has(k) ? '<span class="nx q"><i>?</i><b>???</b></span>' : cell(k, CHARS[k].name)).join('<small>か</small>')}`; }
  $('now').innerHTML = h; fillSprites($('now'));
  $('evo').hidden = false; page(tab in TABS ? tab : 'evo');
}
function lines() {
  const s = $('lines'), o = $('tree').getBoundingClientRect(), at = (k, side) => { const b = $('e-' + k).getBoundingClientRect(), c = $('e-' + k).querySelector('canvas').getBoundingClientRect(); return [(side ? (CHARS[k].stage === 'adult' ? c.left - 1 : b.left - 1) : b.right + 1) - o.left, c.top + c.height / 2 - o.top]; }; let h = '';
  const me = running && focus >= 0 && G.pets[focus] && G.pets[focus].stage !== 'pack' ? G.pets[focus].path.map(slotOf) : [], ln = (a, b, col, off = 0) => { const [x1, y1] = at(a, 0), [x2, y2] = at(b, 1), m = (x1 + $('e-' + b).getBoundingClientRect().left - o.left) / 2 + off, on = me.includes(a) && me.includes(b); h += `<path d="M${x1} ${y1}H${m}V${y2}H${x2}" fill="none" stroke="${col}" stroke-width="${on ? 6 : 2.5}"/>`; };
  const vl = (a, b) => { const p = $('e-' + a).getBoundingClientRect(), q = $('e-' + b).getBoundingClientRect(), x = p.left + p.width / 2 - o.left; h += `<path d="M${x} ${p.bottom - o.top + 4}V${q.top - o.top - 6}" stroke="#1c2fc4" stroke-width="2.5"/><path d="M${x - 5} ${q.top - o.top - 12}l5 8 5-8Z" fill="#1c2fc4"/>`; };
  const T = []; const ln2 = (...a) => T.push([me.includes(a[0]) && me.includes(a[1]), a]);
  vl('egg', 'sizumo'); vl('sizumo', 'tofumo'); for (const f in KC) ln2('tofumo', f, KC[f][1]); Object.keys(KC).forEach((f, i) => EVO[f].forEach(r => { ln2(f, r.to, KC[f][1], (i - 1) * 5); })); T.sort((a, b) => a[0] - b[0]).forEach(t => ln(...t[1])); s.innerHTML = h;
}

// ---- 結果 ----
function showResult() { // 破産したときだけ出る
  if (!$('res').hidden) return; const n = Object.values(G.sold).reduce((a, b) => a + b, 0), d = G.died.hunger + G.died.sick; out(); hideTip();
  $('rN').textContent = yen(G.earned); $('rL').replaceChildren(...[`売った ${n}匹`, `死なせた ${d}匹`, `最大 ${G.peak}台`, ...(G.golds ? [`金 ${G.golds}匹`] : []), ...(G.goal ? [`欲しい物 ${G.goal}個`] : [])].map(t => { const e = document.createElement('span'); e.textContent = t; return e; }));
  const ks = Object.keys(G.sold).sort((a, b) => PRICE[b] - PRICE[a] || G.sold[b] - G.sold[a]), top = ks.length > 8 ? ks.slice(0, 7) : ks;
  $('by').replaceChildren(...top.map(k => { const e = document.createElement('div'); e.append(spriteCanvas(k, { color: '#fff', ex: 'happy' })); const b = document.createElement('b'); b.textContent = '×' + G.sold[k]; e.append(b, document.createElement('br'), CHARS[k].name); return e; })); if (ks.length > 8) { const e = document.createElement('div'); e.className = 'etc'; e.textContent = `ほか${ks.length - 7}種`; $('by').append(e); } $('by').hidden = !n;
  store.set('save2', null); $('res').hidden = false; Snd.die(.12);
}
function begin(saved) {
  const late = saved && saved.goal >= CFG.WISH.length && !saved.ended; // エンディングができる前に買いおわっていた記録
  Snd.init(); G = saved ? migrate(saved) : newGame(Date.now()); U = G.pets.map(newUI); running = true; acc = 0; $('tip').hidden = true; clearTimeout(tipT);
  for (const k of ['title', 'res', 'pause', 'hand']) $(k).hidden = true; stepOn = false; $('bWish').hidden = true; $('top').hidden = $('bot').hidden = false; dressAll(); say(saved ? 'つづきから再開' : `${no(ORDER10[0])} のパック`, saved ? '' : 'タップして開封'); hud(); focus = -1; layout();
  if (!saved) { go(ORDER10[0]); snapView(); } else { if (G.bought || G.earned) G.tips.loop = 1; out(); } Snd.good(); if (late) ending(false);
}
// ---- 物語 ---- 本編の状態をよけておき、見本の端末で場面を演じる
const demo = (id, stage, kind, more) => { const p = Object.assign(newPet(G, id, 'normal'), { stage, kind, hunger: 3, happy: 3, owl: 0 }, more); G.pets[id] = p; return p; };
const tapAt = (id, x = 0, y = .05) => { story.tap = [id, x, y]; $('hand').hidden = false; }, offHand = () => { if (story) story.tap = null; $('hand').hidden = true; };
const redo = id => { S3.look(id, G.pets[id].look); rest(id); paint(id); }, CELL = 44, SELLS = [['nekoze'], ['hedoron'], ['koryu'], ['osuwari', true]];
let sellN = 0;
const SCENES = { // cols/rows:画面に入れる広さ。cue:[秒, すること]
  want: { cols: 2.45, rows: 2.35, len: 1e9, cue: [] }, got: { cols: 2.45, rows: 2.35, len: 1e9, cue: [[.05, () => { S3.burst(44, 26); Snd.evolve(.1); }], [.5, () => S3.burst(55, 20)], [1.1, () => S3.burst(45, 20)]] },
  raise: { at: CELL, cols: 1.35, rows: 1.35, len: 7.2, init() { demo(CELL, 'pack', 'egg'); }, cue: [[.9, () => tapAt(CELL)], [1.25, () => { offHand(); G.pets[CELL].stage = 'egg'; fx[CELL] = { k: 'open', t: 0 }; Snd.play([[900, 0, .02], [1400, .03, .02], [2400, .2, .05]], .08); }], [2.6, () => { G.pets[CELL].stage = 'baby'; G.pets[CELL].kind = 'sizumo'; G.pets[CELL].hunger = 0; G.pets[CELL].call = 'hungry'; }], [3.5, () => tapAt(CELL, -ICX, FACE.y + LCDY + ICH)], [3.85, () => { offHand(); const u = U[CELL]; G.pets[CELL].call = null; G.pets[CELL].hunger = 3; u.sel = 0; anim(u, 'eat'); Snd.munch(); }], [5, () => { U[CELL].sel = -1; anim(U[CELL], 'happy'); }]] },
  born: { at: CELL, cols: 1.35, rows: 1.6, len: 6.2, init() { demo(CELL, 'teen', 'tsunomo'); }, cue: [[1, () => { const p = G.pets[CELL]; p.kind = 'hoshimimi'; p.stage = 'adult'; anim(U[CELL], 'evolve', 'tsunomo'); fx[CELL] = { k: 'crack', t: -.9 }; Snd.evolve(.07); }]] },
  sell: { at: CELL, cols: 1.6, rows: 1.8, len: 3.6, init() { const [k, g] = SELLS[sellN++ % SELLS.length]; demo(CELL, 'adult', k, { gold: !!g }); }, cue: [[1.1, () => tapAt(CELL)], [1.45, () => { offHand(); const p = G.pets[CELL], y = priceOf(p); gone[CELL] = { kind: p.kind, gold: p.gold }; G.pets[CELL] = null; fx[CELL] = { k: 'sold', t: 0 }; S3.burst(CELL, Math.min(36, 6 + y / 500 | 0)); popup(CELL, '+' + yen(y)); Snd.play([[1976, 0, .05], [2637, .06, .05], [3951, .12, .16]], .09); }]] },
  home: { town: 1 }, meet: { town: 1 }, crowd: { town: 1 }, roof: { town: 1 }, end: { town: 1 },
  more: { cols: 4.2, rows: 4.2, len: 9.5, init() { demo(44, 'child', 'tofumo'); }, cue: [...ORDER10.slice(1, 16).map((id, i) => [.5 + i * .17, () => { demo(id, 'pack', 'egg'); redo(id); fx[id] = { k: 'drop', t: 0 }; S3.device(id, null); S3.pack(id, null, null); }]), [3.9, () => { for (const id of ORDER10.slice(1, 16)) { G.pets[id].stage = 'egg'; fx[id] = { k: 'open', t: 0 }; } }], [4.9, () => ORDER10.slice(0, 16).forEach((id, i) => { const p = G.pets[id]; p.stage = 'child'; p.kind = i % 3 ? 'tofumo' : 'hanemo'; p.stage = CHARS[p.kind].stage; if (i % 2) { p.hunger = 0; p.call = 'hungry'; Snd.call(.03, (i - 8) / 8, .95 + i * .01); } if (i % 5 === 2) p.poop = 3; if (i % 5 === 4) p.sick = true; })], [7, () => ORDER10.slice(0, 16).forEach((id, i) => { if (i % 4 === 1) { const p = G.pets[id]; p.dead = 'hunger'; p.call = null; anim(U[id], 'die'); } })]] },
};
function setScene(d) { story.d = d; story.t = 0; story.c = 0; offHand(); const s = SCENES[d.s]; if (s.town) { S3.gift(0); aim(d); return; } G = newGame(7); G.pets.fill(null); G.t = 10; G.bought = 60; U = G.pets.map(newUI); s.init?.(); dressAll(); aim(d); if (story.fresh) { snapView(); story.fresh = false; } }
function aim(d) { const v = S3.view, s = SCENES[d.s]; if (s.town) { v.bot = $('sl').children[story.i].firstElementChild.offsetHeight; return; } const b = s.at === undefined ? { x: 0, y: s === SCENES.more ? 0 : .12 } : S3.base[s.at].position; v.top = 0; v.bot = $('sl').children[story.i].firstElementChild.offsetHeight; v.tx = b.x; v.ty = b.y; v.td = S3.distFor(Math.min(v.w / s.cols, (v.h - v.bot) / (s.rows * PY), 420)); }
function storyStep(dt) { const s = SCENES[story.d.s]; story.t += dt; if (s.town) return; if (story.tap) { const q = S3.local(...story.tap); $('hand').style.transform = `translate(${q[0] | 0}px,${q[1] | 0}px)`; } while (s.cue[story.c] && story.t >= s.cue[story.c][0]) s.cue[story.c++][1](); const w = story.d.s === 'want' || story.d.s === 'got', n = story.d.n || 0; S3.gift(w ? giftTier(n) : 0, story.t, story.d.s === 'want' ? yen(wishPrice(n)) : '', story.d.s === 'got'); if (story.t > s.len) setScene(story.d); }
function tell_(slides, done) { // スライドを開く。閉じたら done
  story = { slides, done, i: 0, fresh: true, keep: [G, U, focus], d: null, t: 0, c: 0 }; hideTip(); $('banner').hidden = true; for (const k of ['title', 'res', 'pause', 'top', 'bot', 'hand', 'tip']) $(k).hidden = true;
  $('sl').replaceChildren(...slides.map(d => { const a = document.createElement('article'), c = document.createElement('div'), h = document.createElement('h2'), p = document.createElement('p'); h.textContent = d.h; p.textContent = d.p; c.append(h, p); a.append(c); return a; })); $('dots').replaceChildren(...slides.map(() => document.createElement('i')));
  $('story').hidden = false; mark(); setScene(slides[0]);
}
function mark() { const d = story.slides[story.i]; for (const q of ['dots', 'sl']) [...$(q).children].forEach((e, i) => e.className = i === story.i ? 'on' : ''); $('sNext').textContent = d.go || 'つぎへ'; $('sSkip').style.visibility = d.go ? 'hidden' : ''; }
function slide(i) { if (i >= story.slides.length) return closeStory(); if (i < 0 || i === story.i) return; story.i = i; mark(); setScene(story.slides[i]); } // 進むのはボタンだけ。スワイプではめくれない
function closeStory() { const { done, keep } = story; story = null; offHand(); S3.gift(0); for (const k in fx) delete fx[k]; for (const k in gone) delete gone[k]; $('story').hidden = true; [G, U, focus] = keep; done(); }
const playIntro = done => tell_(INTRO, done), fresh = () => { Snd.init(); playIntro(() => begin()); }; // 最初から始めるときは、かならず導入から
// 物語のあと、いまのゲームにそのまま戻る
function backHome(a, b) { $('top').hidden = $('bot').hidden = false; $('bWish').hidden = true; dressAll(); focus = -1; hud(); layout(); say(a, b); hud(); }
// 最後の欲しい物を買ったら、街へ。一区切りなだけで、見おわったら世話の続きにもどる
function ending(bought) {
  const s = G.sold, star = Object.keys(s).sort((a, b) => s[b] - s[a])[0] || 'nekoze', cast = { sold: Object.keys(s).length ? { ...s } : { nekoze: 1 }, goldOf: { ...G.goldOf }, star }; save(); for (const k in fx) delete fx[k]; townFont().catch(() => {}); Snd.song(true);
  tell_(endSlides(G, star, bought), () => { Snd.song(false); G.ended = 1; save(); const n = dexCount(), N = DEXLIST.length; backHome('ただいま', n < N ? `図鑑は、あと${N - n}匹` : '図鑑も、ぜんぶ揃っている'); }); story.cast = cast; // 途中で閉じても、つづきからもう一度見られる
}
const townFrame = () => S3.town({ shot: story.d.s, t: story.t, time: clockT, bot: S3.view.bot, ...story.cast });
function getWish() { const n = G.goal; if (!buyWish(G)) return Snd.bad(); if (n === CFG.WISH.length - 1) return ending(true); if (n === 0) { const b = store.get('best2'); if (!b || G.t < b) store.set('best2', G.t); } save(); tell_(boughtSlides(n), () => backHome('欲しい物を手に入れた', 'おまけが届く')); }
function save() { if (running && !story && !G.over && G.t > 3) store.set('save2', G); }

// ---- レイアウトと指の操作 ----
function layout() {
  const w = innerWidth, h = innerHeight, v = S3.view, was = focus < 0; v.top = $('top').hidden ? 10 : $('top').offsetHeight; v.bot = $('bot').hidden ? 10 : $('bot').offsetHeight;
  S3.resize(w, h, Math.min(devicePixelRatio || 1, slow ? 1.4 : 2)); $('tip').style.top = v.top + 6 + 'px'; if (dex) { dex.bot = $('dvC').offsetHeight; return; } if (story) { aim(story.d); snapView(); return; } if (!running) { G.bought = 99; bounds(); v.td = S3.overview() * .42; v.ty = 1.2; v.tx = .5; } else if (was) wideView(); else go(focus); snapView();
}
const pts = new Map(); let pinch = null, noClick = 0, walk;
function hit(pk) { // 端末のどこを触ったか
  if (pk.id < 0) return null; let q = -1, bd = .105; BTN.x.forEach((x, i) => { const d = Math.hypot(pk.lx - x, pk.ly - BTN.y); if (d < bd) { bd = d; q = i; } }); if (q >= 0) return { q };
  const x = pk.lx, y = pk.ly - FACE.y - LCDY; if (Math.abs(x) > .15 && Math.abs(x) < .37 && Math.abs(y) < .235) { const r = Math.max(0, Math.min(2, Math.floor((ICH * 1.5 - y) / ICH))); return { m: x < 0 ? r : 3 + r }; } return {};
}
function bind() {
  const c = $('gl'), SLOP = 12, FAT = 22, // FAT:ボタンやアイコンの上から始めた指は、少しずれてもタップとみなす
    step1 = (n, d) => Math.max(0, Math.min(9, n + d));
  // 指1本ずつ別々に追う。動かさずに離せばタップ、動かせばスワイプ。ボタンの上やパネルの上から始めてもよい
  addEventListener('pointerdown', e => {
    if (modal() || e.button > 0) return; const ui = e.target !== c; if (ui && !e.target.closest('#top,#bot')) return; Snd.ctx?.resume?.();
    const v = S3.view, x = e.clientX, y = e.clientY, g = { x, y, x0: x, y0: y, cx: v.x, cy: v.y, log: [[e.timeStamp, x, y]], ui, drag: 0, axis: '' }; pts.set(e.pointerId, g); if (ui) return;
    g.pk = S3.pick(x, y); const at = g.pk.id >= 0 ? G.pets[g.pk.id] : null, k = S3.ppu(v.d) > 105 && at && !['pack', 'adult'].includes(at.stage) && !at.dead && hit(g.pk); g.slop = k && (k.q !== undefined || k.m !== undefined) ? FAT : SLOP; if (performance.now() - tipAt > 400) hideTip(); if (k && k.q !== undefined) { g.btn = k.q; S3.press(g.pk.id, k.q, true); if (zoomedOut() || U[g.pk.id].mode === 'play' || at.stage === 'egg') { g.done = 1; focus = zoomedOut() ? g.pk.id : focus; press(g.pk.id, k.q); paint(g.pk.id); } }
    else if (running && g.pk.id === focus && focus >= 0 && U[focus].mode === 'play') { g.done = 1; press(focus, 1); } // ミニゲーム中は端末のどこを触ってもジャンプ
    const two = [...pts.values()].filter(q => !q.ui && q.btn === undefined); if (two.length === 2) { const [a, b] = two; a.drag = b.drag = 1; pinch = { a, b, d: Math.hypot(a.x - b.x, a.y - b.y), td: v.td, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, tx: v.x, ty: v.y }; }
  });
  addEventListener('pointermove', e => {
    const g = pts.get(e.pointerId); if (!g || modal()) return; g.x = e.clientX; g.y = e.clientY; g.log.push([e.timeStamp, g.x, g.y]); if (g.log.length > 12) g.log.shift(); const v = S3.view, z = S3.ppu(v.td);
    if (pinch) { const { a, b } = pinch; v.td = clampD(pinch.td * pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))); v.tx = pinch.tx - ((a.x + b.x) / 2 - pinch.mx) / z; v.ty = pinch.ty + ((a.y + b.y) / 2 - pinch.my) / z; clampV(); return; }
    const dx = g.x - g.x0, dy = g.y - g.y0;
    if (!g.drag) { if (Math.hypot(dx, dy) < (g.slop || SLOP)) return; if (zoomedOut()) { if (g.ui || g.done) return; g.sweep = 1; const k = S3.pick(g.x, g.y); if (k.id >= 0 && k.id !== g.last) { g.last = k.id; if (g.btn !== undefined) S3.press(g.pk.id, g.btn, false); collect(k.id); } return; } g.drag = 1; if (g.btn !== undefined) S3.press(g.pk.id, g.btn, false); g.axis = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'x' : Math.abs(dy) > Math.abs(dx) * 1.3 ? 'y' : ''; }
    v.tx = v.x = g.cx - (g.axis === 'y' ? 0 : dx) / z; v.ty = v.y = g.cy + (g.axis === 'x' ? 0 : dy) / z; clampV(); v.x = v.tx; v.y = v.ty;
  });
  const nearest = () => { const v = S3.view; return [step1(Math.round(v.tx / PX + 4.5), 0), step1(Math.round(4.5 - v.ty / PY), 0)]; };
  // 空き場所は飛ばして、その方向でいちばん近い端末をさがす
  const seek = (X, Y, fx, fy) => { if (G.pets[Y * 10 + X]) return Y * 10 + X; const dx = Math.sign(X - fx), dy = Math.sign(Y - fy); let b = fy * 10 + fx, bs = 1e9; for (const p of G.pets) { if (!p) continue; const x = p.id % 10 - fx, y = (p.id / 10 | 0) - fy; if (dx && x * dx <= 0 || dy && y * dy <= 0) continue; const s = Math.hypot(x, y) + (dx ? 0 : Math.abs(x)) + (dy ? 0 : Math.abs(y)); if (s < bs) { bs = s; b = p.id; } } return b; };
  walk = (ax, ay) => { const fx = focus % 10, fy = focus / 10 | 0; go(seek(step1(fx, ax), step1(fy, ay), fx, fy), true); };
  const up = e => {
    const g = pts.get(e.pointerId); if (!g) return; pts.delete(e.pointerId); if (g.btn !== undefined) S3.press(g.pk.id, g.btn, false); if (modal()) { pinch = null; return; } const v = S3.view;
    if (pinch && (g === pinch.a || g === pinch.b)) { pinch = null; pts.clear(); if (v.td > S3.overview() * .8) out(); else { const [X, Y] = nearest(), b = G.pets.filter(p => p).sort((p, q) => Math.hypot(p.id % 10 - X, (p.id / 10 | 0) - Y) - Math.hypot(q.id % 10 - X, (q.id / 10 | 0) - Y))[0]; b ? go(b.id, true) : out(); } return; }
    if (g.drag) { // いちばん近い端末へ吸いつく。はじいただけでも1台ぶん動く
      noClick = e.timeStamp; let [X, Y] = nearest(); const fx = focus < 0 ? X : focus % 10, fy = focus < 0 ? Y : focus / 10 | 0, o = g.log.find(q => e.timeStamp - q[0] < 110) || g.log[0], T = Math.max(16, e.timeStamp - o[0]), dx = g.axis === 'y' ? 0 : g.x - g.x0, dy = g.axis === 'x' ? 0 : g.y - g.y0, vx = (g.x - o[1]) / T, vy = (g.y - o[2]) / T;
      if (X === fx && (Math.abs(dx) > 20 || Math.abs(vx) > .15) && dx * vx >= 0) X = step1(fx, -Math.sign(dx)); if (Y === fy && (Math.abs(dy) > 20 || Math.abs(vy) > .15) && dy * vy >= 0) Y = step1(fy, -Math.sign(dy));
      const id = seek(X, Y, fx, fy); if (id !== focus) { filter = null; navigator.vibrate?.(6); } go(id, true); return;
    }
    if (g.ui || g.done || e.type !== 'pointerup' || Math.hypot(g.x - g.x0, g.y - g.y0) >= (g.slop || SLOP)) return; const k = g.pk;
    if (g.sweep) return; const wide = zoomedOut(), P = k.id >= 0 ? G.pets[k.id] : null;
    if (g.btn !== undefined) { press(k.id, g.btn); if (G.pets[k.id]) { if (wide) focus = k.id; else if (focus !== k.id) go(k.id, true); } paint(k.id); navigator.vibrate?.(8); }
    else if (P && !living(P) && P.stage !== 'egg') collect(k.id);
    else if (P && running && P.stage === 'egg') press(k.id, 1);
    else if (P && running && S3.ppu(v.d) > 105 && hit(k).m !== undefined) { const u = U[k.id]; focus = k.id; if (!wide) go(k.id, true); Snd.btn('B'); if (u.mode === 'anim') finish(P, u); u.mode = 'idle'; choose(hit(k).m, P, u); paint(k.id); } // 演出中でも、触ったアイコンがすぐ効く
    else if (P && (k.id !== focus || wide)) { filter = null; go(k.id, !wide); } else if (!P && !wide) out(); else if (!P) focus = -1;
    hud();
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('click', e => { if (noClick && e.timeStamp - noClick < 350) { e.stopPropagation(); e.preventDefault(); } noClick = 0; }, true); // スワイプの終わりでボタンが反応しないように
  for (const el of [c, $('top'), $('bot')]) el.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); // アプリ側の画面スクロールに取られないように
  c.addEventListener('wheel', e => { if (modal()) return; e.preventDefault(); const v = S3.view, k = S3.pick(e.clientX, e.clientY), d = clampD(v.td * Math.exp(e.deltaY * .0014)), f = 1 - d / v.td; v.tx += (k.x - v.tx) * f; v.ty += (k.y - v.ty) * f; v.td = d; focus = -1; clampV(); hud(); }, { passive: false });
  addEventListener('keydown', e => { if (dex) { if (e.key === 'Escape') dexClose(); else if (dex.i >= 0 && e.key === 'ArrowRight') dexStep(1); else if (dex.i >= 0 && e.key === 'ArrowLeft') dexStep(-1); return; } if (story) { if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); slide(story.i + 1); } else if (e.key === 'ArrowLeft') slide(story.i - 1); else if (e.key === 'Escape') closeStory(); return; } if (modal()) { if (e.key === 'Escape' && !$('evo').hidden) $('bEvoX').click(); return; } const k = e.key.toLowerCase(), q = { z: 0, x: 1, c: 2, 1: 0, 2: 1, 3: 2 }[k]; if (q !== undefined && focus >= 0 && !e.repeat) { S3.press(focus, q, true); const f = focus; setTimeout(() => S3.press(f, q, false), 90); press(focus, q); paint(focus); hud(); } const a = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (a) { e.preventDefault(); if (focus < 0) go((alive(G)[0] || { id: 44 }).id); else walk(a[0], a[1]); } if (k === 'escape') out(); if (k === 'n') jump(filter || 'hungry'); if (k === 'b') purchase(); if ((k === ' ' || k === 'enter') && e.target === document.body && focus >= 0) collect(focus); if (k === 'p') pause(); });
  $('bBack').onclick = out; $('bGo').onclick = $('bAgain').onclick = fresh; $('bWish').onclick = getWish;
  $('sNext').onclick = () => slide(story.i + 1); $('sSkip').onclick = closeStory;
  let sure = 0; $('bReset').onclick = () => { if (performance.now() - sure < 4000) { sure = 0; fresh(); } else { sure = performance.now(); $('bReset').textContent = 'もう一度押すと、いまの記録が消えます'; setTimeout(() => $('bReset').textContent = '最初からやりなおす', 4000); } }; $('bCont').onclick = () => begin(store.get('save2'));
  let rep = 0; const stop = () => { clearTimeout(rep); rep = 0; }; $('bBuy').onclick = e => { if (e.detail === 0) purchase(); }; // キーボード用。指では押した瞬間に買い、押しつづけると連続で買う
  $('bBuy').addEventListener('pointerdown', e => { if (e.button > 0 || modal()) return; stop(); if (!purchase()) return; const go2 = () => { if (purchase()) rep = setTimeout(go2, 110); }; rep = setTimeout(go2, 480); }); for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, stop);
  $('bLink').onclick = () => { if (upgrade(G)) { Snd.evolve(.11); cords(); say(`ケーブル Lv${G.link}`, ['', '左右にも世話が届く', 'まわり8台に届く', 'まわり24台に届く'][G.link]); } else { Snd.bad(); const c = CFG.LINK[G.link]; tell(c ? `Lv${G.link + 1}は${yen(c)}` : 'ケーブルは最大', c ? '世話が周囲に届く' : 'まわり24台に届く'); } hud(); };
  $('bEvo').onclick = $('bEvo3').onclick = () => showEvo(); $('bBook').onclick = () => showEvo('man'); for (const q in TABS) $(TABS[q][0]).onclick = () => page(q); dexBind(); $('bEvoX').onclick = () => $('evo').hidden = true; $('bResume').onclick = () => { $('pause').hidden = true; Snd.init(); };
  $('clock').onclick = pause; $('clock').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') pause(); }; $('bSnd').onclick = () => { Snd.on = !Snd.on; Snd.init(); $('bSnd').setAttribute('aria-pressed', Snd.on); $('sndOn').toggleAttribute('hidden', !Snd.on); $('sndOff').toggleAttribute('hidden', Snd.on); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); pause(); } }); addEventListener('pagehide', save); addEventListener('resize', () => { layout(); if (!$('evo').hidden && !$('pEvo').hidden) lines(); });
}
const pause = () => { if (running && !G.over && !modal()) { $('pause').hidden = false; save(); } };
const clampD = d => Math.max(S3.distFor(460), Math.min(S3.overview(), d)), clampV = () => { const v = S3.view; v.tx = Math.max(-4.6, Math.min(4.6, v.tx)); v.ty = Math.max(-5.3, Math.min(5.3, v.ty)); };

// ---- ループ ----
let slow = false, prev = 0, ft = 16, fn = 0, skip = 0, owed = 0;
function tick(dt) { // dt 秒すすめる
  if (story) { clockT += dt; storyStep(dt); if (story && SCENES[story.d.s].town) return; if (story) { uiStep(dt); fxStep(dt); } S3.coinStep(dt); critters(); return; }
  const live = !modal() || !$('res').hidden, play = running && !modal() && !G.over;
  clockT += dt; if (play) { acc += dt; while (acc >= .25) { acc -= .25; handle(step(G, .25)); } } if (live || !running) { uiStep(dt); if (S3) { fxStep(dt); S3.coinStep(dt); critters(); } }
  notice -= dt; if ((hudT += dt) > .25) { hudT = 0; if (running) { hud(); cords(); coach(); } }
  if (running) showStep(); if ((saveT += dt) > 6) { saveT = 0; save(); }
}
function frame(now) {
  requestAnimationFrame(frame); if (window.__hold) return; const dt = Math.min(.1, (now - prev) / 1000 || .016); prev = now; if (dex) return dexTick(dt); if (!$('evo').hidden) return;
  ft += (dt * 1000 - ft) * .04; if (!slow && ++fn > 150 && ft > 30) { slow = true; layout(); }
  if (!running && !calm && !story) S3.view.tx = .5 + Math.sin(clockT * .12) * 1.6; tick(dt); owed += dt;
  // カメラが止まっているときは半分のコマ数で描いて、電池と発熱をおさえる
  if (story && SCENES[story.d.s].town) { owed = 0; return townFrame(); }
  const v = S3.view, still = Math.abs(v.tx - v.x) + Math.abs(v.ty - v.y) + Math.abs(v.td / v.d - 1) < .002 && !pts.size && !Object.keys(fx).length; if (still && (skip ^= 1)) return;
  lcd(owed); S3.render(owed, running && isNight(G.t)); owed = 0;
}
function titleScreen() {
  running = false; focus = -1; G = newGame(Date.now()); for (const k of ['top', 'bot', 'tip', 'hand', 'banner', 'res', 'pause', 'bWish']) $(k).hidden = true; $('title').hidden = false;
  const b = store.get('best2'); if (b) { $('best').hidden = false; $('best').textContent = `最初の欲しい物まで 最速${mmss(b)}`; }
  const s = store.get('save2'); if (s && s.v === 2 && s.pets?.length === 100) { $('bCont').hidden = false; $('bGo').className = 'sml'; $('bGo').textContent = '最初からはじめる'; $('bCont').textContent = `つづきから(${yen(s.money)}・${alive(s).length}台)`; }
  // タイトルの背景は、いろいろ育った見本の100台
  const ks = Object.keys(CHARS).filter(k => k !== 'egg' && CHARS[k].stage !== 'adult'), as = ['hoshimimi', 'nasubin', 'nekoze', 'kuragen', 'butaman', 'osuwari', 'takoashi', 'kaburan', 'tsukinowa', 'ashidake', 'mochikui', 'katakori', 'hokorin', 'hedoron'];
  G.pets = G.pets.map((_, i) => { const p = newPet(G, i); p.kind = ks[(i * 7 + (i / 10 | 0) * 3) % ks.length]; p.stage = CHARS[p.kind].stage; p.happy = 3; if (i % 9 === 4) p.poop = 1 + i % 2; if (i % 11 === 3) p.call = 'hungry'; if (i % 5 === (i / 10 | 0) * 2 % 5) { p.stage = 'adult'; p.call = null; p.poop = 0; p.kind = as[(i / 5 | 0) % as.length]; } return p; });
  U = G.pets.map(newUI); G.bought = 99; dressAll(); layout();
}
function boot() {
  if (!window.THREE) { $('title').querySelector('.sub').textContent = '3D表示の部品を読みこめませんでした。電波のよい場所でひらき直してください。'; $('bGo').disabled = true; return; }
  try { S3 = makeScene($('gl')); } catch (e) { $('title').querySelector('.sub').textContent = 'この端末のブラウザは3D表示(WebGL)に対応していないようです。'; $('bGo').disabled = true; console.error(e); return; }
  const C = THREE.Color; cR = new C('#ff3a22'); cL = new C('#2ad4ff'); cY = new C('#ffd21a'); cG = new C('#ff2a12'); cB = new C('#b23bff'); cOff = new C('#3c0d0a'); k0 = new C(0, 0, 0);
  $('bar').innerHTML = '<i></i>';
  bind(); titleScreen(); requestAnimationFrame(frame);
}
window.KAISUGI = { get dex() { return dex; }, dexOpen, dexShow, dexClose, dexTick, found, page, get story() { return story; }, slide, getWish, ending, townFrame, titleScreen, playIntro, closeStory, firstStep, showStep, get G() { return G; }, get U() { return U; }, get S3() { return S3; }, tick, lcd, go, out, jump, begin, press, hud, showEvo, showResult, handle, snapView, layout, paint, purchase, collect, fx, dressAll };
(document.fonts?.load ? Promise.race([Promise.all([document.fonts.load('20px "DotGothic16"', 'No.あA¥電子ペット電池べつうり'), document.fonts.load('700 20px "Zen Maru Gothic"', 'えらぶけってい')]), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).catch(() => {}).then(boot);
}
