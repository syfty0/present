// 餅ひとつ分の柔らかい体。指の跡はすぐには戻らず、「癖」(creep) がゆっくり抜けることで低反発になる
import{V,M}from'./gl.js';
function ico(k){const t=(1+Math.sqrt(5))/2;let v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(V.norm);
  let f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  while(k--){const c=new Map(),mid=(a,b)=>{const h=a<b?a*65536+b:b*65536+a;if(!c.has(h)){c.set(h,v.length);v.push(V.norm(V.add(v[a],v[b])))}return c.get(h)};
    f=f.flatMap(([a,b,d])=>{const x=mid(a,b),y=mid(b,d),z=mid(d,a);return[[a,x,z],[b,y,x],[d,z,y],[x,y,z]]})}
  const n=v.length,nb=new Int32Array(n*6).fill(-1),cnt=new Uint8Array(n),add=(a,b)=>{for(let i=0;i<cnt[a];i++)if(nb[a*6+i]===b)return;nb[a*6+cnt[a]++]=b};
  f.forEach(([a,b,c])=>{add(a,b);add(b,a);add(b,c);add(c,b);add(c,a);add(a,c)});
  return{n,dir:new Float32Array(v.flat()),tri:new Uint16Array(f.flat()),nb,cnt}}
export const ICO=ico(4);
export const toUv=d=>{const r=Math.sqrt(Math.max(0,(1-d[1])/2)),h=Math.hypot(d[0],d[2])||1e-6;return[.5+.5*r*d[0]/h,.5+.5*r*d[2]/h]};
export const fromUv=u=>{let x=(u[0]-.5)*2,z=(u[1]-.5)*2,r=Math.min(.999,Math.hypot(x,z))||1e-6;const y=1-2*r*r,h=Math.sqrt(Math.max(0,1-y*y)),l=Math.hypot(x,z)||1e-6;return[x/l*h,y,z/l*h]};
export const absorb=hex=>[1,3,5].map(i=>Math.min(1,-Math.log(Math.max(.02,(parseInt(hex.slice(i,i+2),16)/255)**2.2))/4));
const TS=256,DS=1024;

