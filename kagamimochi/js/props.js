// 道具と飾りの造形
import{V,M}from'./gl.js';
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
class G{constructor(){this.v=[];this.i=[]}
  vert(p,n,c){this.v.push(...p,...n,...c);return this.v.length/9-1}
  add(g,m){const o=this.v.length/9;for(let k=0;k<g.v.length;k+=9){const p=g.v.slice(k,k+3),n=g.v.slice(k+3,k+6),t=(a,w)=>[0,1,2].map(r=>m[r]*a[0]+m[4+r]*a[1]+m[8+r]*a[2]+w*m[12+r]);this.v.push(...(m?t(p,1):p),...(m?V.norm(t(n,0)):n),g.v[k+6],g.v[k+7],g.v[k+8])}g.i.forEach(x=>this.i.push(x+o));return this}
  make(R,inst){const d=new Float32Array(this.v);return inst?R.instMesh(d,this.i):R.mesh(d,this.i)}}
// 回転体。pr=[半径,高さ,色?]
function lathe(pr,seg=40,col='#ffffff',wave){const g=new G(),W=seg+1;let c=rgb(col);
  pr.forEach((p,j)=>{if(p[2])c=rgb(p[2]);const a=pr[Math.max(0,j-1)],b=pr[Math.min(pr.length-1,j+1)],n=V.norm([b[1]-a[1],a[0]-b[0],0]);
    for(let s=0;s<=seg;s++){const t=s/seg*Math.PI*2,k=wave?wave(t,p[1]):1;g.vert([Math.sin(t)*p[0]*k,p[1],Math.cos(t)*p[0]*k],[Math.sin(t)*n[0],n[1],Math.cos(t)*n[0]],c)}
    if(j)for(let s=0;s<seg;s++){const q=(j-1)*W+s;g.i.push(q,q+1,q+W,q+1,q+W+1,q+W)}});return g}
const ball=(r,col,sy=1,seg=20,wave)=>{const p=[];for(let i=0;i<=12;i++){const t=i/12*Math.PI;p.push([Math.sin(t)*r,-Math.cos(t)*r*sy])}return lathe(p,seg,col,wave)};
function box(w,h,d,col){const g=new G(),c=rgb(col);for(const[n,u,v]of[[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]]){
    const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>g.vert([0,1,2].map(k=>(n[k]+u[k]*a+v[k]*b)*[w,h,d][k]/2),n,c));g.i.push(q[0],q[1],q[2],q[0],q[2],q[3])}return g}
function poly(pts,col,n=[0,0,1]){const g=new G(),c=rgb(col);pts.forEach(p=>g.vert(p,n,c));for(let i=1;i<pts.length-1;i++)g.i.push(0,i,i+1);return g}
function tube(pts,r,col,seg=8,taper){const g=new G(),c=rgb(col);let pn=[0,0,1];pts.forEach((p,j)=>{const t=V.norm(V.sub(pts[Math.min(pts.length-1,j+1)],pts[Math.max(0,j-1)]));let u=V.cross(t,pn);if(V.len(u)<.1)u=V.cross(t,[0,1,0]);u=V.norm(u);const v=V.cross(u,t);pn=v;const k=taper?taper(j/(pts.length-1)):1;
    for(let s=0;s<=seg;s++){const a=s/seg*6.2832,n=V.add(V.mul(u,Math.cos(a)),V.mul(v,Math.sin(a)));g.vert(V.add(p,V.mul(n,r*k)),n,c)}if(j)for(let s=0;s<seg;s++){const q=(j-1)*(seg+1)+s;g.i.push(q,q+1,q+seg+1,q+1,q+seg+2,q+seg+1)}});return g}
