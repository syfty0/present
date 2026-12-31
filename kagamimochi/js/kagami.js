// レシピから鏡餅を組み立て、動かし、描く
import{V,M}from'./gl.js';import{Body,ICO,toUv,fromUv,absorb}from'./body.js';import{Cord,Shide}from'./props.js';import{snd,buzz}from'./audio.js';
export const BASE=1.15,TRAY=.95;
export const PAINT=[['べに','#d8233f'],['だいだい','#f2701d'],['やまぶき','#f7b718'],['まっちゃ','#6d9a2e'],['あさぎ','#1fa3b0'],['あい','#2450a8'],['ふじ','#8d63c4'],['さくら','#f48fae'],['すみ','#2a2730'],['しろ','#ffffff']];
export const ING={
  spangle:{name:'スパンコール',s:.062,m:1,c:['#ff5f8f','#ffd24a','#5fd6e8','#c58bff','#ff8a4a']},
  star:{name:'ほしラメ',s:.066,m:1,c:['#ffd95e','#f3f3ff','#ffb1d0']},
  flake:{name:'金ぱく',s:.064,m:1,c:['#ffcb3d','#f7b92b','#ffe08a']},
  bead:{name:'ビーズ',s:.046,m:0,c:['#ff5470','#ffd84d','#47c3e6','#ffffff','#7ed067']},
  puff:{name:'あられ',s:.062,m:0,c:['#ffb7cb','#fff6df','#bfe0a0','#ffe08c']},
  bean:{name:'あずき',s:.066,m:0,c:['#7a2230','#64202b','#8c2c38']},
  flower:{name:'うめの花',s:.074,m:0,c:['#ff6f97','#ffd0dd','#ffffff']},
  glit:{name:'ラメ粉',s:0}};
