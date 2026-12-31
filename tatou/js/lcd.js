// 28×24 ドットの液晶に、1台ぶんの画面を描く。
const LW = 28, LH = 24;
const MENU = ['food', 'play', 'clean', 'med', 'light', 'status']; // 左列3つ・右列3つ。よびだしは本体のランプが知らせる
const MENU_N = 6;
const newUI = () => ({ sel: -1, mode: 'idle', opt: 0, t: 0, anim: '', data: null, x: 8, dir: 1 });
const faceCache = {};
function pose(kind, ex) {
  const key = kind + ex; if (faceCache[key]) return faceCache[key];
  const c = CHARS[kind], g = SPR[kind].d.map(r => r.slice()), put = (x, y, v = 1) => { if (g[y] && x >= 0 && x < g[y].length) g[y][x] = v; };
  if (c.eyes) {
    const [l, r, y] = c.eyes, [mx, my] = c.mouth, sm = c.small;
    for (const [e, s] of [[l, 1], [r, -1]]) {
      if (ex === 'sleep') { put(e, y + (sm ? 0 : 1)); put(e + s, y + (sm ? 0 : 1)); }
      else if (ex === 'happy' && !sm) { put(e - 1, y + 1); put(e, y); put(e + 1, y + 1); }
      else { put(e, y); if (!sm) put(e, y + 1); if (ex === 'angry' && !sm) put(e - s, y - 1); }
    }
    if (ex === 'open') { put(mx, my); put(mx + 1, my); if (!sm) { put(mx, my + 1); put(mx + 1, my + 1); } }
    else if (ex === 'sad' && !sm) { put(mx, my); put(mx + 1, my); put(mx - 1, my + 1); put(mx + 2, my + 1); }
    else if (ex === 'happy' && !sm) { put(mx - 1, my); put(mx + 2, my); put(mx, my + 1); put(mx + 1, my + 1); }
    else { put(mx, my); put(mx + 1, my); }
  }
  // 足ぶみ用につぶせる行(同じ行が2つ続くところ)を探す
  let sq = -1; for (let y = g.length - 4; y > 1; y--) if (g[y].join('') === g[y - 1].join('')) { sq = y; break; }
  return faceCache[key] = { d: g, w: g[0].length, h: g.length, sq };
}
const B = new Uint8Array(LW * LH);
const dot = (x, y, v = 1) => { if (x >= 0 && x < LW && y >= 0 && y < LH) B[y * LW + x] = v; };
function blit(s, x, y, flip, v = 1) { for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) if (s.d[j][i]) dot(x + (flip ? s.w - 1 - i : i), y + j, v); }
function body(kind, ex, x, flip, down, up = 0) {
  const s = pose(kind, ex), y0 = LH - s.h - up;
  if (!down || s.sq < 0) { blit(s, x, y0 - (down ? 1 : 0), flip); return; }
  for (let j = 0; j < s.h; j++) { if (j === s.sq) continue; const yy = y0 + j + (j < s.sq ? 1 : 0); for (let i = 0; i < s.w; i++) if (s.d[j][i]) dot(x + (flip ? s.w - 1 - i : i), yy); }
}
function digits(str, x, y) { for (const ch of String(str)) { const f = FONT[ch]; if (f) for (let i = 0; i < 24; i++) if (f[i] === 'X') dot(x + i % 4, y + (i >> 2)); x += ch === ':' ? 3 : 5; } return x; }
function kana(str, x, y) { for (const ch of str) { const f = KANA5[ch]; if (f) f.forEach((r, j) => [...r].forEach((c, i) => c === 'X' && dot(x + i, y + j))); x += 6; } return x; }
const hash = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return (n ^ n >>> 15) >>> 0; };