// 反りのある葉
function leaf(l,w,col,bend=.25,col2=col){const g=new G(),a=rgb(col),b=rgb(col2),N=8;for(let j=0;j<=N;j++){const t=j/N,hw=w*Math.sin(Math.PI*Math.pow(t,.75))*.5+.004,y=bend*t*t*l;for(const s of[-1,0,1])g.vert([s*hw,-y+(s?.12*hw:0)+.02,t*l],V.norm([s*.35,1,bend*t]),s?a:b);if(j)for(const s of[0,1]){const q=(j-1)*3+s;g.i.push(q,q+1,q+3,q+1,q+4,q+3)}}return g}
const mv=(x,y,z,s=1)=>M.at(x,y,z,s),seq=(...m)=>m.reduce((a,b)=>M.mul(a,b));

export function makeProps(R){
  const P={},T={};
  // ---- 粒 ----
  {const g=new G(),c=[1,1,1];for(let k=0;k<=14;k++){const a=k/14*6.2832;g.vert([Math.cos(a)*.3,.05,Math.sin(a)*.3],[0,1,0],c);g.vert([Math.cos(a),0,Math.sin(a)],V.norm([Math.cos(a)*.35,1,Math.sin(a)*.35]),c);if(k){const q=k*2;g.i.push(q-2,q-1,q,q-1,q+1,q)}}T.spangle=g}
  {const g=new G(),c=[1,1,1],o=g.vert([0,.16,0],[0,1,0],c);for(let k=0;k<=10;k++){const a=k/10*6.2832,r=k%2?.45:1.05;g.vert([Math.cos(a)*r,0,Math.sin(a)*r],V.norm([Math.cos(a)*.5,1,Math.sin(a)*.5]),c);if(k)g.i.push(o,o+k,o+k+1)}T.star=g}
  T.bead=ball(1,'#ffffff',1,12);T.bean=ball(1,'#ffffff',.72,12);T.puff=ball(1,'#ffffff',.92,12,(t,y)=>1+.08*Math.sin(t*5+y*6));
  {const g=new G(),c=[1,1,1];const p=[[-1,.12,-.5],[-.1,.2,-1],[.9,0,-.6],[1.1,.18,.4],[.2,-.05,1],[-.8,.14,.7]];const o=g.vert([0,0,0],[0,1,0],c);p.forEach((q,i)=>g.vert(q,V.norm([q[0]*.5*(i%2?1:-1),1,q[2]*.5]),c));for(let i=0;i<6;i++)g.i.push(o,o+1+i,o+1+(i+1)%6);T.flake=g}
  {const g=new G();for(let k=0;k<5;k++){const a=k/5*6.2832;g.add(ball(.5,'#ffffff',.3,8),mv(Math.cos(a)*.58,0,Math.sin(a)*.58))}g.add(ball(.28,'#ffd24a',.8,8),mv(0,.14,0));T.flower=g}
  P.part={};for(const k in T)P.part[k]=T[k].make(R,true);

  // ---- うつわ・臼・杵・板・三方 ----
  P.bowl=lathe([[.0,-.02,'#1d3f86'],[.75,-.02],[.8,.0],[.78,.1],[1.2,.18],[1.62,.5],[1.86,.98],[1.93,1.2,'#f6f2e8'],[1.89,1.25],[1.82,1.2,'#f6f2e8'],[1.77,1.04],[1.77,1.04,'#2450a0'],[1.74,.96],[1.74,.96,'#f6f2e8'],[1.725,.92],[1.725,.92,'#2450a0'],[1.715,.89],[1.715,.89,'#f6f2e8'],[1.42,.42],[.9,.13],[0,.06]],64).make(R);
  P.bowlLine=(()=>{const g=new G();for(let k=0;k<16;k++){const a=k/16*6.2832;for(const[r,w]of[[.19,.03],[.12,.025]]){const pts=[];for(let i=0;i<=10;i++){const t=Math.PI*i/10,x=Math.cos(t)*r,y=.62+Math.sin(t)*r,rad=1.62+.24*(y-.5)/.48+.02;pts.push([Math.sin(a+x/rad)*rad,y,Math.cos(a+x/rad)*rad])}g.add(tube(pts,w*.6,'#f6f2e8',5))}}return g})().make(R);
  const wood='#c98f56',woodD='#a56b3a';
  P.usu=lathe([[0,0,woodD],[1.42,0],[1.5,.08,wood],[1.42,.35],[1.36,.7],[1.44,1.1],[1.62,1.6],[1.78,2.05],[1.8,2.16,'#dba873'],[1.74,2.22],[1.62,2.18],[1.52,2.0,'#d9a970'],[1.4,1.7],[1.1,1.42],[.6,1.28],[0,1.24]],56).make(R);
  P.usuBand=(()=>{const g=new G();for(const[y,r]of[[.3,1.455],[1.72,1.69]]){const p=[];for(let i=0;i<=56;i++){const a=i/56*6.2832;p.push([Math.sin(a)*r,y,Math.cos(a)*r])}g.add(tube(p,.05,'#6d4425',6))}return g})().make(R);
  P.kine=(()=>{const g=new G();g.add(lathe([[0,0,'#e9c795'],[.3,0],[.36,.05],[.37,.3,'#d5a468'],[.33,.75],[.37,1.25],[.34,1.34],[0,1.36]],28),null);const h=[];for(let i=0;i<=6;i++)h.push([.2+i*.75,.78+Math.sin(i/6*3)*.03,0]);g.add(tube(h,.1,'#c28d55',10));return g})().make(R);
  P.board=(()=>{const g=box(5.8,.16,3.5,'#d9ab74');g.add(box(5.8,.1,.2,'#b5804b'),mv(0,-.12,1.1));g.add(box(5.8,.1,.2,'#b5804b'),mv(0,-.12,-1.1));return g})().make(R);
  P.flour=(()=>{const g=new G(),c=rgb('#fffdf6');for(const[x,z,r,s]of[[-.6,.1,1.5,1],[1.3,.2,.95,4],[2.2,-.8,.3,2],[-2.3,.9,.26,7],[.5,1.35,.18,3]]){const o=g.vert([x,.002,z],[0,1,0],c);for(let k=0;k<=40;k++){const a=k/40*6.2832,q=r*(1+.07*Math.sin(a*3+s)+.05*Math.sin(a*7+s*2));g.vert([x+Math.cos(a)*q,.001,z+Math.sin(a)*q*.8],[0,1,0],c);if(k)g.i.push(o,o+k,o+k+1)}}return g})().make(R);
  P.sanpo=(()=>{const w='#ecd2a4',e='#dcb983',g=new G();g.add(box(1.9,.86,1.9,w),mv(0,.43,0));g.add(box(3.0,.07,3.0,w),mv(0,.9,0));for(const s of[-1,1]){g.add(box(3.1,.2,.07,e),mv(0,.98,s*1.52));g.add(box(.07,.2,3.1,e),mv(s*1.52,.98,0))}return g})().make(R);
  P.sanpoHole=(()=>{const p=[];for(let i=0;i<=24;i++){const a=i/24*6.2832,x=Math.sin(a),y=-Math.cos(a);p.push([x*.21,.4+y*.2+(y>0?Math.pow(1-Math.abs(x),3)*.13:0),.956])}return poly(p,'#7d5a34')})().make(R);
  P.paper=(()=>{const g=new G(),q=(a,y,c)=>{g.add(poly([[-a,y,0],[0,y,a],[a,y,0],[0,y,-a]],c,[0,1,0]))};const oc=(a,l,y,c)=>{const k=a-l;g.add(poly([[-l,y,k],[-k,y,l],[k,y,l],[l,y,k],[l,y,-k],[k,y,-l],[-k,y,-l],[-l,y,-k]],c,[0,1,0]))};oc(2.1,1.475,.945,'#d92f24');oc(1.96,1.475,.95,'#fffefa');
    // 手前に垂れる角
    g.add(poly([[-.56,1.085,1.562],[.56,1.085,1.562],[0,.68,1.575]],'#d92f24'));g.add(poly([[-.42,1.086,1.568],[.42,1.086,1.568],[0,.8,1.58]],'#fffefa'));return g})().make(R);

  // ---- 上にのせるもの（底が y=0） ----
  const top=P.top={};
  {const g=new G();g.add(ball(.36,'#f58a1c',.86,28,(t,y)=>1+.012*Math.sin(t*9)),mv(0,.3,0));g.add(lathe([[.1,.6,'#5d8a35'],[.07,.63],[.03,.64],[.025,.72,'#6b5a30'],[0,.73]],10));
    const l=new G();l.add(leaf(.52,.26,'#2f7a3c',.35,'#5aa050'),seq(mv(.02,.62,0),M.rot([0,1,0],1.0),M.rot([0,0,1],.5),M.rot([1,0,0],-.3)));l.add(leaf(.44,.22,'#2f7a3c',.4,'#5aa050'),seq(mv(-.02,.62,0),M.rot([0,1,0],-1.1),M.rot([0,0,1],-.5),M.rot([1,0,0],-.25)));
    top.daidai={r:.32,m:[[g.make(R),{gloss:.75,peel:.1}],[l.make(R),{gloss:.5}]]}}
  {const s=new G(),pr=[];for(let i=0;i<=14;i++){const t=i/14;pr.push([.36*Math.pow(Math.sin(Math.PI*Math.pow(1-t,.62)),.8)*(1-.1*t)+(i&&i<14?.02:0),t*.72])}s.add(lathe(pr.map((p,i)=>i===0||i===14?[0,p[1]]:p),26,'#e3263a'));
    const f=new G();for(let j=1;j<6;j++)for(let k=0;k<9;k++){const i=2+j*1.75,a=pr[Math.floor(i)],b=pr[Math.ceil(i)],w=i%1,r=a[0]*(1-w)+b[0]*w,an=(k+(j%2)*.5)/9*6.2832;f.add(ball(.021,'#ffe08a',1.4,6),mv(Math.sin(an)*r,i/14*.72,Math.cos(an)*r))}
    const l=new G();for(let k=0;k<6;k++)l.add(leaf(.26,.15,'#4b9a3a',.5),seq(mv(0,.12,0),M.rot([0,1,0],k*1.047),M.rot([1,0,0],.55)));
    top.ichigo={r:.34,m:[[s.make(R),{gloss:.95}],[f.make(R),{gloss:.4}]]}}
  {const b=new G();b.add(ball(.36,'#f0bd3a',.96,30),mv(0,.35,0));const rim=[];for(let i=0;i<=30;i++){const a=i/30*6.2832;rim.push([Math.sin(a)*.365,.35,Math.cos(a)*.365])}b.add(tube(rim,.028,'#d99d22',6));const lp=[];for(let i=0;i<=14;i++){const a=i/14*6.2832;lp.push([Math.sin(a)*.08,.76+Math.cos(a)*.08,0])}b.add(tube(lp,.024,'#d99d22',6));
    const d=new G();d.add(ball(.052,'#3a2410'),mv(-.17,.24,.29));d.add(ball(.052,'#3a2410'),mv(.17,.24,.29));d.add(tube([[-.17,.24,.315],[-.08,.225,.345],[0,.22,.352],[.08,.225,.345],[.17,.24,.315]],.017,'#3a2410',6));
    top.suzu={r:.35,m:[[b.make(R),{metal:1}],[d.make(R),{gloss:.1}]]}}
  {const b=new G();b.add(lathe([[0,0,'#d3271f'],[.24,.0],[.34,.09],[.385,.26],[.35,.46],[.24,.6],[.1,.67],[0,.68]],30));
    const w=new G();w.add(ball(.2,'#fff6e6',.86),seq(mv(0,.4,.175),M.rot([1,0,0],-.12)));
    const k=new G();for(const s of[-1,1]){k.add(ball(.056,'#ffffff',1),mv(s*.082,.41,.335));k.add(ball(.03,'#1d1512',1),mv(s*.078,.405,.376));k.add(tube([[s*.02,.475,.36],[s*.08,.515,.335],[s*.15,.47,.29]],.02,'#1d1512',6,t=>1.1-Math.abs(t-.4)))}
    k.add(tube([[-.05,.315,.355],[0,.3,.367],[.05,.315,.355]],.013,'#c33227',6));const y=new G();for(const s of[-1,1])y.add(tube([[s*.12,.2,.355],[s*.2,.13,.3],[s*.13,.07,.315]],.017,'#f3c64a',6));y.add(tube([[0,.24,.372],[0,.08,.355]],.022,'#f3c64a',6));
    top.daruma={r:.33,m:[[b.make(R),{gloss:.8}],[w.make(R),{gloss:.4}],[k.make(R),{gloss:.7}],[y.make(R),{gloss:.5}]]}}
  {const g=new G();for(let k=0;k<5;k++){const a=k/5*6.2832;g.add(ball(.2,'#f0567c',.42),seq(mv(Math.sin(a)*.21,.17,Math.cos(a)*.21),M.rot([Math.cos(a),0,-Math.sin(a)],-.45)))}
    const y=new G();y.add(ball(.075,'#ffd95a',.8),mv(0,.18,0));for(let k=0;k<10;k++){const a=k/10*6.2832;y.add(tube([[Math.sin(a)*.05,.2,Math.cos(a)*.05],[Math.sin(a)*.15,.3,Math.cos(a)*.15]],.009,'#ffe9a0',5));y.add(ball(.024,'#ffc52e'),mv(Math.sin(a)*.155,.31,Math.cos(a)*.155))}
    top.ume={r:.2,m:[[g.make(R),{gloss:.45}],[y.make(R),{gloss:.3}]]}}

  // ---- 飾り ----
  P.fan=(()=>{const g=new G(),N=14,A=1.15,col=['#e8b737','#d92f24'];for(let k=0;k<N;k++){const a0=-A+2*A*k/N,a1=-A+2*A*(k+1)/N,z0=k%2?.03:-.03,z1=-z0,n=V.norm([k%2?.5:-.5,0,1]);const q=(r0,r1,c,dz)=>g.add(poly([[Math.sin(a0)*r0,Math.cos(a0)*r0,z0+dz],[Math.sin(a1)*r0,Math.cos(a1)*r0,z1+dz],[Math.sin(a1)*r1,Math.cos(a1)*r1,z1+dz],[Math.sin(a0)*r1,Math.cos(a0)*r1,z0+dz]],c,n));q(.42,1.2,'#d92f24',0);q(.78,1.12,'#e8b737',.012);q(.88,1.02,'#fff8ea',.02)}
    for(let k=0;k<7;k++){const a=-A*.9+1.8*A*k/6;g.add(tube([[0,0,0],[Math.sin(a)*.45,Math.cos(a)*.45,0]],.014,'#7a4a22',5))}return g})().make(R);
  P.fern=(()=>{const g=new G();for(const[a,l]of[[-.98,1.42],[.98,1.42],[-.5,1.12],[.5,1.12],[-1.5,1.32],[1.5,1.32]]){const m=seq(mv(0,.02,.25),M.rot([0,1,0],a));g.add(tube([[0,.02,0],[0,.05,l*.5],[0,.0,l]],.018,'#3d7a3a',5),m);for(let k=0;k<13;k++){const t=.3+.7*k/13,z=t*l,w=.42*Math.sin(Math.PI*Math.min(1,.2+(1-t)*1.05));for(const s of[-1,1])g.add(leaf(w,.115,'#4f9a48',.12,'#7cc06a'),seq(m,mv(0,.05-.04*t,z),M.rot([0,1,0],s*1.15)))}}return g})().make(R);
  P.bow=(()=>{const g=new G(),L=(s,r,y,c)=>{const p=[];for(let i=0;i<=22;i++){const t=i/22*Math.PI;p.push([s*Math.sin(t)*(.42+r),Math.sin(2*t)*-(.17+r*.6)+y+Math.sin(t)*.1,.05+Math.sin(t)*.06])}g.add(tube(p,.021,c,7))};
    [[0,'#d92f24'],[.05,'#fffaf0'],[.1,'#e8b737']].forEach(([r,c])=>{L(-1,r,0,c);L(1,r,0,c);for(const s of[-1,1])g.add(tube([[0,0,.06],[s*(.12+r),-.2,.1],[s*(.24+r*1.4),-.42+r*.6,.07]],.021,c,7))});g.add(ball(.075,'#d92f24',.9),mv(0,0,.08));return g})().make(R);
  P.shape=T;return P}

