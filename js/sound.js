// Music and sound effects, each with its own switch. Nothing can play before the first tap: phones block it.
const buf={},url=n=>`${snd.dir}${n}.mp3`;
export const snd={dir:'audio/',tunes:{},speed:null,music:true,fxOn:true,on:false,off:false,
  // off: the sound comes from the TV, and this phone is silent
  quiet(v){if(v===this.off)return;this.off=v;this.apply();if(v)this.hush()},
  want:'table',
  start(){if(this.on){this.c.resume?.();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.c=new A(),o=c.createDynamicsCompressor();o.threshold.value=-12;o.ratio.value=4;o.connect(c.destination);this.mg=c.createGain();this.dk=c.createGain();this.sg=c.createGain();this.mg.connect(this.dk).connect(o);this.sg.connect(o);this.on=true;this.apply();c.resume?.();this.play(this.want)},
  apply(){if(!this.on)return;const t=this.c.currentTime;this.mg.gain.setTargetAtTime(this.music&&!this.off?.42:0,t,.1);this.sg.gain.setTargetAtTime(this.fxOn&&!this.off?.95:0,t,.03)},
  get(n){return buf[n]??=fetch(url(n)).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>this.c.decodeAudioData(b)).catch(()=>{delete buf[n];return null})},
  async play(n){this.want=n;if(!this.on||this.tr?.n===n)return;const old=this.tr,c=this.c,me=this.tr={n};if(old?.g){old.g.gain.setTargetAtTime(0,c.currentTime,.25);old.s.stop(c.currentTime+1.6)}const b=await this.get(this.tunes[n]?.file||n);if(!b||this.tr!==me)return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;const L=this.tunes[n]?.loop;if(L){s.loop=true;s.loopStart=.25;s.loopEnd=.25+L}g.gain.value=0;g.gain.setTargetAtTime(1,c.currentTime,.15);s.connect(g).connect(this.mg);s.start(0,.25);me.s=s;me.g=g;if(!L)s.onended=()=>{if(this.tr===me){this.tr=null;this.play('table')}}},
  live:new Set(),
  async fx(n,o={}){if(!this.on||!this.fxOn||this.off||document.hidden)return;const id=this.ep,b=await this.get(n);if(!b||id!==this.ep)return;const c=this.c,s=c.createBufferSource(),g=c.createGain(),sp=Math.min(2,this.speed?.()||1);s.buffer=b;s.playbackRate.value=(o.rate||1)*(sp>1?1.18:1);g.gain.value=o.v??.7;s.connect(g).connect(this.sg);s.start();if(o.dur){const d=o.dur/sp,t=c.currentTime;g.gain.setValueAtTime(o.v??.7,t+Math.max(0,d-.12));g.gain.linearRampToValueAtTime(.0001,t+d+.14);s.stop(t+d+.2)}this.live.add(s);s.onended=()=>this.live.delete(s)},
  ep:0,hush(){this.ep++;for(const s of this.live)try{s.stop()}catch{}this.live.clear()},
  // small real recordings are fetched ahead, so nothing is late the first time
  warm(l){if(this.on)l.forEach(n=>this.get(n))}};
document.addEventListener('visibilitychange',()=>{if(snd.on)document.hidden?snd.c.suspend():snd.c.resume()});
