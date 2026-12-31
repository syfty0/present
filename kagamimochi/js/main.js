import{Renderer,V,M}from'./gl.js';import{ICO,toUv,fromUv,absorb}from'./body.js';import{makeProps}from'./props.js';
import{Kagami,ING,PAINT,TOPS,ACC,STAMPS,SAMPLES}from'./kagami.js';import{audio,wake,snd,buzz,TUNE,flourish,fanfare}from'./audio.js';import{store}from'./store.js';
const $=s=>document.querySelector(s),cv=$('#cv'),hd=$('#hd'),pn=$('#pn'),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const BGS={shu:['しゅ','#d63a28','#ee5a3e','#e0452f','#fff'],kin:['きん','#eeb024','#f9cb55','#f4bd3c','#4a2410'],matsu:['まつ','#1f6a55','#2f8a6e','#267a62','#fff'],ai:['あい','#2a55a5','#4474c8','#3563b5','#fff'],sakura:['さくら','#f3a3b4','#fbc6cf','#f7b3c1','#5a1f2e']};
const STEPS=[['mix','まぜる'],['pound','つく'],['shape','まるめる'],['deco','かざる'],['play','もちもち']];
const ICON={shelf:'<path d="M4 4v16M20 4v16M4 11h16M4 19h16"/><circle cx="9" cy="8" r="2"/><circle cx="15" cy="16" r="2"/>',on:'<path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',off:'<path d="M4 9v6h4l5 4V5L8 9zM17 10l4 4M21 10l-4 4"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
let R;try{R=new Renderer(cv)}catch(e){$('#err').hidden=false;console.error(e);throw e}
const P=makeProps(R),K=new Kagami(R,P),TK=new Kagami(R,P);TK.quiet=true;
let mode='home',rec=null,cur=null,bg='shu',tab='top',stampDirty=false,lastTouch=0,touched=false,phase='',down=new Map(),drops=[],time=0,busy=false,hugOn=false,watch=null;
const lin=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2);let bounce=lin(BGS.shu[1]);
function setBg(k){bg=BGS[k]?k:'shu';const b=BGS[bg],s=document.documentElement.style;s.setProperty('--bg',b[1]);s.setProperty('--sun',b[2]);s.setProperty('--mist',b[3]);s.setProperty('--on',b[4]);bounce=lin(b[1])}

// ---- カメラ ----
const CAMS={mix:[[0,.72,.05],1.02,4.1,3.9],pound:[[.12,2.0,0],.74,4.5,5.5],shape:[[.22,.5,.1],.66,5.5,3.4],deco:[[0,1.62,0],.2,3.75,3.5],play:[[0,1.55,0],.24,3.9,3.6],home:[[0,1.5,0],.22,3.6,3.7]};
const cam={t:[0,1.5,0],p:.22,w:3.6,h:3.7,yaw:0,yawT:0,top:120,bot:200};
function camera(k){let c=CAMS[mode];if(!['mix','pound','shape'].includes(mode)){const hi=K.acc.fan?3.95:3.6;c=[[0,hi/2+.02,0],c[1],c[2],hi]}const l=(a,b)=>a+(b-a)*k;cam.t=cam.t.map((v,i)=>l(v,c[0][i]));cam.p=l(cam.p,c[1]);cam.w=l(cam.w,c[2]);cam.h=l(cam.h,c[3]);cam.yaw=l(cam.yaw,cam.yawT);
  const W=cv.clientWidth,H=cv.clientHeight,a=hd.getBoundingClientRect().bottom+2,b=H-pn.getBoundingClientRect().top+4;cam.top=l(cam.top,a);cam.bot=l(cam.bot,b);
  const f=.46,tn=Math.tan(f/2),u=Math.max(.25,(H-cam.top-cam.bot)/H),asp=W/H,d=Math.max(cam.w/(2*tn*asp),cam.h/(2*tn*u)),cy=1-2*(cam.top+(H-cam.top-cam.bot)/2)/H;
  return view(cam.t,cam.p,cam.yaw,d,f,asp,cy)}
function view(t,p,yaw,d,f,asp,cy=0){const e=V.add(t,V.mul([Math.sin(yaw)*Math.cos(p),Math.sin(p),Math.cos(yaw)*Math.cos(p)],d)),lv=M.look(e,t),c={eye:e,vp:M.mul(M.persp(f,asp,Math.max(.1,d-7),d+16,-cy),lv),f:V.norm(V.sub(t,e)),d,tn:Math.tan(f/2),asp,cy};c.x=V.norm(V.cross(c.f,[0,1,0]));c.y=V.cross(c.x,c.f);return c}
let C;
const ray=(x,y)=>{const nx=x/cv.clientWidth*2-1,ny=1-y/cv.clientHeight*2-C.cy;return V.norm(V.add(C.f,V.add(V.mul(C.x,nx*C.asp*C.tn),V.mul(C.y,ny*C.tn))))};
const perPx=p=>2*V.dot(V.sub(p,C.eye),C.f)*C.tn/cv.clientHeight;
const onPlane=(x,y,p,n)=>{const d=ray(x,y);return V.add(C.eye,V.mul(d,V.dot(V.sub(p,C.eye),n)/V.dot(d,n)))};
const toScreen=p=>{const v=V.sub(p,C.eye),z=V.dot(v,C.f)*C.tn;return[(V.dot(v,C.x)/(z*C.asp)+1)/2*cv.clientWidth,(1-(V.dot(v,C.y)/z+C.cy))/2*cv.clientHeight]};
function pick(x,y){const d=ray(x,y),a=K.b1.ray(C.eye,d),b=K.two?K.b2.ray(C.eye,d):null;return a&&b?(a.t<b.t?a:b):a||b}

