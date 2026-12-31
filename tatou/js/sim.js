// 育成と売買のシミュレーション本体(描画なし)。状態はそのまま JSON で保存できる。
const CFG = {
  N: 100, W: 10,
  COST: 1000, START: 3000,
  WISH: [50000, 150000, 400000, 1000000], // 「欲しい物」の値段。買うたびに、もっと高い物が欲しくなる。最後のを買うとエンディング
  FIRST: { grow: .44, care: .8 },  // 最初の1匹だけ特別:約1分で産まれる。2匹目からは通常の速さ
  RARE: .05, ULTRA: .006, GOLD: .04, GOLDX: 3, // 成人するときの抽選。育て方には関係ない
  DAY: 150, NIGHT: 122, SLOW: 70, // 1日150秒。122秒から夜。初日だけ70秒長い
  GROW: 130,                      // 成人(=端末が割れる)までの秒数
  STAGE_END: { baby: 20, child: 65, teen: 130 },
  HUNGER: { baby: 14, child: 18, teen: 19 },   // 1ハート減る秒数
  HAPPY: { baby: 20, child: 26, teen: 27 },
  STARVE: { baby: 32, child: 32, teen: 32 },   // 空腹0のまま何秒で死ぬか
  SICKDEATH: 32,
  POOP: { baby: 34, child: 44, teen: 52 },
  CALL: 12,                       // おなか・ごきげんが0のまま、この秒数ごとにミス1回
  NIGHT_GRACE: 14,
  BASEW: { baby: 5, child: 10, teen: 20, adult: 30 },
  FAT: 32,
  // 端末ごとの育つ速さ。[割合, 最小倍率, 最大倍率]。1より小さいほど速く育ち、おなかも早くへる
  PACE: { fast: [.32, .66, .82], normal: [.36, .92, 1.14], slow: [.32, 1.35, 1.7] },
  LINK: [4000, 12000, 30000],     // つうしんケーブル Lv1〜3 の値段
};
// 進化表。上から順に見て、最初に条件を満たしたものへ進む。
// miss = その期間のお世話ミス / play = ヤング期に遊んだ回数 / weight = 体重
// ヤング3種は、それぞれ専用の進化先を持つ。同じ子が2か所に出ることはない
const EVO = {
  egg: [{ to: 'sizumo' }],
  sizumo: [{ to: 'tofumo' }],
  tofumo: [{ to: 'tsunomo', miss: 0 }, { to: 'hanemo', miss: 1 }, { to: 'guzumo' }],
  tsunomo: [{ to: 'mochikui', weight: CFG.FAT }, { to: 'hoshimimi', miss: 0, play: 2 }, { to: 'nekoze', miss: 0 }, { to: 'kaburan' }],
  hanemo: [{ to: 'fukusuzume', weight: CFG.FAT }, { to: 'petapen', miss: 0, play: 2 }, { to: 'kuragen', miss: 0 }, { to: 'ashidake' }],
  guzumo: [{ to: 'fugureru', weight: CFG.FAT }, { to: 'tanmatsu', miss: 0, play: 4 }, { to: 'saboteru', miss: 0 }, { to: 'hedoron' }],
};
// 同じ条件でも、2匹のうちどちらが出るかは半々
const PAIR = { hoshimimi: 'tsukinowa', nekoze: 'osuwari', kaburan: 'nasubin', mochikui: 'butaman', petapen: 'nebukuro', kuragen: 'takoashi', ashidake: 'katakori', fukusuzume: 'omuran', tanmatsu: 'tansan', saboteru: 'moppun', hedoron: 'hokorin', fugureru: 'karameru' };
const RARES = ['darumaru', 'kasabake', 'yukidama', 'zenmai', 'chouchin'], ULTRAS = ['koryu'];
const PRICE = { hoshimimi: 6000, nekoze: 4000, kaburan: 2800, mochikui: 2000, petapen: 4000, kuragen: 2400, ashidake: 1500, fukusuzume: 2000, tanmatsu: 8000, saboteru: 1500, hedoron: 500, fugureru: 2000, darumaru: 12000, kasabake: 12000, yukidama: 12000, zenmai: 12000, chouchin: 12000, koryu: 50000 };
for (const k in PAIR) PRICE[PAIR[k]] = PRICE[k];
const slotOf = k => Object.keys(PAIR).find(s => PAIR[s] === k) || k, isRare = k => RARES.includes(k) || ULTRAS.includes(k);
const priceOf = p => PRICE[p.kind] * (p.gold ? CFG.GOLDX : 1), wishPrice = n => CFG.WISH[n] ?? Infinity; // もう欲しい物がなければ Infinity
function draw(g, p, slot) { // 進化先の枠 → 実際に出る子
  const r = rnd(g), one = a => a[Math.min(a.length - 1, rnd(g) * a.length | 0)];
  if (p.rare) return p.rare; // 前の版で、レアと決まっていた子
  if (p.lucky) return one(r < .1 ? ULTRAS : RARES);
  if (r < CFG.ULTRA) return one(ULTRAS); if (r < CFG.ULTRA + CFG.RARE) return one(RARES);
  p.gold = rnd(g) < CFG.GOLD; return rnd(g) < .5 ? slot : PAIR[slot];
}
const NEXT_STAGE = { egg: 'baby', baby: 'child', child: 'teen', teen: 'adult' };
// 置き場所は中央から外へ、2×2 → 4×4 → … → 10×10 と広がる
// 列や行を1本ずつ埋めていくので、歯抜けにならない
const ORDER10 = (() => { const o = [], put = (x, y) => o.push(y * 10 + x); let x0 = 4, x1 = 5, y0 = 4, y1 = 5; put(4, 4); put(5, 4); put(4, 5); put(5, 5);
  while (x0 > 0) { y1++; for (let x = x0; x <= x1; x++) put(x, y1); x1++; for (let y = y0; y <= y1; y++) put(x1, y); y0--; for (let x = x0; x <= x1; x++) put(x, y0); x0--; for (let y = y0; y <= y1; y++) put(x0, y); } return o; })();