export const TOPS={daidai:'だいだい',ichigo:'いちご',suzu:'すず',daruma:'だるま',ume:'うめ',none:'なし'};
export const ACC={cord:'水引',shide:'紙垂',fan:'おうぎ',fern:'うらじろ'};
const E='#2b1a18',eye=(c,x,y,r)=>{c.fillStyle=E;c.beginPath();c.ellipse(x,y,r,r*1.18,0,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x-r*.3,y-r*.42,r*.34,0,7);c.fill()},
  line=(c,w,f,col=E)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();f();c.stroke()},
  cheek=(c,x,y,r=.15)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,92,116,.75)');g.addColorStop(1,'rgba(255,92,116,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
const petal=(c,r,col)=>{c.fillStyle=col;for(let k=0;k<5;k++){const a=k*1.2566-1.5708;c.beginPath();c.arc(Math.cos(a)*r*.56,Math.sin(a)*r*.56,r*.46,0,7);c.fill()}};
const word=t=>c=>{c.fillStyle='#d8281f';c.beginPath();c.arc(0,0,.62,0,7);c.fill();c.fillStyle='#fff8ea';c.font='900 82px "Mochiy Pop One","Hiragino Maru Gothic ProN",sans-serif';c.textAlign='center';c.textBaseline='middle';c.save();c.scale(.01,.01);c.fillText(t,0,5);c.restore()};
export const STAMPS={
  niko:{name:'にっこり',s:.42,f(c){eye(c,-.42,-.05,.1);eye(c,.42,-.05,.1);line(c,.05,()=>{c.moveTo(-.13,.08);c.quadraticCurveTo(-.06,.2,0,.09);c.quadraticCurveTo(.06,.2,.13,.08)});cheek(c,-.66,.16);cheek(c,.66,.16)}},
  suya:{name:'すやすや',s:.42,f(c){for(const s of[-1,1])line(c,.055,()=>{c.arc(s*.42,-.08,.13,.25,2.9)});c.fillStyle='#c33b45';c.beginPath();c.ellipse(0,.16,.05,.065,0,0,7);c.fill();cheek(c,-.64,.17);cheek(c,.64,.17)}},
  waa:{name:'わあい',s:.42,f(c){for(const s of[-1,1])line(c,.055,()=>{c.moveTo(s*.55,-.18);c.lineTo(s*.33,-.06);c.lineTo(s*.55,.05)});c.fillStyle='#a92a37';c.beginPath();c.moveTo(-.17,.08);c.quadraticCurveTo(0,.12,.17,.08);c.quadraticCurveTo(.13,.36,0,.36);c.quadraticCurveTo(-.13,.36,-.17,.08);c.fill();cheek(c,-.7,.16);cheek(c,.7,.16)}},
  kiri:{name:'きりっ',s:.42,f(c){for(const s of[-1,1]){line(c,.075,()=>{c.moveTo(s*.2,-.2);c.quadraticCurveTo(s*.42,-.36,s*.64,-.27)});eye(c,s*.4,0,.09)}line(c,.055,()=>{c.moveTo(-.11,.21);c.quadraticCurveTo(0,.14,.11,.21)})}},
  hoho:{name:'ほっぺ',s:.3,f(c){cheek(c,0,0,.6);line(c,.05,()=>{for(const x of[-.2,0,.2]){c.moveTo(x+.05,-.13);c.lineTo(x-.05,.13)}},'rgba(214,52,80,.8)')}},
  ume:{name:'うめ',s:.24,f(c){petal(c,.8,'#e8385f');c.fillStyle='#ffd95a';c.beginPath();c.arc(0,0,.17,0,7);c.fill();line(c,.035,()=>{for(let k=0;k<5;k++){const a=k*1.2566-1.57;c.moveTo(Math.cos(a)*.2,Math.sin(a)*.2);c.lineTo(Math.cos(a)*.42,Math.sin(a)*.42)}},'#ffd95a')}},
  kotobuki:{name:'寿',s:.34,f:word('寿')},fuku:{name:'福',s:.34,f:word('福')}};
export const rng=s=>()=>((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0),((s^s>>>14)>>>0)/4294967296);

export class Kagami{
  constructor(R,P){this.R=R;this.P=P;this.b1=new Body(R);this.b2=new Body(R);this.cords=[['#d92f24',-.62],['#fffaf0',-.55],['#e8b737',-.48]].map(([c,y])=>[new Cord(R,c),y]);this.shide=new Shide(R);this.buf={};for(const k in P.part)this.buf[k]=new Float32Array(600*12);
    this.two=false;this.stacked=false;this.acc={};this.top='none';this.stamps=[];this.quiet=false}
  sizes(ratio){this.ratio=ratio;this.b1.size=BASE*Math.cbrt(1-ratio);this.b2.size=BASE*Math.cbrt(Math.max(.02,ratio))}
  // ---- 粒 ----
  part(b,kind,v,rn=Math.random){const I=ING[kind],j=ICO.nb[v*6+(rn()*ICO.cnt[v]|0)];b.parts.push({kind,v,j,f:rn()*.6,s:I.s*(.8+rn()*.45),sp:rn()*6.28,tx:(rn()-.5)*1.1,tz:(rn()-.5)*1.1,l:rn()*.5-.12,col:I.c[rn()*I.c.length|0],m:I.m,q:null});const p=b.parts[b.parts.length-1];p.c=[1,3,5].map(i=>parseInt(p.col.slice(i,i+2),16)/255);return p}
  scatter(parts,seed=1,split){const rn=rng(seed);for(const b of[this.b1,this.b2])b.parts=[];for(const k in parts){if(!this.P.part[k])continue;const n=Math.min(170,parts[k]),n2=split?Math.round(n*split*1.25):0;for(let i=0;i<n;i++){const b=i<n2?this.b2:this.b1;let v,t=0;do v=rn()*ICO.n|0;while((ICO.dir[v*3+1]<-.72)&&t++<9);this.part(b,k,v,rn)}}
    for(const b of[this.b1,this.b2])b.glit=Math.min(1,(parts.glit||0)/60)}
  // 指の下の粒は外へ逃げ、そのまま居場所が変わる
  shove(b,v0,amt){const D=ICO.dir,x=D[v0*3],y=D[v0*3+1],z=D[v0*3+2];for(const p of b.parts){const o=p.v*3,d=D[o]*x+D[o+1]*y+D[o+2]*z;if(d<.86||Math.random()>amt)continue;let best=p.v,bd=d;for(let k=0;k<ICO.cnt[p.v];k++){const q=ICO.nb[p.v*6+k]*3,e=D[q]*x+D[q+1]*y+D[q+2]*z;if(e<bd&&D[q+1]>-.75){bd=e;best=q/3}}if(best!==p.v){p.j=p.v;p.v=best;p.f=Math.random()*.4}}}
  // ---- 重ね・飾り ----
  seat(off){const b=this.b1,D=ICO.dir;this.off=off;b.seat=off;b.dimple=.1*b.size;b.shape();const r=b.rest;let ix=[],w=this.b2.size*.62;for(let i=0;i<b.n;i++)if(D[i*3+1]>.15&&Math.hypot(r[i*3]-off[0],r[i*3+2]-off[1])<w)ix.push(i*3);if(ix.length<6){ix=[];for(let i=0;i<b.n;i++)if(D[i*3+1]>.94)ix.push(i*3)}this.seatIx=ix;this.stacked=true;this.two=true}
  seatPos(){const{out,nrm}=this.b1,p=[0,0,0],n=[0,0,0];for(const i of this.seatIx)for(let c=0;c<3;c++){p[c]+=out[i+c];n[c]+=nrm[i+c]}const k=1/this.seatIx.length;return[V.mul(p,k),V.norm(n)]}
  dress(){const{b1,b2}=this;b2.cord=this.acc.cord?.07:0;b2.cordY=-.55;b1.shape();b2.shape();if(this.acc.cord)for(const[c,y]of this.cords)c.pin(b2,y);this.shide.pin(b1);this.kBow=b2.pin(V.norm([0,-.55,.835]));this.kTop=b2.pin([0,1,0]);this.kFan=b2.pin(V.norm([0,.86,-.5]));this.restamp()}
  restamp(){for(const b of[this.b1,this.b2])b.clearStamps();for(const[i,d,k,s]of this.stamps)if(STAMPS[k])(i?this.b2:this.b1).stamp(d,STAMPS[k].s*(s||1),STAMPS[k].f);this.b1.upDec();this.b2.upDec()}
  setTop(k){this.top=k;this.t={mode:'on',off:[0,0],ov:[0,0],y:null,vy:0,p:[0,0,0],v:[0,0,0],r:M.at(0,0,0),t:0}}
  async build(r,{live}={}){
    const{b1,b2}=this;for(const b of[b1,b2]){b.up=[0,1,0];b.dimple=0;b.feel(r.koshi,r.wet)}
    this.sizes(r.ratio);b1.tall=r.tall[0];b2.tall=r.tall[1];b1.lump=r.lump[0];b2.lump=r.lump[1];
    if(!live){if(r.tex){const im=new Image();im.src=r.tex;await im.decode();b1.load(im)}else{b1.blank();for(const o of r.mk||[]){if(o[0]==='p')b1.pat({k:1,a:[o[1],o[2]],r:o[3],q:o[1]*20,c:absorb(o[4])});else if(o[0]==='d')b1.flow([o[1]+o[3]/2,o[2]+o[4]/2],[o[3],o[4]],o[5],.02);else b1.pat({k:3,r:o[1],q:o[2]})}}b2.copyFrom(b1,2.1,.86)}
    this.stamps=(r.stamps||[]).map(s=>[...s]);this.acc={...r.acc};this.scatter(r.parts||{},r.seed||5,r.ratio);
    b1.floor=()=>TRAY;b2.floor=()=>TRAY;b1.base=TRAY;b1.goal=[0,TRAY,0];b1.yaw=b2.yaw=0;b1.calm();b2.calm();this.seat(r.off||[0,0]);this.dress();this.setTop(r.top||'none');
    b1.step(.001);b1.pose();const[p,n]=this.seatPos();b2.goal=V.add(p,V.mul(n,-.03));b2.pos=[...b2.goal];b2.base=b2.goal[1];b2.up=n;b2.step(.001);b2.pose();this.wake(0);return this}
  wake(dt){ // 橙など、のせただけの物の動き
    const t=this.t,b=this.b2;if(!t||this.top==='none'||!this.stacked)return;const o=this.P.top[this.top],s=b.size/.8,r=o.r*s,sup=b.at(this.kTop),n=V.norm(b.at(this.kTop,b.nrm));sup[1]-=.02;
    if(t.y===null||!dt){t.y=sup[1];t.py=sup[1];t.vy=0;t.p=[...sup];t.r=M.frame(n,[0,0,0]);return}
    if(t.mode==='on'){const sv=Math.max(-5,Math.min(5,(sup[1]-t.py)/dt));t.py=sup[1];t.vy-=15*dt;t.y+=t.vy*dt;let c=false;if(t.y<=sup[1]){c=true;if(this.top==='suzu'&&sv-t.vy>1.1&&!this.quiet)snd.bell(.05);t.y=sup[1];t.vy=Math.max(t.vy,sv)}
      const m=Math.hypot(n[0],n[2]);for(const[i,a]of[[0,0],[1,2]]){if(c)t.ov[i]=m>.34?t.ov[i]+n[a]*11*dt:t.ov[i]*.88-t.off[i]*2.5*dt;t.off[i]+=t.ov[i]*dt}
      t.p=[sup[0]+t.off[0],t.y,sup[2]+t.off[1]];t.r=M.frame(V.norm(V.add(n,[t.off[0]*1.2,0,t.off[1]*1.2])),[0,0,0]);
      if(Math.hypot(...t.off)>.4*b.size||t.y-sup[1]>.38){t.mode='air';t.t=0;t.v=[t.ov[0]*1.3+b.pv[0]*.3+(Math.random()-.5)*.9,t.vy*.9,t.ov[1]*1.3+b.pv[2]*.3+.5+Math.random()*.5];this.onDrop?.()}}
    else if(t.mode==='air'){t.t+=dt;t.v[1]-=13*dt;t.p=V.add(t.p,V.mul(t.v,dt));const c=[t.p[0],t.p[1]+r,t.p[2]];
      for(const q of[this.b2,this.b1]){const a=q.size*1.22*(1+Math.max(0,q.q)*.5),h=q.H*.5*(1-q.q),m=[q.pos[0]+q.lx*.5,q.pos[1]+h,q.pos[2]],e=[(c[0]-m[0])/(a+r),(c[1]-m[1])/(h+r),(c[2]-m[2])/(a+r)],l=Math.hypot(...e);if(l<1&&l>.01){const g=V.norm([e[0]/(a+r),e[1]/(h+r),e[2]/(a+r)]),w=V.dot(t.v,g);for(let k=0;k<3;k++)t.p[k]+=e[k]/l*(1-l)*[a+r,h+r,a+r][k]*.6;if(w<0){t.v=V.add(t.v,V.mul(g,-w*1.35));q.lvx-=g[0]*.8}}}
      const inT=Math.abs(t.p[0])<1.6&&Math.abs(t.p[2])<1.6,f=inT&&t.p[1]>TRAY-.3?TRAY+.0:0;if(t.p[1]<f){t.p[1]=f;if(t.v[1]<-.7){if(!this.quiet){if(this.top==='suzu')snd.bell(.07);else snd.bounce(-t.v[1])}t.v[1]*=-.46}else t.v[1]=0;const k=Math.exp(-dt*1.6);t.v[0]*=k;t.v[2]*=k}
      if(Math.abs(t.p[0])>1.95)t.v[0]=-Math.sign(t.p[0])*Math.abs(t.v[0])*.5;if(t.p[2]>2.3)t.v[2]=-Math.abs(t.v[2])*.5;if(t.p[2]<-1.6)t.v[2]=Math.abs(t.v[2])*.5;
      const sp=Math.hypot(t.v[0],t.v[2]);if(sp>.02)t.r=M.mul(M.rot([t.v[2],0,-t.v[0]],sp*dt/r),t.r);if(t.t>4.2)this.hop()}
    else{t.t+=dt/.62;const k=Math.min(1,t.t),e=k*k*(3-2*k);for(let c=0;c<3;c++)t.p[c]=t.f[c]*(1-e)+sup[c]*e;t.p[1]+=Math.sin(k*Math.PI)*1.1+(1-e)*0;const T=M.frame(n,[0,0,0]);const g=[0,4].map(o=>V.norm([0,1,2].map(c=>t.r[o+c]*(1-e)+T[o+c]*e+1e-4)));const x=g[0],z=V.norm(V.cross(x,g[1]));t.r=M.basis(x,V.cross(z,x),z,[0,0,0]);if(k>=1){Object.assign(t,{mode:'on',off:[0,0],ov:[0,0],y:sup[1],py:sup[1],vy:-1});b.qv+=1.6;b.kick(this.kTop[0]/3,[0,-1.5,0]);if(!this.quiet)snd.drop()}}}
  hop(){const t=this.t;if(t.mode==='air'){t.mode='hop';t.t=0;t.f=[...t.p]}}
  step(dt){const{b1,b2}=this;if(this.stacked){b1.burden=b2.F*.45;if(dt){const[p,n]=this.seatPos();b2.goal=V.add(p,V.mul(n,-.03));b2.up=V.norm(V.add(V.mul(b2.up,1-Math.min(1,dt*16)),V.mul(n,Math.min(1,dt*16))));b2.base=p[1]-.05}}else b1.burden=0;
    b1.step(dt);if(this.two)b2.step(dt);if(this.stacked)this.wake(dt)}
  pose(){const{b1,b2}=this;b1.pose();if(this.two)b2.pose();
    if(this.stacked){if(this.acc.cord)for(const[c]of this.cords)c.update();if(this.acc.shide)this.shide.update()}
    this.cnt={};for(const b of this.two?[b1,b2]:[b1]){const A=b.out,N=b.nrm;for(const p of b.parts){const n=this.cnt[p.kind]||0;if(n>=600)continue;const v=p.v*3,j=p.j*3,f=p.f,P=[0,1,2].map(c=>A[v+c]*(1-f)+A[j+c]*f);if(!p.q)p.q=[0,0,0];
        // 動くときは滑って移る
        const w=[0,1,2].map(c=>N[v+c]);if(p.lv!==p.v){if(p.lv!==undefined){const o=p.lv*3;for(let c=0;c<3;c++)p.q[c]=A[o+c]-A[v+c]}p.lv=p.v}for(let c=0;c<3;c++)p.q[c]*=.86;
        this.buf[p.kind].set([P[0]+p.q[0]+w[0]*p.s*p.l,P[1]+p.q[1]+w[1]*p.s*p.l,P[2]+p.q[2]+w[2]*p.s*p.l,p.s,w[0]+p.tx*.55,w[1]+(p.tz-p.tx)*.25,w[2]+p.tz*.55,p.sp,...p.c,p.m],n*12);this.cnt[p.kind]=n+1}}}
  draw(R){const{b1,b2,P}=this;R.body(b1);if(this.two)R.body(b2);for(const k in this.cnt)R.inst(P.part[k],this.buf[k],this.cnt[k]);if(!this.stacked)return;const s=b2.size/.8;
    if(this.acc.cord){for(const[c]of this.cords)R.prop(c.m,R.I,{gloss:.6});const n=V.norm(b2.at(this.kBow,b2.nrm)),x=V.norm(V.cross([0,1,0],n));R.prop(P.bow,M.basis(x,V.cross(n,x),n,b2.at(this.kBow),s*.74),{gloss:.6})}
    if(this.acc.shide)R.prop(this.shide.m,R.I,{gloss:.1});
    if(this.acc.fan){const n=V.norm(b2.at(this.kFan,b2.nrm));R.prop(P.fan,M.frame(V.norm([n[0]*.8,1,n[2]*.35]),V.add(b2.at(this.kFan),[0,-.1,0]),s*1.02),{gloss:.25})}
    if(this.acc.fern)R.prop(P.fern,M.at(0,TRAY+.02,0,1),{gloss:.35});
    if(this.top!=='none'){const t=this.t,o=P.top[this.top],r=o.r*s,m=M.mul(M.mul(M.at(t.p[0],t.p[1]+r,t.p[2]),t.r),M.at(0,-r,0,s));for(const[g,k]of o.m)R.prop(g,m,k)}}
}
export const SAMPLES=[
  {id:'s1',name:'はつゆめ',sample:1,koshi:.85,wet:.5,ratio:.31,tall:[.8,.86],lump:[0,0],off:[0,0],seed:4,bg:'shu',top:'daidai',acc:{cord:1,shide:1,fern:1},parts:{flake:26},mk:[['p',.33,.36,.13,'#f48fae'],['p',.66,.6,.12,'#f48fae'],['p',.4,.72,.07,'#f7b718'],['d',.35,.4,.24,.1,.2],['d',.6,.62,-.22,-.12,.2],['w',1.1,.8],['d',.5,.3,.05,.25,.18]],stamps:[[1,[0,.3,.954],'niko',.95]]},
  {id:'s2',name:'よふけ',sample:1,koshi:.95,wet:.75,ratio:.27,tall:[.74,.8],lump:[0,0],off:[.06,0],seed:9,bg:'kin',top:'suzu',acc:{cord:1},parts:{star:46,spangle:26,glit:46},mk:[['p',.5,.5,.6,'#2450a8'],['p',.3,.4,.15,'#8d63c4'],['p',.68,.62,.15,'#ffffff'],['d',.3,.4,.28,.1,.2],['w',1.4,1],['d',.6,.6,-.2,-.16,.2]],stamps:[[1,[0,.3,.954],'suya',.95]]},
  {id:'s3',name:'まめ福',sample:1,koshi:.35,wet:.3,ratio:.36,tall:[.86,.92],lump:[.12,.1],off:[-.05,0],seed:22,bg:'sakura',top:'daruma',acc:{fan:1,fern:1},parts:{bean:34,puff:14},mk:[['p',.5,.5,.6,'#b9cf7a'],['p',.6,.4,.16,'#6d9a2e'],['d',.6,.4,-.2,.16,.2],['w',.8,.8]],stamps:[[0,[-.0,.12,.993],'fuku',1]]}];