// ---- 飛び散る粒 ----
const FX={};for(const k of['bead','spangle','star','flake','puff','flower','bean'])FX[k]=new Float32Array(120*12);
function burst(p,n,o){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=o.v*(.4+Math.random()*.8);drops.push({k:o.k||'bead',p:[p[0]+Math.cos(a)*(o.r||0),p[1],p[2]+Math.sin(a)*(o.r||0)],v:[Math.cos(a)*s,(o.up||2)*(.5+Math.random()),Math.sin(a)*s],s:o.s*(.6+Math.random()*.7),c:Array.isArray(o.c[0])?o.c[Math.random()*o.c.length|0]:o.c,m:o.m||0,l:o.l||.9,t:0,sp:Math.random()*6,g:o.g??9})}}
function drawFx(){const n={};for(const d of drops){const i=n[d.k]||0;if(i>=120)continue;FX[d.k].set([...d.p,d.s*Math.min(1,(d.l-d.t)*4),Math.sin(d.sp+d.t*7),Math.cos(d.sp*2+d.t*5),Math.cos(d.sp+d.t*6),d.t*8,...d.c,d.m],i*12);n[d.k]=i+1}for(const k in n)R.inst(P.part[k],FX[k],n[k])}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function call(t,p){const e=document.createElement('div'),s=toScreen(p);e.className='call';e.textContent=t;e.style.left=Math.max(8,Math.min(innerWidth-50,s[0]))+'px';e.style.top=Math.max(90,s[1]-110)+'px';document.body.append(e);setTimeout(()=>e.remove(),760)}
const say=t=>{const e=$('#say');if(e&&e.textContent!==t)e.textContent=t};

