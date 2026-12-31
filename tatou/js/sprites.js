// ドット絵ぜんぶ。X=点灯 .=消灯。すべてこのゲームのための描きおろし。
const SPR = {};
const CHARS = {
  egg: { name: 'タマゴ', stage: 'egg', rank: '', eyes: null, art: `
....XXXX....
..XX....XX..
.X........X.
.X........X.
X..........X
X.X..XX..X.X
XX.XX..XX.XX
X..........X
X..X....X..X
X..........X
X..........X
.X........X.
..XX....XX..
....XXXX....` },
  sizumo: { name: 'シズモ', stage: 'baby', rank: '', eyes: [2, 5, 4], mouth: [3, 6], small: 1, note: 'しずくの赤ちゃん。すぐ鳴く', art: `
....X...
...XX...
..X..X..
.X....X.
X......X
X......X
X......X
.XXXXXX.` },
  tofumo: { name: 'トフモ', stage: 'child', rank: '', eyes: [3, 8, 5], mouth: [5, 7], note: 'しょうがをのせた冷ややっこ', art: `
....XXX.....
...XXXXX....
.XXXXXXXXXX.
X..........X
X..........X
X..........X
X..........X
X..........X
X..........X
.XXXXXXXXXX.
...X....X...
..XX....XX..` },
  tsunomo: { name: 'ツノモ', stage: 'teen', rank: '', eyes: [4, 8, 7], mouth: [6, 9], note: 'そだちのいい、とんがり', art: `
......X......
.....XXX.....
.....XXX.....
....XX.XX....
...X.....X...
..X.......X..
..X.......X..
.X.........X.
.X.........X.
X...........X
X...........X
.XXXXXXXXXXX.
...X.....X...
..XX.....XX..` },
  hanemo: { name: 'ハネモ', stage: 'teen', rank: '', eyes: [4, 8, 5], mouth: [6, 7], note: 'とべないけど はばたく', art: `
.....X.X.....
......X......
....XXXXX....
...X.....X...
..X.......X..
..X.......X..
X.X.......X.X
XXX.......XXX
XXX.......XXX
.X.X.....X.X.
....XXXXX....
.....X.X.....
....XX.XX....` },
  guzumo: { name: 'グズモ', stage: 'teen', rank: '', eyes: [3, 6, 5], mouth: [4, 7], note: '前髪が長い。ぐずる', art: `
...XXXX......
..XXXXXX.....
.XXXXXXXX....
.XXXX..XX....
.XX.....X....
.X......X....
.X......X....
.X......X....
..X.....XX...
..X.......XX.
.X..........X
X...........X
.XXXXXXXXXXX.` },
  hoshimimi: { name: 'ホシミミ', stage: 'adult', rank: 'S', eyes: [5, 10, 8], mouth: [7, 10], note: '耳の先に星。最優等生', art: `
..X..........X..
.XXX........XXX.
XXXXX......XXXXX
.XXX........XXX.
.X.X........X.X.
...XXXXXXXXXX...
..X..........X..
..X..........X..
..X..........X..
..X..........X..
..X..........X..
..X..........X..
...XXXXXXXXXX...
.....X....X.....
....XX....XX....` },
  kaburan: { name: 'カブラン', stage: 'adult', rank: 'B', eyes: [5, 10, 8], mouth: [7, 10], note: '葉っぱで光合成するカブ', art: `
..XX..XX..XX....
.XX.X.XX.X.XX...
..XX.XXXX.XX....
...XX.XX.XX.....
.....XXXXXX.....
...XX......XX...
..X..........X..
.X............X.
.X............X.
.X............X.
.X............X.
..X..........X..
...XX......XX...
.....XXXXXX.....
.......XX.......
........X.......` },
  nekoze: { name: 'ネコゼ', stage: 'adult', rank: 'A', eyes: [2, 6, 4], mouth: [4, 6], note: 'ねこ背のねこ。のんき', art: `
X.....X.........
XX...XX.........
X.XXX.XXXXXX....
X.......X...XX..
X.......X.....X.
X.......X.....X.
X.......X......X
.X.....X.......X
..XXXXX........X
...X...........X
...X...........X
...X..X.....X..X
...X..X.....X.X.
...X..XXXXXXX.X.
...XXXX.....XXX.` },
  kuragen: { name: 'クラゲン', stage: 'adult', rank: 'B', eyes: [5, 10, 4], mouth: [7, 6], note: 'ただよう。悩みはない', art: `
.....XXXXXX.....
...XX......XX...
..X.XX.......X..
.X.X..........X.
.X............X.
X..............X
X..............X
X..............X
XXXXXXXXXXXXXXXX
.X..X..XX..X..X.
..X..X.X.X.X.X..
..X..X.X.X.X.X..
.X..X.X.X.X...X.
.X..X.X.X.X...X.
..X...X.....X...` },
  ashidake: { name: 'アシダケ', stage: 'adult', rank: 'C', eyes: [6, 9, 7], mouth: [7, 8], small: 1, note: '足だけは自慢のきのこ', art: `
.....XXXXXX.....
...XX..XX..XX...
..X....XX....X..
.X.XX......XX.X.
.X.XX......XX.X.
.XXXXXXXXXXXXXX.
....X......X....
....X......X....
....X......X....
....XXXXXXXX....
.....X....X.....
.....X....X.....
.....X....X.....
.....X....X.....
...XXX....XXX...
...XXX....XXX...` },
  hedoron: { name: 'ヘドロン', stage: 'adult', rank: 'D', eyes: [5, 9, 8], mouth: [7, 10], note: '放置のはての、どろどろ', art: `
...X............
..X.X......XX...
...X......X..X..
......XX...XX...
....XX..XX......
...X......X.....
..X........X....
..X........X.XX.
.X..........X..X
.X.............X
X..............X
X..............X
XX...XX...XX..XX
X.X.X..X.X..X.X.
...X....X....X..` },
  mochikui: { name: 'モチクイ', stage: 'adult', rank: 'C', eyes: [4, 11, 8], mouth: [7, 10], note: 'ごはんの食べすぎ。みかん付き', art: `
.......X.XX.....
.......XX.......
.....XXXXXX.....
....X......X....
....X......X....
..XXXXXXXXXXXX..
.X............X.
X..............X
X..............X
X..............X
X..............X
X..............X
.X............X.
..XXXXXXXXXXXX..` },
  tanmatsu: { name: 'タンマツ', stage: 'adult', rank: '★', eyes: [6, 9, 6], mouth: [7, 8], small: 1, note: '101台目。更生のきわみ', art: `
......XXXX......
......X..X......
...XXXXXXXXXX...
..X..........X..
..X.XXXXXXXX.X..
..X.X......X.X..
X.X.X......X.X.X
XXX.X......X.XXX
..X.X......X.X..
..X.XXXXXXXX.X..
..X..........X..
..X.XX.XX.XX.X..
...XXXXXXXXXX...
....X......X....
...XX......XX...` },
  tsukinowa: { name: 'ツキノワ', stage: 'adult', rank: 'x', eyes: [5, 10, 3], mouth: [7, 5], note: '胸に三日月。夜ふかし', art: `
.XX..........XX.
X..XXXXXXXXXX..X
X.X..........X.X
.X............X.
.X............X.
.X............X.
..X..........X..
..XXXXXXXXXXXX..
.X............X.
X....X....X....X
X....XX..XX....X
.X....XXXX....X.
..X..........X..
..XXXXXXXXXXXX..
..XX........XX..` },
  osuwari: { name: 'オスワリ', stage: 'adult', rank: 'x', eyes: [3, 7, 3], mouth: [5, 5], note: 'ずっと待っている犬', art: `
..XXXXXXX.......
.X.......X......
XX.......XX.....
XX.......XX.....
XX.......XX.....
XX.......XX.....
..XXXXXXX.......
...X.....X......
..X.......X...X.
..X........X.X.X
.X..........X..X
.X..X...X....XX.
.X..X...X....X..
.X..X...X....X..
.XXXXXXXXXXXXX..` },
  nasubin: { name: 'ナスビン', stage: 'adult', rank: 'x', eyes: [5, 10, 8], mouth: [7, 10], note: 'つやが自慢', art: `
........XX......
.......XX.......
....XXXXXXXX....
...XXXXXXXXXX...
...XX.XXXX.XX...
...X...XX...X...
..X..........X..
..X..........X..
.X............X.
.X............X.
.X............X.
.X............X.
..X..........X..
...XXXXXXXXXX...
....XX....XX....` },
  takoashi: { name: 'タコアシ', stage: 'adult', rank: 'x', eyes: [4, 11, 5], mouth: [7, 7], note: '足の先がぜんぶプラグ', art: `
....XXXXXXXX....
...X........X...
..X...X..X...X..
..X...X..X...X..
..X..........X..
..X..........X..
..X..........X..
...X........X...
..XXXXXXXXXXXX..
.X...X....X...X.
.X...X....X...X.
XXX.XXX..XXX.XXX
XXX.XXX..XXX.XXX
X.X.X.X..X.X.X.X` },
  katakori: { name: 'カタコリ', stage: 'adult', rank: 'x', eyes: [1, 4, 5], mouth: [2, 7], small: 1, note: '殻が重くて肩がこる', art: `
.X..X...........
.X..X...XXXXX...
..XX...X.....X..
.X..X.X..XXX..X.
X....XX.X...X.X.
X....XX.X.X.X.X.
X....XX.X.XX..X.
X....XX..X....X.
X.....X...XXXX..
X......XXXXXXX..
.X.............X
..XXXXXXXXXXXXXX` },
  hokorin: { name: 'ホコリン', stage: 'adult', rank: 'x', eyes: [4, 9, 7], mouth: [6, 9], note: '部屋のすみから来た', art: `
...XX....XX.....
...X.X..X.X.....
...X.X..X.X.....
..X.XX..XX.X....
.X.X......X.X...
X.X........X.X..
.X..........X...
X............X..
.X..........X...
X............X..
.X..........X...
X.X........X.X..
.X.X.X..X.X.X...
...X..XX..X.....` },
  butaman: { name: 'ブタマン', stage: 'adult', rank: 'x', eyes: [4, 11, 6], mouth: [7, 9], small: 1, note: '蒸したて。ひだが細かい', art: `
.......XX.......
.....XX..XX.....
.XX.X.X..X.X.XX.
.X.X..X..X..X.X.
.XX...X..X...XX.
.X............X.
X..............X
X..............X
X.....XXXX.....X
X....X....X....X
X.....XXXX.....X
X..............X
.X............X.
..XXXXXXXXXXXX..` },
  tansan: { name: 'タンサン', stage: 'adult', rank: 'x', eyes: [5, 10, 8], mouth: [7, 10], note: 'しゅわっとする単3電池', art: `
......XXXX......
...XXXXXXXXXX...
...X........X...
...X...XX...X...
...X..XXXX..X...
...X...XX...X...
...XXXXXXXXXX...
...X........X...
...X........X...
XX.X........X.XX
.XXX........XXX.
...X........X...
...XXXXXXXXXX...
.....X....X.....
....XX....XX....` },
  petapen: { name: 'ペタペン', stage: 'adult', rank: 'x', eyes: [5, 10, 5], mouth: [7, 7], note: '歩くほうが好きらしい', art: `
.....XXXXXX.....
...XXXXXXXXXX...
..XXXXXXXXXXXX..
..XX..XXXX..XX..
..X....XX....X..
..X..........X..
..X..........X..
..X..........X..
.XX..........XX.
X.XX........XX.X
X..X.XX..XX.X..X
X..X.XXXXXX.X..X
XX.X.XX..XX.X.XX
.X.X........X.X.
...XX......XX...
....XXX..XXX....` },
  nebukuro: { name: 'ネブクロ', stage: 'adult', rank: 'x', eyes: [5, 10, 6], mouth: [7, 8], small: 1, note: '寝袋から出ないフクロウ', art: `
..X..........X..
..XX........XX..
..X.XXXXXXXX.X..
..X..........X..
.X..XXX..XXX..X.
.X.X...XX...X.X.
.X.X...XX...X.X.
.X..XXX..XXX..X.
.X.....XX.....X.
XXXXXXXXXXXXXXXX
X..............X
XXXXXXXXXXXXXXXX
.X.....XX.....X.
.XXXXXXXXXXXXXX.
..X....XX....X..
...XXXXXXXXXX...` },
  fukusuzume: { name: 'フクスズメ', stage: 'adult', rank: 'x', eyes: [5, 10, 5], mouth: [7, 7], note: '寒いからふくらむ', art: `
.....XXXXXX.....
...XXXXXXXXXX...
..XXXXXXXXXXXX..
.XX..........XX.
.X............X.
X..............X
X..............X
X.XX........XX.X
X.XX........XX.X
XX............XX
X.X..........X.X
X.X..........X.X
.XX..........XX.
..XX........XX..
....XXXXXXXX....
....XX....XX....` },
  omuran: { name: 'オムラン', stage: 'adult', rank: 'x', eyes: [5, 10, 7], mouth: [7, 9], note: 'ケチャップで気分を書く', art: `
.........XXXXX..
.........X.X.X..
.........XXXXX..
.....XXXXX......
...XX.X..XXXX...
..X.XX.XX..X.X..
.X............X.
X..............X
X..............X
X..............X
X..............X
XX............XX
.XXXXXXXXXXXXXX.
X..............X
.XXXXXXXXXXXXXX.` },
  saboteru: { name: 'サボテル', stage: 'adult', rank: 'x', eyes: [5, 9, 8], mouth: [7, 11], note: 'なにもしなくても育つ', art: `
......X.X.......
.....XXXXX......
......XXX.......
....XXXXXXX.....
...X.......X....
...X.......X.XX.
...X.......XX..X
.XXX.......X...X
X..X.......X..X.
X..X.......XXX..
X..X.......X....
.XXX.......X....
...X.......X....
..XXXXXXXXXXX...
...X.......X....
....XXXXXXX.....` },
  moppun: { name: 'モップン', stage: 'adult', rank: 'x', eyes: [6, 9, 9], mouth: [7, 11], small: 1, note: '床はきれいになる', art: `
.......XX.......
.......XX.......
.......XX.......
.....XXXXXX.....
...XX.X..X.XX...
..X.X.X..X.X.X..
.X.X..X..X..X.X.
.X.X.X....X.X.X.
X.X.X......X.X.X
X.X.X......X.X.X
X.X.X......X.X.X
X.X.X......X.X.X
X.X.X......X.X.X
X.X.XXXXXXXX.X.X
X.X.X.X..X.X.X.X
X.XX.X....X.XX.X` },
  fugureru: { name: 'フグレル', stage: 'adult', rank: 'x', eyes: [5, 10, 5], mouth: [7, 8], note: 'おこっても食べてもふくらむ', art: `
..X....X....X...
...X.XXXXXX.X...
.X.XX......XX.X.
..X..........X..
.X............X.
XX............XX
.X............X.
XX............XX
.X............X.
XX............XX
.XX..XX..XX..XX.
..X..........X..
.X.XX......XX.X.
...X.XXXXXX.X...
..X....X....X...` },
  karameru: { name: 'カラメル', stage: 'adult', rank: 'x', eyes: [5, 10, 8], mouth: [7, 10], note: 'いつもゆれている', art: `
.......X........
......XX........
......XXX.......
.....XXXX.......
...XXXXXXXXXX...
...XXXXXXXXXX...
...XX.XX.XXXX...
...X...X..XX.X..
..X..........X..
..X..........X..
..X..........X..
.X............X.
.X............X.
.X............X.
XXXXXXXXXXXXXXXX
.XXXXXXXXXXXXXX.` },
  darumaru: { name: 'ダルマル', stage: 'adult', rank: 'x', eyes: [5, 10, 5], mouth: [7, 7], note: 'ころんでも起きる', art: `
....XXXXXXXX....
..XX........XX..
.X...XXXXXX...X.
.X.XX......XX.X.
X.X..........X.X
X.X..........X.X
X.X..........X.X
X.X..........X.X
X..X........X..X
X...XXXXXXXX...X
.X............X.
.X..X.X..X.X..X.
..X..X.XX.X..X..
...XXXXXXXXXX...` },
  kasabake: { name: 'カサバケ', stage: 'adult', rank: 'x', eyes: [7, 8, 6], mouth: [7, 8], note: '雨の日にだけ機嫌がいい', art: `
.......XX.......
......X..X......
.....X....X.....
.....X....X.....
....X......X....
....X......X....
...X........X...
...X........X...
..X..........X..
..X..........X..
.XXXXXXXXXXXXXX.
......X..X......
......X..X......
......X..X......
....XXXXXXXX....
....X.X..X.X....` },
  yukidama: { name: 'ユキダマ', stage: 'adult', rank: 'x', eyes: [5, 10, 5], mouth: [7, 7], note: 'とける前に売りたい', art: `
.....XXXXXX.....
.....XXXXXX.....
.....XXXXXX.....
...XXXXXXXXXX...
...X........X...
...X........X...
...X........X...
...X........X...
...XXXXXXXXXX...
..XXXXXXXXXXXX..
.X....XX......X.
X..............X
X.....XX.......X
X..............X
.X............X.
..XXXXXXXXXXXX..` },
  zenmai: { name: 'ゼンマイ', stage: 'adult', rank: 'x', eyes: [5, 9, 3], mouth: [7, 5], small: 1, note: '背中のねじで動く', art: `
.......X........
......XXX.......
...XXXXXXXXX....
...X.......X....
...X.......X....
...X.......X....
...XXXXXXXXX....
.XXXXXXXXXXXXX..
.X.X.......X.XX.
.X.X.XXXXX.X.X.X
.X.X.X.X.X.X.XX.
...X.XXXXX.X.X.X
...XXXXXXXXX.XX.
....XX...XX.....
...XXX...XXX....` },
  chouchin: { name: 'チョウチン', stage: 'adult', rank: 'x', eyes: [6, 10, 6], mouth: [8, 8], small: 1, note: 'ちょうちんで道をてらす', art: `
...XXXX.........
..X....X........
.XXX...XXXX.....
XX.XXXX....XX..X
X.X.X........XXX
XX.X..........XX
.XXX...........X
..X...........XX
..X..........XXX
..XX.X.X.X..X..X
..X.X.X.X.X.X...
...X.......X....
....XXXXXXX.....
.....XX.XX......` },
  koryu: { name: 'コリュウ', stage: 'adult', rank: 'x', eyes: [3, 7, 4], mouth: [5, 6], note: 'めったに会えない竜の子', art: `
..X.....X.......
..XX...XX.......
...XXXXX........
..X.....X...XX..
.X.......X.X.X..
.X.......XX..X..
.X.......X..XX..
..X.....X...X...
...XXXXXX..X....
...X.....XXX....
..X..XXX...X..X.
..X.X...X...X.XX
..X.X...X...XXX.
..X..XXX...XX...
...XXXXXXXXX....
..XX....XX......` },
};
const BITS = {
  poop: `
...X...
..X.X..
..XX.X.
.X...X.
XXXXXXX
X.....X
XXXXXXX`,
  skull: `
.XXXXX.
XXXXXXX
X..X..X
X..X..X
XXX.XXX
.XXXXX.
.X.X.X.`,
  zed: `
XXXX
..X.
.X..
XXXX`,
  zeds: `
XXX
.X.
XXX`,
  heart: `
.X.X.
XXXXX
XXXXX
.XXX.
..X..`,
  pip: `
X..X
XXXX
XXXX
.XX.`,
  pip0: `
....
.XX.
.XX.
....`,
  smile: `
.XXXXX.
X.....X
X.X.X.X
X.....X
X.XXX.X
X.....X
.XXXXX.`,
  tear: `
.X.
X.X
.X.`,
  note: `
.XXX
.X.X
.X.X
XXXX
XX.X`,
  meal0: `
...XX...
..X..X..
.X....X.
.X.XX.X.
X..XX..X
X..XX..X
.XXXXXX.`,
  meal1: `
........
.....X..
...XX.X.
.X.XX.X.
X..XX..X
X..XX..X
.XXXXXX.`,
  meal2: `
........
........
........
........
.....X.X
X.XXX..X
.XXXXXX.`,
  pill: `
..XXXX..
.X..XXX.
X..XXXXX
X.XXXXX.
.XXXXX..`,
  ball: `
.XXX.
X.XXX
XXXXX
XXXXX
.XXX.`,
  star: `
..X..
.XXX.
XXXXX
.XXX.
.X.X.`,
  grave: `
....XXXXX....
...X.....X...
..X..X.X..X..
..X.......X..
..X..XXX..X..
..X.......X..
..X.......X..
..X.......X..
XXXXXXXXXXXXX`,
  flower: `
.X.X.
X.X.X
.XXX.
..X..
..X..
.XX..`,
  soul: `
..XXXX..
........
..XXXX..
.X....X.
.X.XX.X.
.X....X.
..X..X..
...XX.X.`,
};
const FONT = {
  0: '.XX.X..XX..XX..XX..X.XX.', 1: '..X..XX...X...X...X..XXX', 2: 'XXX....X...X.XX.X...XXXX', 3: 'XXX....X.XX....X...XXXX.',
  4: 'X.X.X.X.X.X.XXXX..X...X.', 5: 'XXXXX...XXX....X...XXXX.', 6: '.XX.X...XXX.X..XX..X.XX.', 7: 'XXXX...X..X...X..X...X..',
  8: '.XX.X..X.XX.X..XX..X.XX.', 9: '.XX.X..XX..X.XXX...X.XX.', g: '.....XXXX..X.XXX...XXXX.',
}; // 4x6
const KANA5 = { サ: ['.X.X.', 'XXXXX', '.X.X.', '...X.', '..X..'], イ: ['...XX', '.XX..', 'X.X..', '..X..', '..X..'] };
function parseArt(s) { const r = s.trim().split('\n'); const w = Math.max(...r.map(q => q.length)); return { w, h: r.length, d: r.map(q => [...q.padEnd(w, '.')].map(c => c === 'X' ? 1 : 0)) }; }
for (const k in CHARS) { CHARS[k].id = k; SPR[k] = parseArt(CHARS[k].art); }
for (const k in BITS) SPR[k] = parseArt(BITS[k]);
if (typeof module !== 'undefined') module.exports = { CHARS, SPR, FONT, KANA5 };
