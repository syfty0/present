// 「だれも読まない説明書」。読ませずに、絵と数字だけで分からせる。数字は sim.js の設定から取る
const INK = '#17171c', sp = (k, o = {}) => `<i class="sp ${o.cls || ''}" data-k="${k}" data-x="${o.x || 'normal'}" data-c="${o.c || INK}" style="width:${o.w || 54}px"></i>`;
const ico = (k, w = 30) => `<svg class="ico" viewBox="0 0 64 64" style="width:${w}px"><path fill-rule="evenodd" d="${ICONS[k]}"/></svg>`;
const pips = n => `<span class="pips">${[0, 1, 2, 3].map(i => `<b class="${i < n ? 'on' : ''}"></b>`).join('')}</span>`;
const dev = (col, inner, cls = '') => `<div class="dv ${cls}" style="--c:${col}"><u></u><div class="lc">${inner}</div></div>`;
const picto = (d, t) => `<div class="pt"><svg viewBox="0 0 64 64">${d}<circle cx="32" cy="32" r="28" fill="none" stroke="#e8291f" stroke-width="6"/><path d="M12.500 12.500l39 39" stroke="#e8291f" stroke-width="6"/></svg><p>${t}</p></div>`;
const TOY = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-10" y="-11" width="20" height="22" rx="8" fill="#17171c"/><rect x="-6" y="-7" width="12" height="9" rx="2" fill="#fff"/><path d="M-5 6h2M-1 6h2M3 6h2" stroke="#fff" stroke-width="2.500"/></g>`;
function manualHTML() {
  const play = EVO.tsunomo.find(r => r.play).play, pct = n => +(n * 100).toFixed(1), cell = n => `<div class="gr" style="--n:${n.length}">${n.map(r => [...r].map(c => `<b class="${c}"></b>`).join('')).join('')}</div>`;
  return `
  <div class="pn w4 cover"><div><small>電子ペット</small><h3>とりあつかい<br>説明書</h3><p>絵だけ見ればいい。</p></div>${dev('#e8412f', sp('hoshimimi', { x: 'happy', w: 62, cls: 'bob' }), 'big')}<span class="bst">見ろ!</span></div>
  <div class="pn w4 yel"><h3>ハートを0にするな!</h3><div class="strip">
    <div>${dev('#2f6fd6', sp('tofumo', { x: 'happy', cls: 'bob' }))}${pips(4)}</div><em></em>
    <div>${dev('#2f6fd6', sp('tofumo', { x: 'sad', cls: 'shk' }), 'red')}${pips(0)}</div><em></em>
    <div class="stamp">ミス<strong>+1</strong></div></div><p>赤ランプ=助けて! ${ico('food', 22)}か${ico('play', 22)}で復活</p></div>
  <div class="pn w2"><h3>2つで病気!</h3><div class="row">${sp('poop', { w: 32 })}${sp('poop', { w: 32 })}<em></em>${sp('skull', { w: 36, cls: 'shk' })}</div><p>となりにもうつる! ${ico('clean', 24)}で流せ</p></div>
  <div class="pn w2 nig"><h3>寝たら消せ!</h3><div class="row">${ico('light', 46)}<em></em>${sp('tofumo', { x: 'sleep', c: '#fff', w: 54 })}<span class="zz">Zz</span></div><p>つけっぱなし=ミス</p></div>
  <div class="pn w4 blu"><h3>${play}回あそべ! 金になる!</h3><div class="row">${sp('tsunomo', { c: '#fff', cls: 'jmp' })}<b class="op">+</b><span class="bl">${ico('play', 34)}<b>×${play}</b></span><b class="op">+</b><span class="bl">ミス<b>0</b></span><b class="op">=</b>${sp('hoshimimi', { c: '#ffd31c', x: 'happy', w: 62, cls: 'bob' })}</div><p><strong>${yen2(PRICE.hoshimimi)}</strong>で売れる!</p></div>
  <div class="pn w4"><h3>判定は2回!</h3><div class="row flow">${sp('tofumo', { w: 48 })}<span class="jg">判定<b>1</b></span>${sp('hanemo', { w: 48 })}<span class="jg">判定<b>2</b></span>${sp('kuragen', { w: 54, cls: 'bob' })}</div><p>ミスは毎回0にもどる。やり直せる!</p></div>
  <div class="pn w2 yel"><h3>どっちだ!?</h3><div class="row vs">${sp('nekoze', { w: 58, cls: 'a' })}${sp('osuwari', { w: 58, cls: 'b' })}</div><p>同じ育て方でも<br><strong>半々の運</strong></p></div>
  <div class="pn w2 gld"><h3>${pct(CFG.GOLD)}%で金!</h3><div class="row">${sp('kaburan', { w: 72, c: '#7a4b00', cls: 'bob' })}</div><p>売値<strong class="xl">${CFG.GOLDX}倍</strong></p></div>
  <div class="pn w2"><h3>食わせすぎ!</h3><div class="row">${sp('tsunomo', { w: 40 })}<em></em>${sp('mochikui', { w: 74, cls: 'fat' })}</div><p><strong>${CFG.FAT}g</strong>で強制変身</p></div>
  <div class="pn w2 pnk"><h3>金パック=<br>レア確定!</h3><div class="row"><div class="pk">?</div></div><p>欲しい物を買うと<br>1つ付いてくる</p></div>
  <div class="pn w4"><h3>ラベルの色を見ろ!</h3><div class="race">${[['#ffc81e', 'はやい!', 1.7], ['#fff', 'ふつう', 2.9], ['#79c3ff', 'のんびり', 5]].map(([c, t, d], i) => `<div><span style="background:${c}">No.${['012', '034', '056'][i]}</span><div class="tr"><i style="animation-duration:${d}s">${sp(['tofumo', 'hanemo', 'guzumo'][i], { w: 34 })}</i></div><b>${t}</b></div>`).join('')}</div><p>はやい子は、腹がへるのもはやい!</p></div>
  <div class="pn w4 blu"><h3>ケーブルで一気に!</h3><div class="cab"><div>${cell(['...', 'oxo', '...'])}<b>Lv1</b></div><div>${cell(['ooo', 'oxo', 'ooo'])}<b>Lv2</b></div><div>${cell(['ooooo', 'ooooo', 'ooxoo', 'ooooo', 'ooooo'])}<b>Lv3</b></div></div><p>1台さわると、まわりも世話される!</p></div>
  <div class="pn w4 wrn"><h3><svg viewBox="0 0 40 36"><path d="M20 2 38 34H2Z" fill="#ffd31c" stroke="#17171c" stroke-width="3" stroke-linejoin="round"/><path d="M20 12v11M20 27v3" stroke="#17171c" stroke-width="4"/></svg>けいこく</h3><div class="pts">
    ${picto(`<rect x="12" y="20" width="40" height="25" rx="3" fill="#aeb3bf"/><rect x="16" y="24" width="24" height="17" fill="#fff3b8"/>${TOY(28, 33, .65)}<circle cx="46" cy="28" r="2.500"/><circle cx="46" cy="36" r="2.500"/>`, 'チンしない')}
    ${picto(`<path d="M10 34h44c0 10-5 16-12 16H22c-7 0-12-6-12-16Z" fill="#79c3ff"/>${TOY(32, 27, .8)}<path d="M8 34h48" stroke="#17171c" stroke-width="3"/>`, 'ふろに入れない')}
    ${picto(`${TOY(36, 30, 1)}<path d="M8 22h12M6 30h14M10 38h10" stroke="#17171c" stroke-width="3"/>`, '投げない')}
    ${picto(`<path d="M14 24c4-10 32-10 36 0l-6 4H20ZM16 40h32c-2 9-30 9-32 0Z" fill="#ff9f9a" stroke="#17171c" stroke-width="2"/>${TOY(32, 33, .6)}`, '食べない')}
    ${picto(`<path d="M10 46h44M16 46V34h32v12" stroke="#17171c" stroke-width="3" fill="#e0b070"/>${TOY(32, 23, .75)}<path d="M18 14l-4-4M46 14l4-4M16 22h-6M48 22h6" stroke="#e8291f" stroke-width="3"/>`, '授業で鳴らすな')}
    ${picto([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => TOY(17 + i % 3 * 15, 16 + (i / 3 | 0) * 16, .58)).join(''), '買いすぎない')}
  </div></div>
  <div class="pn w4 qa"><h3>故障かな?と思ったら</h3><dl>${[['動かない', '死んでいます。'], ['鳴りやまない', '買いすぎです。'], ['割れた', '正常です。'], ['金がない', '売ってください。'], ['さびしい', 'もう1台どうぞ。']].map(([q, a]) => `<div><dt>${q}</dt><dd>${a}</dd></div>`).join('')}</dl></div>
  <p class="ft">お客様相談室:ありません<br>※この説明書は、すぐに失くしてください。</p>`;
}
const yen2 = n => '¥' + n.toLocaleString('ja-JP');