// ---- 画面の部品 ----
const head=(i,t)=>{hd.innerHTML=`<div class="row"><button class="ic" id="toHome" aria-label="棚へもどる">${svg('shelf')}</button><ol class="steps">${STEPS.map((s,k)=>`<li${k===i?' aria-current="step"':''}>${s[1]}</li>`).join('')}</ol><button class="ic" id="mute" aria-label="音の入り切り">${svg(audio.mute?'off':'on')}</button></div><div id="say" role="status">${t}</div>`};
const items=(a,on,attr,cls='')=>`<div class="sc ${cls}">${a.map(([k,n,ic])=>`<button class="it" data-${attr}="${k}" ${on?` aria-pressed="${on(k)}"`:''}>${ic}${n}</button>`).join('')}</div>`;
let icons={};
function shot(w,h,c,draw,bn=[.5,.5,.5]){const S=2,t=R[`sh${w}x${h}`]||(R[`sh${w}x${h}`]=R.target(w*S,h*S,'',true)),gl=R.gl;R.frame(c,bn,draw,t);const px=new Uint8Array(w*h*S*S*4);gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.readPixels(0,0,w*S,h*S,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  const a=document.createElement('canvas');a.width=w*S;a.height=h*S;const im=new ImageData(w*S,h*S),L=w*S*4;for(let y=0;y<h*S;y++)for(let x=0;x<L;x+=4){const s=(h*S-1-y)*L+x,d=y*L+x,A=px[s+3];im.data[d+3]=A;if(A)for(let j=0;j<3;j++)im.data[d+j]=px[s+j]*255/A}a.getContext('2d').putImageData(im,0,0);
  const o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(a,0,0,w,h);return o.toDataURL()}
function makeIcons(){const c=view([0,.36,0],.35,.35,3.1,.36,1),T=M.at(0,0,0);for(const k in P.top)icons[k]=shot(96,96,c,R=>{for(const[g,m]of P.top[k].m)R.prop(g,T,m)});
  icons.cord=shot(96,96,c,R=>R.prop(P.bow,M.at(0,.42,0,.95),{gloss:.6}));icons.fan=shot(96,96,view([0,.62,0],.1,.2,3.9,.36,1),R=>R.prop(P.fan));icons.fern=shot(96,96,view([0,0,.5],1.1,0,8.5,.36,1),R=>R.prop(P.fern));
  for(const k in P.part){const n=7,b=new Float32Array(n*12),c2=ING[k].c.map(rgb);for(let i=0;i<n;i++){const a=i*2.4,r=i?.3+.07*i:0;b.set([Math.cos(a)*r,.36+Math.sin(a)*r,.02*i,k==='flower'?.25:.21,.35*Math.sin(i*3),.75,.9,i,...c2[i%c2.length],ING[k].m],i*12)}icons[k]=shot(96,96,view([0,.36,0],.35,.35,4.3,.36,1),R=>R.inst(P.part[k],b,n))}
  const cx=(f)=>{const a=document.createElement('canvas');a.width=a.height=96;const x=a.getContext('2d');x.translate(48,48);f(x);return a.toDataURL()};
  icons.shide=cx(x=>{for(const s of[-1,1])for(let k=0;k<4;k++){x.fillStyle=k%2?'#f1e6df':'#e0352a';x.beginPath();const a=s*(12+k*4.5),y=-38+k*19;x.moveTo(a-10,y);x.lineTo(a+10,y);x.lineTo(a+14*s+(s>0?0:0)+(s>0?0:20-0),y+20);x.lineTo(a+(s>0?-6:-14),y+20);x.fill()}});
  icons.glit=cx(x=>{for(let i=0;i<46;i++){const a=i*2.4,r=5.6*Math.sqrt(i);x.fillStyle=['#f7b718','#ffd95e','#e59a1a'][i%3];x.save();x.translate(Math.cos(a)*r,Math.sin(a)*r);x.rotate(i);const s=2+i%3*1.6;x.beginPath();x.moveTo(0,-s*1.5);x.lineTo(s*.7,0);x.lineTo(0,s*1.5);x.lineTo(-s*.7,0);x.fill();x.restore()}});
  icons.none=cx(x=>{x.strokeStyle='#cf9d95';x.lineWidth=5;x.beginPath();x.arc(0,0,26,0,7);x.moveTo(-18,18);x.lineTo(18,-18);x.stroke()});
  icons.hand=cx(x=>{x.fillStyle='#fbe3dd';x.beginPath();x.arc(0,0,46,0,7);x.fill();x.strokeStyle='#cf2f20';x.lineWidth=5;x.lineCap='round';for(let k=0;k<3;k++){x.beginPath();x.arc(0,0,12+k*9,k*2,k*2+4.4);x.stroke()}});
  for(const k in STAMPS)icons['s_'+k]=cx(x=>{x.fillStyle='#fdf6ee';x.beginPath();x.arc(0,0,47,0,7);x.fill();x.scale(k in{niko:1,suya:1,waa:1,kiri:1}?46:50,k in{niko:1,suya:1,waa:1,kiri:1}?46:50);STAMPS[k].f(x)})}
const img=k=>`<img src="${icons[k]}" alt="">`;
const V3=()=>({mix:mixPanel,pound:poundPanel,shape:shapePanel,deco:decoPanel,play:playPanel,home:homePanel}[mode]());
// 横に送った位置を保ったまま描き直す
const paint=()=>{const s=[...pn.querySelectorAll('.sc,.shelf')].map(e=>e.scrollLeft);V3();[...pn.querySelectorAll('.sc,.shelf')].forEach((e,i)=>e.scrollLeft=s[i]||0)};

function mixPanel(){pn.innerHTML=`<div class="card"><div class="pots">${PAINT.map(([n,h])=>`<button class="paint" data-add="${h}" aria-label="${n}の絵の具を入れる"><i style="background:${h}"></i></button>`).join('')}</div>${items(Object.keys(ING).map(k=>[k,ING[k].name,img(k)]),null,'add')}<div class="two"><button class="sub" id="wash">まっさらに</button><button class="go" id="next">つきにいく</button></div></div>`}
function poundPanel(){pn.innerHTML=`<div class="card"><div class="meter" aria-label="つき具合"><b style="width:${rec.koshi*100}%"></b><span>つぶつぶ</span><span style="text-align:center">もっちり</span><span>のびのび</span></div><div class="two"><button class="sub" id="water">手水</button><button class="go" id="next"${rec.hits<4?' disabled':''}>つきあがり</button></div></div>`}
function shapePanel(){pn.innerHTML=phase==='split'?`<div class="card"><button class="sub" id="auto">ほどよくちぎる</button></div>`:phase==='round'?`<div class="card two"><button class="sub" id="flat">ひらたく</button><button class="go" id="lift">かさねる</button></div>`:`<div class="card"><button class="go" id="dropIt">ここにおとす</button></div>`}
function decoPanel(){const t={top:'うえに',acc:'まわりに',st:'かお・しるし',bg:'はいけい'};
  const body=tab==='top'?items(Object.keys(TOPS).map(k=>[k,TOPS[k],img(k)]),k=>K.top===k,'top'):tab==='acc'?items(Object.keys(ACC).map(k=>[k,ACC[k],img(k)]),k=>!!K.acc[k],'acc'):tab==='st'?items(Object.keys(STAMPS).map(k=>[k,STAMPS[k].name,img('s_'+k)]),k=>K.stamps.some(q=>q[2]===k),'st'):items(Object.keys(BGS).map(k=>[k,BGS[k][0],`<i style="background:${BGS[k][1]}"></i>`]),k=>bg===k,'bg');
  pn.innerHTML=`<div class="card"><div class="tabs" role="tablist">${Object.keys(t).map(k=>`<button role="tab" data-tab="${k}" aria-selected="${tab===k}">${t[k]}</button>`).join('')}</div>${body}<div class="two"><button class="sub" id="undo"${K.stamps.length?'':' disabled'}>1つ消す</button><button class="go" id="next">できあがり</button></div></div>`}
const feel=r=>[r.koshi<.35?'つぶつぶ':r.koshi<.7?'もっちり':'のびのび',r.wet<.35?'かため':r.wet<.65?'ふんわり':'とろふわ',r.koshi<.35?'すぐ戻る':r.koshi<.7?'じわっと戻る':'ゆっくり戻る'];
function playPanel(){const s=cur&&cur.id===rec.id&&!rec.fresh;pn.innerHTML=`<div class="card"><div class="feel">${feel(rec).map(x=>`<span>${x}</span>`).join('')}</div><button class="go" id="hug">両手でぎゅーっ</button>${s?'':`<div class="two" style="grid-template-columns:1.35fr 1fr"><input id="mochiName" maxlength="12" aria-label="餅の名前" value="${esc(rec.name)}"><button class="sub" id="save">棚にかざる</button></div>`}</div>`}
const NAMES=['ふくもち','はつひもち','もちまる','ゆきだるま餅','ぷに丸','こまち','おとしだま','まんぷく','ねしょうがつ','ぽってり','はるのゆき','もちすけ'];
let thumbs=new Map(),delAsk=false;
const all=()=>[...store.items,...SAMPLES];
function homePanel(){pn.innerHTML=`<div class="own">${cur&&!cur.sample?`<button id="edit" class="sub">かざりなおす</button><button id="del" class="sub">${delAsk?'本当にすてる？':'すてる'}</button>`:''}<claude-share></claude-share></div><div class="shelf" aria-label="つくった餅の棚">${all().map(r=>`<button data-id="${esc(r.id)}" aria-pressed="${cur?.id===r.id}"><img alt="" src="${thumbs.get(r.id)||'data:image/gif;base64,R0lGODlhAQABAAAAACw='}"><span>${esc(r.name)}</span>${r.sample?'<small>見本</small>':''}</button>`).join('')}</div>${store.draft?`<div class="two"><button class="go lone" id="cont" style="font-size:17px">つづきから</button><button class="go lone" id="make" style="font-size:17px">あたらしくつくる</button></div>`:`<button class="go lone" id="make">餅をつくる</button>`}`}
function homeHead(){hd.innerHTML=`<div class="row"><button class="ic" id="hug" aria-label="両手でぎゅっとつぶす"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v6M9 6.5 12 9.500l3-3M12 21v-6M9 17.500 12 14.500l3 3M4 12h16"/></svg></button><h1 style="flex:1">もちもち鏡餅</h1><button class="ic" id="mute" aria-label="音の入り切り">${svg(audio.mute?'off':'on')}</button></div><div id="say" role="status">おして、つまんで、ひっぱって</div>`}
let thQ=Promise.resolve();
function thumb(r){if(thumbs.has(r.id))return;thQ=thQ.then(async()=>{if(thumbs.has(r.id))return;try{await TK.build(r);for(let i=0;i<50;i++)TK.step(1/120);TK.pose();thumbs.set(r.id,shot(184,168,view([0,1.83,0],.17,.0,13.4,.34,184/168),R=>TK.draw(R),lin((BGS[r.bg]||BGS.shu)[1])));const e=pn.querySelector(`[data-id="${CSS.escape(r.id)}"] img`);if(e)e.src=thumbs.get(r.id)}catch(e){console.warn(e)}await new Promise(f=>setTimeout(f,30))})}

// ---- 場面の切り替え ----
const fade=async f=>{if(busy)return;busy=true;cv.classList.add('off');await new Promise(r=>setTimeout(r,230));try{await f()}finally{cv.classList.remove('off');busy=false}};
const blank=()=>({id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),seed:Math.random()*1e9|0,name:NAMES[Math.random()*NAMES.length|0],koshi:0,wet:.3,hits:0,ratio:.3,tall:[.8,.86],lump:[0,0],off:[0,0],parts:{},stamps:[],acc:{},top:'none',bg:'shu',fresh:1});
function solo(tall){const b=K.b1;K.two=K.stacked=false;K.acc={};K.stamps=[];K.top='none';K.restamp();K.sizes(0);b.up=[0,1,0];b.dimple=b.cord=b.lump=0;b.tall=tall;b.feel(rec.koshi,rec.wet);b.shape()}
const texIn=async()=>{if(rec.tex){const i=new Image();i.src=rec.tex;await i.decode();K.b1.load(i);K.b1.keepInk()}else K.b1.blank()};
function commit(step){store.setDraft({step,rec:{...rec,parts:{...rec.parts}}})}
async function enter(m,{resume}={}){mode=m;down.clear();drops=[];touched=false;lastTouch=performance.now();cam.yawT=0;K.b1.touch=[];K.b2.touch=[];hugOn=false;K.b1.hug=K.b2.hug=0;delAsk=false;const b=K.b1;
  if(m==='mix'){setBg('kin');solo(.62);b.floor=(x,z)=>.1+.9*Math.pow(Math.hypot(x,z)/1.8,3);b.base=.05;b.goal=[0,.08,0];b.yaw=0;b.calm();b.gloss=.5;b.grain=.55;await texIn();K.scatter(rec.parts,rec.seed);head(0,'絵の具をおして、入れる');mixPanel()}
  if(m==='pound'){setBg('matsu');if(resume)await texIn();solo(.8);K.scatter(rec.parts,rec.seed);b.floor=(x,z)=>1.26+.9*Math.pow(Math.hypot(x,z)/1.6,3);b.base=1.2;b.goal=[0,1.27,0];b.yaw=0;b.calm();Object.assign(kine,{t:9,q:null,touch:null,hit:null,a:.62,p:[0,1.8,0]});pd={flat:0,yaw:0,beat:[],note:0,comb:0};head(1,'どこでもトントンたたく');poundPanel()}
  if(m==='shape'){setBg('sakura');if(resume)await texIn();solo(.72);K.scatter(rec.parts,rec.seed);b.floor=K.b2.floor=()=>0;b.base=K.b2.base=0;b.goal=[0,0,0];b.yaw=0;b.lump=.7;b.shape();b.calm();phase='split';head(2,'横にひっぱって、ちぎる');shapePanel()}
  if(m==='deco'){await K.build(rec,{live:!resume});setBg(rec.bg);tab='top';head(3,'おすだけで、かざれる');decoPanel()}
  if(m==='play'){head(4,'おして、つまんで、ひっぱって');playPanel()}
  if(m==='home'){const r=cur||all()[0];await show(r)}
  for(let i=0;i<30;i++)K.step(1/120)}