const RANK = []; ORDER10.forEach((s, i) => RANK[s] = i);

function evoPick(p) {
  for (const r of EVO[p.kind] || []) {
    if (r.miss !== undefined && p.miss > r.miss) continue;
    if (r.play !== undefined && p.play < r.play) continue;
    if (r.weight !== undefined && p.weight < r.weight) continue;
    return r.to;
  }
  return null;
}
function rnd(g) { g.seed = (g.seed + 0x6D2B79F5) | 0; let t = Math.imul(g.seed ^ g.seed >>> 15, 1 | g.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }

function newPet(g, id, type, first) {
  let q = rnd(g); if (!type) for (type in CFG.PACE) if ((q -= CFG.PACE[type][0]) < 0) break; const [, a, b] = CFG.PACE[type];
  return {
    type, first: !!first, pace: first ? CFG.FIRST.grow : a + rnd(g) * (b - a), owl: rnd(g), // owl:寝起きの時刻のずれ
    id, look: rnd(g) * 1e6 | 0, kind: 'egg', stage: 'pack', hatchAt: 0, age: 0, f: .88 + rnd(g) * .28,
    hunger: 1, happy: 2, hT: 0, pT: 0, nh: 0, ns: 0, // 生まれたては、はらぺこ
    weight: 5, play: 0, miss: 0, missAll: 0,
    poop: 0, poopT: rnd(g) * 10, dirtyT: 0, sick: false, sickT: 0, dose: 0,
    light: true, asleep: false, nightT: 0, nightMissed: false,
    call: null, emptyT: 0, dead: null, free: 0, lucky: false, gold: false, path: ['egg'],
  };
}
function newGame(seed) {
  const g = { v: 2, seed: seed | 0, t: 0, money: CFG.START, pets: Array(CFG.N).fill(null), bought: 0, link: 0, earned: 0, goal: 0, gift: 0, sold: {}, golds: 0, goldOf: {}, died: { hunger: 0, sick: 0 }, peak: 1, over: false, tips: {},  };
  g.pets[ORDER10[0]] = newPet(g, ORDER10[0], 'normal', true); return g; // 最初の1パックはもう手元にある
}
const clock = t => t - CFG.SLOW;   // 最初の4台が育つまでは夜が来ない
const tempo = p => p.first ? CFG.FIRST.care : p.pace; // おなかなどのへる速さ
const isNight = t => clock(t) >= 0 && clock(t) % CFG.DAY >= CFG.NIGHT;
const dayOf = t => 1 + Math.max(0, Math.floor(clock(t) / CFG.DAY));
const alive = g => g.pets.filter(p => p && !p.dead);

function buy(g) { if (g.money < CFG.COST) return -1; const id = ORDER10.find(i => !g.pets[i]); if (id === undefined) return -1; g.money -= CFG.COST; g.bought++; g.pets[id] = newPet(g, id); g.peak = Math.max(g.peak, alive(g).length); return id; }
// タマゴはタップするとあたたまって、早くかえる
function warm(g, id) { const p = g.pets[id]; if (!p || p.stage !== 'egg') return false; p.hatchAt -= .8; return true; }
function openPack(g, id) { const p = g.pets[id]; if (!p || p.stage !== 'pack') return false; p.stage = 'egg'; p.hatchAt = g.t + 2.5 + rnd(g); return true; }
function sell(g, id) { const p = g.pets[id]; if (!p || p.stage !== 'adult') return 0; const y = priceOf(p); g.money += y; g.earned += y; if (p.gold) { g.golds++; g.goldOf[p.kind] = (g.goldOf[p.kind] || 0) + 1; } g.sold[p.kind] = (g.sold[p.kind] || 0) + 1; g.pets[id] = null; return y; }
function tidy(g, id) { const p = g.pets[id]; if (!p || !p.dead) return false; g.pets[id] = null; return true; }

function kill(g, p, cause, ev) { p.dead = cause; p.call = null; p.sick = false; p.asleep = false; p.light = true; p.poop = 0; g.died[cause]++; ev.push({ type: 'death', id: p.id, cause, kind: p.kind }); }
function addMiss(p, ev, why) { p.miss++; p.missAll++; ev.push({ type: 'miss', id: p.id, why }); }
function setCall(p, why, ev) { if (p.call === why) return; p.call = why; if (why) ev.push({ type: 'call', id: p.id, why }); }

function step(g, dt) {
  const ev = []; if (g.over) return ev;
  g.t += dt; const night = isNight(g.t);
  for (const p of g.pets) {
    if (!p || p.dead || p.stage === 'pack') continue;
    if (p.stage === 'adult') { p.free += dt; continue; }
    if (p.stage === 'egg') { if (g.t >= p.hatchAt) evolve(g, p, ev); continue; }
    p.age += dt;
    // 就寝・起床(1台ずつ時刻がずれる)
    const h = clock(g.t) % CFG.DAY; if (night && !p.asleep && h - CFG.NIGHT > p.owl * 11) { p.asleep = true; p.nightT = 0; p.nightMissed = false; if (p.call) setCall(p, null, ev); }
    if (!night && p.asleep && h > (1 - p.owl) * 8) { p.asleep = false; p.light = true; if (p.call === 'light') setCall(p, null, ev); ev.push({ type: 'wake', id: p.id }); }
    // 進化(夜中でもする)
    if (p.age >= CFG.STAGE_END[p.stage] * p.pace) { evolve(g, p, ev); continue; }

    if (p.asleep) {
      if (p.light) { p.nightT += dt; if (!p.nightMissed) { setCall(p, 'light', ev); if (p.nightT > CFG.NIGHT_GRACE) { p.nightMissed = true; addMiss(p, ev, 'light'); setCall(p, null, ev); } } }
      else if (p.call === 'light') setCall(p, null, ev);
    } else {
      p.hT += dt; if (p.hT >= CFG.HUNGER[p.stage] * p.f * tempo(p)) { p.hT = 0; if (p.hunger > 0) p.hunger--; }
      p.pT += dt; if (p.pT >= CFG.HAPPY[p.stage] * p.f * tempo(p)) { p.pT = 0; if (p.happy > 0) p.happy--; }
      p.poopT += dt; if (p.poopT >= CFG.POOP[p.stage] * (2 - p.f) * tempo(p)) { p.poopT = 0; if (p.poop < 3) { p.poop++; ev.push({ type: 'poop', id: p.id }); } }
      if (p.hunger === 0) { p.emptyT += dt; if (p.emptyT >= CFG.STARVE[p.stage] * p.f * (p.first ? 1.6 : 1)) { kill(g, p, 'hunger', ev); continue; } }
      else p.emptyT = Math.max(0, p.emptyT - dt * 2);
      // よびだしランプ:0のあいだ、ずっとつく。おなかとごきげんは別々に数える
      for (const [v, k, why] of [[p.hunger, 'nh', 'hungry'], [p.happy, 'ns', 'sad']]) { if (v > 0) { p[k] = 0; continue; } p[k] += dt; if (p[k] >= CFG.CALL) { p[k] = 0; addMiss(p, ev, why); ev.push({ type: 'call', id: p.id, why }); } }
      setCall(p, p.hunger === 0 ? 'hungry' : p.happy === 0 ? 'sad' : null, ev);
    }
    // 不潔・病気・伝染
    if (p.poop >= 2) p.dirtyT += dt; else p.dirtyT = 0;
    if (p.sick) {
      p.sickT += dt; if (p.sickT >= CFG.SICKDEATH * p.f) { kill(g, p, 'sick', ev); continue; }
    } else {
      let risk = p.dirtyT > 8 ? .032 * (p.poop - 1) : 0;
      const x = p.id % CFG.W, y = p.id / CFG.W | 0, s = i => g.pets[i] && g.pets[i].sick ? .024 : 0;
      if (x > 0) risk += s(p.id - 1); if (x < 9) risk += s(p.id + 1); if (y > 0) risk += s(p.id - 10); if (y < 9) risk += s(p.id + 10);
      if (risk && p.age > 15 && rnd(g) < risk * dt) { p.sick = true; p.sickT = 0; p.dose = rnd(g) < .3 ? 2 : 1; ev.push({ type: 'sick', id: p.id }); }
    }
  }
  if (g.gift) { const id = ORDER10.find(i => !g.pets[i]); if (id !== undefined) { g.gift--; g.pets[id] = newPet(g, id); g.pets[id].lucky = true; g.peak = Math.max(g.peak, alive(g).length); ev.push({ type: 'gift', id }); } }
  if (g.money < CFG.COST && !g.gift && !g.pets.some(p => p && !p.dead)) { g.over = true; ev.push({ type: 'over' }); }
  return ev;
}
function evolve(g, p, ev) {
  let to = evoPick(p); if (!to) return; const from = p.kind; if (p.stage === 'teen') to = draw(g, p, to);
  p.kind = to; p.stage = NEXT_STAGE[p.stage]; p.path.push(to);
  // ベビー期のミスはこども期へ持ちこし。それ以外の節目で数え直す
  if (p.stage !== 'child') { p.miss = 0; p.play = 0; }
  p.weight = Math.max(p.weight, CFG.BASEW[p.stage]);
  if (from !== 'egg') p.happy = Math.max(p.happy, 1);
  if (p.stage === 'adult') { p.call = null; p.asleep = false; p.light = true; p.sick = false; p.poop = 0; p.free = 0; }
  ev.push({ type: p.stage === 'adult' ? 'free' : 'evolve', id: p.id, from, to, gold: p.gold });
}
// 前の版の記録を、いまの形にそろえる
function migrate(g) {
  const teen = p => ['tsunomo', 'hanemo', 'guzumo'][p.grp || 0];
  for (const p of g.pets) if (p) {
    p.play = p.play || 0; p.type = p.type || 'normal'; p.pace = p.pace || 1; p.owl = p.owl ?? Math.random(); p.first = !!p.first; p.nh = p.nh || 0; p.ns = p.ns || 0; p.poop = Math.min(3, p.poop); if (p.call === 'naughty') p.call = null;
    p.path = p.path.map(k => k.endsWith('_y') ? teen(p) : k); if (p.kind.endsWith('_y')) p.kind = teen(p);
  }
  g.tips = g.tips || {}; if (g.goal === undefined) g.goal = g.clearT ? 1 : 0; g.gift = g.gift || 0; g.golds = g.golds || 0; g.goldOf = g.goldOf || {}; return g;
}
// お世話。戻り値: ok / refuse(いやいや) / none(意味なし)
function care(g, p, what, val) {
  if (!p || p.dead || ['pack', 'egg', 'adult'].includes(p.stage)) return 'none';
  if (what === 'light') { p.light = val; return 'ok'; }
  if (what === 'clean') { if (!p.poop) return 'none'; p.poop = 0; p.dirtyT = 0; return 'ok'; }
  if (what === 'med') { if (!p.sick) return 'refuse'; if (--p.dose <= 0) { p.sick = false; p.sickT = 0; } return 'ok'; }
  if (p.asleep) return 'none';
  if (p.sick) return 'refuse';
  if (what === 'meal') { // ごはん1回:おなか+2、ごきげん+1。満腹でも食べるが、太る
    if (p.hunger >= 4) { p.weight += 3; return 'over'; }
    if (p.hunger === 0) p.hT = 0; p.hunger = Math.min(4, p.hunger + 2); p.happy = Math.min(4, p.happy + 1); p.weight++; return 'ok';
  }
  if (what === 'play') { p.play++; p.happy = Math.min(4, p.happy + val); p.weight = Math.max(CFG.BASEW[p.stage], p.weight - 1); return val ? 'ok' : 'refuse'; }
  return 'none';
}
// つうしんケーブル:Lv1=左右 / Lv2=まわり8台 / Lv3=まわり24台。必要としている相手にだけ届く
function linked(g, id) { const L = g.link, x = id % 10, y = id / 10 | 0, o = []; if (!L) return o; const rx = L === 3 ? 2 : 1, ry = L === 1 ? 0 : L === 2 ? 1 : 2; for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const X = x + i, Y = y + j; if ((i || j) && X >= 0 && X < 10 && Y >= 0 && Y < 10) o.push(Y * 10 + X); } return o; }
function careAll(g, id, what, val) {
  const r = care(g, g.pets[id], what, val), hit = [];
  for (const i of linked(g, id)) { const p = g.pets[i]; if (!p || p.dead) continue;
    if (what === 'light' && !(p.asleep && p.light !== val) || what === 'med' && !p.sick || what === 'clean' && !p.poop || what === 'play' && !val || what === 'meal' && p.hunger >= 4) continue;
    if (care(g, p, what, val) === 'ok') hit.push(i); }
  return { r, hit };
}
// 欲しい物を買う。おまけで、かならずレアが出るパックが1つ届く
function buyWish(g) { const c = wishPrice(g.goal); if (g.money < c) return false; g.money -= c; g.goal++; g.gift++; return true; }
function upgrade(g) { const c = CFG.LINK[g.link]; if (!c || g.money < c) return false; g.money -= c; g.link++; return true; }
if (typeof module !== 'undefined') module.exports = { CFG, EVO, PRICE, ORDER10, RANK, evoPick, migrate, PAIR, RARES, ULTRAS, slotOf, isRare, priceOf, wishPrice, buyWish, newGame, step, care, careAll, linked, upgrade, buy, openPack, warm, sell, tidy, alive, isNight, dayOf };
