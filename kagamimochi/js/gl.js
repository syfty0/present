// WebGL2 の土台：行列、シェーダー、影、模様テクスチャ
export const V={
  sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
  mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}
};
export const M={
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
  persp(f,asp,n,z,sy){const t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/asp;o[5]=t;o[9]=sy;o[10]=(z+n)/(n-z);o[11]=-1;o[14]=2*z*n/(n-z);return o},
  ortho(s,n,z){const o=new Float32Array(16);o[0]=o[5]=1/s;o[10]=-2/(z-n);o[14]=-(z+n)/(z-n);o[15]=1;return o},
  look(e,c){const f=V.norm(V.sub(c,e)),s=V.norm(V.cross(f,[0,1,0])),u=V.cross(s,f);
    return new Float32Array([s[0],u[0],-f[0],0,s[1],u[1],-f[1],0,s[2],u[2],-f[2],0,-V.dot(s,e),-V.dot(u,e),V.dot(f,e),1])},
  // x,y,z 軸と原点から
  basis:(x,y,z,p,s=1)=>new Float32Array([x[0]*s,x[1]*s,x[2]*s,0,y[0]*s,y[1]*s,y[2]*s,0,z[0]*s,z[1]*s,z[2]*s,0,p[0],p[1],p[2],1]),
  at:(x,y,z,s=1)=>new Float32Array([s,0,0,0,0,s,0,0,0,0,s,0,x,y,z,1]),
  rot(ax,a){const[x,y,z]=V.norm(ax),c=Math.cos(a),s=Math.sin(a),t=1-c;
    return new Float32Array([t*x*x+c,t*x*y+s*z,t*x*z-s*y,0,t*x*y-s*z,t*y*y+c,t*y*z+s*x,0,t*x*z+s*y,t*y*z-s*x,t*z*z+c,0,0,0,0,1])},
  // 上向きを n に合わせ、手前向きを z に近づけた枠
  frame(n,p,s=1,f=[0,0,1]){const y=V.norm(n),x=V.norm(V.cross(y,f)),z=V.cross(x,y);return M.basis(x,y,z,p,s)}
};

const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
`;
const LIGHT=`
uniform vec3 uEye,uL,uBounce;uniform mat4 uLM;uniform sampler2DShadow uSh;
const vec2 P[8]=vec2[8](vec2(-.6,-.3),vec2(.2,-.8),vec2(.8,-.1),vec2(.35,.45),vec2(-.25,.85),vec2(-.9,.35),vec2(-.1,.05),vec2(.75,.8));
float shade(vec3 p,vec3 n){vec3 s=(uLM*vec4(p+n*.035,1.)).xyz*.5+.5;
 if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return 1.;float r=0.;
 for(int i=0;i<8;i++)r+=texture(uSh,vec3(s.xy+P[i]*.0052,s.z-.002));return r*.125;}
vec3 studio(vec3 r){vec3 c=mix(uBounce*.45,vec3(.86,.85,.84),smoothstep(-.3,.8,r.y));
 c+=2.4*smoothstep(.86,.95,dot(r,normalize(vec3(-.5,.78,.5))));
 c+=.9*smoothstep(.93,.98,dot(r,normalize(vec3(.8,.3,.5))));return c;}