async function show(r){cur=r;rec=r;delAsk=false;await K.build(r);setBg(r.bg);homeHead();homePanel();all().forEach(thumb)}
function autoBg(avg){let best='shu',m=-1;for(const k in BGS){const c=[1,3,5].map(i=>parseInt(BGS[k][1].slice(i,i+2),16)),d=Math.hypot(...c.map((v,i)=>(v-avg[i])*[.8,1.2,.6][i]))+(k==='shu'?25:0);if(d>m){m=d;best=k}}return best}
async function next(){
  if(mode==='mix'){const s=K.b1.save();rec.tex=s.url;commit('pound');flourish();await fade(()=>enter('pound'))}
  else if(mode==='pound'){rec.tex=K.b1.save().url;commit('shape');flourish();await fade(()=>enter('shape'))}
  else if(mode==='shape'){const s=K.b1.save();rec.tex=s.url;rec.bg=autoBg(s.avg);rec.top='daidai';commit('deco');flourish();await fade(async()=>enter('deco'))}
  else if(mode==='deco'){takeDeco();commit('deco');fanfare();enter('play');for(let i=0;i<2;i++)burst([0,3,.3],34,{k:i?'flake':'flower',v:1.7,up:3,s:.07,c:[[1,.8,.25],[1,.45,.6],[1,.95,.85]],m:i,l:2.4,g:3.4});K.b1.qv+=1.6;K.b2.qv+=1.6}}
function takeDeco(){Object.assign(rec,{top:K.top,acc:{...K.acc},stamps:K.stamps.map(s=>[...s]),bg})}

// ---- つく ----
const kine={t:9,a:.62,p:[0,1.8,0],hit:null};let pd={};
// 早く叩いた分は1回だけ覚えておき、手が空いたら打つ
function strike(h){if(pd.flat>.6&&!(pd.fold>0)&&kine.t>=.2)fold();if(kine.t<.2||pd.fold>0){kine.q=h;return}kine.q=null;kine.t=0;kine.hit=h;kine.p=[...h.p];kine.done=false;
  const n=performance.now(),b=pd.beat;if(b.length&&n-b[b.length-1]>1600)b.length=0;b.push(n);if(b.length>4)b.shift();if(b.length>2){const d=b.slice(1).map((x,i)=>x-b[i]),m=d.reduce((a,c)=>a+c)/d.length;pd.comb=Math.max(...d.map(x=>Math.abs(x-m)))<m*.2?pd.comb+1:0}else pd.comb=0}
function impact(){const b=K.b1,h=kine.hit,eff=1-pd.flat*.4,r=pd.comb>1?1.35:1;kine.done=true;if(kine.touch)b.lift(kine.touch);const o={max:.8,rate:42,push:[0,-1,0],k:2};kine.touch=b.press(h.d,.44,o);b.qv+=4.5;b.kick(h.v,[0,-4,0]);
  rec.koshi=Math.min(1,rec.koshi+.068*eff*r);rec.hits++;pd.flat=Math.min(1,pd.flat+.15);b.feel(rec.koshi,rec.wet);snd.pound(rec.koshi);buzz(18);snd.koto(TUNE[pd.note++%TUNE.length],pd.comb>1?.4:.22,.02);
  const g=toUv(h.d),a=Math.random()*6.28;b.flow(g,[Math.cos(a)*.05,Math.sin(a)*.05],.2,.05);K.shove(b,h.v,.6);
  burst([h.p[0],h.p[1]+.1,h.p[2]],rec.wet>.5?7:3,{v:1.3,up:2.2,s:.03,c:[1,1,1],l:.6});
  if(pd.comb>1&&pd.comb%2===0)call(['よいしょ','ぺったん','そーれ'][pd.comb/2%3|0],[-1.5,2.4,0]);
  const q=$('.meter b');if(q)q.style.width=rec.koshi*100+'%';if(rec.hits>=4&&$('#next'))$('#next').disabled=false;
  say(rec.koshi>=1?'つききった。のびのびの餅':pd.comb>1?'いい調子。同じ間で':rec.koshi<.34?'まだ米つぶがのこっている':'いつ止めるかで、手ざわりが変わる')}
