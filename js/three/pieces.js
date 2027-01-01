// The six pieces and how each one travels. A move visits every space, 0.3 seconds each; long moves skip some spaces in the middle so they never last more than 3 seconds.
import {stdM,phyM,T,G,cam,model,mat,wake} from './gfx.js';
import {at,C,N as ALL,JAIL,CK,VIS as OUT} from './board.js';
import {lerp,clamp,span,E} from './time.js';
import * as F from './fx.js';
import {snd} from '../sound.js';
export const COL={jet:'#c3202e',yacht:'#1d4fb4',van:'#e8941a',skyscraper:'#12a18d',safe:'#1c7a3b',mask:'#8146cf',raff:'#c3202e',bird:'#1d4fb4',orang:'#e8941a',boat:'#12a18d',croc:'#1c7a3b',sape:'#8146cf'};
export const STEP=.3,MAX=10;
// which spaces are shown: all of them up to 10; otherwise the first three, the last three, Start if it is passed, and an even spread between
export function stops(from,n){if(n<=MAX)return[...Array(n+1).keys()];const s=new Set([0,1,2,3,n-2,n-1,n]);for(let k=1;k<=n;k++)if((from+k)%ALL===0)s.add(k);let left=MAX+1-s.size,mid=[...Array(n-6).keys()].map(i=>i+4).filter(k=>!s.has(k)&&k<n-2);for(let i=0;i<left&&mid.length;i++)s.add(mid[Math.round((i+.5)*mid.length/left-.5)]);return[...s].sort((a,b)=>a-b)}
// where pieces stand when they share a space: n pieces, the j-th of them; k is how much smaller they get
const SET={1:[[0,0,1]],2:[[0,.31,.78],[0,-.31,.78]],3:[[-.25,.33,.62],[.25,.33,.62],[0,-.30,.62]],4:[[-.25,.33,.62],[.25,.33,.62],[-.25,-.30,.62],[.25,-.30,.62]],6:[[-.26,.42,.52],[.26,.42,.52],[-.26,.02,.52],[.26,.02,.52],[-.26,-.38,.52],[.26,-.38,.52]]};
const BIG={1:[[0,0,1]],2:[[0,.38,.92],[0,-.38,.92]],4:[[-.42,.38,.8],[.42,.38,.8],[-.42,-.38,.8],[.42,-.38,.8]],6:[[-.43,.55,.68],[.43,.55,.68],[-.43,0,.68],[.43,0,.68],[-.43,-.55,.68],[.43,-.55,.68]]};
// visiting the jail: along the two outer edges, clear of the cell
const VIS=[[0,0,.86],[.72,-.02,.6],[-.02,.72,.6],[1.18,-.02,.55],[-.02,1.18,.55],[-.02,.36,.45]];
export function slot(i,n,j){const p=at(i);if(p.i===JAIL){const[a,b,k]=VIS[j];return{x:a*CK,z:b*CK,k:n>1&&!j?.7:k}}const S=p.corner?BIG:SET,[a,o,k]=(S[n]||S[n<4?4:6])[j];return{x:a*p.dx+o*p.ox,z:a*p.dz+o*p.oz,k}}
const lane=i=>{const p=at(i);if(p.i===JAIL){p.lx-=OUT;p.lz-=OUT}return p};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function ring(s){const i=Math.floor(s),f=s-i,a=lane(i),b=lane(i+1);return{x:lerp(a.lx,b.lx,f),z:lerp(a.lz,b.lz,f)}}
const heading=s=>{const a=ring(s-.28),b=ring(s+.28);return Math.atan2(-(b.z-a.z),b.x-a.x)};
const trap=(k,N)=>{const a=Math.min(.45,.55/N),v=1/(1-a);return(k<a?v*k*k/(2*a):k>1-a?1-v*(1-k)**2/(2*a):v*(k-a/2))*N};
export class Piece{
  constructor(n){this.n=n;this.k=1;const o=this.o=new T.Group();o.rotation.order='YXZ';this.lean=new T.Group();this.lean.add(o);this.m=model(n,{col:COL[n],uniq:n==='skyscraper'?'a':''});o.add(this.m);G.root.add(this.lean);this.shift={x:0,z:0};this.y=0;this.a=1;
    if(n==='skyscraper'){this.m2=model(n,{col:COL[n],uniq:'b'});G.root.add(this.m2);this.m2.visible=false;this.cut=[new T.Plane(new T.Vector3(0,-1,0),9),new T.Plane(new T.Vector3(0,-1,0),9)];[this.m,this.m2].forEach((m,i)=>m.traverse(q=>{if(q.isMesh){q.material.clippingPlanes=[this.cut[i]];q.material.clipShadows=true}}));G.R.localClippingEnabled=true;this.rings=[0,1].map(()=>{const r=new T.Mesh(new T.RingGeometry(.02,.30,4,1).rotateX(-Math.PI/2).rotateY(Math.PI/4),new T.MeshBasicMaterial({color:new T.Color('#5ff5e0').multiplyScalar(2),transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));G.root.add(r);return r})}
    if(n==='safe'){this.door=this.m.part('door');this.door.rotation.y=-1.95}
    if(n==='van'){this.w=['w1','w2','w3','w4'].map(k=>this.m.part(k));this.w.forEach(q=>q.rotation.order='YXZ')}
    if(n==='mask'){this.tails=[-1,1].map(s=>{const g=new T.PlaneGeometry(1,1,10,1),m=new T.Mesh(g,stdM({color:'#17151b',roughness:.5,side:T.DoubleSide}));m.castShadow=true;m.frustumCulled=false;m.userData.s=s;this.m.add(m);return m});this.wave(0,.15)}
    if(n==='yacht'){const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.setTransform(1,0,0,.5,64,32);const r=g.createRadialGradient(0,0,8,0,0,62);r.addColorStop(0,'#fff');r.addColorStop(.55,'#bbb');r.addColorStop(1,'#000');g.fillStyle='#000';g.fillRect(-64,-64,128,128);g.fillStyle=r;g.fillRect(-64,-64,128,128);const nm=G.tex.leather_n.clone();nm.repeat.set(1.5,.8);nm.needsUpdate=true;this.sea=new T.Mesh(new T.PlaneGeometry(1.7,.86).rotateX(-Math.PI/2),stdM({color:'#1b86ad',roughness:.04,metalness:.1,envMapIntensity:1.6,normalMap:nm,normalScale:new T.Vector2(.5,.5),alphaMap:new T.CanvasTexture(c),transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));this.sea.position.y=.010;this.sea.renderOrder=2;o.add(this.sea);this.sea.visible=false}
    this.front=n==='mask'||n==='skyscraper'||n==='safe'}
  rest(i,q={x:0,z:0,k:1}){this.i=((i%ALL)+ALL)%ALL;this.shift={x:q.x,z:q.z};this.k=q.k??1;const p=lane(this.i);this.s=this.i;this.x=p.lx+this.shift.x;this.z=p.lz+this.shift.z;this.y=0;this.yaw=this.front?0:p.yaw;this.roll=this.pitch=0;this.a=1;if(this.n==='mask')this.y=.50;if(this.sea)this.sea.visible=false;if(this.cut){this.cut[0].constant=9;this.cut[1].constant=9;this.m2.visible=false;this.rings.forEach(r=>r.material.opacity=0)}if(this.door)this.door.rotation.y=-1.95;if(this.tails)this.wave(0,.15);if(this.w)this.w.forEach(q=>q.rotation.y=0);this.put();return this}
  show(v){this.lean.visible=v}
  put(){const f=this.front?cam.flat:0;this.lean.position.set(this.x,0,this.z+(this.n==='mask'?0:f*.12));this.o.position.y=this.n==='mask'?this.y*(.35+.65*this.k):this.y;this.lean.rotation.x=-f*(this.n==='mask'?1.15:1.02);this.o.rotation.set(this.pitch||0,this.yaw||0,this.roll||0);this.o.scale.setScalar(Math.max(.001,this.a*this.k));if(this.m2){this.m2.rotation.x=-f*1.02}}
  wave(t,v){for(const m of this.tails){const p=m.geometry.attributes.position,s=m.userData.s;for(let i=0;i<=10;i++){const k=i/10,L=.36*k,x=s*(.03+.10*k)+Math.sin(t*9-k*5+s)*.035*k*(1+v),y=.03-L*(.75-.35*v)+Math.cos(t*7-k*4)*.02*k*v,z=-.20-L*(.35+.5*v);for(const e of[0,1])p.setXYZ(i+e*11,x,y+(e?-.024:.024)*(1-.2*k),z+(e?.006:-.006))}p.needsUpdate=true;m.geometry.computeVertexNormals()}}
  streak(s0,s1,f){const s=lerp(s0,s1,f),p=ring(s),c=new T.Color(COL[this.n]).lerp(new T.Color('#ffd27a'),.6);for(let i=0;i<3;i++)F.glow.add({x:p.x+F.rnd(-.05,.05),y:.22+F.rnd(-.1,.1),z:p.z+F.rnd(-.05,.05),s0:.22,s1:.02,a:.9,l:.32,c:[c.r*1.6,c.g*1.6,c.b*1.6],f:4,in:.02})}
  // adds the whole move to scene S from time t; answers the time it ends
  move(S,t,n,o={}){const from=this.i,bk=n<0,L=bk?[...Array(1-n).keys()].map(k=>-k):stops(from,n),N=L.length-1,k0=this.k,E1=o.end||{x:0,z:0,k:1},k1=E1.k??1,back=bk&&this.n!=='van',D=N*STEP,R=o.r||2.5,me=this;let seen=0,tm=0;const arrive=j=>{while(seen<j){seen++;const g=Math.abs(L[seen]-L[seen-1]);F.light(from+L[seen]);if(g>1)for(let q=1;q<g;q++)F.light(from+L[seen-1]+q,'#8a5a1c',.4,.4);snd.fx('tick',{v:.32,rate:.9+.035*seen})}};
    const follow=(k,x=me.x,z=me.z)=>{if(cam.user||o.nocam)return;cam.x=lerp(cam.x,x*.93,k);cam.z=lerp(cam.z,z*.87,k)};
    if(!o.nocam)S.cam(Math.max(0,t-.4),.4,{x:this.x*.93,z:this.z*.87,y:.1,r:R,pitch:o.pitch||40,yaw:0});
    const done=()=>me.rest(from+n,E1);
    if(this.n==='skyscraper'||this.n==='safe'){ // from space to space, never in between
      const sx=this.shift.x,sz=this.shift.z;S.snd(t,()=>snd.fx(this.n==='safe'?'poof':'teleport',{v:.5}));
      for(let j=0;j<N;j++){const a=lane(from+L[j]),b=lane(from+L[j+1]),t0=t+j*STEP;if(j)S.snd(t0,()=>snd.fx(this.n==='safe'?'poof':'teleport',{v:.42,rate:1+.03*j}));
        S.at(t0,STEP,(_,k)=>{arrive(j+(k>.55?1:0));me.y=0;const x0=a.lx+(j?0:sx),z0=a.lz+(j?0:sz),x1=b.lx+(j===N-1?E1.x:0),z1=b.lz+(j===N-1?E1.z:0);me.k=lerp(k0,k1,clamp((j+k)/N));
          if(me.n==='safe'){const sw=k<.42;me.x=sw?x0:x1;me.z=sw?z0:z1;me.a=sw?1-E.in(span(k,.12,.42)):E.back(span(k,.45,.85));if(!me['p'+j]&&k>.0){me['p'+j]=1;F.puff(x0,.16,z0,16,{w:.24,v:.7,s:1.45,h:.3,a:.8,c:[.80,.80,.82],l:.75})}if(k>.45&&!me['q'+j]){me['q'+j]=1;F.puff(x1,.16,z1,16,{w:.24,v:.7,s:1.45,h:.3,a:.8,c:[.80,.80,.82],l:.75})}me.put()}
          else{const h=1.02*me.k,e=E.io(clamp(k/.86));me.x=x0;me.z=z0;me.a=1;me.put();me.cut[0].constant=h*(1-e);me.m2.visible=true;me.m2.position.set(x1,0,z1+cam.flat*.12);me.cut[1].constant=h*e;if(cam.flat>.5){me.cut[0].constant=me.cut[1].constant=9;me.a=1-e;me.put();me.m2.scale.setScalar(Math.max(.001,e*me.k))}else me.m2.scale.setScalar(me.k);me.rings.forEach((r,i)=>{r.position.set(i?x1:x0,i?h*e:h*(1-e),i?z1:z0);const w=(i?h*e:h*(1-e));r.scale.setScalar(me.k*(w>.72*me.k?.45:w>.47*me.k?.7:1));r.material.opacity=cam.flat>.5?0:.9*Math.sin(Math.PI*clamp(k*1.1))});if(Math.random()<.7)F.sparks(lerp(a.lx,b.lx,Math.random()),h*F.rnd(.1,.9),lerp(a.lz,b.lz,Math.random()),1,[.5,2.2,2],.5,{g:0});if(k>=1){me.x=x1;me.z=z1;me.cut[0].constant=9;me.m2.visible=false;me.rings.forEach(r=>r.material.opacity=0);me.put()}}
          if(!cam.user&&!o.nocam){cam.x=lerp(cam.x,lerp(a.lx,b.lx,k)*.93,.12);cam.z=lerp(cam.z,lerp(a.lz,b.lz,k)*.87,.12)}})}
      S.do(t+D,()=>{for(const k in me)if(/^[pq]\d/.test(k))delete me[k];arrive(N);done()});return t+D+.15}
    const name={jet:'jet',yacht:'yacht',van:'van',mask:'steps'}[this.n];let air=0;const pre=this.n==='jet'?.3:0,van=this.n==='van',T0=van?Math.max(D,Math.min(3,D+.34)):D+pre*2;S.snd(t,()=>snd.fx(name,{v:this.n==='mask'?.5:van?.62:.55,dur:T0,rate:van?1.14:1}));if(van){S.snd(t,()=>snd.fx('skid',{v:.34,rate:1.15}));if(N>3)S.snd(t+T0*.5,()=>snd.fx('skid',{v:.2,rate:1.3}));S.snd(t+T0-.3,()=>snd.fx('skid',{v:.4}))}
    const x0=this.x-lane(from).lx,z0=this.z-lane(from).lz,weave=u=>(.155*Math.sin(u*2.9+.5)+.05*Math.sin(u*5.7+2))*E.io(clamp(Math.min(u,N-u)/.8));let ps=0,lastf=0,lx=null,lz=0;
    S.at(t,T0,(_,k)=>{const time=k*T0,dt=Math.max(0,time-tm);tm=time;const kk=van?clamp((time-.13)/(T0-.35)):clamp((time-pre*.6)/(T0-pre*1.2)),u=clamp(trap(kk,N),0,N),j=Math.min(N-1,Math.floor(u)),f=u-j,g=L[j+1]-L[j];arrive(Math.min(N,Math.floor(u+.12)));let s=L[j]+f*g,vis=1;me.k=lerp(k0,k1,clamp(u/N));
      if(g>1){if(f<.3){s=L[j]+f*.6;vis=1-E.in(f/.3)}else if(f>.7){s=L[j+1]-(1-f)*.6;vis=E.out((f-.7)/.3)}else{vis=0;s=lerp(L[j]+.18,L[j+1]-.18,(f-.3)/.4)}me.streak(L[j]+from,L[j+1]+from,f)}
      const p=ring(from+s),off=1-clamp(u),on=clamp(u-N+1);me.x=p.x+x0*off+E1.x*on;me.z=p.z+z0*off+E1.z*on;me.a=vis;const h=heading(from+s)+(back?Math.PI*E.io(span(time,0,.28))*(1-E.io(span(time,T0-.28,T0))):0),v=clamp(Math.min(u,N-u)*2);const d=wrap(heading(from+s+.35)-heading(from+s-.15));
      if(!me.front)me.yaw=h;
      if(me.n==='jet'){const up=E.io(span(time,0,.45))*(1-E.io(span(time,T0-.45,T0)));me.y=.72*up*(.4+.6*me.k)+.035*Math.sin(u*Math.PI*2)*up;me.roll=.16*(E.io(span(time,.05,.3))*(1-E.io(span(time,.3,.6)))-.55*E.io(span(time,T0-.55,T0-.3))*(1-span(time,T0-.12,T0)));me.pitch=-clamp(d*1.5,-.6,.6);
        if(vis>.6&&time>.25&&time<T0-.2)for(const w of[-1,1]){const cx=Math.cos(h),cz=-Math.sin(h);F.smoke.add({x:me.x-cx*.12-cz*w*.38,y:me.y+.2,z:me.z-cz*.12+cx*w*.38,s0:.018,s1:.055,a:.5,l:.5,dr:1,c:[.95,.97,1],in:.02})}if(time<.4||time>T0-.35)F.puff(me.x,.03,me.z,1,{v:1.2,s:.6,a:.25,up:.2,c:[.8,.78,.75]})}
      if(me.n==='yacht'){me.y=.012+.012*Math.sin(time*7);me.pitch=.05*Math.sin(time*5)-d*.18;me.roll=.05*v+.02*Math.sin(time*6);me.sea.visible=true;me.sea.material.opacity=.85*E.out(span(time,0,.25))*(1-E.in(span(time,T0-.12,T0)));if(me.sea.material.normalMap)me.sea.material.normalMap.offset.x=time*.5;const cx=Math.cos(h),cz=-Math.sin(h);if(vis>.6)for(const w of[-1,1])for(let q=0;q<2;q++)F.smoke.add({x:me.x+cx*F.rnd(.1,.36)-cz*w*.08,y:.03,z:me.z+cz*F.rnd(.1,.36)+cx*w*.08,vx:-cz*w*.55-cx*.2,vz:cx*w*.55-cz*.2,s0:.03,s1:.10,a:.75*v,l:.45,dr:2,c:[.93,.98,1],in:.05})}
      if(me.n==='van'){ // late for the getaway: spins its wheels, weaves from side to side, throws its tail out in corners, brakes too late
        const l=weave(u),dl=(weave(u+.03)-weave(u-.03))/.06,dd=(weave(u+.05)-2*l+weave(u-.05))/.0025,sw=Math.atan(dl*1.1)*v,dr=clamp(d*.55,-.5,.5)*v,st=E.io(span(time,0,.10))*(1-E.io(span(time,.2,.42))),br=span(time,T0-.32,T0),bk=Math.sin(Math.PI*br)*(1-br*.35);
        const cx=Math.cos(h),cz=-Math.sin(h),ov=.13*Math.sin(Math.PI*span(time,T0-.24,T0));me.x+=-Math.sin(h)*l+cx*ov;me.z+=-Math.cos(h)*l+cz*ov;
        me.yaw=h+sw+dr+.30*Math.sin(Math.PI*br)*Math.sin(br*5.2)+.05*st*Math.sin(time*70);me.roll=.085*st-.10*bk+.012*Math.sin(time*31)*v;me.pitch=clamp(dd*.085+d*.30,-.17,.17)*v;me.y=.006*Math.abs(Math.sin(time*23))*v+.02*Math.abs(me.pitch);
        me.w.forEach((q,i)=>{q.rotation.z-=dt*(3.6*v*.35+(i>1?9*st:0))/.047;if(i<2)q.rotation.y=clamp(sw*.6+dd*.10+d*.5,-.55,.55)});
        const yx=Math.cos(me.yaw),yz=-Math.sin(me.yaw),bx=me.x-yx*.235,bz=me.z-yz*.235,slip=st>.2||br>0&&br<.85||Math.abs(sw+dr)>.20;
        if(vis>.6&&k<1){if(slip&&lx!==null){const mx=bx-lx,mz=bz-lz,L=Math.hypot(mx,mz);if(L<.5){const r=L>.012?Math.atan2(-mz,mx):me.yaw;for(const w of[-1,1])F.skid((bx+lx)/2-yz*w*.10,(bz+lz)/2+yx*w*.10,r,Math.max(L,.03)*1.12,br>0?.95:.8)}}
          if(slip)for(const w of[-1,1])if(Math.random()<.75)F.smoke.add({x:bx-yz*w*.10,y:.035,z:bz+yx*w*.10,vx:-cx*(.3+st)+F.rnd(-.25,.25),vz:-cz*(.3+st)+F.rnd(-.25,.25),vy:.16,s0:.03,s1:.15+.08*st,a:.42,l:.6,dr:2,c:[.80,.79,.77]});
          F.smoke.add({x:me.x-yx*.40,y:.05,z:me.z-yz*.40,vx:-cx*.4,vz:-cz*.4,vy:.12,s0:.025,s1:.11,a:.35,l:.5,c:[.55,.55,.57]});
          if((lastf++)%3===0)for(const w of[-1,1])F.glow.add({x:me.x+yx*.40-yz*w*.09,y:.12,z:me.z+yz*.40+yx*w*.09,s0:.10,s1:.13,a:.6,l:.12,c:[1.6,1.4,1],f:4,in:.1})}
        lx=vis>.6?bx:null;lz=bz}
      if(me.n==='mask'){const st=s*2,b=Math.abs(Math.sin(st*Math.PI));me.y=.50+.055*b*v;me.roll=.09*Math.sin(st*Math.PI)*v;const fw=wrap(h+Math.PI/2);me.yaw=lerp(0,clamp(fw,-1.05,1.05),v);me.pitch=.10*v;me.wave(time,v);const n2=Math.floor(st);if(n2>ps&&vis>.5){ps=n2;F.foot(me.x,me.z,h,n2%2?1:-1)}}
      van?follow(k<1?.14:1,p.x,p.z):follow(k<1?.14:1);me.put();if(k>=1)done()});return t+T0+.15}
}
export {lane};
export const P={};
export function initPieces(L){for(const n of L)P[n]=new Piece(n);let f=-1;G.upd.add(()=>{if(f!==cam.flat){f=cam.flat;for(const n in P)P[n].put()}return false})}