// tick は 0.5 秒ごとに進む整数。u.t はモードに入ってからの秒数。
function drawLCD(p, u, tick) {
  B.fill(0);
  const fr = tick & 1, w = SPR[p.kind].w, h = SPR[p.kind].h, cx = (LW - w) >> 1, a = u.t;
  if (u.mode === 'status') {
    if (u.opt === 0) for (const [s, v, y] of [['meal0', p.hunger, 2], ['smile', p.happy, 14]]) { blit(SPR[s], 0, y); for (let i = 0; i < 4; i++) blit(SPR[i < v ? 'pip' : 'pip0'], 9 + i * 5, y + 2); } // 上=おなか、下=ごきげん
    else { kana('サイ', digits(Math.min(20, p.age / (CFG.GROW * p.pace) * 20 | 0), 3, 3) + 2, 4); digits(p.weight + 'g', 5, 14); }
    return B;
  }
  if (u.mode === 'play') {
    const d = u.data; const up = d.jump > 0 ? [2, 6, 8, 9, 9, 8, 6, 2][Math.min(7, Math.floor((.62 - d.jump) / .62 * 8))] : 0;
    body(p.kind, d.end ? (d.hit >= 2 ? 'happy' : 'sad') : up ? 'open' : 'normal', 0, false, !up && fr, d.end && d.hit >= 2 && fr ? 2 : up);
    if (!d.end) blit(SPR.ball, Math.round(d.bx), LH - 5); else { digits(d.hit, 20, 4); if (d.hit >= 2) blit(SPR.heart, 20, 13); }
    for (let i = 0; i < d.hit && !d.end; i++) { dot(26 - i * 3, 1); dot(25 - i * 3, 1); dot(26 - i * 3, 2); dot(25 - i * 3, 2); }
    return B;
  }
  if (p.dead) {
    if (u.mode === 'anim' && u.anim === 'die') {
      if (a < 1.4) { body(p.kind, 'sleep', cx, false, false); if (a * 6 & 1) blit(SPR.skull, 10, 0); }
      else blit(SPR.soul, 10 + (fr ? 1 : 0), Math.max(-8, Math.round(15 - (a - 1.4) * 9)));
      return B;
    }
    blit(SPR.grave, 3, LH - SPR.grave.h); blit(SPR.flower, 19, LH - 6 - 1); blit(SPR.star, 20, 2 + (tick % 8 === 0 ? 1 : 0)); return B;
  }
  if (u.mode === 'anim') {
    const k = u.anim, n = a * 8 | 0;
    if (k === 'eat') { const q = Math.min(2, a / .32 | 0); body(p.kind, n & 1 ? 'open' : 'normal', LW - w, true, false); if (a < .95) blit(SPR['meal' + q], 1, 14); }
    else if (k === 'refuse') body(p.kind, 'sad', cx + (n & 1), n & 1, false);
    else if (k === 'happy') { body(p.kind, 'happy', cx, false, false, n & 1 ? 2 : 0); if (n & 1) { blit(SPR.heart, 0, 2); blit(SPR.heart, 23, 2); } }
    else if (k === 'med') { body(p.kind, a > .6 ? 'happy' : 'open', LW - w, true, false); if (a < .6) blit(SPR.pill, Math.min(4, n), 14); }
    else if (k === 'clean') { idle(p, u, tick, cx, w); const x = LW - Math.floor(a / .8 * LW); for (let i = Math.max(0, x); i < LW; i++) for (let y = 0; y < LH; y++) dot(i, y, 0); for (let y = 0; y < LH; y++) { dot(x, y); dot(x + 1, y, y & 1); dot(x + 2, y, (y >> 1) & 1); } }
    else if (k === 'hatch') { body('egg', 'normal', 8 + (n & 1 ? 1 : -1), false, false); }
    else if (k === 'evolve') { const old = u.data, sw = (a * (3 + a * 3)) & 1, kk = sw ? p.kind : old, s = SPR[kk]; body(kk, 'normal', (LW - s.w) >> 1, false, false); if (a * 5 & 1) for (let i = 0; i < B.length; i++) B[i] ^= 1; }
    return B;
  }
  idle(p, u, tick, cx, w);
  return B;
}
function idle(p, u, tick, cx, w) {
  const fr = tick & 1, H = hash(p.id * 977 + (tick >> 1));
  if (p.stage === 'egg') { body('egg', 'normal', 8 + (tick % 6 === 0 ? 1 : 0), false, fr); return; }
  if (p.asleep) {
    if (!p.light) { B.fill(1); blit(fr ? SPR.zed : SPR.zeds, 13, 7, false, 0); if (!fr) blit(SPR.zed, 17, 2, false, 0); return; }
    body(p.kind, 'sleep', cx, false, false); blit(SPR.zed, Math.min(LW - 4, cx + w - 2), fr ? 1 : 3); poops(p); return;
  }
  const max = Math.max(0, (p.poop ? 20 : LW) - w);
  if (p.sick) { body(p.kind, 'sad', Math.min(3, max), false, tick % 4 === 0); if (fr) blit(SPR.skull, 13, 0); poops(p); return; }
  if (p.call === 'hungry' || p.call === 'sad') { body(p.kind, fr ? 'open' : 'sad', max >> 1, false, fr); if (p.call === 'sad') blit(SPR.tear, Math.min(24, (max >> 1) + w - 2), 6 + fr * 2); poops(p); return; }
  if (H % 3 === 0) u.dir = H & 8 ? 1 : -1;
  u.x = Math.max(0, Math.min(max, u.x + (H % 5 < 3 ? u.dir : 0) * (fr ? 1 : 0)));
  const ex = p.hunger === 0 || p.happy === 0 ? 'sad' : H % 9 === 0 ? 'sleep' : p.happy >= 3 && H % 7 === 1 ? 'happy' : 'normal';
  body(p.kind, ex, u.x, u.dir > 0, fr); if (ex === 'happy' && fr) blit(SPR.note, 1, 1);
  poops(p);
}
function poops(p) { const at = [[21, 17], [21, 9], [21, 1]]; for (let i = 0; i < Math.min(3, p.poop); i++) blit(SPR.poop, at[i][0], at[i][1]); }

// メニューアイコン(液晶に印刷されたセグメント)。64px 四方に描く。
const ICONS = {
  food: 'M10 34h44c0 12-8 20-16 22v4H26v-4C18 54 10 46 10 34ZM14 30c2-10 10-14 18-14s16 4 18 14ZM40 14 52 2l3 3-11 12Z',
  play: 'M32 8a24 24 0 1 0 0 48 24 24 0 0 0 0-48ZM12 28c10 2 18-4 20-16l5 1c-2 15-13 23-26 20ZM54 36c-9-2-18 5-19 17l-5-1c1-15 13-24 25-21Z',
  clean: 'M42 4l8 6-15 21 6 5-8 11L14 33l8-11 7 5ZM11 37l19 14-6 10-6-3 2-5-6 3-4-3 3-5-6 2-3-3Z',
  med: 'M14 34 34 14a13 13 0 0 1 18 18L32 52a13 13 0 0 1-18-18Zm13-7 14 14 8-9a8 8 0 0 0-13-13Z',
  light: 'M32 14c-10 0-16 7-16 15 0 7 4 10 7 14v5h18v-5c3-4 7-7 7-14 0-8-6-15-16-15ZM24 51h16v4l-4 4h-8l-4-4ZM30 2h4v8h-4ZM6 12l3-3 6 6-3 3ZM58 12l-3-3-6 6 3 3Z',
  status: 'M8 52h48v6H8ZM10 32h10v16H10ZM27 20h10v28H27ZM44 8h10v40H44Z',
};
if (typeof module !== 'undefined') module.exports = {};