function fold(){const b=K.b1;pd.fold=.34;pd.flat=0;b.pat({k:3,r:.8,q:.9});b.pv[1]+=3.4;b.qv-=5;rec.wet=Math.min(1,rec.wet+.03);b.feel(rec.koshi,rec.wet);snd.knead();snd.koto(TUNE[pd.note++%TUNE.length]/2,.3);buzz(8);call('はいっ',[1.2,2.6,.4]);}
function water(){rec.wet=Math.min(1,rec.wet+.14);K.b1.feel(rec.koshi,rec.wet);snd.water();burst([0,2.7,.2],14,{v:.9,up:.6,s:.04,c:[.75,.9,1],r:.5,l:.7});K.b1.qv+=1.2;say(rec.wet>.95?'もうたっぷり。とろふわになる':rec.wet>.6?'水が多いほど、やわらかくしずむ':'しっとりして、杵にくっつかない')}

// ---- まるめる ----
let sp=null;
function splitAt(f){K.sizes(f);K.b1.shape();K.b2.shape()}
function startSplit(h,id,o){const b=K.b1,s=h.d[0]<0?-1:1;sp={id,o,s,t:null,p:h.p,on:false,l:0};sideOf(s);const q=K.b2;q.copyFrom(b,2.1,.86);q.feel(rec.koshi,rec.wet);q.tall=.8;q.lump=.7;q.parts=[];q.calm()}
// ひっぱる側を決め、その脇腹をつまむ
function sideOf(s){const b=K.b1;if(sp.t)b.lift(sp.t);if(sp.t2)K.b2.lift(sp.t2);sp.t2=null;sp.on=false;sp.s=s;const d=V.norm([s*.9,.2,.35]);sp.t=b.press(d,.62,{max:.05});sp.p=b.at(b.pin(d))}
function moveSplit(w){const u=V.sub(w,sp.o),l=Math.min(1.45,Math.hypot(u[0],u[1],u[2])*1.35);if(Math.abs(u[0])>.12&&Math.sign(u[0])!==sp.s)sideOf(Math.sign(u[0]));sp.l=l;const v=[sp.s*l,.06*l,.12*l];sp.t.drag=V.mul(K.b1.toLocal(v),.85);if(l<.28){K.two=false;return}
  const f=Math.min(.37,.14+(l-.28)*.24);splitAt(f);const q=K.b2;if(!sp.on){sp.on=true;q.pos=[...sp.p];q.pos[1]=0}K.two=true;const g=V.add(sp.p,v);q.goal=[g[0],0,g[2]];q.pos=q.pos.map((x,i)=>x+(q.goal[i]-x)*.5);if(!sp.t2)sp.t2=q.press(V.norm([-sp.s,.15,-.12]),.5*q.size,{max:0});sp.t2.drag=[-sp.s*Math.min(.8,.25+l*.3),.05,0];say('指をはなすと、ちぎれる')}
function tear(f){const b=K.b1,q=K.b2;rec.ratio=f;splitAt(f);K.two=true;b.touch=[];q.touch=[];b.lump=q.lump=1;b.tall=.72;q.tall=.76;b.shape();q.shape();const s=sp?.s||1;b.goal=[-s*.95,0,-.1];q.goal=[s*1.35,0,.25];K.scatter(rec.parts,rec.seed,f);b.qv-=5;q.qv-=6;snd.tear();buzz([10,30,14]);burst([.4,.6,0],10,{v:1,up:1.6,s:.035,c:[1,1,1],l:.6});phase='round';sp=null;shapePanel();say('くるくるなでて、まるめる')}
function endSplit(){if(!sp)return;if(sp.on&&sp.l>.4)tear(K.ratio);else{K.b1.lift(sp.t);K.two=false;splitAt(0);sp=null;snd.release(rec.koshi);say('もうすこし、横にひっぱる')}}
function lift(){phase='aim';const b=K.b1,q=K.b2;b.touch=[];q.touch=[];b.goal=[0,0,0];q.goal=[0,2.05,0];snd.release();shapePanel();say('左右にうごかして、はなす')}
function dropIt(){if(phase!=='aim')return;phase='fall';K.b2.free=true;K.b2.pv=[0,-.5,0];pn.querySelector('#dropIt').disabled=true}
function falling(dt){const b=K.b1,q=K.b2,dx=q.pos[0]-b.pos[0],dz=q.pos[2]-b.pos[2];q.pv[1]-=13*dt;q.pos[1]+=q.pv[1]*dt;const top=b.H*(1-b.q)-.12;if(q.pos[1]>top)return;
  q.pos[1]=top;q.free=false;rec.off=[dx,dz];K.seat(rec.off);q.pv=[0,-2,0];b.qv+=6;q.qv+=7;q.goal=[...q.pos];phase='done';snd.press(1);snd.drop();buzz(24);Object.assign(rec,{tall:[b.tall,q.tall],lump:[b.lump,q.lump]});say(Math.hypot(dx,dz)>.3*b.size?'かたむいたけど、のった':'きれいにかさなった');pn.innerHTML='<div class="card"><button class="go" id="next">かざりつけへ</button></div>'}

