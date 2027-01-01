// The Sarawak pieces on the board: how each one sits, gets ready and travels. The other four are in four.js.
// A move visits every space, 0.3 seconds each; long moves skip some in the middle, as the first theme's pieces do.
import {lite,stdM,T,G,cam,wake} from '../gfx.js';
import {at,N as SP,B} from '../board.js';
import {lerp,clamp,E} from '../time.js';
import {P,ring,lane,stops,STEP} from '../pieces.js';
import {Orang,Hornbill} from './animals.js';
import {make} from './four.js';
import {ringOn,ringOff} from './map.js';
import * as F from '../fx.js';
import {snd} from '../../sound.js';
const V=T.Vector3,PI=Math.PI,v=(x,y,z)=>new V(x,y,z),sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const SIZE=.66;
const head=s=>{const a=ring(s-.34),b=ring(s+.34);return Math.atan2(b.x-a.x,b.z-a.z)},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const trap=(k,N)=>{const a=Math.min(.45,.55/N),q=1/(1-a);return(k<a?q*k*k/(2*a):k>1-a?1-q*(1-k)**2/(2*a):q*(k-a/2))*N};
// ---------- a vine that drops from above ----------
const RN=34,RS=5,LV=30;let vMat;
class Vine{constructor(){const nv=(RN+1)*RS+LV*6;this.p=new Float32Array(nv*3);this.n=new Float32Array(nv*3);const c=new Float32Array(nv*4),ix=[];this.c=c;for(let i=0;i<=RN;i++)for(let j=0;j<RS;j++){const k=(i*RS+j)*4,q=.8+.4*Math.abs(Math.sin(i*7.3+j*2.1));c[k]=.22*q;c[k+1]=.20*q;c[k+2]=.07*q;c[k+3]=1;if(i<RN){const a=i*RS+j,b=i*RS+(j+1)%RS;ix.push(a,a+RS,b,b,a+RS,b+RS)}}
    const o=(RN+1)*RS;this.lf=[];for(let i=0;i<LV;i++){const q=.75+.5*Math.abs(Math.sin(i*5.1)),a=o+i*6;for(let e=0;e<6;e++)c.set([.085*q*(e===5?1.5:1),.25*q,.035*q,1],(a+e)*4);ix.push(a,a+1,a+2,a+2,a+1,a+3,a+2,a+3,a+4,a+4,a+3,a+5);this.lf.push({t:.06+.92*(i+.5*Math.sin(i*3.7))/LV,a:i*2.4,s:.13+.07*Math.abs(Math.sin(i*2.9))})}
    const g=this.g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('normal',new T.BufferAttribute(this.n,3));g.setAttribute('color',new T.BufferAttribute(c,4));g.setIndex(ix);vMat??=stdM({vertexColors:true,roughness:.62,side:T.DoubleSide,transparent:true});vMat.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;'))};this.o=new T.Mesh(g,vMat);this.o.frustumCulled=false;this.o.castShadow=true;this.o.visible=false;G.root.add(this.o)}
  // top: where it hangs from; grip: where the hand holds it; tail: how much hangs below the hand; a: how visible
  set(tx,tz,g,tail=.34,a=1){const top=3.6,P=this.p,Nn=this.n,q=[];this.o.visible=a>.02;if(!this.o.visible)return;const L=top-g.y;for(let i=0;i<=RN;i++){const k=i/RN*(L+tail);if(k<=L){const f=k/L,e=f*f*.35+f*.65;q.push([lerp(tx,g.x,e)+.018*Math.sin(k*5),top-k,lerp(tz,g.z,e)+.018*Math.cos(k*4)])}else{const d=k-L;q.push([g.x+(tx-g.x)*.03*d+.018*Math.sin(k*5),g.y-d,g.z+(tz-g.z)*.03*d+.018*Math.cos(k*4)])}}
    q.forEach((c,i)=>{const r=.0165*(i===RN?.4:1),al=a*sm(3.5,2.3,c[1]);for(let j=0;j<RS;j++){const t=j/RS*2*PI+i*.5,x=Math.cos(t),z=Math.sin(t),m=(i*RS+j)*3;P[m]=c[0]+x*r;P[m+1]=c[1];P[m+2]=c[2]+z*r;Nn[m]=x;Nn[m+1]=0;Nn[m+2]=z;this.c[(i*RS+j)*4+3]=al}});
    const o=(RN+1)*RS;this.lf.forEach((f,i)=>{const e=f.t*RN,a0=Math.min(RN-1,Math.floor(e)),w=e-a0,c=q[a0],d=q[a0+1],x=lerp(c[0],d[0],w),y=lerp(c[1],d[1],w),z=lerp(c[2],d[2],w),near=Math.hypot(x-g.x,y-g.y,z-g.z)<.15?.01:1,ca=Math.cos(f.a),sa=Math.sin(f.a),s=f.s*near,al=a*sm(3.5,2.3,y),pt=[[0,0,0],[.30,.03,-.19],[.30,.03,.19],[.66,-.08,-.15],[.66,-.08,.15],[1,-.30,0]];pt.forEach((b,j)=>{const m=(o+i*6+j)*3,X=b[0]*s,Y=b[1]*s,Z=b[2]*s;P[m]=x+X*ca-Z*sa;P[m+1]=y+Y;P[m+2]=z+X*sa+Z*ca;Nn[m]=ca*.3;Nn[m+1]=.9;Nn[m+2]=sa*.3;this.c[(o+i*6+j)*4+3]=al})});
    for(const n of['position','normal','color'])this.g.attributes[n].needsUpdate=true}
  hide(){this.o.visible=false}}
// ---------- what all the pieces share. The fields and calls are those of the first theme's pieces, so every scene can use either ----------
// k: how large among others on its space; a: how much of it is there; ks: its own size; oy: how high it floats above y
export class Piece{
  init(n,rig){this.n=n;this.rig=rig;const o=this.o=new T.Group(),l=this.lean=new T.Group();o.rotation.order='YXZ';o.add(rig.o);l.add(o);l.visible=false;G.root.add(l);this.ks??=1;this.k=this.a=1;this.x=this.y=this.z=this.yaw=this.oy=0;this.roll=this.pitch=0;this.shift={x:0,z:0};this.it=0;this.idle=0;this.held=null;this.i=0;this.s=0;
    G.upd.add(dt=>{if(this.busy||!l.visible||!l.parent.visible||this.idle<=0)return false;this.idle-=dt;this.it+=dt;this.live(clamp(this.idle/1.2)*Math.min(1,this.it));return true})}
  // alive for a while after something happened to it; then it rests, and nothing is drawn
  awake(s=4){if(lite()||G.q==='low')return;this.idle=Math.max(this.idle,s);wake()}
  show(v){this.lean.visible=v;if(!v){this.idle=0;this.noVines?.()}}
  get size(){return SIZE*this.ks*this.k}
  // seen from straight above, the tall ones lean back to show their front
  put(){const f=this.tall?cam.flat:0;this.lean.position.set(this.x,0,this.z+f*.12);this.lean.rotation.x=-f*1.02;this.o.position.y=this.y+this.oy*this.k;this.o.rotation.set(this.pitch||0,this.yaw,this.roll||0);this.o.scale.setScalar(Math.max(.001,this.a*this.size));this.rig.settle()}
  rest(i,q={x:0,z:0,k:1}){this.i=this.s=((i%SP)+SP)%SP;this.shift={x:q.x,z:q.z};this.k=q.k??1;const p=lane(this.i);this.x=p.lx+this.shift.x;this.z=p.lz+this.shift.z;this.y=0;this.roll=this.pitch=0;this.a=1;this.yaw=this.face??.25;this.busy=false;this.held=null;this.still();return this}
  blinkAt(t){const q=t%3.7;return Math.max(q<.16?Math.sin(q/.16*PI):0,t%11>8.6&&t%11<8.76?Math.sin((t%11-8.6)/.16*PI):0)}
  // the whole move, added to scene S from time t; answers the time it ends
  move(S,t,n,o={}){const from=this.i,bk=n<0,L=bk?[...Array(1-n).keys()].map(k=>-k):stops(from,n),N=L.length-1,D=N*STEP,me=this,PRE=this.pre,POST=this.post,E1=o.end||{x:0,z:0,k:1},k0=this.k,k1=E1.k??1;let seen=0;const x0=this.x-lane(from).lx,z0=this.z-lane(from).lz,y0=this.yaw,ds={x:E1.x,z:E1.z};
    const R=this.fr||1.7,V0=q=>({yaw:[-52,-8,40,8][q],pitch:[27,30,30,27][q]});
    const follow=k=>{if(cam.user||o.nocam)return;cam.x=lerp(cam.x,me.x*.97,k);cam.z=lerp(cam.z,me.z*.97,k);cam.y=lerp(cam.y,.42,k);cam.r=lerp(cam.r,R,k*.8);const p=V0(at(Math.round(from+L[Math.min(N,seen)])).side);cam.yaw=lerp(cam.yaw,p.yaw,k*.55);cam.pitch=lerp(cam.pitch,p.pitch,k*.55)};
    const pp=V0(at(from).side);if(!o.nocam)S.cam(Math.max(0,t-.4),.5,{x:this.x*.97,z:this.z*.97,y:.42,r:R,...pp});
    const arrive=j=>{while(seen<j){seen++;const g=Math.abs(L[seen]-L[seen-1]);F.light(from+L[seen],'#ff9d2e',.34);if(g>1)for(let q=1;q<g;q++)F.light(from+L[seen-1]+q,'#8a5a1c',.22,.4);snd.fx('peg',{v:.20,rate:.95+.03*seen})}};
    S.do(t,()=>{me.busy=true;me.idle=0;ringOff()});this.sounds(S,t,N,PRE,D);
    let lk=0;S.at(t,PRE+D+POST,(_,k)=>{const time=k*(PRE+D+POST),dt=Math.max(0,time-lk);lk=time;const tr=clamp((time-PRE)/D),u=time<=PRE?0:clamp(trap(tr,N),0,N),j=Math.min(N-1,Math.floor(u)),f=u-j,g=L[j+1]-L[j],s=from+L[j]+f*g,p=ring(s),off=1-clamp(u);
      const on=clamp(u-N+1);me.k=lerp(k0,k1,clamp(u/N));me.x=p.x+x0*off+ds.x*on;me.z=p.z+z0*off+ds.z*on;const h=head(s)+(bk?PI:0),fr=me.front;me.dir=fr?Math.sin(wrap(h-cam.yaw*PI/180)):0;arrive(Math.min(N,Math.floor(u+.12)));
      const a=clamp(time/PRE),b=clamp((time-PRE-D)/POST),spd=time<PRE||b>0?0:clamp(Math.min(tr*N,(1-tr)*N)*1.6),fy=me.face??.25;
      const fc=cam.yaw*PI/180*.85*(1-cam.flat);me.yaw=fr?(a<1?lerp(y0,fc+fy,E.io(a)):b>0?lerp(fc+fy,fy,E.io(clamp(b*1.1))):fc+fy):a<1?y0+wrap(h-y0)*E.io(a):b>0?h+wrap(fy-h)*E.io(clamp(b*1.1)):h;me.travel(u,a,b,spd,{L,N,from,g:Math.abs(g),dt,s,x0:lane(from).lx+x0,z0:lane(from).lz+z0,ds,turn:fr?0:clamp(wrap(head(s+.5)-head(s-.5)),-.8,.8)});me.put();me.after?.(u,a,b);follow(1-Math.exp(-dt*7))});
    const end=t+PRE+D+POST;S.do(end,()=>{me.rest(from+n,E1);const q=B.spaces[me.i];if(q.lon)ringOn(q);me.awake()});return end}
}
// ---------- the orangutan ----------
const HUP=v(-.085,1.56,.02);
class OrangP extends Piece{constructor(){super();this.tall=true;this.rdy={y:.56,r:.92,pitch:16,yaw:5};this.pre=.34;this.post=.40;this.vines=[0,1,2,3].map(()=>new Vine());this.vs=this.vines.map(()=>({k:-9}));this.tmp={};this.sw=v(0,0,0);this.init('orang',new Orang())}
  hand(s){this.o.updateMatrixWorld(true);const b=this.rig.b['f1'+s];return b.getWorldPosition(v(0,0,0))}
  noVines(){this.vines.forEach(q=>q.hide())}
  still(){this.noVines();this.rig.u.sw.value.set(0,0,0);if(this.held==='hang')return this.hangAt(1,0,0);this.rig.set({...Orang.SIT});this.put()}
  live(a){const t=this.it,g=this.look?.()||0;if(this.held==='hang')return this.hangAt(1,t,a);const p={...Orang.SIT},w=a*sm(0,1.2,t);p.breath=w*Math.sin(t*1.9);p.blink=a>.3?this.blinkAt(t):0;const tn=w*(.30*Math.sin(t*.43)+.16*Math.sin(t*1.07));p.head=p.head.clone().add(v(w*.05*Math.sin(t*.8),tn*.7+g*w*.4,w*.06*Math.sin(t*.61)));p.neck=p.neck.clone().add(v(0,tn*.4,0));p.look=v(w*.05*Math.sin(t*.9),w*.22*Math.sin(t*.43+.7),0);const f=w*Math.max(0,Math.sin(t*.9))**6;p.hL=p.hL.clone().add(v(0,f*.03,f*.02));p.cL=.42+.3*f;this.rig.set(p);this.put()}
  // hanging by one arm and waving: k how far up he is, t the time, w how much he waves
  hangAt(k,t=0,w=1,rise=0){const B=Orang.mix(Orang.HANG,Orang.WAVE,sm(0,1,w)*(this.waveK??1),{}),sw=.05*Math.sin(t*2.1)*w;const p=k<1?Orang.mix(Orang.SIT,B,E.io(k),{}):B;const q=Math.sin(t*8.5)*w*k;if(w>0){p.hL=p.hL.clone().add(v(q*.10,-Math.abs(q)*.02,0));p.hdL=p.hdL.clone().add(v(q*.42,0,0))}p.hip=p.hip.clone().add(v(sw*.8*k,Math.sin(k*PI)*.05,.03*Math.sin(t*1.6)*w*k));p.hipR=p.hipR.clone().add(v(0,.10*Math.sin(t*1.3)*w*k,sw*.9*k));p.fL=p.fL.clone().add(v(sw*1.5*k,0,.04*Math.sin(t*2.3)*w*k));p.fR=p.fR.clone().add(v(sw*1.7*k,0,.05*Math.sin(t*2.0+1)*w*k));p.breath=w*Math.sin(t*2);p.blink=this.blinkAt(t+1)*w;p.jaw=(p.jaw||0)+(this.hoot||0)*.30;p.head=p.head.clone().add(v(-.04*w*Math.sin(t*1.7),.10*w*Math.sin(t*1.1),.07*w*Math.sin(t*2.1)));this.rig.set(p);this.rig.u.sw.value.set(-sw*2,0,0);this.put();
    const g=v(HUP.x,HUP.y,HUP.z).multiplyScalar(this.size);const h=this.hand('R');const own=v(this.x,0,this.z),q0=k>.55?h:v(own.x+g.x*Math.cos(this.yaw),g.y+this.y,own.z);this.vines[0].set(this.x-.04,this.z,k>.55?h:q0.lerp(h,sm(.2,.55,k)),.42,1);if(k<.4){const u=1-sm(0,.4,k);this.vines[0].set(this.x-.04,this.z,v(h.x*(1-u)+(this.x-.05)*u,lerp(h.y,g.y+u*1.6,u),h.z*(1-u)+this.z*u),.42,1-u*.9)}}
  ready(S,t,d=2.7,o={}){const me=this;let r=0;S.do(t,()=>{me.busy=true;me.idle=0;me.waveK=0});S.snd(t+.05,()=>snd.fx('vine',{v:.5}));S.snd(t+.62,()=>snd.fx('hoo',{v:.55}));
    const up=.52,dn=o.stay?0:.5;S.at(t,d,(_,k)=>{const q=k*d,a=clamp(q/up),b=dn?clamp((q-(d-dn))/dn):0;me.waveK=sm(up-.1,up+.35,q)*(1-sm(d-dn-.35,d-dn,dn?q:0));me.hoot=q>.6&&q<1.5?Math.abs(Math.sin((q-.6)*PI/.45)):0;me.hangAt(b>0?1-b:a,Math.max(0,q-.2),1)});
    S.do(t+d,()=>{me.waveK=1;me.hoot=0;if(!o.stay){me.busy=false;me.still();me.awake(5)}});return t+d}
  sounds(S,t,N,PRE,D){for(let j=0;j<=N;j++)S.snd(t+PRE+j*STEP-.10,()=>snd.fx('vine',{v:.30+.12*Math.random(),rate:.92+.16*Math.random()}));S.snd(t+PRE*.6,()=>snd.fx('ooh',{v:.35}));S.snd(t+PRE+D+this.post*.75,()=>snd.fx('land',{v:.6}))}
  // hand over hand: u counts the spaces passed; the right hand holds over the even ones, the left hand over the odd ones
  swing(u,out={}){const n=Math.round(u),w=u-n,R=n%2===0,c=(1-Math.cos(2*PI*w))/2,s=Math.sin(2*PI*w),tw=Math.cos(PI*u),q=out,H=Orang.HANG;for(const k in H)q[k]=typeof H[k]==='number'?H[k]:H[k].clone();
    q.hip.set(-.03*tw,.500+.085*c,.02+.05*s);q.hipR.set(-.34*s-.10,-.22*tw,.13*tw);q.spine.set(-.10*s+.08,-.12*tw,.05*tw);q.chest.set(-.06*s,-.26*tw,.08*tw);q.neck.set(.05+.18*s,.24*tw,-.08*tw);q.head.set(.02+.20*s,.26*tw,-.10*tw);
    const grip=z=>v(0,1.545,z),hz=-w*.72;const hold=(S)=>{const k=S==='L'?1:-1;q['h'+S]=grip(hz).add(v(k*.03,0,0));q['e'+S]=v(k*.75,-.15,-.55);q['hd'+S]=v(0,1,.10-w*.5);q['hn'+S]=v(k*-.10,-.1,1);q['c'+S]=.95;q['sh'+S]=v(k*-.03,.085,0)};
    const free=S=>{const k=S==='L'?1:-1,m=w+.5,A=grip(-.36),B=grip(.36),M=v(k*.42,.52,.16),e=sm(0,1,m),P=A.clone().multiplyScalar((1-e)**2).add(M.clone().multiplyScalar(2*e*(1-e))).add(B.clone().multiplyScalar(e*e));q['h'+S]=P;q['e'+S]=v(k*.8,-.35,-.4);const d=Math.sin(PI*m);q['hd'+S]=v(k*.25*d,1-1.7*d,.15+.4*d).normalize();q['hn'+S]=v(-k*.6*d,-.15,1-.5*d);q['c'+S]=.15+.6*Math.abs(2*m-1)**3;const l=.085*Math.abs(2*m-1)**2;q['sh'+S]=v(k*-.03*l/.085,l,0)};
    hold(R?'R':'L');free(R?'L':'R');
    // the legs tuck up through the bottom of the swing and reach out at its end
    for(const S of['L','R']){const k=S==='L'?1:-1,ph=.10*k*tw;q['f'+S]=v(k*.115,.185+.10*c+.03*k*tw,.13+.26*s+ph);q['k'+S]=v(k*.45,.35,.9);q['fd'+S]=v(k*.1,-.75+.3*s,.62+.2*s);q['fn'+S]=v(-k*.3,-.62,-.6);q['t'+S]=.5}
    return q}
  travel(u,a,b,spd,o){let p;if(a<1){const k=E.io(a);p=Orang.mix(Orang.SIT,this.swing(0),k,{});p.hip.y+=.06*Math.sin(PI*k);this.y=0}else if(b>0){const k=sm(0,.85,b);p=Orang.mix(this.swing(o.N),Orang.SIT,k,{});p.hip.y+=.03*Math.sin(PI*k)-.045*Math.sin(PI*clamp((b-.6)/.4));this.y=0}else{p=this.swing(u);this.y=o.g>1?.16*Math.sin(PI*(u%1)):0}
    p.blink=b>.5?this.blinkAt(.2*(b-.5)):0;this.rig.set(p);const w=u-Math.round(u);this.sw.lerp(v(0,.1*spd*Math.cos(2*PI*w),-.62*spd*(1-.45*Math.sin(2*PI*w))),1-Math.exp(-(o.dt||.02)*14));if(b>0)this.sw.multiplyScalar(1-b);this.rig.u.sw.value.copy(this.sw);this.info=o}
  after(u,a,b){const o=this.info,n=Math.round(u),R=n%2===0,h=this.hand(R?'R':'L'),top=k=>ring(o.from+o.L[clamp(k,0,o.N)]);
    const V=this.vines;V.forEach(q=>q.used=false);const vi=k=>V[((k%4)+4)%4];
    // the vine in his hand
    const cur=top(n);let g=h,al=1;if(a<1){const k=sm(.25,.9,a),y=lerp(3.2,h.y,sm(0,.55,a));g=v(lerp(cur.x,h.x,k),y+(h.y-y)*k,lerp(cur.z,h.z,k));al=sm(0,.4,a)}if(b>.0){const k=sm(.12,.7,b);g=v(lerp(h.x,cur.x,sm(0,.3,b)),lerp(this.lg?.y||h.y,3.4,k),lerp(h.z,cur.z,sm(0,.3,b)));al=1-k}else this.lg=h.clone();
    const m=vi(n);m.used=true;const gx=o.g>1?.5:.0;m.set(lerp(cur.x,this.x,gx),lerp(cur.z,this.z,gx),g,.40,al);
    // the next one drops in, the last one swings free and slides up
    if(a>=1&&b===0){const f=u-n+.5,G0=1.545*this.size;if(n<o.N){const c=top(n+1),d=sm(.0,.75,f),q=vi(n+1),lean=.36*this.size*sm(.6,1,f),dx=cur.x-c.x,dz=cur.z-c.z,l=Math.hypot(dx,dz)||1;q.used=true;q.set(c.x,c.z,v(c.x+dx/l*lean*.7,lerp(3.0,G0,d),c.z+dz/l*lean*.7),.40,sm(0,.3,f))}
      if(n>0){const c=top(n-1),q=vi(n-1),dx=cur.x-c.x,dz=cur.z-c.z,l=Math.hypot(dx,dz)||1,sw=.24*Math.cos(f*7)*(1-f);q.used=true;q.set(c.x,c.z,v(c.x+dx/l*sw,lerp(G0,2.6,sm(.35,1,f)),c.z+dz/l*sw),.40,1-sm(.55,1,f))}}
    V.forEach(q=>{if(!q.used)q.hide()})}
}
// ---------- the hornbill ----------
class BirdP extends Piece{constructor(){super();this.tall=true;this.rdy={y:.56,r:.92,pitch:16,yaw:8};this.pre=.36;this.post=.46;this.face=-.70;this.init('bird',new Hornbill())}
  still(){if(this.held==='wings')return this.wings(1,0,0);this.yaw=this.face;this.rig.set({});this.put()}
  live(a){const t=this.it,w=a*sm(0,1,t);if(this.held==='wings')return this.wings(1,t,a);
    // birds look about in quick, small turns and hold still in between
    const st=q=>{const i=Math.floor(q),f=sm(0,.16,q-i),r=k=>Math.sin(k*12.9898)*43758.5453%1;return lerp(r(i),r(i+1),f)},y=st(t*.8)*.75*w,tl=st(t*.55+9)*.26*w,r=Math.max(0,Math.sin(t*.7-1.2))**14*w;
    this.rig.set({breath:w*Math.sin(t*2.4),headY:y,headR:tl,headP:st(t*.62+4)*.12*w,blink:a>.3?this.blinkAt(t+.9):0,ruf:r*.35,tail:.60+.04*w*Math.sin(t*1.3)});this.put()}
  // wings held open, moving a little
  wings(k,t=0,w=1,x={}){const e=E.io(clamp(k));this.yaw=lerp(this.face,.06,e);this.rig.set({open:e,flap:lerp(.1,.34,e)+.07*Math.sin(t*2.2)*w*e,bend:.12*e+.05*Math.sin(t*2.2-1)*w*e,tw:.10*e,fan:lerp(.16,.55,e),neck:-.10*e,headY:.25*Math.sin(t*.7)*w*e,breath:Math.sin(t*2.4)*w,pitch:-.06*e,blink:this.blinkAt(t+.9)*w,...x});this.put()}
  ready(S,t,d=2.7,o={}){const me=this,T0=o.quick?.45:.65;S.do(t,()=>{me.busy=true;me.idle=0});S.snd(t+.02,()=>snd.fx('ruffle',{v:.7}));S.snd(t+T0,()=>snd.fx('flap',{v:.5,rate:.8}));S.snd(t+T0+.55,()=>snd.fx('call',{v:.6}));
    S.at(t,d,(_,k)=>{const q=k*d,ru=sm(0,.18,q)*(1-sm(T0-.1,T0+.2,q)),op=sm(T0-.05,T0+.42,q)*(1-(o.stay?0:sm(d-.5,d,q))),c0=T0+.55,ca=sm(c0-.12,c0,q)*(1-sm(c0+.85,c0+1.0,q)),cl=ca*(.55+.45*Math.sin((q-c0)*2*PI/.30-1));
      me.wings(op,q,1,{ruf:ru,headR:ru*.35*Math.sin(q*38),roll:ru*.05*Math.sin(q*38+1),headP:-.30*ca,neck:-.10*op-.12*ca,neck2:-.10*ca,jaw:.40*Math.max(0,cl),headY:0,flap:lerp(.1,.40,op)+.16*op*Math.sin(q*9)*(1-ca*.6),y:0})});
    S.do(t+d,()=>{if(!o.stay){me.busy=false;me.still();me.awake(5)}});return t+d}
  sounds(S,t,N,PRE,D){S.snd(t+PRE*.55,()=>snd.fx('flap',{v:.6}));for(let j=1;j<=N;j++)S.snd(t+PRE+(j-.5)*STEP,()=>snd.fx('flap',{v:.42,rate:.94+.1*Math.random()}));S.snd(t+PRE+D+this.post*.35,()=>snd.fx('land',{v:.45}));S.snd(t+PRE+D+this.post*.55,()=>snd.fx('ruffle',{v:.35}))}
  travel(u,a,b,spd,o){const air=a<1?sm(.55,1,a):b>0?1-sm(0,.42,b):1,open=a<1?sm(.12,.62,a):b>0?1-sm(.40,.95,b):1,cr=a<1?Math.sin(PI*clamp(a/.7)):b>0?Math.sin(PI*clamp((b-.36)/.4))*.7:0,br=b>0?1-sm(.1,.7,b):sm(o.N-.9,o.N-.05,u)*.9;
    // one heavy beat for each space: down through the first half, up through the second
    const ph=2*PI*(a<1?-.25+.25*a:b>0?b*1.1:u),beat=Math.cos(ph),amp=a<1?sm(.3,1,a):b>0?1-sm(.1,.6,b):1,fl=.18+.78*beat*amp,vel=-Math.sin(ph);
    this.y=(.40*air+.055*air*Math.sin(ph+.5)*amp+(o.g>1?.25*Math.sin(PI*(u%1)):0))*SIZE*1.6;
    const pt=lerp(0,.62,air*(1-br))-.30*br*air;this.rig.set({open,flap:lerp(.1,fl,open),bend:-.22*vel*amp*open+.05*open,tw:.16*vel*amp*open,pitch:pt,sq:cr,legs:air*(1-br*.8),fan:.16+.45*Math.max(br*air,.35*air),tail:.52-.42*air*(1-br)+.25*br*air,neck2:-.22*air*(1-br),headP:-.36*air*(1-br)+.22*br*air,roll:-clamp(wrap(head(o.s+.3)-head(o.s-.3))*.45,-.5,.5)*air,ruf:b>.6?.5*Math.sin(PI*(b-.6)/.4):0});
    if(b>.02&&b<.10)F.puff(this.x,.02,this.z,1,{v:.7,s:.5,a:.16,up:.2})}
}
export function initPieces(){const M=make(Piece,ring,SIZE);P.orang=new OrangP();P.bird=new BirdP();P.boat=new M.BoatP();P.croc=new M.CrocP();P.sape=new M.SapeP();P.raff=new M.RaffP();let f=-1;const L=[P.orang,P.bird,P.sape];G.upd.add(()=>{if(f!==cam.flat){f=cam.flat;for(const p of L)if(p.lean.visible)p.put()}return false})}