export class Body{
  constructor(R){const n=ICO.n;this.r=R;this.n=n;
    for(const k of['rest','disp','vel','creep','out','nrm'])this[k]=new Float32Array(n*3);this.ve=new Float32Array(n*7);
    this.mesh=R.bodyMesh(ICO.dir,ICO.tri);this.pt=[R.target(TS,TS,'half'),R.target(TS,TS,'half')];this.pi=0;
    this.dec=document.createElement('canvas');this.dec.width=this.dec.height=DS;this.decT=R.tex(DS,DS);
    this.size=1;this.tall=.8;this.lump=0;this.dimple=0;this.cord=0;
    this.pos=[0,0,0];this.pv=[0,0,0];this.goal=[0,0,0];this.yaw=0;this.up=[0,1,0];this.base=0;this.floor=()=>0;
    this.q=0;this.qv=0;this.qc=0;this.lx=0;this.lz=0;this.lvx=0;this.lvz=0;this.hug=0;this.burden=0;this.F=0;this.touch=[];this.parts=[];this.free=false;
    this.feel(.7,.4);this.shape();this.blank()}
  feel(koshi,wet){this.koshi=koshi;this.wet=wet;this.tau=.28+3*koshi**1.5;this.soft=.62+.42*wet;this.stretch=koshi;this.gloss=.22+.75*wet;this.grain=(1-koshi)**1.8;this.glit=this.glit||0}
  rest1(d){const{size:R,tall:t}=this,c=R*t*.8,a=R*Math.sqrt(1/(t*.8+.12))*1.0,y=d[1],p=y<0?3.1:2.15,rho=Math.hypot(d[0],d[2]),k=rho<1e-5?0:Math.pow(Math.max(0,1-Math.pow(Math.abs(y),p)),1/p)/rho;
    let X=d[0]*k*a,Z=d[2]*k*a,Y=(y<0?y*.82:y*1.06)*c+c*.82;
    if(this.lump){const l=1+this.lump*(.13*Math.sin(d[0]*3.1+1.2)*Math.cos(d[2]*2.7+.4)+.09*Math.sin(d[1]*4.3+d[0]*2.1)+.08*Math.sin(d[2]*5.2-d[0]*3.3+2));X*=l;Z*=l;Y*=.5+.5*l}
    if(this.dimple){const o=this.seat||[0,0],q=((X-o[0])**2+(Z-o[1])**2)/(R*.62)**2;if(y>0)Y-=this.dimple*Math.exp(-q)}
    if(this.cord){const g=Math.exp(-(((y-this.cordY)/.13)**2))*this.cord;X*=1-g;Z*=1-g}
    return[X,Y,Z]}
  shape(){const D=ICO.dir,r=this.rest;for(let i=0;i<this.n;i++){const p=this.rest1([D[i*3],D[i*3+1],D[i*3+2]]);r[i*3]=p[0];r[i*3+1]=p[1];r[i*3+2]=p[2]}this.H=this.size*this.tall*.8*1.88}
  blank(){this.ink=null;this.pat({k:1,a:[.5,.5],r:9,q:0,c:[0,0,0]});this.pat({k:1,a:[.5,.5],r:9,q:0,c:[0,0,0]});this.dec.getContext('2d').clearRect(0,0,DS,DS);this.upDec()}
  pat(o,src){this.r.pat(src||this.pt[this.pi].t,this.pt[1-this.pi],o);this.pi=1-this.pi}
  // 指で流す。大きく動かした分は細かく刻み、絵の具の総量が変わらないようにする
  flow(a,v,r,q){const n=Math.max(1,Math.ceil(Math.hypot(v[0],v[1])/.014));for(let i=1;i<=n;i++)this.pat({k:2,a:[a[0]-v[0]*(1-i/n),a[1]-v[1]*(1-i/n)],v:[v[0]/n,v[1]/n],r,q:q/n});if(this.ink&&++this.nf%10===0)this.refill()}
  // 絵の具の総量を量り、こねて薄まった分を戻す
  weighInk(){const S=64,gl=this.r.gl,t=this.r.wt||(this.r.wt=this.r.target(S,S)),px=new Uint8Array(S*S*4),s=[0,0,0];this.r.pat(this.pt[this.pi].t,t,{k:0,r:0,q:1});gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.readPixels(0,0,S,S,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    for(let i=0;i<S*S;i++){const x=i%S-31.5,y=(i/S|0)-31.5;if(x*x+y*y<1000)for(let j=0;j<3;j++)s[j]+=px[i*4+j]}return s}
  keepInk(){this.ink=this.weighInk();this.nf=0}
  refill(){if(!this.ink)return;const s=this.weighInk();this.pat({k:4,c:s.map((v,i)=>v>300?Math.max(.8,Math.min(1.25,this.ink[i]/v)):1)})}
  upDec(){const gl=this.r.gl;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.decT);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,this.dec);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)}
  // 表面の「右・上」1単位が模様の上でどれだけに当たるか（シールや流れの向き合わせ用）
  uvBasis(d){const u=toUv(d),e=.004,p=this.rest1(fromUv(u)),a=V.mul(V.sub(this.rest1(fromUv([u[0]+e,u[1]])),p),1/e),b=V.mul(V.sub(this.rest1(fromUv([u[0],u[1]+e])),p),1/e);
    let n=V.norm(V.cross(b,a));if(V.dot(n,d)<0)n=V.mul(n,-1);let x=V.cross([0,1,0],n);x=V.len(x)<.2?[1,0,0]:V.norm(x);const y=V.cross(n,x);
    const m=[V.dot(a,x),V.dot(b,x),V.dot(a,y),V.dot(b,y)],D=m[0]*m[3]-m[1]*m[2]||1e-6;return{u,x,y,n,i:[m[3]/D,-m[1]/D,-m[2]/D,m[0]/D]}}
  stamp(d,s,fn){const b=this.uvBasis(d),c=this.dec.getContext('2d'),k=DS*s;c.save();c.setTransform(b.i[0]*k,b.i[2]*k,-b.i[1]*k,-b.i[3]*k,b.u[0]*DS,b.u[1]*DS);fn(c);c.restore()}
  clearStamps(){this.dec.getContext('2d').clearRect(0,0,DS,DS)}
  // 模様の保存用に小さく読み出す
  save(){const S=160,gl=this.r.gl,t=this.r.sv||(this.r.sv=this.r.target(S,S)),px=new Uint8Array(S*S*4);this.r.pat(this.pt[this.pi].t,t,{k:0,r:0,q:1});gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.readPixels(0,0,S,S,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    const c=document.createElement('canvas');c.width=c.height=S;const im=new ImageData(new Uint8ClampedArray(px),S,S);let s=[0,0,0],n=0;for(let i=0;i<px.length;i+=4){im.data[i+3]=255;const x=(i/4)%S-S/2,y=(i/4/S|0)-S/2;if(x*x+y*y<S*S*.2){n++;for(let j=0;j<3;j++)s[j]+=px[i+j]}}
    c.getContext('2d').putImageData(im,0,0);return{url:c.toDataURL('image/jpeg',.92),avg:s.map(v=>Math.exp(-4*v/n/255)**(1/2.2)*255|0)}}
  load(img){const gl=this.r.gl,t=this.r.tex(4,4);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,img);this.pat({k:0,r:0,q:1},t);gl.deleteTexture(t)}
  copyFrom(b,rot,q){this.pat({k:0,r:rot,q},b.pt[b.pi].t)}

  calm(){for(const k of['disp','vel','creep'])this[k].fill(0);this.q=this.qv=this.qc=this.lx=this.lz=this.lvx=this.lvz=0;this.hug=0;this.touch=[];this.pv=[0,0,0];this.pos=[...this.goal]}
  axes(){const y=this.up,c=Math.cos(this.yaw),s=Math.sin(this.yaw);let z=[s,0,c];const x=V.norm(V.cross(y,z));z=V.cross(x,y);return[x,y,z]}
  toLocal(v){const[x,y,z]=this.ax;return[V.dot(v,x),V.dot(v,y),V.dot(v,z)]}
  // 指を当てる。d は当たった向き、sig は指の太さ
  press(d,sig,o={}){const p=this.rest1(d),r=this.rest,ix=[],w=[],b=[];for(let i=0;i<this.n;i++){const q=Math.hypot(r[i*3]-p[0],r[i*3+1]-p[1],r[i*3+2]-p[2])/sig;if(q<2.9){ix.push(i);w.push(Math.exp(-q*q*1.15));b.push(Math.exp(-(((q-1.65)/.5)**2)))}}
    const t={ix,w,b,d,n:this.uvBasis(d).n,sig,age:0,depth:0,max:.5,drag:[0,0,0],push:null,rate:3.4,k:1,...o};this.touch.push(t);return t}
  lift(t){const i=this.touch.indexOf(t);if(i>=0)this.touch.splice(i,1)}
  kick(i,v){this.vel[i*3]+=v[0];this.vel[i*3+1]+=v[1];this.vel[i*3+2]+=v[2]}

  step(dt){const{n,rest,disp,vel,creep}=this,{nb,cnt,dir}=ICO,R=this.size;this.ax=this.axes();
    let press=0,sx=0,sz=0;const held=this.touch.length>0||this.hug>0;
    for(const t of this.touch){t.age+=dt;const l=V.len(t.drag),pull=Math.min(1,l/(.55*R));t.depth+=(t.max*R*this.soft*(1-pull*.9)-t.depth)*Math.min(1,dt*t.rate);
      const L=R*(.55+1.5*this.stretch),k=l?L*Math.tanh(l/L)/l:0,g=V.mul(t.drag,k),pu=t.push||V.mul(t.n,-1),pw=1+1.1*l*k/R,ks=3000*Math.min(1.3,t.k)*dt;
      press+=Math.max(0,-pu[1])*t.depth/R*.55-Math.max(0,g[1])/R*.12;sx+=pu[0]*t.depth*.5+g[0]*.22;sz+=pu[2]*t.depth*.5+g[2]*.22;
      for(let j=0;j<t.ix.length;j++){const i=t.ix[j]*3,w0=t.w[j],w=l?Math.pow(w0,pw):w0,b=t.b[j]*t.depth*.3*(1-pull),a=Math.min(.5,ks*(w0*.9+.1*t.b[j])*.12);
        for(let c=0;c<3;c++){const T=(pu[c]*t.depth+g[c])*w+t.n[c]*b;vel[i+c]+=(T-disp[i+c])*ks*(w0+.35*t.b[j]);vel[i+c]*=1-a}}}
    const K=210,N=780,D=Math.exp(-dt*(13+6*this.koshi)),ca=held?1.9*dt:.0*dt,cr=Math.exp(-dt/this.tau);
    for(let i=0;i<n;i++){const o=i*3,m=cnt[i];let ax=0,ay=0,az=0;for(let j=0;j<m;j++){const q=nb[i*6+j]*3;ax+=disp[q];ay+=disp[q+1];az+=disp[q+2]}
      vel[o]=(vel[o]+(N*(ax/m-disp[o])-K*(disp[o]-creep[o]))*dt)*D;vel[o+1]=(vel[o+1]+(N*(ay/m-disp[o+1])-K*(disp[o+1]-creep[o+1]))*dt)*D;vel[o+2]=(vel[o+2]+(N*(az/m-disp[o+2])-K*(disp[o+2]-creep[o+2]))*dt)*D}
    let vol=0;for(let i=0;i<n*3;i+=3){for(let c=0;c<3;c++){disp[i+c]+=vel[i+c]*dt;creep[i+c]=(creep[i+c]+(disp[i+c]-creep[i+c])*ca)*cr}vol+=disp[i]*dir[i]+disp[i+1]*dir[i+1]+disp[i+2]*dir[i+2]}
    this.vol=-vol/n*.9;
    // 体全体のつぶれと横揺れ
    const F=this.F=Math.min(.5,press*.5+this.hug+this.burden);this.qv+=(-190*(this.q-this.qc-F*(1-.0))-9.5*this.qv)*dt;this.q=Math.max(-.35,Math.min(.58,this.q+this.qv*dt));
    this.qc=(this.qc+(Math.min(.55,this.q)-this.qc)*(held?1.5*dt:0))*cr;if(this.qc+F>.54)this.qc=.54-F;
    this.lvx+=(-150*(this.lx-sx)-7*this.lvx)*dt;this.lvz+=(-150*(this.lz-sz)-7*this.lvz)*dt;this.lx+=this.lvx*dt;this.lz+=this.lvz*dt;
    if(!this.free)for(let c=0;c<3;c++){const a=Math.max(-60,Math.min(60,(this.goal[c]-this.pos[c])*this.gk-this.pv[c]*this.gd));this.pv[c]+=a*dt;this.pos[c]+=this.pv[c]*dt;if(c===0)this.lvx-=a*dt*.22;if(c===2)this.lvz-=a*dt*.22}}
  gk=420;gd=30;
  pose(){const{n,rest,disp,out,nrm,ve}=this,{dir,tri}=ICO,[X,Y,Z]=this.ax=this.axes(),sy=1-this.q,sr=Math.pow(Math.max(.25,sy),-.44),H=this.H,p=this.pos,v=this.vol||0;
    for(let i=0;i<n*3;i+=3){let x=(rest[i]+disp[i]+dir[i]*v)*sr,y=(rest[i+1]+disp[i+1]+dir[i+1]*v)*sy,z=(rest[i+2]+disp[i+2]+dir[i+2]*v)*sr;const h=Math.max(0,y/H);x+=this.lx*h*Math.min(1.5,h+.2);z+=this.lz*h*Math.min(1.5,h+.2);
      const wx=X[0]*x+Y[0]*y+Z[0]*z+p[0],wz=X[2]*x+Y[2]*y+Z[2]*z+p[2];let wy=X[1]*x+Y[1]*y+Z[1]*z+p[1];const f=this.floor(wx,wz);if(wy<f)wy=f+(wy-f)*.02;out[i]=wx;out[i+1]=wy;out[i+2]=wz}
    nrm.fill(0);for(let i=0;i<tri.length;i+=3){const a=tri[i]*3,b=tri[i+1]*3,c=tri[i+2]*3,ux=out[b]-out[a],uy=out[b+1]-out[a+1],uz=out[b+2]-out[a+2],wx=out[c]-out[a],wy=out[c+1]-out[a+1],wz=out[c+2]-out[a+2],nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;for(const q of[a,b,c]){nrm[q]+=nx;nrm[q+1]+=ny;nrm[q+2]+=nz}}
    for(let i=0,k=0;i<n*3;i+=3,k+=7){const l=1/(Math.hypot(nrm[i],nrm[i+1],nrm[i+2])||1);ve[k]=out[i];ve[k+1]=out[i+1];ve[k+2]=out[i+2];ve[k+3]=nrm[i]*=l;ve[k+4]=nrm[i+1]*=l;ve[k+5]=nrm[i+2]*=l;ve[k+6]=(disp[i]*dir[i]+disp[i+1]*dir[i+1]+disp[i+2]*dir[i+2])/this.size}
    this.r.update(this.mesh,ve)}
  ray(o,d){const{tri,dir}=ICO,p=this.out;let best=null,bt=1e9;for(let i=0;i<tri.length;i+=3){const a=tri[i]*3,b=tri[i+1]*3,c=tri[i+2]*3,e1x=p[b]-p[a],e1y=p[b+1]-p[a+1],e1z=p[b+2]-p[a+2],e2x=p[c]-p[a],e2y=p[c+1]-p[a+1],e2z=p[c+2]-p[a+2];
      const hx=d[1]*e2z-d[2]*e2y,hy=d[2]*e2x-d[0]*e2z,hz=d[0]*e2y-d[1]*e2x,g=e1x*hx+e1y*hy+e1z*hz;if(g<1e-9)continue;const f=1/g,sx=o[0]-p[a],sy=o[1]-p[a+1],sz=o[2]-p[a+2],u=f*(sx*hx+sy*hy+sz*hz);if(u<0||u>1)continue;
      const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,w=f*(d[0]*qx+d[1]*qy+d[2]*qz);if(w<0||u+w>1)continue;const t=f*(e2x*qx+e2y*qy+e2z*qz);
      if(t>0&&t<bt){bt=t;const z=1-u-w;best={t,body:this,v:tri[i],p:[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t],d:V.norm([0,1,2].map(k=>dir[a+k]*z+dir[b+k]*u+dir[c+k]*w))}}}return best}
  // 向き d の表面に貼り付く点
  pin(d){const{tri,dir}=ICO,g=i=>[dir[i*3],dir[i*3+1],dir[i*3+2]];let b=null,m=-9;for(let i=0;i<tri.length;i+=3){const A=g(tri[i]);if(V.dot(A,d)<.95)continue;const B=g(tri[i+1]),C=g(tri[i+2]),t=V.dot(A,V.cross(B,C)),u=V.dot(d,V.cross(B,C))/t,v=V.dot(d,V.cross(C,A))/t,w=V.dot(d,V.cross(A,B))/t,k=Math.min(u,v,w);if(k>m){m=k;const s=u+v+w;b=[tri[i]*3,tri[i+1]*3,tri[i+2]*3,u/s,v/s,w/s]}}return b}
  at(k,A=this.out){return[0,1,2].map(c=>A[k[0]+c]*k[3]+A[k[1]+c]*k[4]+A[k[2]+c]*k[5])}
}