// ---- 指 ----
const grab=(h,x,y,o)=>({h,x,y,t:h.body.press(h.d,(o?.sig||.36)*Math.max(.75,h.body.size),o),b:h.body,moved:0,n:V.mul(C.f,-1),p:h.p,last:h,lt:performance.now()});
let spot=0;
function addPaint(hex){const b=K.b1,a=spot*2.4+.6,l=[.1,.24,.17][spot++%3],u=[.5+Math.cos(a)*l,.5+Math.sin(a)*l],p=b.at(b.pin(fromUv(u)));b.pat({k:1,a:u,r:.1,q:a,c:absorb(hex)});b.keepInk();b.qv+=1.6;snd.drop();buzz(8);burst([p[0],p[1]+.15,p[2]],7,{v:.7,up:1.5,s:.045,c:rgb(hex),l:.5});say('ゆびでぐるぐる、まぜる')}
function addPart(k){const b=K.b1,I=ING[k];snd.shara();buzz(8);b.qv+=1;let tot=0;for(const q in rec.parts)if(q!=='glit')tot+=rec.parts[q];
  if(k==='glit'){rec.parts.glit=Math.min(60,(rec.parts.glit||0)+20);b.glit=rec.parts.glit/60}else for(let i=0;i<14&&tot+i<210;i++){let v;do v=Math.random()*ICO.n|0;while(ICO.dir[v*3+1]<.15);K.part(b,k,v);rec.parts[k]=(rec.parts[k]||0)+1}
  say(tot>=210&&k!=='glit'?'もうたっぷり入っている':'おすたびに、ふえる');burst([0,1.5,.2],10,{k:k==='glit'?'star':k,v:.8,up:.5,s:I.s||.03,c:(I.c||['#ffd95e']).map(rgb),m:I.m??1,l:.6,r:.5})}
// 少し外しても、近くの餅をつかむ
function near(x,y){for(const d of[0,22,44])for(let k=0;k<(d?8:1);k++){const h=pick(x+Math.cos(k*.785)*d,y+Math.sin(k*.785)*d);if(h)return h}return null}
// 鉢や臼の中では、餅を外して触っても、いちばん近い所に当てる
function onDough(x,y,h,r){const q=pick(x,y);if(q)return q;const p=onPlane(x,y,[0,h,0],[0,1,0]),l=Math.max(1,Math.hypot(p[0],p[2])/r);return K.b1.ray([p[0]/l,6,p[2]/l],[0,-1,0])}
// ---- はる物 ----
const FACE=['niko','suya','waa','kiri'],SPOT=[[0,[0,.1,.995]],[0,[.55,.3,.78]],[0,[-.55,.3,.78]],[1,[.55,.35,.76]],[1,[-.55,.35,.76]],[0,[.35,-.2,.91]],[0,[-.35,-.2,.91]]];
function addStamp(k){const S=K.stamps;if(FACE.includes(k)){const i=S.findIndex(q=>FACE.includes(q[2])),old=S[i];if(old?.[2]===k)S.splice(i,1);else if(old)old[2]=k;else S.push([1,[0,.3,.954],k,.95])}
  else{const n=S.filter(q=>!FACE.includes(q[2])).length;const[b,d]=SPOT[n%SPOT.length];S.push([b,V.norm(d),k,b?.9:1.1])}K.restamp();K.b2.qv+=.6;snd.drop();buzz(8);say('指でずらして、うごかせる')}
const stampAt=h=>K.stamps.findLast(q=>(q[0]?K.b2:K.b1)===h.body&&V.dot(V.norm(q[1]),h.d)>(FACE.includes(q[2])?.88:.94));
cv.addEventListener('pointerdown',e=>{wake();if(busy||!C)return;try{cv.setPointerCapture(e.pointerId)}catch{}const x=e.clientX,y=e.clientY,id=e.pointerId;if(mode!=='shape'&&K.t?.mode==='air'){const s=toScreen(V.add(K.t.p,[0,.3,0]));if(Math.hypot(s[0]-x,s[1]-y)<60){K.hop();return}}const h=mode==='mix'?onDough(x,y,.8,1.1):mode==='pound'?onDough(x,y,1.7,.7):near(x,y);
  lastTouch=performance.now();touched=true;
  if(mode==='mix'){if(!h)return;down.set(id,grab(h,x,y,{max:.2,sig:.3}));snd.knead()}
  else if(mode==='pound'){if(h)strike(h)}
  else if(mode==='shape'){if(phase==='split'){if(!sp){const c=toScreen([0,.4,0]);startSplit(h||{d:[x<c[0]?-1:1,0,0],p:[0,.4,0]},id,onPlane(x,y,[0,.4,0],V.norm([0,.75,.65])));snd.press(rec.koshi)}}
    else if(phase==='round'){const g=h?grab(h,x,y,{max:.16,sig:.42}):{};g.rub=onPlane(x,y,[0,.6,0],[0,1,0]);g.path=0;down.set(id,g);snd.knead()}else if(phase==='aim')down.set(id,{aim:1,x,q:[...K.b2.goal]})}
  else if(h){const st=mode==='deco'&&stampAt(h);if(st){down.set(id,{stamp:st});snd.tap();return}
    const g=grab(h,x,y,{max:.62});down.set(id,g);snd.press(rec.koshi);buzz(10);K.shove(h.body,h.v,.35);watch=null}
  else{down.set(id,{orbit:1,x,yaw:cam.yawT})}});
// どちらをなでても、二つとも丸くなる
function rub(g,w){const l=Math.min(.6,Math.hypot(w[0]-g.rub[0],w[2]-g.rub[2])),dx=w[0]-g.rub[0];g.rub=w;g.path+=l;for(const b of[K.b1,K.b2]){b.lump=Math.max(0,b.lump-l*.17);b.tall=Math.min(.95,b.tall+l*.02);b.yaw+=dx*.5;b.dirty=1}
  if(g.path>1.1){g.path=0;snd.knead();const m=K.b1.lump;say(m>.45?'まだ、でこぼこ':m>.02?'つるんとしてきた':'まんまる。「かさねる」へ');$('#lift')?.classList.toggle('pulse',m<=.02)}}
