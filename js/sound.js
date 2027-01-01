// Music and sound effects, each with its own switch. Nothing can play before the first tap: phones block it.
const buf={},url=n=>`${snd.dir}${snd.own.has(n)?snd.sub:''}${n}.mp3`; // a theme keeps its own sounds in a folder of its own, and shares the rest
export const snd={dir:'audio/',sub:'',own:new Set(),tunes:{},speed:null,music:true,fxOn:true,on:false,off:false,
  // off: the sound comes from the TV, and this phone is silent
  quiet(v){if(v===this.off)return;this.off=v;this.apply();if(v)this.hush()},
  want:'table',
  theme(k){this.dir=k.sound;this.sub=k.sub||'';this.own=new Set(k.own||[]);this.tunes=k.tunes;this.hush();if(this.tr)this.play(this.want);setTimeout(()=>{const on=Object.values(this.tunes).map(t=>url(t.file));for(const u in buf)if(/\/m-[^/]*$/.test(u)&&!on.includes(u))delete buf[u]},2500)}, // a tune takes much memory once it is unpacked
  start(){if(this.on){this.c.resume?.();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.c=new A(),o=c.createDynamicsCompressor();o.threshold.value=-12;o.ratio.value=4;o.connect(c.destination);this.mg=c.createGain();this.dk=c.createGain();this.sg=c.createGain();this.mg.connect(this.dk).connect(o);this.sg.connect(o);this.on=true;this.apply();c.resume?.();this.play(this.want)},
  apply(){if(!this.on)return;const t=this.c.currentTime;this.mg.gain.setTargetAtTime(this.music&&!this.off?.42:0,t,.1);this.sg.gain.setTargetAtTime(this.fxOn&&!this.off?.95:0,t,.03)},
  get(n){const u=url(n);return buf[u]??=fetch(u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>this.c.decodeAudioData(b)).catch(()=>{delete buf[u];return null})},
  async play(n){this.want=n;const T=this.tunes[n],k=url(T?.file||n);if(!this.on||this.tr?.k===k)return;const old=this.tr,c=this.c,me=this.tr={n,k};if(old?.g){old.g.gain.setTargetAtTime(0,c.currentTime,.25);old.s.stop(c.currentTime+1.6)}const b=await this.get(T?.file||n);if(!b||this.tr!==me)return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;const L=T?.loop,a=T?.from??.25;if(L){s.loop=true;s.loopStart=a;s.loopEnd=a+L}g.gain.value=0;g.gain.setTargetAtTime(1,c.currentTime,.15);s.connect(g).connect(this.mg);s.start(0,a);me.s=s;me.g=g;if(!L)s.onended=()=>{if(this.tr===me){this.tr=null;this.play('table')}}},
  live:new Set(),
  async fx(n,o={}){if(!this.on||!this.fxOn||this.off||document.hidden)return;const id=this.ep,b=await this.get(n);if(!b||id!==this.ep)return;const c=this.c,s=c.createBufferSource(),g=c.createGain(),sp=Math.min(2,this.speed?.()||1);s.buffer=b;s.playbackRate.value=(o.rate||1)*(sp>1?1.18:1);g.gain.value=o.v??.7;s.connect(g).connect(this.sg);s.start();if(o.dur){const d=o.dur/sp,t=c.currentTime;g.gain.setValueAtTime(o.v??.7,t+Math.max(0,d-.12));g.gain.linearRampToValueAtTime(.0001,t+d+.14);s.stop(t+d+.2)}this.live.add(s);s.onended=()=>this.live.delete(s)},
  ep:0,hush(){this.ep++;for(const s of this.live)try{s.stop()}catch{}this.live.clear()},
  // small real recordings are fetched ahead, so nothing is late the first time
  warm(l){if(this.on)l.forEach(n=>this.get(n))}};
document.addEventListener('visibilitychange',()=>{if(snd.on)document.hidden?snd.c.suspend():snd.c.resume()});