// 餅の周りに巻く紐。毎フレーム、餅の表面を追う
export class Cord{constructor(R,col,seg=56){this.R=R;this.s=seg;this.c=rgb(col);this.d=new Float32Array((seg+1)*7*9);const ix=[];for(let i=0;i<seg;i++)for(let k=0;k<6;k++){const q=i*7+k;ix.push(q,q+1,q+7,q+1,q+8,q+7)}this.m=R.mesh(this.d,ix,true)}
  pin(b,y){const h=Math.sqrt(1-y*y);this.b=b;this.k=[];for(let i=0;i<=this.s;i++){const a=i/this.s*Math.PI*2;this.k.push(b.pin([Math.sin(a)*h,y,Math.cos(a)*h]))}}
  update(){const{b,d,s,c}=this,p=this.k.map(k=>b.at(k)),r=.024*b.size+.004;let o=0;for(let i=0;i<=s;i++){const n=V.norm(b.at(this.k[i],b.nrm)),q=V.add(p[i],V.mul(n,r*.7)),t=V.norm(V.sub(p[(i+1)%s],p[(i-1+s)%s])),u=V.cross(t,n);for(let k=0;k<7;k++){const a=k/6*6.2832,C=Math.cos(a),S=Math.sin(a);for(let j=0;j<3;j++){const m=n[j]*C+u[j]*S;d[o+j]=q[j]+m*r;d[o+3+j]=m;d[o+6+j]=c[j]}o+=9}}this.R.update(this.m,d)}}