cv.addEventListener('pointermove',e=>{const x=e.clientX,y=e.clientY;if(sp&&sp.id===e.pointerId){moveSplit(onPlane(x,y,[0,.4,0],V.norm([0,.75,.65])));return}
  const g=down.get(e.pointerId);if(!g)return;lastTouch=performance.now();if(g.stamp){const h=pick(x,y);if(h&&h.d[1]>-.6){g.stamp[0]=h.body===K.b2?1:0;g.stamp[1]=h.d.map(v=>+v.toFixed(3));stampDirty=true}return}if(g.orbit){cam.yawT=Math.max(-2.6,Math.min(2.6,g.yaw-(x-g.x)*.008));return}
  if(g.aim){const p=onPlane(x,y,K.b2.pos,[0,0,1]),q=onPlane(g.x,y,K.b2.pos,[0,0,1]);const m=.5*K.b1.size;K.b2.goal[0]=Math.max(-m,Math.min(m,g.q[0]+p[0]-q[0]));return}
  const d=Math.hypot(x-g.x,y-g.y);g.moved=Math.max(g.moved,d);
  if(g.rub){rub(g,onPlane(x,y,[0,.6,0],[0,1,0]));if(!g.t)return}
  if(mode==='mix'||mode==='shape'){const h=mode==='mix'?onDough(x,y,.8,1.1):pick(x,y);if(!h||h.body!==g.b)return;const a=toUv(g.last.d),b=toUv(h.d),v=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...v);if(l<.004)return;const k=Math.min(1,.12/l);
    if(mode==='mix'){g.b.flow(b,[v[0]*k,v[1]*k],.15,.08);g.sl=(g.sl||0)+l;if(g.sl>.16){g.sl=0;snd.knead()}K.shove(g.b,h.v,.3)}
    g.b.lift(g.t);const dep=g.t.depth;g.t=g.b.press(h.d,(mode==='mix'?.3:.42)*g.b.size,{max:g.t.max,depth:dep});g.last=h;return}
  const w=onPlane(x,y,g.p,g.n);const dv=V.sub(w,g.p);g.t.drag=g.b.toLocal(V.add(dv,V.mul(C.f,-.4*Math.max(0,V.len(dv)-.12))));const l=V.len(g.t.drag)/g.b.size;if(l>.8&&!g.st){g.st=1;snd.release(rec.koshi)}if(l<.4)g.st=0});
function up(e){const id=e.pointerId;if(sp&&sp.id===id)return endSplit();const g=down.get(id);if(!g)return;down.delete(id);if(g.orbit||g.stamp)return;if(g.aim)return dropIt();if(!g.t)return;g.b.lift(g.t);
  if(mode==='play'||mode==='home'||mode==='deco'){snd.release(rec.koshi);buzz(6);const l=V.len(g.t.drag);if(l>.35){const b=g.b.uvBasis(g.h.d),dx=V.dot(g.t.drag,b.x)*.05,dy=V.dot(g.t.drag,b.y)*.05;g.b.flow(b.u,[b.i[0]*dx+b.i[1]*dy,b.i[2]*dx+b.i[3]*dy],.12,.01)}
    if(!down.size&&(g.t.age>.5||l>.6))watch=performance.now()}}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());

// ---- ボタン ----
let hugAt=0;
// ちょんと触れただけでも、しっかりつぶれるまで待つ
const hug=on=>{if(hugOn===on)return;if(on)hugAt=performance.now();else{const w=420-(performance.now()-hugAt);if(w>0){setTimeout(()=>hug(false),w);return}}hugOn=on;if(on){wake();snd.press(1);buzz(30);watch=null}else{snd.release(rec.koshi);watch=performance.now()}};
document.addEventListener('pointerdown',e=>{if(e.target.closest('#hug')){e.preventDefault();hug(true)}});for(const k of['pointerup','pointercancel','blur'])window.addEventListener(k,()=>hug(false));
document.addEventListener('keydown',e=>{if(e.target.id==='mochiName')return;if((e.key===' '||e.key==='Enter')&&e.target.id==='hug'){e.preventDefault();hug(true)}else if(e.key===' '&&e.target===document.body){e.preventDefault();if(e.repeat)return;if(mode==='pound'){wake();touched=true;lastTouch=performance.now();const a=Math.random()*6.28,q=K.b1.ray([Math.cos(a)*.3,6,Math.sin(a)*.3],[0,-1,0]);if(q)strike(q)}else if(mode==='play'||mode==='home')hug(true)}});document.addEventListener('keyup',()=>hug(false));
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||busy)return;wake();lastTouch=performance.now();const d=b.dataset;
  if(b.id!=='hug'&&b.id!=='water'&&!d.add&&!d.st)snd.tap();
  if(d.add){if(d.add[0]==='#')addPaint(d.add);else addPart(d.add)}
  else if(d.tab){tab=d.tab;decoPanel();if(tab==='st')say('おすと、はれる');else if(tab==='top')say('のせただけなので、強くにぎると落ちる');else say('おすだけで、かざれる')}
  else if(d.top){K.setTop(d.top);K.wake(0);K.b2.qv+=.7;snd.drop();if(d.top==='suzu')snd.bell();paint()}
  else if(d.acc){K.acc[d.acc]=K.acc[d.acc]?0:1;K.dress();K.pose();K.b2.qv+=1.2;snd.drop();paint()}
  else if(d.st){addStamp(d.st);paint()}
  else if(d.bg){setBg(d.bg);paint()}
  else if(d.id){const r=all().find(x=>x.id===d.id);if(r&&cur!==r)fade(()=>show(r))}
  else switch(b.id){
    case'make':rec=blank();fade(()=>enter('mix'));break;
    case'cont':rec={...store.draft.rec};fade(()=>enter(store.draft.step,{resume:true}));break;
    case'next':next();break;case'wash':rec.parts={};K.b1.parts=[];K.b1.glit=0;K.b1.blank();spot=0;K.b1.qv+=3;break;
    case'flat':for(const o of[K.b1,K.b2]){o.tall=Math.max(.48,o.tall-.1);o.qv+=5;o.dirty=1}snd.press(rec.koshi);say('おすたびに、ひらたく');break;case'water':water();break;case'auto':tear(.3);break;case'lift':lift();break;case'dropIt':dropIt();break;
    case'undo':K.stamps.pop();K.restamp();paint();break;
    case'save':{const n=$('#mochiName').value.trim();const{fresh,hits,dirty,...r}=rec;r.name=n||'ななしの餅';r.at=r.at||Date.now();thumbs.delete(r.id);store.save(r);store.setDraft(null);cur=r;rec=r;fanfare();fade(()=>enter('home'));break}
    case'toHome':if(mode==='mix'){rec.tex=K.b1.save().url;commit('mix')}else if(mode==='deco'){takeDeco();commit('deco')}else if(mode==='pound'){rec.tex=K.b1.save().url;commit('pound')}cur=null;fade(()=>enter('home'));break;
    case'edit':rec={...cur,fresh:1};fade(()=>enter('deco',{resume:true}));break;
    case'del':if(!delAsk){delAsk=true;paint()}else{store.remove(cur.id);cur=null;fade(()=>enter('home'))}break;
    case'mute':audio.mute=!audio.mute;b.innerHTML=svg(audio.mute?'off':'on');break}});
