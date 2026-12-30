// A scene is a list of clips on one clock. It can run, run fast, or be skipped straight to its end with the same result.
import {G,cam,wake} from './gfx.js';
export const E={lin:k=>k,in:k=>k*k,out:k=>1-(1-k)*(1-k),io:k=>k<.5?2*k*k:1-2*(1-k)*(1-k),io3:k=>k<.5?4*k*k*k:1-4*(1-k)**3,back:k=>1+2.2*(k-1)**3+1.2*(k-1)**2,bounce:k=>{const n=7.5625,d=2.75;return k<1/d?n*k*k:k<2/d?n*(k-=1.5/d)*k+.75:k<2.5/d?n*(k-=2.25/d)*k+.9375:n*(k-=2.625/d)*k+.984375}};
export const lerp=(a,b,k)=>a+(b-a)*k,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),span=(t,a,b)=>clamp((t-a)/(b-a));
export class Scene{
  constructor(){this.clips=[];this.t=0;this.len=0;this.done=false;this.wait=new Promise(r=>this.end=r)}
  // fn(k) runs from time t for d seconds, k going 0 to 1; always finishes on 1
  at(t,d,fn,e=E.lin){this.clips.push({t,d,fn,e,s:0});this.len=Math.max(this.len,t+d);return this}
  do(t,fn){return this.at(t,0,fn)}
  snd(t,fn){this.clips.push({t,d:0,fn,snd:1,s:0,e:E.lin});this.len=Math.max(this.len,t);return this}
  cam(t,d,to,e=E.io){let a;return this.at(t,d,k=>{if(!a){a={};for(const q in to)a[q]=cam[q]}if(cam.user)return;for(const q in to)cam[q]=lerp(a[q],to[q],k)},e)}
  hold(t){this.len=Math.max(this.len,t);return this}
  tick(dt){this.t+=dt;for(const c of this.clips.slice().sort((a,b)=>a.t-b.t)){if(c.s===2||c.t>this.t)continue;const k=c.d?clamp((this.t-c.t)/c.d):1;c.fn(c.e(k),k);c.s=k>=1?2:1}if(this.t>=this.len)this.stop()}
  skip(){this.skipped=true;for(const c of this.clips.sort((a,b)=>a.t-b.t))if(c.s!==2){c.s=2;if(!c.snd)try{c.fn(c.e(1),1)}catch(e){console.error('scene end: '+(e.stack||e))}}this.t=this.len;this.stop()}
  stop(){if(this.done)return;this.done=true;this.end()}
}
export const player={now:null,fast:false,x:1,pace:1,speed(){return (this.fast?2:1)*this.pace/this.x}}; // pace: a computer's everyday steps go a little quicker // x: only the automatic tests change it
const run=dt=>{const s=player.now;if(!s)return false;s.tick(dt*player.speed());if(s.done&&player.now===s){player.now=null;player.on?.()}return true};
G.upd.add(run);
// a scene that breaks goes straight to its end, so the game never waits for it
G.onSlip=()=>{const s=player.now;player.now=null;s?.skip()};
export function play(s){player.now?.skip();player.now=s;cam.user=cam.lock?1:0;player.on?.();wake();return s.wait}
