// How the longboat, the crocodile, the sape and Rafflesia sit, get ready and travel.
import {T,cam} from '../gfx.js';
import {lerp,clamp,E} from '../time.js';
import {Boat,Croc,Sape,Raff} from './more.js';
import * as F from '../fx.js';
import {snd} from '../../sound.js';
const PI=Math.PI,sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},pulse=(q,a,d)=>q<a||q>a+d?0:Math.sin(PI*(q-a)/d);
export function make(Piece,ring,SIZE){
// ---------- the longboat ----------
const spray=(p,n,o={})=>{const s=p.size;for(const e of[1,-1]){const c=Math.cos(p.yaw),q=Math.sin(p.yaw),z=o.z??.35,x=.17*e;F.puff(p.x+(x*c+z*q)*s,.05+p.y,p.z+(-x*q+z*c)*s,n,{v:o.v||.55,s:o.s||.34,a:.62,up:o.up||1.6,w:.05,l:.7,c:[.86,.93,.90]})}};
class BoatP extends Piece{
  constructor(){super();this.ks=.76;this.fr=1.25;this.pre=.34;this.post=.46;this.face=.86;this.tt=0;this.init('boat',new Boat());
    this.see={y:.10,z:0,r:.44,yaw:4,pitch:20,hy:.13,hr:.46};this.rdy={y:.16,r:.62,pitch:24,yaw:2}}
  still(){if(this.held==='row')return this.row(1,0,0);this.rig.set({t:this.tt});this.put()}
  row(k,t=0,w=1){const ph=t*3.4+.4;this.rig.set({t:this.tt+t,lay:1-k,pad:ph,alt:0,water:lerp(.55,1,k),m:.35*k,pitch:(.03+.018*Math.sin(t*2.1)*w)*k,roll:.035*Math.sin(t*1.6)*w*k,y:.012*Math.sin(t*2.6)*w*k});this.put()}
  live(a){const t=this.it;if(this.held==='row')return this.row(1,t,a);const w=a*sm(0,1,t);this.rig.set({t:this.tt+t*.8,pitch:.014*w*Math.sin(t*1.3),roll:.030*w*Math.sin(t*1.7),y:.006*w*Math.sin(t*2.1)});this.put();if(a<.02)this.tt+=t*.8}
  // it bobs on a swell and both paddles knock on the rail, three times
  ready(S,t,d=2.7,o={}){const me=this,K=[.55,.85,1.15,1.75,2.05,2.35].filter(q=>q<d-.35);S.do(t,()=>{me.busy=true;me.idle=0});S.snd(t+.05,()=>snd.fx('paddle',{v:.35,rate:.85}));K.forEach((q,i)=>S.snd(t+q,()=>snd.fx('knock',{v:.55,rate:i%3===2?1.18:1})));let lp0=0;
    S.at(t,d,(_,k)=>{const q=k*d,on=sm(0,.45,q)*(o.stay?1:1-sm(d-.5,d,q)),tap=K.reduce((s,a)=>s+pulse(q,a-.13,.22),0);me.rig.set({t:me.tt+q*1.5,lay:1-on*.92,pad:PI/2*0+PI*1.5,tapL:tap,tapR:tap,water:lerp(.55,.95,on),m:.22*on,pitch:.07*on*Math.sin(q*4.2),roll:.10*on*Math.sin(q*5.2+.6),y:.030*on*Math.sin(q*4.2+1)});me.put();if(q-lp0>.42&&on>.6){lp0=q;spray(me,2,{v:.35,s:.24,z:.62,up:1.2})}});
    S.do(t+d,()=>{me.tt+=d*1.5;if(!o.stay){me.busy=false;me.still();me.awake(5)}});return t+d}
  sounds(S,t,N,PRE,D){S.snd(t+.08,()=>snd.fx('paddle',{v:.5,rate:.9}));for(let j=0;j<N;j++)S.snd(t+PRE+j*.3+.02,()=>snd.fx('paddle',{v:.34+.1*Math.random(),rate:.94+.14*Math.random()}));S.snd(t+PRE+D+.05,()=>snd.fx('paddle',{v:.45,rate:.76}))}
  travel(u,a,b,spd,o){const go=a<1?E.io(a):b>0?1-sm(.15,1,b):1,t=u*.30+(a<1?a*.3:.3)+(b>0?b*.45:0),ph=2*PI*u,j=u%1;this.y=o.g>1?.20*Math.sin(PI*j):0;
    this.rig.set({t:this.tt+t*2.4,lay:1-go,pad:ph,water:lerp(.55,1,go),m:clamp(spd*1.0+.15*go),pitch:-.075*spd+.030*Math.sin(ph)*spd+(b>0?.06*Math.sin(PI*b):0)-(o.g>1?.22*Math.cos(PI*j):0),roll:.035*Math.sin(ph*.5)*go,y:.012*Math.sin(ph+1)*go});
    const st=Math.floor(u*2);if(st!==this.st){this.st=st;if(spd>.3)spray(this,3,{z:.62,v:.7});if(spd>.3)spray(this,2,{z:-.45,v:.4,s:.4,up:.7})}if(b>=1){this.tt+=t*2.4;this.st=-1}}
  enter(S,t,x,z,d=1.0){const me=this;S.do(t,()=>{me.lean.visible=true;me.busy=true;me.st=-1});S.snd(t+.5,()=>snd.fx('paddle',{v:.65,rate:.8}));S.at(t,d,(_,k)=>{const e=1-(1-k)**2.2,l=(1-e)*1.7,h=1-sm(.12,.62,k);me.yaw=me.face;me.x=x-Math.sin(me.face)*l;me.z=z-Math.cos(me.face)*l;me.y=.42*h;const v=1-k;me.rig.set({t:me.tt+k*d*2.4,lay:0,pad:k*d*2*PI/.5,water:sm(.45,.70,k),m:sm(0,.2,v),pitch:.32*Math.sin(PI*clamp(k/.62))-.05*v,roll:.03*Math.sin(k*9)});me.put();const s=k>.60?1:0;if(s!==me.st){me.st=s;if(s&&k<1){spray(me,7,{z:.5,v:1.1,up:2.4});spray(me,6,{z:-.3,v:1,up:2})}}});S.do(t+d,()=>me.tt+=d*2.4);return t+d}
}
// ---------- the crocodile: low, quick and up to mischief ----------
class CrocP extends Piece{
  constructor(){super();this.ks=.74;this.fr=1.2;this.pre=.36;this.post=.62;this.face=-.62;this.init('croc',new Croc());
    this.see={y:.08,z:.02,r:.40,yaw:6,pitch:16,hy:.10,hr:.40};this.rdy={y:.13,r:.52,pitch:15,yaw:-12}}
  still(){if(this.held==='grin')return this.grin(1,0,0);this.rig.set({});this.put()}
  grin(k,t=0,w=1){this.rig.set({jaw:k*(.42+.02*Math.sin(t*1.4)*w),headP:-.20*k,neck:-.10*k,headY:.16*Math.sin(t*.6)*w*k,wide:.75*k,curl:1+.12*Math.sin(t*.9)*w,tip:.5*k+.2*Math.sin(t*1.7)*w*k,breath:w*Math.sin(t*1.8),blink:this.blinkAt(t+.7)*w});this.put()}
  live(a){const t=this.it,w=a*sm(0,1,t);if(this.held==='grin')return this.grin(1,t,a);const look=Math.sin(t*.47)*.5+Math.sin(t*1.1)*.2,wk=pulse(t%8.3,4.1,.42);this.rig.set({breath:w*Math.sin(t*1.7),headY:w*look*.55,headP:-.05*w*Math.max(0,Math.sin(t*.47)),curl:1+.10*w*Math.sin(t*.8),wagA:.10*w,wagP:t*1.6,tip:.35*w*Math.max(0,Math.sin(t*.9)),jaw:.045*w*(1+Math.sin(t*.6)),blink:a>.3?this.blinkAt(t+1.7):0,winkL:a>.3?sm(0,.5,wk):0,wide:.3*w});this.put()}
  // jaws clap and the tail taps, turn and turn about, then a wink
  ready(S,t,d=2.7,o={}){const me=this,B=.5,n=Math.floor((d-.75)/B),J=[...Array(n)].map((_,i)=>.42+i*B),Tp=J.map(q=>q+B/2);S.do(t,()=>{me.busy=true;me.idle=0});J.forEach(q=>S.snd(t+q+.17,()=>snd.fx('chomp',{v:.5,rate:1.05})));Tp.forEach(q=>S.snd(t+q+.16,()=>snd.fx('knock',{v:.30,rate:1.25})));const wq=Math.max(.6,d-(o.stay?.7:1.05));
    S.at(t,d,(_,k)=>{const q=k*d,on=sm(0,.35,q)*(o.stay?1:1-sm(d-.45,d,q)),jw=J.reduce((s,a)=>s+pulse(q,a-.10,.28),0),tl=Tp.reduce((s,a)=>s+pulse(q,a-.10,.26),0);me.rig.set({jaw:on*(.10+.40*jw),headP:-on*(.16+.16*jw),neck:-.12*on,headR:on*.10*Math.sin(q*PI/B),headY:on*.10*Math.sin(q*PI/B+1),tip:on*(.2+1.7*tl),curl:1-.12*on,body:.03*on*Math.sin(q*PI/B),wide:.9*on,winkL:sm(0,.4,pulse(q,wq,.40)),breath:Math.sin(q*3)*.6});me.put()});
    S.do(t+d,()=>{if(!o.stay){me.busy=false;me.still();me.awake(5)}});return t+d}
  sounds(S,t,N,PRE,D){for(let j=0;j<N;j+=2)S.snd(t+PRE+j*.3,()=>snd.fx('slide',{v:.40,rate:.95+.12*Math.random()}));S.snd(t+PRE+D+this.post*.46,()=>snd.fx('chomp',{v:.75}))}
  travel(u,a,b,spd,o){const go=a<1?sm(.2,1,a):b>0?1-sm(0,.35,b):1,q=b*this.post,ph=PI*u,j=u%1,sn=b>0?sm(.02,.42,b)*(1-sm(.44,.50,b)):0,turn=(o.turn||0);this.y=o.g>1?.10*Math.sin(PI*j):0;
    this.rig.set({tuck:.9*go,curl:lerp(1,.0,go)-turn*.9*go,wagA:.42*spd+.10*go,wagP:ph*2,step:ph*2,stepA:spd,body:.10*spd*Math.sin(ph*2+1),headY:-.13*spd*Math.sin(ph*2+1)+turn*.3,jaw:.06*go+.62*sn,headP:-.30*sn-.03*go,neck:-.14*sn,wide:.5*go+.5*sn,winkL:b>0?sm(0,.4,pulse(b,.62,.34)):0,tip:b>0?1.0*Math.sin(PI*b):.1*go,pitch:o.g>1?-.18*Math.cos(PI*j):0});
    if(spd>.4&&Math.random()<.3)F.puff(this.x,.02,this.z,1,{v:.4,s:.45,a:.16,up:.2,c:[.66,.58,.47]})}
  enter(S,t,x,z,d=1.0){const me=this;S.do(t,()=>{me.lean.visible=true;me.busy=true});S.snd(t+.05,()=>snd.fx('slide',{v:.5}));S.at(t,d,(_,k)=>{const e=1-(1-k)**2,l=(1-e)*1.8,v=1-k,ph=e*9;me.yaw=me.face;me.x=x-Math.sin(me.face)*l;me.z=z-Math.cos(me.face)*l;me.y=0;me.rig.set({tuck:.9*v,curl:sm(.5,1,k),wagA:.45*v,wagP:ph*2,step:ph*2,stepA:sm(0,.3,v),body:.08*v*Math.sin(ph*2),wide:.5});me.put()});return t+d}
}
// ---------- the sape: it floats, and is only ever played ----------
const TUNE=[60,62,64,65,64,62,60,58,57,60,62,60],rate=m=>2**((m-60)/12),FL=.075;
class SapeP extends Piece{
  constructor(){super();this.ks=.90;this.fr=1.5;this.pre=.40;this.post=.50;this.face=.0;this.front=this.tall=true;this.init('sape',new Sape());
    this.see={y:.42,z:0,r:.50,yaw:14,pitch:6,hy:.42,hr:.50};this.rdy={y:.44,r:.70,pitch:9,yaw:10}}
  // everything it does is this: how high, how much it leans and turns
  pose(y,rx=0,rz=0,ry=0,t=0){this.rig.m.rotation.set(-.10+rx,ry,rz);this.rig.s.rotation.copy(this.rig.m.rotation);this.oy=FL+y;this.rig.set({t});this.put()}
  still(){this.rig.a.fill(0);this.pose(0,0,0,this.held==='back'?PI:0)}
  live(a){const t=this.it,w=a*sm(0,1.2,t),dt=clamp(t-(this.l0||0),0,.1);this.l0=t;this.rig.fade(dt);const n=Math.floor(t/2.6);if(n!==this.ln){this.ln=n;if(a>.5&&t>1)this.rig.pluck(n%4,.45)}this.pose(.016*w*Math.sin(t*1.5),.018*w*Math.sin(t*1.1),.022*w*Math.sin(t*.9),(this.held==='back'?PI:0)+.10*w*Math.sin(t*.7),t)}
  // the strings shiver, then it plays a quick run
  ready(S,t,d=2.7,o={}){const me=this,R0=o.run??.55,Q=[0,1,2,3,2,3],reps=d>3.2?[0,1.35]:[0];S.do(t,()=>{me.busy=true;me.idle=0;me.lq=0;me.hit=new Set()});for(const r of reps)S.snd(t+R0+r-.02,()=>snd.fx('sape',{v:.75}));
    S.at(t,d,(_,k)=>{const q=k*d,on=sm(0,.4,q)*(o.stay?1:1-sm(d-.5,d,q)),dt=clamp(q-me.lq,0,.1);me.lq=q;me.rig.fade(dt);if(q<R0&&q>.12)me.rig.a.fill(.22*sm(.1,.4,q));for(const r of reps)Q.forEach((s,i)=>{const at=R0+r+i*.105,id=r+'_'+i;if(q>=at&&!me.hit.has(id)){me.hit.add(id);me.rig.pluck(s,1);if(k<1){const h=me.size;F.sparks(me.x+.02*Math.random(),me.y+me.oy+h*(.25+.12*i),me.z+.05,2,[1.0,.78,.36],.35,{up:.35,g:-.1,s:.030,l:1.4})}}});
      const sw=Math.sin((q-R0)*4.2)*sm(R0-.1,R0+.3,q);me.pose(.10*on+.02*on*Math.sin(q*3),-.05*on,.11*on*sw,.18*on*sw,q)});
    S.do(t+d,()=>{me.rig.a.fill(0);if(!o.stay){me.busy=false;me.still();me.awake(5)}});return t+d}
  sounds(S,t,N,PRE,D){for(let j=1;j<=N;j++){const m=j===N?65:TUNE[(j-1)%TUNE.length];S.snd(t+PRE+j*.3-.03,()=>snd.fx('sapenote',{v:.62,rate:rate(m)}))}}
  travel(u,a,b,spd,o){const up=a<1?E.io(a):b>0?1-E.io(b):1,j=u%1,ph=2*PI*u;this.rig.fade(o.dt||.02);const n=Math.floor(u+.12);if(n!==this.ln2&&u>.5){this.ln2=n;this.rig.pluck(n%4,1);F.sparks(this.x,this.y+this.oy+.45*this.k,this.z,3,[1.0,.78,.36],.4,{up:.3,g:-.1,s:.028,l:1.2})}if(b>=1)this.ln2=-1;
    this.tip=lerp(this.tip||0,spd,1-Math.exp(-(o.dt||.02)*9));this.pose(.10*up+.035*up*Math.cos(ph)*-1+(o.g>1?.14*Math.sin(PI*j):0),-.02*up,(b>=1?0:-.13*this.tip*(this.dir||0)),.06*up*Math.sin(ph*.5),u*.3+a)}
  enter(S,t,x,z,d=1.1){const me=this;S.do(t,()=>{me.lean.visible=true;me.busy=true;me.x=x;me.z=z;me.yaw=me.face});S.at(t,d,(_,k)=>{const e=1-(1-k)**2.6;me.pose(1.5*(1-e),0,.05*Math.sin(k*7)*(1-k),(1-e)*-1.1,k);if(k<.8&&Math.random()<.4)F.sparks(me.x+F.rnd(-.06,.06),me.y+.2,me.z,1,[1.0,.78,.36],.15,{g:.2,s:.024,l:1.4})});return t+d}
}
// ---------- Rafflesia: closes, sinks, and blooms again on the next space ----------
class RaffP extends Piece{
  constructor(){super();this.ks=.90;this.fr=1.15;this.pre=.30;this.post=.55;this.face=.10;this.front=true;this.init('raff',new Raff());
    this.see={y:.06,z:.0,r:.34,yaw:8,pitch:40,hy:.09,hr:.34};this.rdy={y:.08,r:.46,pitch:36,yaw:4}}
  still(){this.rig.set({shut:this.held==='bud'?1:0});this.put()}
  live(a){const t=this.it,w=a*sm(0,1,t);this.rig.set({shut:this.held==='bud'?1-.05*w*(1+Math.sin(t*1.2)):.05*w*(1+Math.sin(t*.8-1.6)),wave:w*.6,t:t*.7,br:w*Math.sin(t*1.3)});this.put()}
  // the petals open and close, twice
  ready(S,t,d=2.7,o={}){const me=this,n=o.stay?2:2,P=(d-.5)/n;S.do(t,()=>{me.busy=true;me.idle=0});for(let i=0;i<n;i++){S.snd(t+.05+i*P,()=>snd.fx('bloom',{v:.30,rate:.85}));S.snd(t+P*.5+i*P,()=>snd.fx('bloom',{v:.5}))}let last=-1;
    S.at(t,d,(_,k)=>{const q=k*d,c=q<n*P?Math.sin(PI*(q%P)/P)**1.4:0,i=Math.floor(q/P);me.rig.set({shut:.80*c,wave:sm(0,.4,q)*(1-sm(d-.3,d,q)),t:q*1.6,br:1.6*Math.sin(q*5)*(1-k)});me.put();if(i!==last&&(q%P)/P>.78&&i<n){last=i;F.sparks(me.x,me.y+.12,me.z,9,[1.0,.62,.30],.7,{up:.5,g:.5,s:.026,l:1.2})}});
    S.do(t+d,()=>{if(!o.stay){me.busy=false;me.still();me.awake(5)}});return t+d}
  sounds(S,t,N,PRE,D){for(let j=0;j<N;j++)S.snd(t+PRE+j*.3+.12,()=>snd.fx('bloom',{v:.26,rate:1.5+.2*Math.random()}));S.snd(t+PRE+D,()=>snd.fx('bloom',{v:.55}))}
  // it is never between two spaces: down in one, up in the next
  travel(u,a,b,spd,o){let sh,si,j=Math.min(o.N,Math.floor(u+.5)),f=u-j;const p=ring(o.from+o.L[j]),x0=j===0&&o.x0!==undefined;if(!x0){const e=j===o.N?1:0;this.x=p.x+o.ds.x*e;this.z=p.z+o.ds.z*e}else{this.x=o.x0;this.z=o.z0}
    if(a<1){sh=.75*E.io(a);si=0}else if(b>0){sh=.75*(1-E.out(clamp(b*1.15)));si=0;}else{const h=Math.abs(f)*2;si=sm(.30,.95,h);sh=lerp(j===0||j===o.N?.75:.34,1,sm(.0,.62,h))}
    this.y=0;this.rig.set({shut:sh,sink:si,grow:lerp(1,.75,si),wave:b>0?1-b:0,t:b*2,br:b>0?1.5*Math.sin(b*9)*(1-b):0});if(j!==this.lj){this.lj=j;if(j>0&&u<o.N+1)F.puff(this.x,.02,this.z,5,{v:.7,s:.45,a:.34,up:.5,c:[.42,.30,.20]})}if(b>=1)this.lj=0}
  enter(S,t,x,z,d=1.0){const me=this;S.do(t,()=>{me.lean.visible=true;me.busy=true;me.x=x;me.z=z;me.y=0;me.yaw=me.face;F.puff(x,.02,z,8,{v:.8,s:.55,a:.4,up:.6,c:[.42,.30,.20]})});S.snd(t+.05,()=>snd.fx('bloom',{v:.6}));S.at(t,d,(_,k)=>{const r=E.out(clamp(k/.4)),op=E.io(sm(.28,1,k));me.rig.set({sink:1-r,shut:1-op,grow:lerp(.6,1,r),wave:op*(1-k),t:k*3});me.put()});return t+d}
}
return{BoatP,CrocP,SapeP,RaffP}}