K.onDrop=()=>{say(K.top==='none'?'':'ころん。さわると、のせ直せる');snd.release(.4)};
addEventListener('pagehide',()=>{if(mode==='mix'||mode==='pound'){rec.tex=K.b1.save().url;commit(mode)}else if(mode==='deco'){takeDeco();commit('deco')}});

// ---- 毎フレーム ----
function tick(dt){const b=K.b1,q=K.b2,now=performance.now();if(stampDirty){stampDirty=false;K.restamp()}
  if(mode==='pound'){kine.t+=dt;const T=.085;if(kine.t<T){const k=kine.t/T;kine.a=.62*(1-k*k)}else{if(!kine.done&&kine.hit){kine.a=0;impact()}const u=Math.min(1,(kine.t-T-.05)/.3);if(u>0)kine.a=.62*(1-(1-u)**2);if(kine.touch){const s=kine.t-T;if(s>.05){kine.touch.max=0;kine.touch.depth*=.8;kine.touch.drag=[0,Math.min(.75,(s-.05)*6)*(1-rec.wet*.85),0]}if(s>.05+.17*(1.1-rec.wet)){b.lift(kine.touch);kine.touch=null;if(rec.wet<.5)snd.peel()}}}
    const tt=.84-.34*pd.flat;if(Math.abs(b.tall-tt)>.004){b.tall+=(tt-b.tall)*Math.min(1,dt*9);b.dirty=1}if(pd.fold>0){pd.fold-=dt;b.yaw+=dt*5.4}else if(kine.q&&kine.t>=.2)strike(kine.q);else if(pd.flat>.6&&kine.t>.5)fold()}
  if(mode==='shape'&&phase==='fall')falling(dt);
  for(const o of[b,q])if(o.dirty){o.dirty=0;o.shape()}
  if(mode==='play'||mode==='home'){const t=hugOn?.42:0;for(const o of[b,q]){o.hug+=(t-o.hug)*Math.min(1,dt*(hugOn?6:26))}}
  drops=drops.filter(d=>{d.t+=dt;d.v[1]-=d.g*dt;for(let c=0;c<3;c++)d.p[c]+=d.v[c]*dt;return d.t<d.l});
  if(watch&&!down.size&&!hugOn&&(mode==='play'||mode==='home')){const s=(now-watch)/1000;let m=Math.max(Math.abs(b.q)*1.4,Math.abs(q.q)*1.4);for(const o of[b,q])for(let i=0;i<o.n*3;i+=9)m=Math.max(m,Math.abs(o.disp[i]),Math.abs(o.disp[i+1]));if(m<.05){if(s>.4&&K.t?.mode!=='air')say(`元に戻るまで ${s.toFixed(1)}秒`);watch=null}}}
function scene(R){
  if(mode==='mix'){R.floor([[0,0,1.5,.5]]);R.prop(P.bowl,R.I,{gloss:1});R.prop(P.bowlLine,R.I,{gloss:.6})}
  else if(mode==='pound'){R.floor([[0,0,1.65,.55]]);R.prop(P.usu,R.I,{wood:1,gloss:.25});R.prop(P.usuBand,R.I,{gloss:.2});
    const p=kine.p,a=Math.max(0,kine.a),dir=-.42,L=3.6;R.prop(P.kine,M.mul(M.mul(M.mul(M.at(p[0],p[1]-.12,p[2]),M.rot([0,1,0],dir)),M.mul(M.at(L,.8,0),M.rot([0,0,-1],a))),M.at(-L,-.8,0)),{wood:1,gloss:.25})}
  else if(mode==='shape'){R.prop(P.board,M.at(0,-.085,0),{wood:2,gloss:.2});R.prop(P.flour,R.I,{gloss:0});R.floor([])}
  else{R.floor([[0,0,1.25,.5]]);R.prop(P.sanpo,R.I,{wood:2,gloss:.2});R.prop(P.sanpoHole,R.I,{gloss:0});R.prop(P.paper,R.I,{gloss:.05})}
  K.draw(R);drawFx()}
// ---- 指のお手本 ----
const gh=$('#gh');let ghKind='';
function guide(){const now=performance.now(),wait=touched?4500:900;let k='',at=null;const el=q=>{const e=$(q);if(!e)return null;const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
  if(!busy&&!down.size&&!sp&&now-lastTouch>wait){const mid=toScreen(K.b1.pos.map((v,i)=>i===1?v+K.b1.H*.6:v));
    if(mode==='mix'){if(K.b1.ink)[k,at]=touched?['tap',el('#next')]:['rub',mid];else[k,at]=['tap',el('[data-add]')]}
    else if(mode==='pound')[k,at]=rec.koshi>=1?['tap',el('#next')]:['tap',mid];
    else if(mode==='shape')[k,at]=phase==='split'?['pull',mid]:phase==='round'?(K.b1.lump>.02?['rub',mid]:['tap',el('#lift')]):phase==='aim'?['sway',toScreen(K.b2.pos)]:phase==='done'?['tap',el('#next')]:['',null];
    else if((mode==='home'||mode==='play')&&!touched)[k,at]=['pull',mid]}
  if(!at)k='';if(k!==ghKind){ghKind=k;gh.className=k}if(k){gh.style.left=at[0]+'px';gh.style.top=at[1]+'px'}}
let last=0,acc=0;
function size(){const r=Math.min(2,devicePixelRatio||1),w=Math.round(cv.clientWidth*r),h=Math.round(cv.clientHeight*r);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(busy&&!C)return;size();time+=dt;
  if(ready){acc+=dt;let n=0;while(acc>=1/120&&n++<6){tick(1/120);K.step(1/120);acc-=1/120}if(n>6)acc=0;K.pose()}
  C=camera(first?1:1-Math.exp(-dt*7));first=false;if(ready){R.frame(C,bounce,scene);guide()}}
let ready=false,first=true;
if(location.hostname==='localhost')window.T={K,store,get mode(){return mode},get rec(){return rec},get phase(){return phase},get C(){return C},toScreen,R,get kine(){return kine},get pd(){return pd}};
(async()=>{try{await Promise.race([document.fonts.load('80px "Mochiy Pop One"','寿福'),new Promise(r=>setTimeout(r,1500))])}catch{}
  makeIcons();cur=null;await enter('home');ready=true;requestAnimationFrame(loop);
  store.onchange=()=>{if(mode==='home'){if(!all().some(r=>r.id===cur?.id))cur=null;paint();all().forEach(thumb)}};store.connect()})();
