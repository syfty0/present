// 音はすべてその場で合成する
let ac,out,nb;const ks={};export const audio={mute:false};
export function wake(){if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();const c=ac.createDynamicsCompressor();out=ac.createGain();out.gain.value=.8;out.connect(c);c.connect(ac.destination);
    nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ac.state==='suspended')ac.resume()}
const on=()=>ac&&!audio.mute;
function tone(f0,f1,t,g,type='sine',at=0){if(!on())return;const T=ac.currentTime+at,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,T);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),T+t);a.gain.setValueAtTime(0.0001,T);a.gain.linearRampToValueAtTime(g,T+.006);a.gain.exponentialRampToValueAtTime(.0004,T+t);o.connect(a).connect(out);o.start(T);o.stop(T+t+.02)}
function noise(f0,f1,q,t,g,type='bandpass',at=0){if(!on())return;const T=ac.currentTime+at,s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();s.buffer=nb;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,T);f.frequency.exponentialRampToValueAtTime(f1,T+t);a.gain.setValueAtTime(.0001,T);a.gain.linearRampToValueAtTime(g,T+.008);a.gain.exponentialRampToValueAtTime(.0004,T+t);s.connect(f).connect(a).connect(out);s.start(T,Math.random()*.5);s.stop(T+t+.02)}
export const buzz=p=>{try{navigator.vibrate?.(p)}catch{}};
export const snd={
  press(k=.7){tone(210-60*k,95,.16,.22);noise(420,160,2.2,.2,.2+.1*k)},
  release(k=.7){tone(120,250-40*k,.11,.13);noise(300,900,3,.09,.07)},
  knead(){noise(260+Math.random()*200,140,2.5,.16,.1)},
  drop(){tone(300,640,.09,.16);tone(180,90,.12,.12,'sine',.05)},
  pound(k){tone(130,42,.24,.75);noise(900,180,.8,.09,.5,'lowpass');noise(1500,500,1.2,.05,.24,'bandpass',.012);tone(230-60*k,80,.13,.15,'sine',.05)},
  peel(){noise(500,1700,4,.13,.1);tone(150,330,.1,.08)},
  tear(){noise(350,2200,3,.18,.2);tone(160,620,.13,.22);tone(500,220,.1,.14,'sine',.13)},
  water(){for(let i=0;i<4;i++)tone(600+Math.random()*500,1200+Math.random()*600,.06,.06,'sine',i*.045+Math.random()*.03);noise(2500,1200,1,.18,.06)},
  shara(){for(let i=0;i<4;i++)tone(3200+Math.random()*3800,3000+Math.random()*2000,.12+Math.random()*.12,.018,'triangle',i*.022)},
  bell(g=.1){[1,2.76,4.1,5.43].forEach((m,i)=>tone(1750*m,1740*m,.5/(i*.6+1),g/(i+1)));[1,2.76].forEach((m,i)=>tone(1980*m,1970*m,.35,g*.5/(i+1),'sine',.07))},
  bounce(v){tone(240,130,.07,Math.min(.25,v*.09))},
  tap(){tone(520,420,.05,.08,'triangle')},
  koto(f,g=.4,at=0){if(!on())return;let b=ks[f];if(!b){const sr=ac.sampleRate,n=sr*1.5|0,N=Math.round(sr/f);b=ks[f]=ac.createBuffer(1,n,sr);const d=b.getChannelData(0);let p=0;for(let i=0;i<N;i++)d[i]=p=p*.35+(Math.random()*2-1)*.65;for(let i=N;i<n;i++)d[i]=(d[i-N]*.52+(i>N?d[i-N-1]:0)*.476);for(let i=0;i<n;i++)d[i]*=1-i/n}
    const s=ac.createBufferSource(),a=ac.createGain(),T=ac.currentTime+at;a.gain.value=g;s.buffer=b;s.connect(a).connect(out);s.start(T)}
};
// 都節（レ♭…ではなくレ・ミ♭・ソ・ラ・シ♭）で作ったこのゲーム用の旋律
const N={d:293.66,e:311.13,g:392,a:440,b:466.16,D:587.33,E:622.25,G:783.99};
export const TUNE=[...'gabDbagaDEDbagedgabDEGEDbDbagagd'].map(c=>N[c]);
export const flourish=()=>[...'dgabD'].forEach((c,i)=>snd.koto(N[c],.32,i*.075));
export const fanfare=()=>{[...'DbagabDEG'].forEach((c,i)=>snd.koto(N[c],.34,i*.11));snd.koto(N.d,.4,1.05);snd.koto(N.g,.4,1.07);snd.koto(N.D,.4,1.1)};
