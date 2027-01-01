// Sarawak's ten seconds before the first turn: down the river on the gold map, past four sights that rise out of their own spaces, then to Start, where the pieces arrive one by one.
import {G,cam} from '../gfx.js';
import {at} from '../board.js';
import {Scene,E,lerp,clamp} from '../time.js';
import * as F from '../fx.js';
import {snd} from '../../sound.js';
import {dice} from '../world.js';
import {path,upright,times,tags,FLY} from '../fly.js';
import {mark} from './town.js';
const PI=Math.PI,rnd=F.rnd,sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const HOME={orang:{x:-.50,z:-.12},bird:{x:.50,z:-.12},sape:{x:0,z:-.42},boat:{x:-.50,z:.43},croc:{x:.48,z:.45},raff:{x:.03,z:.43}},LATE={boat:-.35,croc:-.2,raff:.05,sape:0};
const LM={pinnacles:[6,1.1],niah:[14,.95],tellian:[19,.92],bridge:[37,.95]},marks={};
const sight=n=>{if(marks[n])return marks[n];const g=marks[n]=mark(n),[i,k]=LM[n],p=at(i);g.position.set(p.x+(p.side%2?0:-p.ox*.10),0,p.z+(p.side%2?-p.oz*.10:0));g.scale.setScalar(k);g.visible=false;G.root.add(g);return g};
const set=(n,k)=>{const o=marks[n];o.visible=k>.01;o.position.y=-1.15*(1-k)};
export const hide=()=>{for(const n in marks)marks[n].visible=false};
const rise=(s,t,n,stay)=>{sight(n);const p=at(LM[n][0]);s.snd(t,()=>snd.fx('rumble',{v:.35}));s.at(t,.5,k=>{set(n,k);if(k<1&&Math.random()<.5)F.puff(p.x+rnd(-.35,.35),.03,p.z+rnd(-.35,.35),1,{v:.5,s:.8,a:.22,up:.4,c:[.75,.70,.60]})},E.back);s.at(t+stay,.5,k=>set(n,1-k),E.in)};
export function fly(L,o={}){const s=new Scene(),p0=at(0),up=upright(),A=times(L.length),tag=tags(s,o),X=n=>p0.x+HOME[n].x,Z=n=>p0.z+HOME[n].z,go=8.5;
  const K=[{t:0,x:2.0,y:.10,z:.55,r:.78,yaw:66,pitch:20},{t:1.1,x:.6,y:.10,z:.70,r:1.25,yaw:38,pitch:22},{t:2.2,x:-1.75,y:.05,z:-1.9,r:up?2.7:2.1,yaw:8,pitch:32},
    {t:3.1,x:-4.4,y:.40,z:-1.5,r:1.35,yaw:30,pitch:21},{t:3.95,x:-1.0,y:.42,z:-4.6,r:1.25,yaw:10,pitch:19},{t:4.65,x:3.2,y:.42,z:-4.3,r:1.45,yaw:-12,pitch:20},{t:5.15,x:2.7,y:.38,z:.3,r:2.2,yaw:-16,pitch:25},{t:5.7,x:-1.2,y:.40,z:4.7,r:1.5,yaw:-12,pitch:19},
    {t:6.6,x:p0.x+.04,y:up?.42:.34,z:p0.z,r:up?1.32:1.12,yaw:-7,pitch:22},{t:8.4,x:p0.x+.02,y:up?.42:.33,z:p0.z+.02,r:up?1.22:1.04,yaw:1,pitch:20},{t:FLY,x:p0.x,y:up?.42:.33,z:p0.z+.02,r:up?1.18:1.0,yaw:6,pitch:18}];
  s.do(0,()=>{cam.flat=0;for(const q of L){q.p.show(false);q.p.busy=true}dice.forEach(d=>d.visible=false)});s.snd(0,()=>snd.play('fly'));s.at(0,FLY,(_,k)=>path(K,k*FLY,cam));
  rise(s,2.45,'pinnacles',1.6);rise(s,3.3,'niah',1.5);rise(s,3.95,'tellian',1.5);rise(s,4.9,'bridge',1.7);
  L.forEach(({n,p,name},i)=>{const t0=A[i],x=X(n),z=Z(n),on=()=>{p.rest(0,{...HOME[n],k:1});p.show(true);p.busy=true},over=p.tall;
    tag(t0+.6,name,over?()=>({x:p.x,y:n==='orang'?(up?.80:.98):n==='sape'?.98:(up?.80:.72),z:p.z}):()=>({x:p.x,y:-.02,z:p0.z+.80+(n==='raff'&&up?.12:0)}));
    if(n==='orang'){const D=FLY-t0,hz=z-.02;s.do(t0,()=>{on();p.hoot=0;p.waveK=0;p.yaw=.1}); // swings in on a vine and hangs there, waving
      s.at(t0,D,(_,k)=>{const t=k*D,e=sm(0,.80,t),d=Math.exp(-Math.max(0,t-.62)*2.2),sw=t<.62?0:Math.sin((t-.62)*5.2)*.10*d;p.x=lerp(x+1.5,x,1-(1-e)**1.4)-sw;p.y=lerp(2.1,0,E.out(clamp(t/.70)));p.z=hz;p.waveK=sm(.7,1.05,t);const q=t%2.2;p.hoot=q>1.1&&q<2.0?Math.abs(Math.sin((q-1.1)*PI/.45)):0;p.hangAt(1,t,sm(.4,.9,t))});s.snd(t0+1.1,()=>snd.fx('hoo',{v:.45}))}
    else if(n==='bird'){s.do(t0,on); // flies in and opens its wings
      s.at(t0,1.05,(_,k)=>{const t=k*1.05,e=E.out(k),land=sm(.62,1,k);p.x=lerp(x+2.4,x,e);p.z=lerp(z-1.3,z,e);p.y=lerp(1.25,0,E.io(k))+.03*Math.sin(t*20)*(1-k);const ph=t*2*PI/.35,be=Math.cos(ph),br=sm(.45,.8,k)*(1-land);p.yaw=lerp(-1.2,p.face,sm(.55,1,k));p.rig.set({open:1-sm(.80,1,k),flap:.18+.78*be*(1-land),bend:.22*Math.sin(ph),pitch:lerp(.55,-.25,sm(.35,.75,k))*(1-land),legs:(1-land)*(1-br*.8),fan:.5*(1-land)+.16,tail:.3,headP:-.2*(1-land),sq:.6*Math.sin(PI*sm(.8,1,k))});p.put()});
      for(const q of[.08,.42,.76])s.snd(t0+q,()=>snd.fx('flap',{v:.45}));s.snd(t0+.98,()=>snd.fx('land',{v:.45}));p.ready(s,t0+1.4,FLY-t0-1.4,{quick:1,stay:1})}
    else{s.do(t0-.01,on);p.enter(s,t0,x,z,n==='sape'?.95:.9);const r=Math.max(t0+1,go+LATE[n]);p.ready(s,r,FLY-r,n==='sape'?{run:.45}:{})}});
  s.snd(FLY-.05,()=>o.tags?.(null));s.do(FLY,()=>{for(const{p}of L){p.held=null;p.busy=false}dice.forEach(d=>d.visible=true)});return s.hold(FLY)}
