// The few seconds before the first turn: a flight over the board, and then the players' pieces arrive at Start, each in its own way.
// Drawn live, with the pieces and names of this game. Each theme has its own flight; this file holds what they share, and the first theme's.
import {T,G,cam,model} from './gfx.js';
import {at,B} from './board.js';
import {Scene,E,lerp,clamp} from './time.js';
import * as F from './fx.js';
import {snd} from '../sound.js';
const PI=Math.PI,rnd=F.rnd,sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
// a smooth path of the camera through the points K, each at its own time
export const path=(K,t,out)=>{let i=0;while(i<K.length-2&&t>K[i+1].t)i++;const a=K[i],b=K[i+1],p=K[i-1]||a,n=K[i+2]||b,h=b.t-a.t,k=clamp((t-a.t)/h),k2=k*k,k3=k2*k;for(const q of['x','y','z','r','yaw','pitch']){const m0=p===a?0:(b[q]-p[q])/(b.t-p.t)*h,m1=n===b?0:(n[q]-a[q])/(n.t-a.t)*h;out[q]=(2*k3-3*k2+1)*a[q]+(k3-2*k2+k)*m0+(-2*k3+3*k2)*b[q]+(k3-k2)*m1}};
export const upright=()=>G.h>G.w;
// when each of n pieces arrives
export const times=(n,a=5.75,b=7.5)=>[...Array(n)].map((_,i)=>n>1?a+(b-a)*i/(n-1):a+.3);
// name tags: where each one hangs, for the page to draw
export const tags=(s,o)=>{const L=[];return(t,name,at)=>s.snd(t,()=>{L.push({name,at});o.tags?.(L.slice())})};
export const FLY=10;
// the first theme: over the bank, past hotels that rise and sink again, then to Start
const HOME={jet:[-.54,-.34],skyscraper:[.02,-.46],yacht:[.54,-.34],van:[-.52,.34],safe:[.02,.44],mask:[.54,.36]};
export function fly(L,o={}){const s=new Scene(),p0=at(0),up=upright(),n=L.length,sp=B.spaces,plot=q=>{const i=sp.findIndex((x,j)=>x.type==='plot'&&at(j).side===q&&j%(sp.length/4)>=(q?2:3));return i},
  K=[{t:0,x:.5,y:.35,z:-.9,r:.95,yaw:52,pitch:14},{t:1.3,x:-.2,y:.35,z:-1.7,r:1.5,yaw:22,pitch:20},{t:2.5,x:-2.6,y:.25,z:-2.6,r:2.0,yaw:16,pitch:26},{t:3.5,x:-1.2,y:.45,z:-4.4,r:1.5,yaw:6,pitch:20},{t:4.4,x:3.0,y:.45,z:-3.8,r:1.7,yaw:-14,pitch:22},{t:5.1,x:2.2,y:.30,z:1.0,r:2.2,yaw:-16,pitch:27},{t:5.7,x:-1.4,y:.35,z:4.5,r:1.6,yaw:-12,pitch:21},
    {t:6.6,x:p0.x+.04,y:up?.30:.24,z:p0.z,r:up?1.45:1.22,yaw:-7,pitch:25},{t:8.4,x:p0.x+.02,y:up?.30:.24,z:p0.z+.02,r:up?1.35:1.16,yaw:1,pitch:23},{t:FLY,x:p0.x,y:up?.30:.24,z:p0.z+.02,r:up?1.30:1.12,yaw:6,pitch:21}];
  s.do(0,()=>{cam.flat=0;L.forEach(x=>x.p.show(false))});s.snd(0,()=>snd.play('table'));s.at(0,FLY,(_,k)=>path(K,k*FLY,cam));
  // hotels come up out of their land as the camera passes
  [[plot(0),2.2],[plot(1),2.9],[plot(1)+2,3.3],[plot(2),4.0],[plot(3),4.9]].forEach(([i,t])=>{if(i<0||sp[i]?.type!=='plot')return;const p=at(i),h=model('hotel');h.position.set(p.bx,-.9,p.bz);h.rotation.y=p.side===0?-PI/2:p.side===2?PI/2:0;h.visible=false;G.root.add(h);s.snd(t,()=>{snd.fx('rise',{v:.4});F.dust(p.bx,p.bz,20,1.4)});s.at(t,.6,k=>{h.visible=true;h.position.y=-.75*(1-k)},E.out);s.at(t+1.7,.5,k=>{h.position.y=-.75*k},E.in);s.do(t+2.25,()=>h.removeFromParent())});
  const A=times(n),tag=tags(s,o),k0=n>3?.72:.80,go=8.6;
  L.forEach(({n:id,p,name},j)=>{const[hx,hz]=n===1?[0,0]:HOME[id]||[0,0],x=p0.x+hx,z=p0.z+hz,t=A[j],D=.95,y0=id==='mask'?.50:0,base=p.front?0:.5;
    s.do(t,()=>{p.rest(0,{x:hx,z:hz,k:k0});p.yaw=base;p.show(true)});
    const set=(dx,dy,dz,q={})=>{p.x=x+dx;p.z=z+dz;p.y=y0+dy;p.a=q.a??1;p.yaw=q.yaw??base;p.roll=q.roll||0;p.pitch=q.pitch||0;p.put()};
    if(id==='jet'){s.snd(t,()=>snd.fx('jet',{v:.5,dur:1.1}));s.at(t,D,(_,k)=>{const e=1-(1-k)**2,d=(1-e)*3;set(-Math.cos(base)*d,1.5*(1-E.io(k)),Math.sin(base)*d,{roll:-.16*(1-k)+.1*Math.sin(PI*k),pitch:.1*(1-k)});if(k<.95)F.puff(p.x-.2,p.y+.2,p.z+.1,1,{v:.1,s:.35,a:.4,up:0,c:[.95,.97,1]})});s.snd(t+.85,()=>F.dust(x,z,10,.7))}
    else if(id==='yacht'){s.snd(t,()=>snd.fx('yacht',{v:.5,dur:1.1}));s.at(t,D,(_,k)=>{const d=(1-(1-(1-k)**2.2))*1.9;if(p.sea){p.sea.visible=true;p.sea.material.opacity=.85*(1-E.in(k))}set(-Math.cos(base)*d,.012*Math.sin(k*9),Math.sin(base)*d,{roll:.06*(1-k),pitch:.05*Math.sin(k*8)});if(k<.9)F.puff(p.x+.25,.03,p.z-.1,2,{v:.5,s:.3,a:.55,up:.3,c:[.93,.98,1]})});s.do(t+D,()=>{if(p.sea)p.sea.visible=false})}
    else if(id==='van'){s.snd(t,()=>snd.fx('van',{v:.5,dur:.9}));s.snd(t+.55,()=>snd.fx('skid',{v:.4}));s.at(t,D,(_,k)=>{const e=E.out(k),d=(1-e)*2.1,w=sm(.5,.8,k)*(1-sm(.8,1,k));p.w?.forEach(q=>q.rotation.z-=.4*(1-k));set(-Math.cos(base)*d,0,Math.sin(base)*d,{yaw:base+.5*w,roll:k>.7?-.08*Math.sin((k-.7)/.3*PI):.03});if(k<.9)F.puff(p.x-.2,.04,p.z+.1,1,{v:.4,s:.5,a:.4,c:[.8,.79,.77]})})}
    else if(id==='skyscraper'){s.snd(t,()=>snd.fx('teleport',{v:.5}));s.at(t,.5,(_,k)=>{set(0,0,0,{a:Math.max(.001,E.back(k))});for(let i=0;i<2;i++)F.sparks(x+rnd(-.15,.15),rnd(.05,1)*k0,z+rnd(-.15,.15),1,[.5,2.2,2],.5,{g:0})})}
    else if(id==='safe'){s.snd(t,()=>{snd.fx('poof',{v:.55});F.puff(x,.16,z,22,{w:.24,v:.7,s:1.45,h:.3,a:.8,c:[.8,.8,.82],l:.75})});s.at(t+.12,.35,k=>set(0,0,0,{a:Math.max(.001,k)}),E.back)}
    else{let st=-1;s.at(t,D,(_,k)=>{const d=(1-k)*1.5,b=k*5;set(-d,.055*Math.abs(Math.sin(b*PI))*(1-k*.6),0,{yaw:lerp(.9,0,sm(.7,1,k)),roll:.09*Math.sin(b*PI)*(1-k)});p.wave?.(k*2,.6);const q=Math.floor(b);if(q!==st){st=q;F.foot(p.x,p.z,0,q%2?1:-1);snd.fx('steps',{v:.3,dur:.2})}})}
    const h={skyscraper:1.16,jet:.62,yacht:.58}[id];tag(t+.6,name,h?()=>({x,y:h*k0+.10,z}):()=>({x,y:-.02,z:p0.z+.84+(id==='safe'&&up?.12:0)}));
    // raring to go: each one shows off what it can do
    const g=go+j*.06,G1=FLY-g;if(id==='van'||id==='jet')s.snd(g,()=>snd.fx(id,{v:.32,dur:1.2}));if(id==='safe')s.snd(g+.2,()=>snd.fx('pin',{v:.3}));s.at(g,G1,(_,k)=>{const t=k*G1,e=Math.sin(PI*k);
      if(id==='jet')set(0,.10*e,0,{roll:.10*Math.sin(t*9)*e,pitch:.05*Math.sin(t*6)*e});else if(id==='van')set(.012*Math.sin(t*60)*e,.006*Math.abs(Math.sin(t*50)),0,{roll:.07*Math.abs(Math.sin(t*7))*e});else if(id==='yacht')set(0,.03*Math.abs(Math.sin(t*5))*e,0,{roll:.10*Math.sin(t*6)*e});else if(id==='skyscraper')set(0,0,0,{a:1+.05*Math.sin(t*11)*e,roll:.05*Math.sin(t*5.5)*e});else if(id==='safe'){if(p.door)p.door.rotation.y=-1.95+1.9*Math.abs(Math.sin(t*4.4))*e;set(0,.05*Math.abs(Math.sin(t*8.8))*e,0)}else{p.wave?.(t,.5);set(0,.08*Math.abs(Math.sin(t*6.5))*e,0,{yaw:.5*Math.sin(t*6.5)*e})}})});
  s.snd(go+.1,()=>snd.fx('chime',{v:.5}));s.snd(FLY-.05,()=>o.tags?.(null));return s.hold(FLY)}
