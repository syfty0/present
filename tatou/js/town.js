// エンディングの街。夕方の商店街を、これまでに売った子たちが歩いている。
// 街は1つの形にまとめて描き、住人は種類ごとのインスタンス描画。遠くの子は軽い形に差しかえる。
const townFont = () => document.fonts?.load ? document.fonts.load('40px "Dela Gothic One"', '八百屋おでんふとんパンくすりそば本電器花さかな銭湯お茶なかよし商店街') : Promise.resolve();
function makeTown(R, env, geos, giftG, stdM, goldM, blobT) {
  const T = THREE, S = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 160), low = creatureGeos(.45);
  S.environment = env; S.fog = new T.Fog('#f7a96b', 16, 62);
  let sd = 41; const rnd = (a = 1, b) => { sd = (sd * 16807) % 2147483647; const v = sd / 2147483647; return b === undefined ? v * a : a + v * (b - a); }, pick = a => a[rnd(a.length) | 0];
  const C = c => new T.Color(c).convertSRGBToLinear(), mat = (x, y, z, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z);
  const builder = () => { const pos = [], nor = [], clr = [], uv = [], idx = []; return {
    add(g, c, m) { g = g.clone(); if (m) g.applyMatrix4(m); const b = pos.length / 3, k = C(c), n = g.attributes.position.count; if (!g.index) g.setIndex([...Array(n).keys()]); for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); for (const v of g.attributes.uv.array) uv.push(v); for (let i = 0; i < n; i++) clr.push(k.r, k.g, k.b); for (const i of g.index.array) idx.push(i + b); },
    box(x, y, z, w, h, d, c, rx, ry, rz) { this.add(new T.BoxGeometry(w, h, d), c, mat(x, y, z, rx, ry, rz)); },
    cyl(x, y, z, r, h, c, r2 = r, n = 12) { this.add(new T.CylinderGeometry(r2, r, h, n), c, mat(x, y, z)); },
    done(m) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(clr, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const q = new T.Mesh(g, m); S.add(q); return q; } }; };
  const A = builder(), L = builder(), G = builder(), spots = []; // A:街 L:明かり G:看板 spots:道のほかに、だれかが居られる場所

  // ---- 看板の絵 ----
  const NAMES = ['八百屋', 'おでん', 'ふとん', 'パン', 'くすり', 'そば', '本', '電器', '花', 'さかな', '銭湯', 'お茶'], BG = ['#2f8a4b', '#e8412f', '#1c2fc4', '#f2832a', '#ffffff', '#2a2622', '#ffd31c', '#1c2fc4', '#f07aa8', '#2f6fd6', '#7a55c7', '#2f8a4b'], sc = document.createElement('canvas'); sc.width = sc.height = 1024; const st = new T.CanvasTexture(sc); st.encoding = T.sRGBEncoding; st.anisotropy = 8;
  const paintSigns = () => { const c = sc.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle'; NAMES.forEach((s, i) => { const x = i % 6 * 170, y = (i / 6 | 0) * 400, dk = ['#ffffff', '#ffd31c'].includes(BG[i]); c.fillStyle = BG[i]; c.fillRect(x, y, 170, 400); c.strokeStyle = dk ? '#e8291f' : '#ffffff'; c.lineWidth = 9; c.strokeRect(x + 12, y + 12, 146, 376); c.fillStyle = dk ? '#e8291f' : '#ffffff'; const n = s.length, z = Math.min(118, 350 / n); c.font = `400 ${z}px "Dela Gothic One","Hiragino Sans",sans-serif`; [...s].forEach((h, k) => c.fillText(h, x + 85, y + 200 + (k - (n - 1) / 2) * z * 1.04)); }); c.fillStyle = '#e8291f'; c.fillRect(0, 804, 1024, 220); c.fillStyle = '#ffd31c'; c.fillRect(0, 804, 1024, 16); c.fillRect(0, 1008, 1024, 16); c.fillStyle = '#ffffff'; c.font = '400 128px "Dela Gothic One","Hiragino Sans",sans-serif'; c.fillText('なかよし商店街', 512, 918, 960); st.needsUpdate = true; };
  paintSigns(); townFont().then(paintSigns).catch(() => {});
  const sign = (u0, v0, u1, v1, w, h, x, y, z) => { const g = new T.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) ? u1 : u0, 1 - (u.getY(i) ? v0 : v1)); G.add(g, '#ffffff', mat(x, y, z)); };
  const blade = (k, x, y, z) => { const i = k % 6, j = k / 6 | 0; A.box(x, y, z - .06, .74, 1.74, .1, '#3a3330'); sign(i * 170 / 1024, j * 400 / 1024, (i * 170 + 170) / 1024, (j * 400 + 400) / 1024, .70, 1.65, x, y, z); };
  // 三角屋根(棟は奥ゆき方向)
  const gable = (x, y, z, w, h, d, c, end) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); A.add(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), end, mat(x, y, z - d / 2)); const l = Math.hypot(w / 2, h) + .28, a = Math.atan2(h, w / 2); for (const q of [-1, 1]) A.box(x + q * (w / 4 + .06), y + h / 2 + .03, z, l, .12, d + .4, c, 0, 0, -q * a); };

  // ---- 地面 ----
  A.box(0, -.12, -30, 120, .08, 130, '#a98f6c'); A.box(0, -.05, -20, 4.3, .1, 64, '#6f6872'); for (const s of [-1, 1]) { A.box(s * 2.75, 0, -20, 1.2, .16, 64, '#cdb79a'); A.box(s * 2.16, .01, -20, .1, .18, 64, '#e8dcc6'); A.box(s * 1.86, .003, -20, .07, .01, 64, '#f4ead6'); for (let z = 10; z > -46; z -= .9) A.box(s * 2.75, .082, z, 1.18, .006, .03, '#a8937a'); }
  for (let i = 0; i < 7; i++) A.box(-1.62 + i * .54, .004, 1.3, .3, .012, 2, '#f4ead6'); for (const [x, z] of [[-.7, -4], [.9, -13]]) A.add(new T.CylinderGeometry(.36, .36, .015, 24), '#4e4954', mat(x, .004, z));

  // ---- 店 ----
  const WALL = ['#f3dcb4', '#e9a87c', '#d9d2c4', '#8fb8b0', '#f0c36a', '#c98b78', '#b9c2d6', '#efe6d4', '#d8a0a0'], ROOF = ['#8c4a3c', '#4a5a78', '#5a4a44', '#3f6a62', '#a35a34'], AWN = ['#e8412f', '#2f8a4b', '#2f6fd6', '#f2832a', '#7a55c7']; let shop = 0;
  for (const s of [-1, 1]) for (let z = 9, i = 0; z > -46; i++) {
    const w = rnd(3, 4.3), fl = i < 3 ? 2 : pick([2, 2, 3, 3, 4]), h = fl * 1.95 + .35, zc = z - w / 2, d = 4, xc = s * (3.4 + d / 2), wall = pick(WALL), flat = i % 2 === (s > 0 ? 0 : 1); z -= w + .14;
    A.box(xc, h / 2, zc, d, h, w, wall); A.box(s * 3.37, .16, zc, .1, .32, w, '#7d6a5c'); A.box(s * 3.36, 2.08, zc, .14, .1, w, '#fff4dc');
    // 1階:明かりのついた店先
    L.box(s * 3.385, 1.02, zc, .05, 1.36, w - .7, '#ffd998'); for (let k = 0; k <= 3; k++) A.box(s * 3.35, 1.02, zc - (w - .7) / 2 + k * (w - .7) / 3, .07, 1.42, .07, '#5a4438'); A.box(s * 3.35, 1.72, zc, .07, .08, w - .62, '#5a4438');
    const col = pick(AWN), n = Math.round((w - .3) / .42), sw = (w - .3) / n; for (let k = 0; k < n; k++) A.box(s * 2.98, 2.02, zc - (w - .3) / 2 + (k + .5) * sw, .92, .05, sw + .002, k % 2 ? '#fff4e0' : col, 0, 0, -s * .36);
    if (i % 3 === 1) for (let k = 0; k < 4; k++) { const cz = zc - .75 + k * .5; A.box(s * 3.12, .3, cz, .42, .36, .44, '#b98850'); for (let q = 0; q < 5; q++) A.add(new T.SphereGeometry(.075, 7, 5), ['#e8412f', '#f2a32a', '#6fae3a', '#8a4fb0'][k], mat(s * 3.12 + rnd(-.14, .14), .53, cz + rnd(-.15, .15))); }
    if (i % 3 === 2) for (const q of [-.5, .5]) { A.cyl(s * 3.14, .26, zc + q * (w - 1), .13, .36, '#a8553a', .17, 10); A.add(new T.SphereGeometry(.24, 9, 7), '#4f8f45', mat(s * 3.14, .6, zc + q * (w - 1))); }
    // 2階から上の窓
    for (let f = 1; f < fl; f++) { const y = f * 1.95 + 1.2, c = w > 3.7 ? 3 : 2; for (let k = 0; k < c; k++) { const wz = zc + (k - (c - 1) / 2) * (w / c); A.box(s * 3.37, y, wz, .09, 1.0, .86, '#fff6e6'); const lit = rnd() < .62; (lit ? L : A).box(s * 3.345, y, wz, .08, .84, .7, lit ? pick(['#ffe2a4', '#ffd08a']) : '#55688a'); A.box(s * 3.325, y, wz, .06, .84, .05, '#fff6e6'); A.box(s * 3.26, y - .56, wz, .28, .06, .96, '#fff6e6'); if (f === 1) spots.push([s * 3.16, y - .53, wz, .62, -s * .9]); }
      for (const q of [-.9, .7]) { const lit = rnd() < .5; (lit ? L : A).box(xc + q, y, zc + w / 2 + .015, .6, .7, .03, lit ? '#ffd998' : '#55688a'); } }
    if (flat) { A.box(xc, h + .06, zc, d + .24, .2, w + .1, '#fff0d8'); A.box(xc, h + .17, zc, d - .2, .02, w - .3, '#a5958a'); spots.push([s * 3.95, h + .18, zc + .5, 1, -s * .35], [s * 4.95, h + .18, zc - .6, 1, -s * .2]); if (i % 4 < 2) { A.cyl(xc + s * .9, h + .75, zc, .5, 1, '#c9c2b8', .5, 14); A.cyl(xc + s * .9, h + 1.3, zc, .52, .12, '#8e8a86', .1, 14); } }
    else { const r = rnd(1, 1.5); gable(xc, h, zc, d + .1, r, w, pick(ROOF), wall); spots.push([xc, h + r + .08, zc + .3, 1, -s * .2]); }
    blade((shop++ * 5) % 12, s * 2.94, 3.35, zc + w / 2 - .3); A.box(s * 3.2, 3.9, zc + w / 2 - .36, .5, .05, .05, '#3a3330');
  }
  // 裏手の家なみ(高い所から見たとき用)
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let z = 6; z > -52; z -= 5.2) { const h = rnd(2.2, 4.4), x = s * (11 + r * 5.6 + rnd(-.5, .5)), zc = z + rnd(-.6, .6), w = rnd(3.4, 4.4), d = rnd(3.2, 4.2); A.box(x, h / 2, zc, w, h, d, pick(WALL)); const g = rnd(1.1, 1.6); gable(x, h, zc, w + .1, g, d, pick(ROOF), '#e9dcc4'); if (rnd() < .55) L.box(x - .6, h * .6, zc + d / 2 + .02, .6, .7, .03, '#ffd998'); if (r < 2) spots.push([x, h + g + .08, zc, 1, 0]); }

  // ---- 道ばた ----
  const wire = [[], []]; for (let z = 5; z > -44; z -= 9) for (const s of [-1, 1]) { const x = s * 3.02, zz = z - (s > 0 ? 4.5 : 0); A.cyl(x, 3.6, zz, .1, 7.2, '#7f7268', .075, 10); A.box(x, 6.7, zz, 1.2, .1, .1, '#6a5e56'); A.box(x, 6.25, zz, .8, .08, .08, '#6a5e56'); A.cyl(x + s * .3, 5.6, zz, .19, .6, '#9a9690'); wire[s > 0 ? 1 : 0].push([x, zz]); A.box(x - s * .45, 4.62, zz, .9, .05, .05, '#5a4f49'); L.add(new T.SphereGeometry(.15, 12, 9), '#fff0c0', mat(x - s * .9, 4.52, zz)); }
  const cord = (a, b, sag, r = .014) => A.add(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(...a), new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag * 2, (a[2] + b[2]) / 2), new T.Vector3(...b)), 12, r, 4, false), '#4a3f44');
  for (const W of wire) for (let i = 1; i < W.length; i++) for (const o of [-.5, 0, .5]) cord([W[i - 1][0] + o, 6.76, W[i - 1][1]], [W[i][0] + o, 6.76, W[i][1]], .28);
  // 三角の旗かざり
  for (const [z, y] of [[-1.2, 6.5], [-12, 4.9], [-19, 4.7], [-27, 4.9]]) { cord([-3.4, y, z], [3.4, y, z], .3, .012); const cs = ['#e8412f', '#ffd31c', '#2f6fd6', '#ffffff', '#39a96b']; for (let i = 0; i < 13; i++) { const u = (i + .5) / 13, g = new T.CircleGeometry(.2, 3), x = -3.4 + 6.8 * u, yy = y - 4 * u * (1 - u) * .3 - .13; A.add(g, cs[i % 5], mat(x, yy, z, .08, 0, -Math.PI / 2)); } }
  // 商店街の門
  for (const s of [-1, 1]) A.cyl(s * 2.9, 2.6, -6.6, .13, 5.2, '#e8412f', .13); A.box(0, 5.25, -6.6, 6.5, 1.42, .2, '#b3231b'); sign(0, 804 / 1024, 1, 1, 6.3, 1.3, 0, 5.25, -6.48); spots.push([-1.7, 5.96, -6.6, 1, .15], [.1, 5.96, -6.6, 1, 0], [1.8, 5.96, -6.6, 1, -.15]);
  // 自動はんばい機・ポスト
  A.box(2.95, .95, -1.1, .8, 1.74, .95, '#e8412f'); L.box(2.95, 1.28, -.615, .66, .78, .02, '#fff6e0'); for (let i = 0; i < 9; i++) A.cyl(2.72 + i % 3 * .23, 1.05 + (i / 3 | 0) * .25, -.59, .055, .17, ['#2f6fd6', '#39a96b', '#f2832a', '#7a55c7'][i % 4], .055, 8); A.box(2.95, .45, -.61, .5, .2, .03, '#2a2622'); spots.push([2.95, 1.83, -1.1, 1, -.35]);
  A.cyl(-2.95, .6, .9, .26, 1.1, '#d9231c', .26, 18); A.add(new T.SphereGeometry(.29, 16, 8, 0, 6.3, 0, 1.5), '#d9231c', mat(-2.95, 1.13, .9)); A.box(-2.95, .92, 1.15, .28, .05, .05, '#2a1a18'); A.box(-2.95, .66, 1.155, .2, .16, .02, '#ffffff'); spots.push([-2.95, 1.42, .9, .9, .35]);

  const wallM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .82, envMapIntensity: .35, side: T.DoubleSide }), town = A.done(wallM); town.castShadow = town.receiveShadow = true;
  L.done(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); G.done(new T.MeshStandardMaterial({ map: st, vertexColors: true, roughness: .6, envMapIntensity: .4, emissive: '#ffffff', emissiveMap: st, emissiveIntensity: .28 }));

  // ---- 夕やけ空 ----
  const sk = document.createElement('canvas'); sk.width = 1024; sk.height = 768; { const c = sk.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 768); [[0, '#4a4f9a'], [.3, '#a86a9e'], [.52, '#f08a6c'], [.7, '#ffb765'], [1, '#ffd58a']].forEach(q => g.addColorStop(...q)); c.fillStyle = g; c.fillRect(0, 0, 1024, 768); const q = c.createRadialGradient(512, 560, 20, 512, 560, 330); q.addColorStop(0, 'rgba(255,244,190,.95)'); q.addColorStop(.2, 'rgba(255,220,130,.6)'); q.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = q; c.fillRect(0, 0, 1024, 768); c.fillStyle = '#fff6cf'; c.beginPath(); c.arc(512, 560, 46, 0, 7); c.fill();
    for (let i = 0; i < 16; i++) { const x = rnd(1024), y = rnd(90, 430), w = rnd(60, 170); for (let k = 0; k < 9; k++) { c.fillStyle = `rgba(255,${190 + y / 9 | 0},${170 + rnd(40) | 0},.16)`; c.beginPath(); c.ellipse(x + rnd(-w, w), y + rnd(-9, 9), rnd(w * .3, w * .8), rnd(6, 17), 0, 0, 7); c.fill(); } }
    for (const [col, y, a, f] of [['#c26a74', 640, 34, .009], ['#8f5470', 676, 26, .014]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, 768); for (let x = 0; x <= 1024; x += 8) c.lineTo(x, y - Math.sin(x * f + a) * a - Math.sin(x * f * 2.7) * a * .4); c.lineTo(1024, 768); c.fill(); } }
  const skT = new T.CanvasTexture(sk); skT.encoding = T.sRGBEncoding; const sky = new T.Mesh(new T.PlaneGeometry(230, 172), new T.MeshBasicMaterial({ map: skT, fog: false, toneMapped: false, depthWrite: false })); sky.renderOrder = -1; S.add(sky);
  const key = new T.DirectionalLight('#ffd9a8', 1.35), rim = new T.DirectionalLight('#ff9a58', .8); key.position.set(-7, 13, 15); key.target.position.set(0, 0, -7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3; key.shadow.normalBias = .04; Object.assign(key.shadow.camera, { left: -15, right: 15, top: 20, bottom: -20, near: 1, far: 60 }); rim.position.set(3, 8, -30); S.add(key, key.target, rim, new T.HemisphereLight('#ffe0c0', '#8a6a68', .5));

  // ---- 住人 ----
  const M = new T.Object3D(), MAXN = 170, mesh = {}, get = (k, gold, near) => { const id = k + (gold ? '*' : '') + (near ? '+' : ''); if (!mesh[id]) { const m = mesh[id] = new T.InstancedMesh((near ? geos : low)[k], gold ? goldM : stdM, MAXN); m.frustumCulled = false; m.count = 0; S.add(m); } return mesh[id]; };
  const blob = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false }), MAXN); blob.frustumCulled = false; S.add(blob);
  const LANE = [[-2.62, 1, .42], [-1.45, -1, .5], [-.48, 1, .62], [.5, 1, .46], [1.5, -1, .58], [2.6, 1, .5]], LEN = 40; let folk = [], sig = '';
  // 売った数の割合のまま、街に立てる人数へ縮める
  function people(sold, goldOf) {
    const s2 = JSON.stringify([sold, goldOf]); if (s2 === sig) return; sig = s2; sd = 977; const ks = Object.keys(sold).filter(k => geos[k] && sold[k] > 0), tot = ks.reduce((a, k) => a + sold[k], 0), CAP = 150, all = [];
    for (const k of ks) { const n = tot <= CAP ? sold[k] : Math.max(1, Math.round(sold[k] / tot * CAP)), g = Math.min(n, goldOf[k] ? Math.max(1, Math.round(goldOf[k] / sold[k] * n)) : 0); for (let i = 0; i < n; i++) all.push({ k, gold: i < g }); }
    for (let i = all.length - 1; i > 0; i--) { const j = rnd(i + 1) | 0; [all[i], all[j]] = [all[j], all[i]]; } if (all.length > MAXN) all.length = MAXN;
    // 近くの目立つ場所から順にうめる。4匹に1匹は、屋根や窓に
    const perch = spots.slice().sort((a, b) => Math.abs(a[2] + 3) + Math.abs(a[0]) * .6 - Math.abs(b[2] + 3) - Math.abs(b[0]) * .6), np = Math.min(perch.length, all.length / 3 | 0), walk = all.length - np, per = walk / LANE.length;
    folk = all.map((f, i) => { f.ph = rnd(6.28); f.at = rnd(.2, 2.6); if (i < np) { const [x, y, z, s, r] = perch[i]; return Object.assign(f, { x, y, z, s, r }); } const n = i - np, l = n % LANE.length, c = n / LANE.length | 0; return Object.assign(f, { lane: l, z0: (c + rnd(.12, .7)) / Math.ceil(per) * LEN, x: LANE[l][0] + rnd(-.16, .16), y: l === 0 || l === 5 ? .09 : .01, s: rnd(.92, 1.06) }); });
  }
  const EASE = k => 1 - (1 - k) ** 3, POP = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  // 場面ごとのカメラ:[はじめの位置, はじめの向き, おわりの位置, おわりの向き, 秒, 切りかえに使う秒]
  const SHOT = { home: [[0, 1.75, 10], [0, 1.75, 0], [0, 1.75, 7.4], [0, 1.75, -4], 9, 0], meet: [[.5, 1.0, 4.5], [0, .62, 0], [.15, .9, 3.7], [0, .6, 0], 6, 0], crowd: [[0, 1.5, 6.4], [0, 1.45, -4], [0, 1.9, 4.6], [0, 1.7, -6], 14, 1.2], roof: [[0, 5.4, 9.6], [0, 2.4, -6], [0, 10.6, 13.5], [0, 1.4, -8], 9, 2.2], end: [[0, 10.6, 13.5], [0, 1.4, -8], [0, 13.6, 16.5], [0, 2.4, -14], 26, 2.2] };
  let was = '', from = null, P = [0, 2, 9], Q = [0, 1, 0], t0 = 0;
  const gift = new T.Group(), lid = new T.Mesh(giftG.lid3, stdM); lid.position.y = .37; gift.add(new T.Mesh(giftG.gift3, stdM), lid); gift.scale.setScalar(.8); S.add(gift); // かかえている箱
  return {
    get count() { return folk.length; },
    // o: { shot, t, sold, goldOf, star:最初に見つける子 }
    frame(o, aspect) {
      people(o.sold, o.goldOf); if (o.shot !== was) { from = was && SHOT[o.shot][5] ? [P.slice(), Q.slice()] : null; was = o.shot; }
      const [p0, q0, p1, q1, dur, cut] = SHOT[o.shot], u = Math.min(1, o.t / dur), e = u * u * (3 - 2 * u); P = mix(p0, p1, e); Q = mix(q0, q1, e); if (from && o.t < cut) { const k = o.t / cut, w = k * k * (3 - 2 * k); P = mix(from[0], P, w); Q = mix(from[1], Q, w); }
      cam.aspect = aspect; cam.fov = aspect > 1.2 ? 40 : 50; cam.position.set(...P); if (o.shot === 'home') cam.position.y += Math.abs(Math.sin(o.t * 3.4)) * .05; cam.lookAt(...Q); cam.updateProjectionMatrix(); sky.position.set(cam.position.x * .5, 26, -88);
      for (const k in mesh) mesh[k].count = 0; let nb = 0; const T1 = o.time;
      const put = (k, gold, x, y, z, s, r, h, sq, tilt = 0) => { if (s <= .01) return; const near = Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z) < 8.5, m = get(k, gold, near); M.position.set(x, y + h, z); M.rotation.set(0, r, tilt); M.scale.set(s * (2 - sq), s * sq, s * (2 - sq)); M.updateMatrix(); m.setMatrixAt(m.count++, M.matrix); M.position.set(x, y + .012, z); M.rotation.set(0, 0, 0); const w = s * (1.15 - h * .6); M.scale.set(w, 1, w * .8); M.updateMatrix(); blob.setMatrixAt(nb++, M.matrix); };
      const hop = (ph, sp, a) => { const w = (T1 * sp + ph) % Math.PI, air = Math.max(0, Math.sin(w * 1.5)) * (w < Math.PI / 1.5 ? 1 : 0); return [air * a, air > .02 ? 1.04 : 1 - Math.max(0, Math.sin((w - Math.PI / 1.5) * 3)) * .08]; };
      if (o.shot === 'home') { const x = -3.2 + Math.max(0, o.t - 1.2) * .75, [h, q] = hop(0, 5.2, .16); if (x < 4) put(o.star, false, x, .02, -3.4, 1, Math.PI / 2 - .35, h, q); }
      else if (o.shot === 'meet') { const turn = EASE(Math.min(1, Math.max(0, (o.t - .7) / .5))), [h, q] = o.t > 1.3 ? hop(0, 3.4, .2) : [0, 1]; put(o.star, false, 0, .02, 0, 1, Math.PI * .8 * (1 - turn) + .1, h, q); }
      else for (const f of folk) { const k = o.shot === 'crowd' ? POP((o.t - f.at) / .45) : 1; if (f.lane === undefined) { const [h, q] = hop(f.ph, 2.1, .13); put(f.k, f.gold, f.x, f.y, f.z, f.s * .92 * k, f.r + Math.sin(T1 * .7 + f.ph) * .3, h, q); } else { const [, dir, v] = LANE[f.lane], z = ((f.z0 + dir * v * T1) % LEN + LEN) % LEN - LEN + 4.4, edge = Math.min(1, (z + LEN - 4.4) / 1.2, (4.4 - z) / .7), [h, q] = hop(f.ph, 5 + v * 2, .11); put(f.k, f.gold, f.x, f.y, z, f.s * k * Math.max(0, edge), (dir > 0 ? 0 : Math.PI) + Math.sin(T1 * 1.1 + f.ph) * .22, h, q, Math.sin(T1 * (5 + v * 2) + f.ph) * .05); } }
      for (const k in mesh) { mesh[k].visible = mesh[k].count > 0; mesh[k].instanceMatrix.needsUpdate = true; } blob.count = nb; blob.instanceMatrix.needsUpdate = true;
      gift.visible = o.shot === 'home'; if (gift.visible) { gift.position.set(Math.sin(o.t * 1.7) * .03, cam.position.y - 1.13 + Math.abs(Math.sin(o.t * 3.4 + .5)) * .03, cam.position.z - 2.15); gift.rotation.set(.32, Math.sin(o.t * .9) * .12 + .2, 0); }
      R.render(S, cam);
    },
  };
}
