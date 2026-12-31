// three.js:畳の上に並んだ100台。本体はインスタンス描画、液晶は1枚のアトラスから専用シェーダーで描く。
const PX = 1.0, PY = 1.15, TOP = .15;
const FACE = { w: .66, h: .56, y: .07 }, BTN = { y: -.312, x: [-.2, 0, .2], r: .06 }, PITCH = .0141, ICX = .240, ICH = .112, ICS = .074; // アイコン列:中心のx、行の高さ、絵の大きさ
const LCDY = .004; // 顔パネル中心から見た液晶中心
function makeScene(canvas) {
  const T = THREE, R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .74;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .3, 80); scene.background = new T.Color('#8d8452');
  const rand = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  const cv = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
  const tex = (c, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };

  // 映りこみ:丸い蛍光灯と窓のある和室
  { const e = new T.Scene(), box = (w, h, d, x, y, z, c, i = 1) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); e.add(m); return m; };
    const room = new T.Mesh(new T.BoxGeometry(24, 24, 24), new T.MeshBasicMaterial({ color: '#6d675c', side: T.BackSide })); e.add(room);
    box(24, 24, .2, 0, 0, 11.5, '#a59c8b', .75);
    for (const [r, k] of [[3.1, 9], [2.2, 9]]) { const l = new T.Mesh(new T.TorusGeometry(r, .3, 8, 40), new T.MeshBasicMaterial({ color: new T.Color('#fff7ea').multiplyScalar(k) })); l.position.set(-3, 4.5, 9); e.add(l); }
    box(.2, 8, 7, -11.5, 2, 5, '#dcebff', 5); box(.3, 8, .4, -11.3, 2, 5, '#4a3a28'); box(7, .2, 5, 4, -11.6, 5, '#ffdfb8', 1.6);
    const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(e, .015).texture; }

  const hemi = new T.HemisphereLight('#fff6e6', '#8f7f55', .32), sun = new T.DirectionalLight('#fff1dc', 1.55);
  sun.position.set(-6, 8, 13); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.bias = -.0006; sun.shadow.normalBias = .01;
  Object.assign(sun.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5, near: 1, far: 34 }); scene.add(hemi, sun);

  // 畳
  const tat = cv(1024, 1024, (c, w, h) => {
    c.fillStyle = '#b3a561'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) { const v = rand(); c.fillStyle = `rgba(${v > .5 ? '226,214,142' : '92,80,34'},${.07 + rand() * .13})`; c.fillRect(0, y, w, 2 + rand() * 2); c.fillStyle = 'rgba(60,50,18,.30)'; c.fillRect(0, y + 3, w, 1); }
    for (let x = 0; x < w; x += 32) { const g = c.createLinearGradient(x, 0, x + 32, 0); g.addColorStop(0, 'rgba(50,40,10,.20)'); g.addColorStop(.25, 'rgba(255,245,190,.07)'); g.addColorStop(1, 'rgba(50,40,10,.03)'); c.fillStyle = g; c.fillRect(x, 0, 32, h); }
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(80,66,24,${rand() * .22})`; c.fillRect(rand() * w, (rand() * 256 | 0) * 4, 20 + rand() * 90, 2); }
  });
  const tt = tex(tat); tt.wrapS = tt.wrapT = T.RepeatWrapping; tt.repeat.set(7, 7);
  const floor = new T.Mesh(new T.PlaneGeometry(42, 42), new T.MeshStandardMaterial({ map: tt, bumpMap: tt, bumpScale: .012, roughness: .86, envMapIntensity: .45 })); floor.position.z = -.075; floor.receiveShadow = true; scene.add(floor);
  const heri = cv(128, 512, (c, w, h) => { c.fillStyle = '#1d3a34'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a58a3e'; c.lineWidth = 5; for (let y = 32; y < h; y += 64) { c.beginPath(); c.moveTo(64, y - 22); c.lineTo(92, y); c.lineTo(64, y + 22); c.lineTo(36, y); c.closePath(); c.stroke(); } for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(0,0,0,${rand() * .22})`; c.fillRect(rand() * w, rand() * h, 1, 5); } });
  const ht = tex(heri); ht.wrapT = T.RepeatWrapping; ht.repeat.set(1, 22);
  for (const x of [-6.6, 6.6]) { const m = new T.Mesh(new T.PlaneGeometry(.62, 42), new T.MeshStandardMaterial({ map: ht, roughness: .8, envMapIntensity: .4 })); m.position.set(x, 0, -.07); m.receiveShadow = true; scene.add(m); }

  // 本体の形(角の丸い、下ぶくれのまくら形)
  const outline = (th, a = .445, b = .482, n = 3.3) => { const c = Math.cos(th), s = Math.sin(th), r = Math.pow(Math.pow(Math.abs(c) / a, n) + Math.pow(Math.abs(s) / b, n), -1 / n); const y = r * s; return [r * c * (1 - y * .13), y]; };
  function shell(H, ns = 56, nr = 12) {
    const pos = [], idx = [], uv = [];
    for (let j = 0; j <= nr; j++) { const s = Math.sin(j / nr * Math.PI / 2), z = H * Math.pow(Math.max(0, 1 - Math.pow(s, 4)), 1 / 2.6); for (let i = 0; i <= ns; i++) { const [x, y] = outline(i / ns * Math.PI * 2); pos.push(x * s, y * s, z); uv.push(x * s + .5, y * s + .5); } }
    for (let j = 0; j < nr; j++) for (let i = 0; i < ns; i++) { const a = j * (ns + 1) + i, b = a + ns + 1; H > 0 ? idx.push(a, b, b + 1, a, b + 1, a + 1) : idx.push(a, b + 1, b, a, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const nm = g.attributes.normal; for (let j = 0; j <= nr; j++) { const a = j * (ns + 1), b = a + ns; const v = new T.Vector3(nm.getX(a) + nm.getX(b), nm.getY(a) + nm.getY(b), nm.getZ(a) + nm.getZ(b)).normalize(); nm.setXYZ(a, v.x, v.y, v.z); nm.setXYZ(b, v.x, v.y, v.z); }
    for (let i = 0; i <= ns; i++) nm.setXYZ(i, 0, 0, Math.sign(H)); return g;
  }
  const N = 100, I4 = new T.Matrix4(), HIDE = new T.Matrix4().makeScale(0, 0, 0), parts = [], base = [], dummy = new T.Object3D(), M = new T.Matrix4(), V = new T.Vector3();
  for (let i = 0; i < N; i++) { const o = new T.Object3D(); o.position.set((i % 10 - 4.5) * PX + (rand() - .5) * .035, (4.5 - (i / 10 | 0)) * PY + (rand() - .5) * .04, 0); o.rotation.set((rand() - .5) * .03, (rand() - .5) * .03, (rand() - .5) * .11); o.updateMatrix(); base.push(o); }
  const inst = (geo, mat, n = N, sh = true) => { const m = new T.InstancedMesh(geo, mat, n); m.castShadow = sh; m.receiveShadow = sh; m.frustumCulled = false; m.userData = { loc: [], own: [] }; for (let i = 0; i < n; i++) m.setMatrixAt(i, HIDE); scene.add(m); return m; };
  const place = (m, k, i, x, y, z, sx = 1, sy = sx, sz = sx, rz = 0) => { dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(0, 0, rz); dummy.updateMatrix(); m.userData.loc[k] = dummy.matrix.clone(); (m.userData.own[i] = m.userData.own[i] || []).push(k); };
  const setPart = (m, i, A) => { const V = m.userData.vis = m.userData.vis || new Set(); A ? V.add(i) : V.delete(i); let top = -1; for (const q of V) if (q > top) top = q; m.visible = top >= 0; m.count = (top + 1) * m.userData.own[i].length; /* 見えている分だけ描く */ for (const k of m.userData.own[i]) m.setMatrixAt(k, A ? M.multiplyMatrices(base[i].matrix, A).multiply(m.userData.loc[k]) : HIDE); m.instanceMatrix.needsUpdate = true; };
  // 指紋とすり傷
  const smudge = tex(cv(512, 512, (c, w, h) => { c.fillStyle = 'rgb(0,70,0)'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = rand() * w, y = rand() * h, r = 20 + rand() * 60, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(0,170,0,.35)'); g.addColorStop(1, 'rgba(0,170,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } c.lineWidth = 1; for (let i = 0; i < 120; i++) { c.strokeStyle = `rgba(0,${150 + rand() * 100},0,${.2 + rand() * .4})`; const x = rand() * w, y = rand() * h, a = rand() * 6.3, l = 8 + rand() * 50; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } }), false);
  const plastic = new T.MeshPhysicalMaterial({ roughness: 1, roughnessMap: smudge, clearcoat: .7, clearcoatRoughness: .07, envMapIntensity: .62 });
  const body = inst(shell(TOP), plastic), back = inst(shell(-.075, 56, 4), plastic);
  // 外周の合わせ目
  const seamG = (() => { const p = []; for (let i = 0; i < 72; i++) { const [x, y] = outline(i / 72 * Math.PI * 2, .4465, .4835); p.push(new T.Vector3(x, y, 0)); } return new T.TubeGeometry(new T.CatmullRomCurve3(p, true), 60, .0045, 4, true); })();
  const seam = inst(seamG, new T.MeshStandardMaterial({ color: '#2a2622', roughness: .8 }), N, false);
  const rr = (w, h, r, P = new T.Shape()) => { const x = -w / 2, y = -h / 2; P.moveTo(x + r, y); P.lineTo(x + w - r, y); P.quadraticCurveTo(x + w, y, x + w, y + r); P.lineTo(x + w, y + h - r); P.quadraticCurveTo(x + w, y + h, x + w - r, y + h); P.lineTo(x + r, y + h); P.quadraticCurveTo(x, y + h, x, y + h - r); P.lineTo(x, y + r); P.quadraticCurveTo(x, y, x + r, y); return P; };
  const fs = rr(FACE.w + .035, FACE.h + .035, .1); fs.holes.push(rr(FACE.w - .012, FACE.h - .012, .078, new T.Path()));
  const frame = inst(new T.ExtrudeGeometry(fs, { depth: .075, bevelEnabled: true, bevelThickness: .009, bevelSize: .009, bevelSegments: 2, curveSegments: 6 }), new T.MeshPhysicalMaterial({ roughness: .34, clearcoat: .4, clearcoatRoughness: .15, envMapIntensity: .8 }));
  const btn = inst(new T.SphereGeometry(1, 20, 7, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), new T.MeshPhysicalMaterial({ roughness: .42, clearcoat: .25, clearcoatRoughness: .3, envMapIntensity: .8 }), N * 3);
  const well = inst(new T.TorusGeometry(BTN.r + .006, .008, 6, 22), new T.MeshStandardMaterial({ color: '#1e1b1a', roughness: .7 }), N * 3, false);
  const led = inst(new T.SphereGeometry(.021, 14, 8), new T.MeshBasicMaterial({ toneMapped: false }), N, false);
  const ledRim = inst(new T.TorusGeometry(.024, .006, 8, 22), new T.MeshStandardMaterial({ color: '#c9c9c4', metalness: 1, roughness: .3 }), N, false);
  const metal = new T.MeshStandardMaterial({ color: '#86817a', metalness: 1, roughness: .28, envMapIntensity: .9 });
  const ring = inst(new T.TorusGeometry(.034, .010, 8, 20), metal), NB = 13, balls = inst(new T.SphereGeometry(.0145, 7, 5), metal, N * NB);
  // 番号テープ
  const tapeC = cv(1280, 640, (c, w) => { for (let i = 0; i < N; i++) { const x = i % 10 * 128, y = (i / 10 | 0) * 64; c.fillStyle = '#f7f5ec'; c.fillRect(x, y, 128, 64); c.fillStyle = 'rgba(120,110,80,.18)'; c.fillRect(x, y + 58, 128, 6); c.fillStyle = '#1a1a1f'; c.font = '700 44px "DotGothic16","Hiragino Sans",monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('No.' + String(RANK[i] + 1).padStart(3, '0'), x + 64, y + 33, 116); } });
  const tapeT = tex(tapeC), tg = new T.PlaneGeometry(.17, .056); const off = new Float32Array(N * 2); for (let i = 0; i < N; i++) { off[i * 2] = i % 10 / 10; off[i * 2 + 1] = 1 - ((i / 10 | 0) + 1) / 10; } tg.setAttribute('aOff', new T.InstancedBufferAttribute(off, 2));
  const tapeM = new T.MeshStandardMaterial({ map: tapeT, roughness: .5, envMapIntensity: .5 }); tapeM.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aOff;').replace('#include <uv_vertex>', 'vUv = uv*.1 + aOff;'); };
  const tape = inst(tg, tapeM, N, false); tape.receiveShadow = true;
  // ランプのにじみ
  const glowT = tex(cv(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.62)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), false);
  const glow = inst(new T.PlaneGeometry(.5, .5), new T.MeshBasicMaterial({ map: glowT, transparent: true, toneMapped: false, depthWrite: false, depthTest: false }), N, false); glow.renderOrder = 5;

  const PAL = ['#e8412f', '#f6b21b', '#2f6fd6', '#f3f1ea', '#f07aa8', '#39a96b', '#7a55c7', '#33bfc4', '#f2832a', '#26262b', '#b7d63a', '#c9ccd1'], ACC = ['#f3f1ea', '#e8412f', '#f6b21b', '#2f6fd6', '#fff2b0', '#26262b', '#f07aa8', '#39a96b'];
  const cBody = [], C = c => new T.Color(c).convertSRGBToLinear();
  for (let i = 0; i < N; i++) {
    for (const m of [body, back, seam]) place(m, i, i, 0, 0, 0);
    place(frame, i, i, 0, FACE.y, TOP - .06); place(led, i, i, 0, .412, TOP - .022); place(ledRim, i, i, 0, .412, TOP - .028); glow.setColorAt(i, C('#ff2a12')); place(tape, i, i, (rand() - .5) * .04, -.42, TOP - .012, 1, 1, 1, (rand() - .5) * .12); place(ring, i, i, 0, .505, .005);
    for (let q = 0; q < 3; q++) { place(btn, i * 3 + q, i, BTN.x[q], BTN.y, TOP - .02, BTN.r, BTN.r, .034); place(well, i * 3 + q, i, BTN.x[q], BTN.y, TOP - .012); }
    const dir = rand() < .5 ? -1 : 1, wob = rand() * 6; for (let q = 0; q < NB; q++) { const s = q / (NB - 1); V.set(dir * (.02 + s * .40), .535 + Math.sin(s * 3.1 + .2) * .028 + Math.sin(s * 7 + wob) * .012, -.045 + .05 * Math.max(0, 1 - s * 5)); place(balls, i * NB + q, i, V.x, V.y, V.z); }
  }
  // 転がった空のボタン電池
  { const cell = inst(new T.CylinderGeometry(.105, .105, .05, 30).rotateX(Math.PI / 2), metal, 26); const o = new T.Object3D(); for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; o.position.set((rand() - .5) * 10.5, s * (6.3 + rand() * 3.4), -.03); o.updateMatrix(); cell.setMatrixAt(i, o.matrix); } }

  // 開けてしまった空のパッケージ台紙。開封するほど部屋のすみにたまる
  const trash = []; let cardTex;
  { const ct = tex(cv(384, 512, (c, w, h) => {
      c.fillStyle = '#ffd31c'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c2fc4'; c.fillRect(0, 128, w, h - 178); c.fillStyle = '#6f673c'; c.beginPath(); c.ellipse(w / 2, 25, 38, 9, 0, 0, 7); c.fill();
      c.fillStyle = '#1c2fc4'; c.font = '700 62px "DotGothic16",monospace'; c.textAlign = 'center'; c.fillText('電子ペット', w / 2, 97); c.fillStyle = '#e8291f'; c.font = '700 26px "DotGothic16",monospace'; c.fillText('電池べつうり', w / 2, h - 16);
      c.fillStyle = 'rgba(255,255,255,.20)'; c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 5; c.beginPath(); c.roundRect ? c.roundRect(82, 160, 220, 254, 74) : c.rect(82, 160, 220, 254); c.fill(); c.stroke();
    }));
    cardTex = ct; const cm = new T.MeshStandardMaterial({ map: ct, roughness: .45, envMapIntensity: .5 }), cg = new T.BoxGeometry(1.5, 2, .012);
    [[-3.6, 7.35, .22], [-1.5, 7.75, -.35], [1.2, 7.25, .1], [3.7, 7.6, -.2], [-4.2, -7.5, 2.9], [-2.0, -7.25, .4], [.6, -7.7, -.15], [2.6, -7.3, 1.9], [4.4, -7.7, .3], [-3.1, 9.4, 1.2], [2.4, 9.3, .7], [-.6, -9.6, 1.1], [-8.6, 3.2, .5], [-9.6, .4, -.3], [-8.3, -3.4, 1.4], [8.5, 4.1, -.4], [9.4, 1.2, 2.6], [8.4, -2.3, .2], [-11.6, 3.0, 1.1], [11.7, -1.4, .9]].forEach(([x, y, r], i) => { const m = new T.Mesh(cg, cm); trash.push(m); m.position.set(x, y, -.062 + i * .002); m.rotation.z = r; m.castShadow = m.receiveShadow = true; scene.add(m); }); }

  // 液晶
  const dots = new Uint8Array(280 * 240), dotT = new T.DataTexture(dots, 280, 240, T.RedFormat, T.UnsignedByteType); dotT.magFilter = dotT.minFilter = T.LinearFilter;
  const ics = new Uint8Array(8 * N), icT = new T.DataTexture(ics, 8, N, T.RedFormat, T.UnsignedByteType); icT.magFilter = icT.minFilter = T.NearestFilter;
  const iconT = tex(cv(1024, 128, c => { c.fillStyle = '#fff'; MENU.forEach((k, i) => { c.save(); c.translate(i * 128 + 8, 8); c.scale(1.75, 1.75); c.fill(new Path2D(ICONS[k]), 'evenodd'); c.restore(); }); }), false); iconT.generateMipmaps = true;
  const printT = tex(cv(1056, 896, (c, w, h) => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 41px "Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif'; ['えらぶ', 'けってい', 'もどる'].forEach((s, i) => c.fillText(s, w / 2 + BTN.x[i] * 1600, h - 60)); c.font = '700 48px "DotGothic16",monospace'; c.fillText('電 子 ペ ッ ト', w / 2, 46); }), false);
  const deadA = new T.InstancedBufferAttribute(new Float32Array(N), 1), fg = new T.PlaneGeometry(FACE.w, FACE.h), ids = new Float32Array(N); for (let i = 0; i < N; i++) ids[i] = i; fg.setAttribute('aId', new T.InstancedBufferAttribute(ids, 1)); fg.setAttribute('aDead', deadA);
  const fm = new T.ShaderMaterial({
    uniforms: { uDot: { value: dotT }, uIc: { value: icT }, uIcon: { value: iconT }, uPrint: { value: printT }, uAmb: { value: 1 } },
    extensions: { derivatives: true },
    vertexShader: `attribute float aId; attribute float aDead; varying float vId, vDead; varying vec2 vP; varying vec3 vV;
      void main(){ vId=aId; vDead=aDead; vP=(uv-.5)*vec2(${FACE.w},${FACE.h}); vec4 w=instanceMatrix*vec4(position,1.); vV=transpose(mat3(instanceMatrix))*(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D uDot,uIc,uIcon,uPrint; uniform float uAmb; varying float vId,vDead; varying vec2 vP; varying vec3 vV;
      float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      float dotAt(vec2 q, float fw){ if(q.x<0.||q.y<0.||q.x>=28.||q.y>=24.) return 0.; float id=floor(vId+.5); vec2 o=vec2(mod(id,10.)*28., floor(id/10.)*24.);
        vec2 c=floor(q)+.5, f=abs(fract(q)-.5); float m=1.-smoothstep(.44-fw*.5,.44+fw*.5,max(f.x,f.y));
        float a=texture2D(uDot,(o+c)/vec2(280.,240.)).r*m; float b=texture2D(uDot,(o+clamp(q,vec2(.5),vec2(27.5,23.5)))/vec2(280.,240.)).r*.86; return mix(a,b,smoothstep(.35,.9,fw)); }
      float icon(vec2 p){ float s=p.x<0.?0.:1.; vec2 c=vec2(p.x-(s*2.-1.)*${ICX}, ${(ICH * 1.5).toFixed(3)}-p.y); float r=floor(c.y/${ICH}); if(r<0.||r>2.) return 0.;
        vec2 u=vec2(c.x/${ICS}+.5, (c.y-r*${ICH}-${((ICH - ICS) / 2).toFixed(4)})/${ICS}); if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return 0.;
        float k=s*3.+r, id=floor(vId+.5); float a=texture2D(uIcon,vec2((k+u.x)/8.,1.-u.y)).a; float on=texture2D(uIc,vec2((k+.5)/8.,(id+.5)/100.)).r; return a*(.21+.79*on); }
      void main(){
        vec3 v=normalize(vV); vec2 par=v.xy/v.z; float d=box(vP,vec2(${FACE.w / 2},${FACE.h / 2}),.08); if(d>0.) discard;
        vec2 p=vP-vec2(0.,${LCDY})-par*.022; float w=box(vP-vec2(0.,${LCDY}),vec2(.283,.212),.03), aa=fwidth(vP.x);
        vec3 bez=vec3(.075,.078,.095); float pr=texture2D(uPrint,vP/vec2(${FACE.w},${FACE.h})+.5).a; bez=mix(bez,vec3(.80,.81,.80),pr*.85);
        vec3 bg=mix(vec3(.625,.675,.545),vec3(.725,.765,.615),clamp(.5+p.x*.9+p.y*1.3,0.,1.)); 
        bg*=1.-.10*smoothstep(.0,.05,.045+w); // ふちの落ち影
        vec2 sh=vP-vec2(0.,${LCDY}); bg*=mix(.62,1.,smoothstep(0.,.030,min(.212-sh.y,sh.x+.283)));
        vec2 q=vec2(p.x+14.*${PITCH}, 12.*${PITCH}-p.y)/${PITCH}; float fw=fwidth(q.x);
        float k=clamp(1.06-length(par-vec2(.05,-.12))*.55,.45,1.)*mix(1.,.34,vDead);
        float s=max(dotAt(q-vec2(.42,.55),max(fw,.55)), icon(p-vec2(.006,-.008))*.8); bg*=1.-.24*s*k;
        vec2 gc=abs(fract(q)-.5); float inside=step(0.,q.x)*step(q.x,28.)*step(0.,q.y)*step(q.y,24.); bg*=1.-.035*inside*(1.-smoothstep(.40,.48,max(gc.x,gc.y)))*(1.-smoothstep(.2,.5,fw));
        float ink=max(dotAt(q,fw),icon(p))*k; vec3 col=mix(bg,vec3(.085,.115,.150),ink*.93);
        col=mix(col,bez,smoothstep(-aa,aa,w)); col*=mix(vec3(.30,.36,.52),vec3(1.),uAmb);
        vec2 r=vP-par*.55; float band=smoothstep(.0,.05,r.x*.8+r.y+.02)*smoothstep(.30,.22,r.x*.8+r.y); float b2=smoothstep(.0,.02,r.x*.8+r.y-.34)*smoothstep(.42,.40,r.x*.8+r.y);
        float refl=(band*.055+b2*.05)*(.55+vP.y);
        col+=vec3(1.,.98,.94)*refl*mix(.25,1.,uAmb); col+=vec3(.05)*smoothstep(-.012,-.002,d)*uAmb;
        gl_FragColor=vec4(col,1.); }`,
  });
  const face = inst(fg, fm, N, false); for (let i = 0; i < N; i++) place(face, i, i, 0, FACE.y, TOP + .012);

  // ---- パック(台紙+透明カバー) ----
  const cardM = new T.MeshStandardMaterial({ map: cardTex, roughness: .4, envMapIntensity: .5 }), card = inst(new T.BoxGeometry(.93, 1.09, .014), cardM);
  const blisM = new T.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .2, roughness: .06, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.5, depthWrite: false }), blis = inst(shell(.26, 40, 9), blisM, N, false); blis.renderOrder = 4;
  for (let i = 0; i < N; i++) { place(card, i, i, 0, 0, -.064); place(blis, i, i, 0, -.085, -.05, .85, .82, 1); }

  // ---- 割れた端末 ---- ギザギザの線で上下に分ける
  const JAG = 'float jag(float x){ return .015+(abs(fract(x*6.3+.2)-.5)-.25)*.17+(abs(fract(x*14.7)-.5)-.25)*.035; }', jag = x => { const f = v => Math.abs(v - Math.floor(v) - .5) - .25; return .015 + f(x * 6.3 + .2) * .17 + f(x * 14.7) * .035; };
  const cut = (m, side, oy) => { m.side = T.DoubleSide; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCut;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvCut=position.xy+vec2(0.,${oy.toFixed(3)});`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCut;\n' + JAG).replace('void main() {', `void main() {\nif((vCut.y-jag(vCut.x))*${side}.0<0.) discard;`); }; m.customProgramCacheKey = () => 'cut' + side + oy; return m; };
  const plateT = tex(cv(528, 448, (c, w, h) => { c.fillStyle = '#17171c'; c.fillRect(0, 0, w, h); c.fillStyle = '#77806a'; c.fillRect(38, 54, w - 76, h - 108); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; for (let i = 0; i < 16; i++) { let x = w / 2 + (rand() - .5) * 160, y = h / 2 + (rand() - .5) * 50; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rand() - .5) * 170; y += (rand() - .5) * 150; c.lineTo(x, y); } c.stroke(); } }));
  const halfM = [], half = [1, -1].map((sd, q) => { const sm = cut(new T.MeshPhysicalMaterial({ roughness: 1, roughnessMap: smudge, clearcoat: .7, clearcoatRoughness: .07, envMapIntensity: .62 }), sd, 0); halfM.push(sm); const h = { body: inst(body.geometry, sm), back: inst(back.geometry, sm), frame: inst(frame.geometry, cut(new T.MeshStandardMaterial({ roughness: .36, envMapIntensity: .6 }), sd, FACE.y)), plate: inst(new T.PlaneGeometry(FACE.w, FACE.h), cut(new T.MeshStandardMaterial({ map: plateT, roughness: .25, envMapIntensity: .7 }), sd, FACE.y), N, false) }; for (let i = 0; i < N; i++) { place(h.body, i, i, 0, 0, 0); place(h.back, i, i, 0, 0, 0); place(h.frame, i, i, 0, FACE.y, TOP - .06); place(h.plate, i, i, 0, FACE.y, TOP + .01); } return h; });
  // ひび
  const crG = (() => { const p = [], id = []; for (let i = 0; i <= 60; i++) { const x = -.445 + i / 60 * .89, y = jag(x), w = .006 + (i * 7 % 5) * .0016; p.push(x, y + w, 0, x, y - w, 0); if (i) { const a = i * 2; id.push(a - 2, a - 1, a, a - 1, a + 1, a); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(id); return g; })();
  const crP = new T.InstancedBufferAttribute(new Float32Array(N), 1); crG.setAttribute('aP', crP);
  const crack = inst(crG, new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'attribute float aP; varying float vX,vP; void main(){ vX=(position.x+.445)/.89; vP=aP; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying float vX,vP; void main(){ if(vX>vP) discard; gl_FragColor=vec4(.05,.04,.05,1.); }' }), N, false); for (let i = 0; i < N; i++) place(crack, i, i, 0, 0, TOP + .03);

  // ---- 現実に出てきた生き物 ----
  const critM = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .46, clearcoat: .35, clearcoatRoughness: .25, envMapIntensity: .7 }), geos = creatureGeos(), crit = {}, giftG = {}; for (const k in geos) if (/^(gift|lid|hatena)\d/.test(k)) { giftG[k] = geos[k]; delete geos[k]; } // 金色版:目や口などの黒っぽい所だけ残して、金属にする
  const mkGold = () => { const goldM = new T.MeshPhysicalMaterial({ vertexColors: true, metalness: 1, roughness: .22, clearcoat: .3, envMapIntensity: 1.25 }); goldM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'float dk=step(max(vColor.r,max(vColor.g,vColor.b)),.045); diffuseColor.rgb=mix(vec3(1.,.60,.13),vColor,dk);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor*=1.-dk;'); }; return goldM; }, goldM = mkGold();
  for (const k in geos) for (const [q, m] of [['', critM], ['*', goldM]]) { const c = crit[k + q] = inst(geos[k], m, N, false); c.count = 0; c.visible = false; }
  const blobT = tex(cv(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(20,14,0,.6)'); g.addColorStop(.55, 'rgba(20,14,0,.34)'); g.addColorStop(1, 'rgba(20,14,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), false), blob = inst(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false }), N, false); blob.count = 0; blob.renderOrder = 2;
  // ---- 欲しい物の箱 ---- 物語の場面でだけ出す
  const giftM = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .4, clearcoat: .45, clearcoatRoughness: .2, envMapIntensity: .8 }), gift = new T.Group(), gBox = new T.Mesh(giftG.gift1, giftM), gLid = new T.Mesh(giftG.lid1, giftM), gQ = new T.Mesh(giftG.hatena1, giftM); gift.add(gBox, gLid, gQ); gift.visible = false; scene.add(gift);
  const tagC = document.createElement('canvas'); tagC.width = 512; tagC.height = 176; const tagT = tex(tagC), tag = new T.Mesh(new T.PlaneGeometry(1.02, .35), new T.MeshStandardMaterial({ map: tagT, transparent: true, roughness: .5, envMapIntensity: .4 })); scene.add(tag); tag.visible = false; let tagText = '';
  const gSh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); gSh.visible = false; scene.add(gSh);
  // ---- 図鑑の撮影台 ---- 本編とは別の小さな部屋。同じ立体を、ちゃんと立たせて見せる
  const dS = new T.Scene(), dC = new T.PerspectiveCamera(28, 1, .1, 80), SKY = '#e6dcae'; dS.environment = scene.environment; dS.fog = new T.Fog(SKY, 11, 30);
  const dStd = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .46, clearcoat: .35, clearcoatRoughness: .25, envMapIntensity: .7 }), dGold = mkGold(), dSil = new T.MeshBasicMaterial({ color: '#33407f', toneMapped: false, fog: false }), dKey = new T.DirectionalLight('#fff1dc', 1.5), dG = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ map: tt, roughness: .86, envMapIntensity: .45 }));
  dKey.position.set(-3, 6, 5); dKey.castShadow = true; dKey.shadow.mapSize.set(1024, 1024); dKey.shadow.radius = 3; dKey.shadow.normalBias = .02; dG.rotation.x = -Math.PI / 2; dG.receiveShadow = true; dS.add(new T.HemisphereLight('#fff6e6', '#8f7f55', .4), dKey, dG);
  const fig = new T.Mesh(geos.hoshimimi, dStd), crowd = new T.Group(); fig.castShadow = true; crowd.visible = false; dS.add(fig, crowd);
  const lens = (box, px) => { const s = dKey.shadow.camera; Object.assign(s, { left: -px, right: px, top: px, bottom: -px, near: .5, far: 24 }); s.updateProjectionMatrix(); R.setViewport(...box); R.setScissor(...box); R.setScissorTest(true); dC.aspect = box[2] / box[3]; dC.updateProjectionMatrix(); }, unlens = () => { R.setScissorTest(false); R.setViewport(0, 0, view.w, view.h); };
  let town = null;
  const matOf = (gold, sil) => sil ? dSil : gold ? dGold : dStd;
  function lineup(list) { if (crowd.children.length) return; const rows = [5, 5, 5, 5, 5, 5], R1 = rows.length - 1; let n = 0; rows.forEach((c, r) => { const st = new T.Mesh(new T.BoxGeometry(6.4, .82, 1.2), new T.MeshStandardMaterial({ color: '#b08a4e', roughness: .8 })); st.position.set(0, (R1 - r) * .82 - .41, -(R1 - r) * 1.1); st.receiveShadow = st.castShadow = true; if (r < R1) crowd.add(st); for (let i = 0; i < c && n < list.length; i++) { const m = new T.Mesh(geos[list[list.length - 1 - n++]], dStd); m.castShadow = true; m.userData.at = [(i - (c - 1) / 2) * 1.16, (R1 - r) * .82, -(R1 - r) * 1.1 + .1]; crowd.add(m); } }); }
  // ---- 売れたときの硬貨 ----
  const coinM = new T.MeshStandardMaterial({ color: '#f2b632', metalness: 1, roughness: .26, envMapIntensity: 1.1 }), coin = inst(new T.CylinderGeometry(.055, .055, .016, 20).rotateX(Math.PI / 2), coinM, 160, false), coins = []; coin.count = 0;
  // ---- つうしんケーブル ----
  const cord = inst(new T.TubeGeometry(new T.CatmullRomCurve3([[-.09, 0, 0], [-.05, 0, .022], [.05, 0, .022], [.09, 0, 0]].map(p => new T.Vector3(...p))), 8, .016, 7), new T.MeshStandardMaterial({ color: '#23232a', roughness: .55 }), 180, false); cord.count = 0;

  const TOPS = [ring, balls, led, ledRim], BOTS = [btn, well, tape], FULL = [body, back, seam, frame, face], ALLP = [...TOPS, ...BOTS, ...FULL]; let dirty = true, shT = 1;
  const pose3 = new T.Object3D(), Q = new T.Quaternion(), E = new T.Euler();

  // カメラ
  const view = { bw: 10, bh: 10, cx: 0, cy: 0, x: 0, y: 0, d: 20, tx: 0, ty: 0, td: 20, w: 1, h: 1, top: 0, bot: 0, amb: 1 }, tanF = Math.tan(cam.fov * Math.PI / 360);
  const ppu = d => view.h / 2 / (tanF * d);
  const api = {
    R, view, base, ppu, dots, ics,
    distFor(px) { return view.h / 2 / (tanF * px); },
    overview() { const aw = view.w, ah = view.h - view.top - view.bot; return api.distFor(Math.min(aw / (view.bw + .14), ah / (view.bh * PY + .28))); },
    // 図鑑の写真を1枚とる。画面のすみに小さく描いて、すぐ写しとる
    shot(k, gold, sil, px) { const s = px / R.getPixelRatio(), c = document.createElement('canvas'); c.width = c.height = px; fig.visible = true; crowd.visible = dG.visible = false; dS.fog = null; dS.background = new T.Color(sil ? '#dfe4ff' : gold ? '#fff0b0' : '#ffffff'); fig.geometry = geos[k]; fig.material = matOf(gold, sil); fig.position.set(0, 0, 0); fig.rotation.set(0, .32, 0); fig.scale.setScalar(1); lens([0, 0, s, s], 1.6); dC.position.set(0, 1.0, 3.35); dC.lookAt(0, .49, 0); R.render(dS, dC); c.getContext('2d').drawImage(R.domElement, 0, R.domElement.height - px, px, px, 0, 0, px, px); unlens(); return c; },
    // 個別ページの1コマ。o:{ k, gold, sil, yaw, pitch, h, sq, bot, all(全員の一覧), t }
    dex(o) { const w = view.w, h = view.h - o.bot, as = w / h, tn = Math.tan(14 * Math.PI / 180); dG.visible = true; dS.fog = dS.fog || new T.Fog(SKY, 11, 30); dS.background = new T.Color(SKY); fig.visible = !o.all; crowd.visible = !!o.all; let d, cy;
      if (o.all) { lineup(o.all); crowd.children.forEach((m, i) => { if (!m.userData.at) return; const [x, y, z] = m.userData.at, j = Math.max(0, Math.sin(o.t * 5 + i * 1.3)) * .16; m.position.set(x, y + j, z); m.rotation.y = Math.sin(o.t * 1.4 + i) * .3; }); d = Math.max(6.1 / (2 * tn * as), 7 / (2 * tn)); cy = 2.5; dS.fog.near = d + 8; dS.fog.far = d + 30; }
      else { fig.geometry = geos[o.k]; fig.material = matOf(o.gold, o.sil); fig.position.set(0, o.h, 0); fig.rotation.set(0, o.yaw, 0); fig.scale.set(2 - o.sq, o.sq, 2 - o.sq); d = Math.max(1.62 / (2 * tn * as), 1.75 / (2 * tn)); cy = .5; dS.fog.near = 11; dS.fog.far = 30; }
      lens([0, o.bot, w, h], o.all ? 5 : 1.7); const e = o.all ? .16 : o.pitch; dC.position.set(0, cy + Math.sin(e) * d, Math.cos(e) * d); dC.lookAt(0, cy, o.all ? -2 : 0); R.shadowMap.needsUpdate = true; R.render(dS, dC); unlens(); dirty = true; },
    // エンディングの1コマ。街は、はじめて使うときに作る
    town(o) { town = town || makeTown(R, scene.environment, geos, giftG, dStd, dGold, blobT); const h = view.h - o.bot; R.setViewport(0, o.bot, view.w, h); R.setScissor(0, o.bot, view.w, h); R.setScissorTest(true); if (!town.lit) { town.lit = R.shadowMap.needsUpdate = true; } town.frame(o, view.w / h); unlens(); dirty = true; return town.count; },
    resize(w, h, dpr) { view.w = w; view.h = h; R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    pick(sx, sy) { const rc = new T.Raycaster(); rc.setFromCamera({ x: sx / view.w * 2 - 1, y: 1 - sy / view.h * 2 }, cam); const o = rc.ray.origin, d = rc.ray.direction, t = (TOP - o.z) / d.z, x = o.x + d.x * t, y = o.y + d.y * t; const cx = Math.round(x / PX + 4.5), cy = Math.round(4.5 - y / PY); if (cx < 0 || cx > 9 || cy < 0 || cy > 9) return { x, y, id: -1 }; const id = cy * 10 + cx; V.set(x, y, TOP).applyMatrix4(M.copy(base[id].matrix).invert()); return { x, y, id, lx: V.x, ly: V.y }; },
    press(id, q, down) { const m = btn.userData.loc[id * 3 + q]; m.makeScale(BTN.r, BTN.r, down ? .021 : .034).setPosition(BTN.x[q], BTN.y, TOP - .02); setPart(btn, id, I4); },
    lamp(id, c, g, k) { led.setColorAt(id, c); if (g) glow.setColorAt(id, g); dummy.position.set(0, .412, TOP + .05); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(g ? k : 0); dummy.updateMatrix(); glow.setMatrixAt(id, M.multiplyMatrices(base[id].matrix, dummy.matrix)); glow.instanceMatrix.needsUpdate = true; },
    lampDone() { led.instanceColor.needsUpdate = true; if (glow.instanceColor) glow.instanceColor.needsUpdate = true; },
    // 端末の色を決める
    look(i, seed, lucky, type) { tape.setColorAt(i, C(type === 'fast' ? '#ffc81e' : type === 'slow' ? '#79c3ff' : '#ffffff')); tape.instanceColor.needsUpdate = true; let z = seed + 11; const r = () => { z = (z * 16807 + 7) % 2147483647; return z / 2147483647; }; r(); r(); const k = r() * PAL.length | 0; let a, b; do a = r() * ACC.length | 0; while (ACC[a] === PAL[k]); do b = r() * ACC.length | 0; while (ACC[b] === PAL[k]); cBody[i] = C(lucky ? '#eab11f' : PAL[k]); const dk = cBody[i].clone().multiplyScalar(.8), ac = C(lucky ? '#fff6dc' : ACC[a]); card.setColorAt(i, C(lucky ? '#ffd277' : '#ffffff')); card.instanceColor.needsUpdate = true;
      for (const [m, c] of [[body, cBody[i]], [back, dk], [frame, ac], [half[0].body, cBody[i]], [half[1].body, cBody[i]], [half[0].back, dk], [half[1].back, dk], [half[0].frame, ac], [half[1].frame, ac]]) { m.setColorAt(i, c); m.instanceColor.needsUpdate = true; } for (let q = 0; q < 3; q++) btn.setColorAt(i * 3 + q, C(ACC[b])); btn.instanceColor.needsUpdate = true; deadA.array[i] = 0; deadA.needsUpdate = true; },
    mtx(x = 0, y = 0, z = 0, s = 1, rx = 0, ry = 0, rz = 0) { pose3.position.set(x, y, z); pose3.rotation.set(rx, ry, rz); pose3.scale.setScalar(s); pose3.updateMatrix(); return pose3.matrix.clone(); },
    device(i, A) { for (const m of ALLP) setPart(m, i, A); dirty = true; },
    pack(i, A, B) { setPart(card, i, A); setPart(blis, i, B); dirty = true; },
    broken(i, A, B) { for (const [h, X, L] of [[half[0], A, TOPS], [half[1], B, BOTS]]) { for (const k in h) setPart(h[k], i, X); if (A) for (const m of L) setPart(m, i, X); } if (A) for (const m of FULL) setPart(m, i, null); dirty = true; },
    crack(i, k, A) { crP.array[i] = k; crP.needsUpdate = true; setPart(crack, i, k > 0 ? A || I4 : null); },
    // list: { id, kind, h:はねる高さ, s:大きさ, sq:つぶれ, r:左右のゆれ }
    creatures(list) { for (const k in crit) { crit[k].count = 0; crit[k].visible = false; } let n = 0; for (const c of list) { const m = crit[c.kind + (c.gold ? '*' : '')]; m.visible = true; const b = base[c.id].position; pose3.position.set(b.x + (c.x || 0), b.y - .36 + c.h * .62, .2 + c.h * .7); pose3.rotation.set(.52, 0, 0); pose3.rotateY(c.r || 0); pose3.scale.set(.74 * c.s * (2 - c.sq), .74 * c.s * c.sq, .74 * c.s * (2 - c.sq)); pose3.updateMatrix(); m.setMatrixAt(m.count++, pose3.matrix); m.instanceMatrix.needsUpdate = true; pose3.position.set(b.x + (c.x || 0) + .05, b.y - .33, .012); pose3.rotation.set(0, 0, 0); const w = c.s * (.92 - c.h * .5); pose3.scale.set(w, w * .62, 1); pose3.updateMatrix(); blob.setMatrixAt(n++, pose3.matrix); } blob.count = n; blob.instanceMatrix.needsUpdate = true; },
    burst(i, n) { const b = base[i].position; for (let q = 0; q < n && coins.length < 160; q++) coins.push({ x: b.x, y: b.y, z: .4, vx: (Math.random() - .5) * 2.4, vy: .4 + Math.random() * 2.2, vz: 2.4 + Math.random() * 2.2, r: Math.random() * 6, w: 6 + Math.random() * 12, t: 0 }); },
    coinStep(dt) { let n = 0; for (let q = coins.length; q--;) { const c = coins[q]; c.t += dt; c.vz -= 11 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; if (c.z < -.03) { c.z = -.03; c.vz *= -.35; c.vx *= .5; c.vy *= .5; c.w *= .4; } if (c.t > 1.3) { coins.splice(q, 1); continue; } pose3.position.set(c.x, c.y, c.z); pose3.rotation.set(c.r + c.t * c.w, c.t * c.w * .7, 0); pose3.scale.setScalar(Math.min(1, (1.3 - c.t) * 4)); pose3.updateMatrix(); coin.setMatrixAt(n++, pose3.matrix); } coin.count = n; coin.instanceMatrix.needsUpdate = true; return n; },
    cords(pairs) { let n = 0; for (const [a, b] of pairs) { const p = base[a].position, q = base[b].position; pose3.position.set((p.x + q.x) / 2, (p.y + q.y) / 2, .0); pose3.rotation.set(0, 0, Math.atan2(q.y - p.y, q.x - p.x)); pose3.scale.set(b - a === 1 ? 1 : 1.25, 1, 1); pose3.updateMatrix(); cord.setMatrixAt(n++, pose3.matrix); } cord.count = n; cord.instanceMatrix.needsUpdate = true; },
    // tier:箱の種類(0で消す) price:値札 open:手に入れた場面。ふたが飛んで、ハテナが飛びだす
    gift(tier, t, price, open) { const on = !!tier; gift.visible = gSh.visible = on; tag.visible = on && !!price; if (!on) return; gBox.geometry = giftG['gift' + tier]; gLid.geometry = giftG['lid' + tier]; gQ.geometry = giftG['hatena' + tier]; const S = .9 + tier * .07, o = open ? Math.min(1, t / .7) : 0, up = open ? 1 - (1 - o) ** 3 : 0;
      gift.position.set(0, .02, .42); gift.rotation.set(.5, Math.sin(t * .8) * .4, 0); gift.scale.setScalar(S * (open ? 1 + Math.sin(Math.min(1, t / .35) * Math.PI) * .1 : 1));
      const w = Math.sin(t * 2.2); gLid.visible = o < 1; gLid.position.set(-.36 - up * .8, .74 + w * .02 + up * .9, -.16 + up * .5); gLid.rotation.set(-.1 - up * 2, 0, .62 + w * .03 + up * 3); gLid.scale.setScalar(Math.max(.001, 1 - o * o));
      gQ.position.set(.12 * (1 - up), .42 + w * .035 + up * .1 + (open ? Math.abs(Math.sin(t * 3)) * .06 : 0), .02); gQ.rotation.set(0, open ? up * Math.PI * 2 + Math.sin(t * 1.5) * .5 : Math.sin(t * 1.3) * .5, Math.sin(t * 1.7) * .1); gQ.scale.setScalar(.86 + up * .22); gSh.position.set(.12, -.34, .012); gSh.scale.set(1.7 * S, 1 * S, 1);
      if (price && price !== tagText) { tagText = price; const c = tagC.getContext('2d'); c.clearRect(0, 0, 512, 176); c.fillStyle = '#ffd31c'; c.beginPath(); c.moveTo(60, 8); c.lineTo(504, 8); c.lineTo(504, 168); c.lineTo(60, 168); c.lineTo(8, 88); c.closePath(); c.fill(); c.fillStyle = '#7b7247'; c.beginPath(); c.arc(58, 88, 13, 0, 7); c.fill(); c.fillStyle = '#e8291f'; c.font = '700 84px "DotGothic16",monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(price, 290, 94, 396); tagT.needsUpdate = true; }
      tag.position.set(.40, -.70 - S * .12, .62); tag.rotation.set(0, 0, -.07 + Math.sin(t * 1.3) * .05); },
    local(i, x, y) { V.set(x, y, TOP).applyMatrix4(base[i].matrix).project(cam); return [(V.x + 1) / 2 * view.w, (1 - V.y) / 2 * view.h]; },
    trash(n) { trash.forEach((m, i) => { const v = i * 3 < n; if (m.visible !== v) { m.visible = v; dirty = true; } }); },
    project(i) { V.copy(base[i].position); V.z = .5; V.project(cam); return [(V.x + 1) / 2 * view.w, (1 - V.y) / 2 * view.h]; },
    dead(id, k) { deadA.array[id] = k; deadA.needsUpdate = true; if (!cBody[id]) return; body.setColorAt(id, cBody[id].clone().lerp(C('#8a857a'), k * .6).multiplyScalar(1 - k * .35)); body.instanceColor.needsUpdate = true; },
    reprint() { dotT.needsUpdate = icT.needsUpdate = true; },
    render(dt, night, snap) {
      const e = snap ? 1 : 1 - Math.exp(-dt * 9); view.x += (view.tx - view.x) * e; view.y += (view.ty - view.y) * e; view.d *= Math.pow(view.td / view.d, e);
      view.amb += ((night ? 0 : 1) - view.amb) * (snap ? 1 : 1 - Math.exp(-dt * 2.2)); const a = view.amb;
      sun.intensity = .16 + a * 1.4; hemi.intensity = .16 + a * .18; sun.color.setRGB(.55 + .45 * a, .68 + .24 * a, 1 - .16 * a); for (const [m, k] of [[plastic, .62], [frame.material, .8], [btn.material, .8], [metal, .9], [floor.material, .45], [tapeM, .5], [critM, .7], [goldM, 1.25], [giftM, .8], [halfM[0], .62], [halfM[1], .62], [cardM, .5], [blisM, 1.5], [coinM, 1.1]]) m.envMapIntensity = k * (.16 + .84 * a); fm.uniforms.uAmb.value = a;
      const close = Math.max(0, Math.min(1, (ppu(view.d) - 60) / 220)), til = .05 + close * .15, oy = (view.bot - view.top) / 2 / ppu(view.d) - .06, y = view.y - oy;
      cam.position.set(view.x + close * .03 * view.d, y - til * view.d, view.d * Math.sqrt(1 - til * til)); cam.lookAt(view.x, y, 0); cam.updateMatrixWorld(); shT += dt; if (dirty && (shT > .07 || snap)) { R.shadowMap.needsUpdate = true; dirty = false; shT = 0; } R.render(scene, cam);
    },
    shadows() { dirty = true; },
  };
  api.shadows(); return api;
}