// 餅の肌に沿って垂れる紙垂
export class Shide{constructor(R){this.R=R;const ix=[];this.g=[];const D=(a,t,l,c)=>this.g.push([a,t,l,c]);
    for(const s of[-1,1]){let q=0;for(let k=0;k<4;k++){const c=rgb(k%2?'#fffdf7':'#e0352a'),a0=s*(.42+k*.12),t0=.62+k*.25;const o=this.g.length;for(let i=0;i<=3;i++)for(let j=0;j<=3;j++)D(a0+(i/3-.5)*.3+(j/3)*.06*s,t0+j/3*.29,.028+k*.006,c);for(let i=0;i<3;i++)for(let j=0;j<3;j++){const v=o+i*4+j;ix.push(v,v+1,v+4,v+1,v+5,v+4)}}}
    this.d=new Float32Array(this.g.length*9);this.m=R.mesh(this.d,ix,true)}
  pin(b){this.b=b;this.k=this.g.map(([a,t])=>b.pin([Math.sin(a)*Math.sin(t),Math.cos(t),Math.cos(a)*Math.sin(t)]))}
  update(){this.g.forEach(([,,l,c],i)=>{const p=this.b.at(this.k[i]),n=V.norm(this.b.at(this.k[i],this.b.nrm));this.d.set([...V.add(p,V.mul(n,l)),...n,...c],i*9)});this.R.update(this.m,this.d)}}