vec3 ambient(vec3 n){return mix(uBounce*.42+.1,vec3(.6,.6,.64),n.y*.5+.5);}
vec3 toS(vec3 c){c=mix(c,1.-exp(-c*1.6)*.55,smoothstep(.75,1.4,c));return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
const VS_BODY=HEAD+`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 d;layout(location=3)in float e;
uniform mat4 uVP;out vec3 vP,vN,vD;out float vE;void main(){vP=p;vN=n;vD=d;vE=e;gl_Position=uVP*vec4(p,1.);}`;
const FS_BODY=HEAD+LIGHT+`in vec3 vP,vN,vD;in float vE;out vec4 o;
uniform sampler2D uTex,uDec,uGr;uniform float uGrain,uGloss,uBase,uGlit;
void main(){vec3 d=normalize(vD);float r=sqrt(max(0.,(1.-d.y)*.5));vec2 h=d.xz/max(1e-4,length(d.xz));vec2 uv=.5+.5*r*h;
 vec3 al=exp(-4.*texture(uTex,uv).rgb)*vec3(.95,.925,.885);
 vec4 dc=texture(uDec,uv);if(dc.a>.003)al=mix(al,pow(dc.rgb/dc.a,vec3(2.2)),dc.a);
 vec3 N=normalize(vN),Vw=normalize(uEye-vP);
 // 米粒の凹凸
 vec4 g=texture(uGr,uv*2.6);vec2 gx=dFdx(uv),gy=dFdy(uv);vec3 px=dFdx(vP),py=dFdy(vP);
 vec3 T=cross(py,N)*gx.x+cross(N,px)*gy.x,B=cross(py,N)*gx.y+cross(N,px)*gy.y;float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));
 vec2 gn=(g.rg*2.-1.)*uGrain;N=normalize(N+(T*gn.x+B*gn.y)*im*.95);
 al*=1.-uGrain*.16*(1.-g.b);
 float nl=dot(N,uL),w=clamp((nl+.42)/1.42,0.,1.),s=mix(1.,shade(vP,normalize(vN)),smoothstep(-.1,.25,nl)*.85+.0);
 float ao=mix(.5,1.,smoothstep(-.05,.55,vP.y-uBase))*clamp(1.+vE*1.5,.6,1.06);
 vec3 c=al*(vec3(1.,.965,.91)*w*w*s*.74+ambient(N)*.62*ao);
 c+=al*sqrt(al)*vec3(.2,.13,.11)*(1.-w*s)*ao;
 float nv=max(0.,dot(N,Vw)),f=.035+.42*pow(1.-nv,4.);
 c+=studio(reflect(-Vw,N))*f*(uGloss*.9+.18)*mix(.45,1.,s)*ao;
 float gl=step(.93,fract(sin(dot(floor(uv*240.),vec2(12.99,78.23)))*43758.5))*uGlit;
 float tw=fract(sin(dot(floor(uv*240.),vec2(39.3,11.1)))*1375.5);
 c+=gl*vec3(1.,.93,.75)*(.12+1.5*pow(max(0.,sin(tw*40.+dot(N,Vw)*26.+vP.x*9.)),12.));
 o=vec4(toS(c),1.);}`;
const VS_PROP=HEAD+`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;
uniform mat4 uVP,uM;out vec3 vP,vN,vC,vO;void main(){vec4 w=uM*vec4(p,1.);vP=w.xyz;vN=mat3(uM)*n;vC=c;vO=p;gl_Position=uVP*w;}`;
const FS_PROP=HEAD+LIGHT+`in vec3 vP,vN,vC,vO;out vec4 o;uniform float uGloss,uMetal,uWood,uPeel;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
void main(){vec3 N=normalize(vN),Vw=normalize(uEye-vP);if(dot(N,Vw)<0.)N=-N;vec3 al=pow(vC,vec3(2.2));
 if(uWood>0.){vec2 q=uWood>1.5?vec2(vO.x*1.1,vO.z*9.):vec2(atan(vO.z,vO.x)*7.,vO.y*.9);float a=ns(q*vec2(1.,1.)+ns(q*.6)*2.6),b=ns(q*vec2(4.,5.));al*=.82+.26*a+.08*b;}
 if(uPeel>0.){vec3 q=vO*78.;N=normalize(N+uPeel*vec3(ns(q.xy)-.5,ns(q.yz)-.5,ns(q.zx)-.5));}
 float nl=dot(N,uL),s=shade(vP,N),w=clamp((nl+.15)/1.15,0.,1.);
 vec3 c=al*(vec3(1.,.965,.91)*w*s*.95+ambient(N)*.62);
 float nv=max(0.,dot(N,Vw)),f=.04+.6*pow(1.-nv,5.);vec3 e=studio(reflect(-Vw,N));
 c=mix(c+e*f*uGloss,al*(e*.95+.12)*mix(.55,1.,s),uMetal);o=vec4(toS(c),1.);}`;
const VS_INST=HEAD+`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;
layout(location=4)in vec4 a;layout(location=5)in vec4 b;layout(location=6)in vec4 k;
uniform mat4 uVP;out vec3 vP,vN,vC;out float vM;
void main(){vec3 y=normalize(b.xyz),x=normalize(cross(y,abs(y.y)<.9?vec3(0,1,0):vec3(1,0,0))),z=cross(x,y);
 float C=cos(b.w),S=sin(b.w);mat3 R=mat3(x*C+z*S,y,z*C-x*S);vP=a.xyz+R*p*a.w;vN=R*n;vC=k.rgb*c;vM=k.w;gl_Position=uVP*vec4(vP,1.);}`;
const FS_INST=HEAD+LIGHT+`in vec3 vP,vN,vC;in float vM;out vec4 o;void main(){vec3 N=normalize(vN),Vw=normalize(uEye-vP);if(dot(N,Vw)<0.)N=-N;
 vec3 al=pow(vC,vec3(2.2));float s=shade(vP,N),w=clamp((dot(N,uL)+.3)/1.3,0.,1.);vec3 e=studio(reflect(-Vw,N));
 vec3 c=al*(w*s*.85+ambient(N)*.7)+e*(.05+.5*pow(1.-max(0.,dot(N,Vw)),5.));c=mix(c,al*(e*1.15+.25)*mix(.6,1.,s),vM);o=vec4(toS(c),1.);}`;
const VS_FLOOR=HEAD+`layout(location=0)in vec3 p;uniform mat4 uVP;out vec3 vP;void main(){vP=vec3(p.x*30.,0.,p.z*30.);gl_Position=uVP*vec4(vP,1.);}`;
const FS_FLOOR=HEAD+LIGHT+`in vec3 vP;out vec4 o;uniform vec4 uC[3];void main(){float a=(1.-shade(vP,vec3(0,1,0)))*.34;
 for(int i=0;i<3;i++){if(uC[i].z>0.){float d=length(vP.xz-uC[i].xy)/uC[i].z;a=max(a,a+uC[i].w*(1.-a)*(1.-smoothstep(.72,1.5,d)));}}
 o=vec4(pow(uBounce,vec3(1./2.2))*.16*a,a);}`;
const VS_DEPTH=HEAD+`layout(location=0)in vec3 p;uniform mat4 uVP,uM;void main(){gl_Position=uVP*uM*vec4(p,1.);}`;
const FS_DEPTH=HEAD+`void main(){}`;
const VS_QUAD=HEAD+`layout(location=0)in vec3 p;out vec2 u;void main(){u=p.xz*.5+.5;gl_Position=vec4(p.xz,0.,1.);}`;
// 模様テクスチャの操作：0 複写＋回転, 1 塗る, 2 指で流す, 3 折り返して渦にする, 4 濃さを掛ける
const FS_PAT=HEAD+`in vec2 u;out vec4 o;uniform sampler2D uS;uniform int uK;uniform vec2 uA,uV;uniform float uR,uQ;uniform vec3 uCol;
vec4 g(vec2 p){vec2 c=p-.5;float l=length(c);if(l>.497)c*=.497/l;return texture(uS,c+.5);}
void main(){vec2 c=u-.5;if(uK==0){float C=cos(uR),S=sin(uR);o=g(mat2(C,S,-S,C)*c*uQ+.5);}
 else if(uK==4)o=vec4(g(u).rgb*uCol,1.);
 else if(uK==1){float d=length(u-uA),a=atan(u.y-uA.y,u.x-uA.x);float e=uR*(1.+.07*sin(a*3.+uQ)+.03*sin(a*7.+uQ*2.3));o=mix(g(u),vec4(uCol,1.),.95*(1.-smoothstep(e*.82,e,d)));}
 else if(uK==2){vec2 q=u-uA;float l=length(c)*2.,w=exp(-dot(q,q)/(uR*uR))*(1.-smoothstep(.55,1.,l));float s=(uV.x*q.y-uV.y*q.x)*2./(uR*uR);vec2 p=u-w*(uV+s*vec2(-q.y,q.x));vec4 m=(g(p+vec2(.012,0))+g(p-vec2(.012,0))+g(p+vec2(0,.012))+g(p-vec2(0,.012)))*.25;o=mix(g(p),m,w*uQ);}
 else{float r=length(c)*2.;float a=uR*(1.-r)*(1.-r)*4.;float C=cos(a),S=sin(a);vec2 p=mat2(C,S,-S,C)*c;p+=uQ*vec2(sin(p.y*11.),sin(p.x*9.+1.3))*.045*(1.-r*r);o=g(p+.5);}
}`;

export class Renderer{
  constructor(cv){
    const gl=this.gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});
    if(!gl)throw new Error('webgl2');this.cv=cv;
    this.half=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
    const pr=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);
        if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
      gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
      const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name.replace('[0]','');u[a]=gl.getUniformLocation(p,a)}return{p,u}};
    this.P={body:pr(VS_BODY,FS_BODY),prop:pr(VS_PROP,FS_PROP),inst:pr(VS_INST,FS_INST),floor:pr(VS_FLOOR,FS_FLOOR),depth:pr(VS_DEPTH,FS_DEPTH),pat:pr(VS_QUAD,FS_PAT)};
    this.quad=this.mesh(new Float32Array([-1,0,-1,0,1,0,1,1,1, 1,0,-1,0,1,0,1,1,1, -1,0,1,0,1,0,1,1,1, 1,0,1,0,1,0,1,1,1]),[0,1,2,2,1,3]);
    this.shS=1024;this.shT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.shT);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,this.shS,this.shS);
    for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    this.shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.shT,0);gl.drawBuffers([gl.NONE]);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    this.L=V.norm([-.48,.86,.46]);
    this.instBuf=gl.createBuffer();this.grain=this.grainTex();this.I=M.at(0,0,0);
    gl.enable(gl.DEPTH_TEST);
  }
  mesh(data,idx,dyn){const gl=this.gl,vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
    for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)}
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,vb,n:idx.length}}
  update(m,data){const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,data)}
  // 種類ごとの粒メッシュに、粒ごとの位置・向き・色を足す
  instMesh(data,idx){const gl=this.gl,m=this.mesh(data,idx);gl.bindVertexArray(m.vao);m.ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.bufferData(gl.ARRAY_BUFFER,600*48,gl.DYNAMIC_DRAW);
    for(let i=0;i<3;i++){gl.enableVertexAttribArray(4+i);gl.vertexAttribPointer(4+i,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(4+i,1)}gl.bindVertexArray(null);return m}
  bodyMesh(dir,tri){const gl=this.gl,n=dir.length/3,vao=gl.createVertexArray(),vb=gl.createBuffer(),db=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,n*28,gl.DYNAMIC_DRAW);
    for(const[l,s,o]of[[0,3,0],[1,3,12],[3,1,24]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,28,o)}
    gl.bindBuffer(gl.ARRAY_BUFFER,db);gl.bufferData(gl.ARRAY_BUFFER,dir,gl.STATIC_DRAW);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,3,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,tri,gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,vb,n:tri.length}}
  tex(w,h,kind){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    if(kind==='half'&&this.half)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t}
  target(w,h,kind,depth){const gl=this.gl,t=this.tex(w,h,kind),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    if(depth){const d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d)}
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{t,f,w,h}}
  grainTex(){const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,S,S);let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
    for(let i=0;i<420;i++){const px=rn()*S,py=rn()*S,a=rn()*6.28,l=9+rn()*3,v=120+rn()*135|0;for(const ox of[-S,0,S])for(const oy of[-S,0,S]){if(Math.abs(px+ox-S/2)>S/2+14||Math.abs(py+oy-S/2)>S/2+14)continue;x.save();x.translate(px+ox,py+oy);x.rotate(a);x.scale(l,5);const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgb(${v},${v},${v})`);g.addColorStop(.6,`rgb(${v*.8|0},${v*.8|0},${v*.8|0})`);g.addColorStop(1,`rgb(${v*.25|0},${v*.25|0},${v*.25|0})`);x.fillStyle=g;x.beginPath();x.arc(0,0,1,0,7);x.fill();x.restore()}}
    const s=x.getImageData(0,0,S,S).data,o=new Uint8Array(S*S*4),h=(i,j)=>s[(((j+S)%S)*S+(i+S)%S)*4];
    for(let j=0;j<S;j++)for(let i=0;i<S;i++){const k=(j*S+i)*4;o[k]=Math.max(0,Math.min(255,128-(h(i+1,j)-h(i-1,j))*1.1));o[k+1]=Math.max(0,Math.min(255,128-(h(i,j+1)-h(i,j-1))*1.1));o[k+2]=h(i,j);o[k+3]=255}
    const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,S,S,0,gl.RGBA,gl.UNSIGNED_BYTE,o);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return t}

  // ---- 模様 ----
  pat(src,dst,o){const gl=this.gl,{p,u}=this.P.pat;gl.useProgram(p);gl.bindFramebuffer(gl.FRAMEBUFFER,dst.f);gl.viewport(0,0,dst.w,dst.h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,src);gl.uniform1i(u.uS,0);gl.uniform1i(u.uK,o.k);gl.uniform2fv(u.uA,o.a||[0,0]);gl.uniform2fv(u.uV,o.v||[0,0]);gl.uniform1f(u.uR,o.r||0);gl.uniform1f(u.uQ,o.q??0);gl.uniform3fv(u.uCol,o.c||[0,0,0]);
    gl.bindVertexArray(this.quad.vao);gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0);gl.enable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}

  // ---- 描画 ----
  frame(cam,bounce,draw,out){const gl=this.gl,w=out?out.w:this.cv.width,h=out?out.h:this.cv.height;
    const lv=M.look(V.add([0,1,0],V.mul(this.L,9)),[0,1,0]);this.LM=M.mul(M.ortho(4.3,.1,18),lv);
    this.pass='depth';gl.bindFramebuffer(gl.FRAMEBUFFER,this.shF);gl.viewport(0,0,this.shS,this.shS);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(this.P.depth.p);gl.uniformMatrix4fv(this.P.depth.u.uVP,false,this.LM);draw(this);
    this.pass='main';gl.bindFramebuffer(gl.FRAMEBUFFER,out?out.f:null);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,this.shT);
    for(const k of['body','prop','inst','floor']){const{p,u}=this.P[k];gl.useProgram(p);gl.uniformMatrix4fv(u.uVP,false,cam.vp);gl.uniform3fv(u.uEye,cam.eye);if(u.uL)gl.uniform3fv(u.uL,this.L);gl.uniform3fv(u.uBounce,bounce);gl.uniformMatrix4fv(u.uLM,false,this.LM);gl.uniform1i(u.uSh,3)}
    draw(this);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  prop(m,model=this.I,o={}){const gl=this.gl;gl.bindVertexArray(m.vao);
    if(this.pass==='depth')gl.uniformMatrix4fv(this.P.depth.u.uM,false,model);
    else{const{p,u}=this.P.prop;gl.useProgram(p);gl.uniformMatrix4fv(u.uM,false,model);gl.uniform1f(u.uGloss,o.gloss??.3);gl.uniform1f(u.uMetal,o.metal||0);gl.uniform1f(u.uWood,o.wood||0);gl.uniform1f(u.uPeel,o.peel||0)}
    gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)}
  body(b){const gl=this.gl;gl.bindVertexArray(b.mesh.vao);
    if(this.pass==='depth')gl.uniformMatrix4fv(this.P.depth.u.uM,false,this.I);
    else{const{p,u}=this.P.body;gl.useProgram(p);[[b.pt[b.pi].t,'uTex'],[b.decT,'uDec'],[this.grain,'uGr']].forEach(([t,n],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u[n],i)});
      gl.uniform1f(u.uGrain,b.grain);gl.uniform1f(u.uGloss,b.gloss);gl.uniform1f(u.uBase,b.base);gl.uniform1f(u.uGlit,b.glit)}
    gl.drawElements(gl.TRIANGLES,b.mesh.n,gl.UNSIGNED_SHORT,0)}
  inst(m,arr,n){if(this.pass==='depth'||!n)return;const gl=this.gl;gl.useProgram(this.P.inst.p);gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,arr,0,n*12);gl.drawElementsInstanced(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0,n)}
  floor(cs){if(this.pass==='depth')return;const gl=this.gl,{p,u}=this.P.floor;gl.useProgram(p);const f=new Float32Array(12);cs.forEach((c,i)=>f.set(c,i*4));gl.uniform4fv(u.uC,f);gl.bindVertexArray(this.quad.vao);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0);gl.depthMask(true);gl.disable(gl.BLEND)}
}
