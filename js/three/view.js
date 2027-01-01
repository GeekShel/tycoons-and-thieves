// The 3D board. It answers the same calls as the flat board (setPlayers, place, land, mark, zoom...), and plays each event as a scene.
import * as X from './gfx.js';import * as BD from './board.js';import * as W from './world.js';import * as CITY from './scenes.js';
import * as F from './fx.js';import {initFx,clearFx} from './fx.js';import {initPieces,P,slot,COL} from './pieces.js';import {player,play,E,lerp} from './time.js';import {snd} from '../sound.js';import {card,cityPlots,rentOf} from '../rules.js';
const {G,cam,Q}=X;let T=null,ready=null,canvas=null,onLost=null;
// ---------- the themes' tables. The first one is here; another one comes in a folder of its own and is fetched when it is wanted ----------
export const KIT={city:{fns:CITY,build(){const o=BD.buildBoard();initPieces(T.pieces.map(p=>p.id));const cup=X.model('cup');cup.position.set(-7.6,-.36,1.4);cup.scale.setScalar(4.2);cup.rotation.y=2.4;G.root.add(cup);return o},
  enter(){Object.assign(BD.PL,BD.CITY_PL);F.setMoney(null);X.setRoom(G.tex.room,[2.6,2.6,2.6],[.34,.34,.36])},spaces(){BD.buildSpaces();W.newSpaces()},leave(){BD.dropSpaces()},
  title:L=>L?{x:-1.2,y:.3,z:2.2,r:2.5,pitch:20,yaw:-24}:{x:.2,y:.2,z:2.0,r:2.5,pitch:27,yaw:-20}}},kitOf=t=>t.look.kit||'city',making={};let S=CITY;
export const has=t=>!!KIT[kitOf(t)];
// gets everything for a theme ready without showing it. It can fail, when there is no network and no saved copy
export function prepare(t,on){const k=kitOf(t);if(KIT[k])return Promise.resolve();return making[k]??=import(`./${k}/kit.js`).then(async m=>{await m.load(on);KIT[k]=m.kit}).finally(()=>{delete making[k]})}
// puts a theme's table in the picture. prepare() comes first
export function useBoard(theme){if(theme===T)return;const k=kitOf(theme),was=T&&kitOf(T);if(!KIT[k])throw Error('the board of '+k+' is not ready');if(T){player.now?.skip();W.endTween();clearFx();W.tidy();W.clearSpaces()}T=theme;BD.setBoard(theme);
  if(k===was)KIT[k].spaces();else{if(was){KIT[was].leave();X.restRoot(was)}const K=KIT[k];X.useRoot(k);K.enter();S=K.fns;if(K.made){W.swap(k);K.spaces()}else{K.made=true;W.swap(k,K.build())}}G.dirty=true;X.wake()}
// ---------- loading, once ----------
export function load(theme,q,on){return ready??=(async()=>{newCanvas(q);X.where.models=theme.look.models;X.where.tex=theme.look.surfaces;const two=kitOf(theme)!=='city',part=[0,two?0:1],tell=i=>k=>{part[i]=k;on(two?part[0]*.5+part[1]*.5:part[0])};await Promise.all([X.loadAll(tell(0)),prepare(theme,tell(1)).catch(e=>console.warn('3D: '+e.message))]);const breathe=()=>new Promise(r=>setTimeout(r,16));await breathe();X.lightRoom();await breathe(); // short rests, so the title answers taps meanwhile
    G.speed=()=>player.speed();snd.speed=G.speed;initFx();await breathe();if(has(theme))useBoard(theme);
    new ResizeObserver(()=>{if(G.off)return;if(at&&!cam.user&&!player.now)Object.assign(cam,at());X.wake()}).observe(canvas.parentNode);return true})()}
function newCanvas(q){canvas?.remove();canvas=document.createElement('canvas');canvas.id='c';canvas.setAttribute('aria-hidden','true');document.getElementById('view').prepend(canvas);X.initGfx(canvas,q,()=>{G.off=true;onLost?.()});touch(canvas)}
// the phone took the picture away: a new canvas gets the same board, with no new download
export function revive(q){newCanvas(q);X.fullTex();G.off=false;X.lightEnv();G.dirty=true;X.wake()}
export function quality(q){G.q=q;X.fullTex();const s=G.sun.shadow;G.sun.castShadow=!!Q[q].shadow;s.mapSize.setScalar(Q[q].shadow||1024);s.map?.dispose();s.map=null;G.requality();X.wake()}
// a TV: draws the whole board a few times, as fast as it can, and gives the milliseconds for one picture
export async function timeIt(n=10){const g=G.R.getContext(),px=new Uint8Array(4),was={...cam},one=()=>{X.resize();X.draw();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)};Object.assign(cam,S.fit());one();one();await new Promise(r=>setTimeout(r,30));const t=performance.now();for(let i=0;i<n&&performance.now()-t<2500;i++){cam.yaw+=.6;one();if(i===n-1||performance.now()-t>2300)n=i+1}const ms=(performance.now()-t)/n;Object.assign(cam,was);X.wake();return ms}
export const info=()=>{X.draw();const i=G.R.info.render;return{calls:i.calls,tris:i.triangles,w:G.canvas.width,h:G.canvas.height}};
export const whenLost=f=>{onLost=f};export {player,cam,G};
let at=null; // which rest view the camera is in, so a turned phone fits it again
// ---------- the title: the board seen low, behind the words ----------
export function titleView(theme=T){useBoard(theme);player.now?.skip();clearFx();W.tidy();W.mark(-1);const at1=c=>T.spaces.flatMap((x,i)=>x.type==='plot'&&x.city===c?[i]:[]),own={7:[1,3,4,3],6:[3,1,1,2],4:[0,0,0,0],1:[2,1,1,2],3:[4,5,4,4]},land=T.spaces.map(x=>x.price?{o:-1,h:0,m:false}:null);for(const c in own)at1(+c).forEach((i,k)=>{land[i].o=own[c][0];land[i].h=own[c][k+1]});W.sync({pos:[at1(0)[0],at1(1)[0]-1,at1(7)[0],at1(6)[1],at1(3)[0],at1(4)[2]],jail:[0,0,0,0,0,0],alive:Array(6).fill(1),land},(W.setPlayers(T.pieces.map(p=>p.id)),T.pieces.map(p=>p.id)));
  Object.assign(G.inset,{t:0,r:0,b:0});cam.flat=0;cam.user=0;at=()=>KIT[kitOf(T)].title(G.canvas.clientWidth>G.canvas.clientHeight);Object.assign(cam,at());X.wake()}
// ---------- touch: drag to move, pinch or wheel to zoom, tap a space ----------
let onTap=null,onCam=null;const pt=new Map();
function touch(c){let gap=0,mid=null,far=0,t0=0,many=false;const box=()=>c.getBoundingClientRect(),unit=()=>2*cam.r/Math.min(G.w-G.inset.r,G.h-G.inset.b-G.inset.t),lim=()=>{cam.r=Math.min(9,Math.max(.55,cam.r));cam.x=Math.min(6.2,Math.max(-6.2,cam.x));cam.z=Math.min(6.2,Math.max(-6.2,cam.z))},live=()=>onTap;
  const pan=(dx,dy)=>{const u=unit(),s=lerp(Math.sin(cam.pitch*Math.PI/180),1,cam.flat),y=cam.yaw*(1-cam.flat)*Math.PI/180,a=-dx*u,b=-dy*u/s;cam.x+=a*Math.cos(y)+b*Math.sin(y);cam.z+=b*Math.cos(y)-a*Math.sin(y);lim();cam.user=1;onCam?.();X.wake()};
  c.addEventListener('pointerdown',e=>{if(!live())return;if(!pt.size){far=0;t0=performance.now();many=false}pt.set(e.pointerId,{x:e.clientX,y:e.clientY});try{c.setPointerCapture(e.pointerId)}catch{}if(pt.size===2){many=true;const[a,b]=[...pt.values()];gap=Math.hypot(a.x-b.x,a.y-b.y);mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2}}});
  c.addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(pt.size===1){far+=Math.hypot(dx,dy);p.x=e.clientX;p.y=e.clientY;if(far>9||many)pan(dx,dy)}else if(pt.size===2){p.x=e.clientX;p.y=e.clientY;const[a,b]=[...pt.values()],g=Math.hypot(a.x-b.x,a.y-b.y),m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};if(g>10&&gap>10){const o=cam.r,r=box();cam.r*=gap/g;lim();const w=G.w-G.inset.r,v=G.h-G.inset.b+G.inset.t,k=o/cam.r-1,u=unit();cam.x+=(m.x-r.left-w/2)*u*k;cam.z+=(m.y-r.top-v/2)*u*k;pan(m.x-mid.x,m.y-mid.y)}gap=g;mid=m}});
  for(const n of['pointerup','pointercancel','lostpointercapture'])c.addEventListener(n,e=>{if(pt.delete(e.pointerId))gap=0});
  // the click comes last, so a sheet that opens here isn't closed by the same touch
  c.addEventListener('click',e=>{if(!many&&far<9&&performance.now()-t0<900)onTap?.(hit(e.clientX,e.clientY))});
  c.addEventListener('wheel',e=>{if(!live())return;e.preventDefault();cam.r*=Math.exp(e.deltaY*.0012);lim();cam.user=1;onCam?.();X.wake()},{passive:false});c.addEventListener('contextmenu',e=>e.preventDefault())}
const ray=new X.T.Raycaster(),flat=new X.T.Plane(new X.T.Vector3(0,1,0),0),v2=new X.T.Vector2(),v3=new X.T.Vector3();
function hit(x,y){const r=G.canvas.getBoundingClientRect();X.placeCam();v2.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);ray.setFromCamera(v2,G.cam);if(!ray.ray.intersectPlane(flat,v3))return-1;const{x:a,z:b}=v3,H=BD.H,I=H-BD.DD;if(Math.max(Math.abs(a),Math.abs(b))>H||Math.max(Math.abs(a),Math.abs(b))<I)return-1;for(let i=0;i<T.spaces.length;i++){const p=BD.at(i),hz=p.side%2===0,w=(p.corner?BD.C:hz?BD.DD:BD.W)/2,d=(p.corner?BD.C:hz?BD.W:BD.DD)/2;if(Math.abs(a-p.x)<=w&&Math.abs(b-p.z)<=d)return i}return-1}
export const screenOf=i=>{X.placeCam();const p=BD.at(i),r=G.canvas.getBoundingClientRect();v3.set(p.x,0,p.z).project(G.cam);return[r.left+(v3.x+1)/2*r.width,r.top+(1-v3.y)/2*r.height]}; // for the automatic tests

// the players' names beside their pieces, while these arrive at Start: page text over the picture
let nm=null;const nv=new X.T.Vector3();function names(L){nm?.box.remove();if(nm)G.upd.delete(nm.f);nm=null;if(!L)return;const box=document.createElement('div');box.id='tags';const E=L.map(t=>{const e=document.createElement('b');e.textContent=t.name;e.style.setProperty('--k',t.col);box.append(e);return e});canvas.parentNode.append(box);
  const f=()=>{X.placeCam();L.forEach((t,i)=>{const p=t.at();nv.set(p.x,p.y,p.z).project(G.cam);E[i].style.transform=`translate(${(nv.x+1)/2*G.w}px,${(1-nv.y)/2*G.h}px) translate(-50%,-50%)`});return false};nm={box,f};f();G.upd.add(f)}
// ---------- the board, as the table uses it ----------
const HAPPY=['lucky','jackpot','birthday','insurance','start','back'];
export class Board3D{
  constructor(theme,tap,moved){this.three=true;this.T=theme;this.V=null;player.now?.skip();clearFx();useBoard(theme);W.tidy();onTap=i=>{if(player.now)return tap(-2);if(i>=0)tap(i)};onCam=moved;W.setPlayers([]);cam.user=0;at=S.fit}
  leave(){onTap=null;onCam=null;player.now?.skip();clearFx();W.tidy();this.V=null}
  setPlayers(L){this.P=L;this.N=L.map(p=>p.piece);W.setPlayers(this.N)}
  insets(t){G.inset.t=t;G.inset.r=G.inset.b=0;if(!cam.user&&!player.now&&at)Object.assign(cam,at());X.wake()}
  // the whole board from the game, at once
  all(V){this.V=V;W.sync(V,this.N)}
  mark(i){W.mark(i)}
  view(f){const a=cam.flat,b=f?1:0;let k=0;const at0={...cam};this.vt&&G.upd.delete(this.vt);const w=at===S.fit&&!cam.user&&!player.now;this.vt=dt=>{k=Math.min(1,k+dt/.65);cam.flat=lerp(a,b,E.io3(k));if(w){const c=cam.flat;cam.flat=b;const q=S.fit();cam.flat=c;for(const n in q)cam[n]=lerp(at0[n],q[n],E.io3(k))}if(k>=1){G.upd.delete(this.vt);this.vt=null}return true};G.upd.add(this.vt);snd.fx('whoosh',{v:.3});X.wake()}
  follow(on){cam.lock=!on;if(on)cam.user=0}
  get whole(){return at===S.fit&&!cam.user}
  home(){const l=cam.lock;cam.lock=false;at=S.fit;const p=this.run(S.whole());cam.lock=l;return p}
  look(i){at=null;return this.run(S.look(i))}
  skip(){player.now?.skip();snd.hush();clearFx()}
  // plays one scene, with a limit in case the page can't draw
  async run(s,skip){W.endTween();const lim=setTimeout(()=>{if(player.now===s)s.skip()},s.len*4000/player.speed()+6000);const w=play(s);if(skip)s.skip();await w;clearTimeout(lim);if(s.skipped)clearFx()}
  pc(i){return W.pieceOf(i)}
  // e: what happened, V: the board before it; put(): the board after it. nx: the next event
  async show(e,V,put,nx,o={}){const T_=this.T,p=e.who>=0?this.pc(e.who):null,N=this.N;let s=null,slow=false,keep=false;
    const C=k=>card(T_,k);
    switch(e.e){
      case'turn':at=null;if(o.human)at=S.fit;s=o.human?S.whole(.55):S.pause(.15);break;
      case'dice':at=null;s=S.throwDice(e.d);break;
      case'stop':at=null;s=S.throwDice(e.d,{stop:1});break;
      case'move':{at=null;const n=e.path.length*(e.path.length&&e.path[0]===(e.from+BD.N-1)%BD.N?-1:1),to=e.path.at(-1),m=W.mates(V,to,0,e.who),q=slot(to,m.length,m.indexOf(e.who));p.i=e.from;W.mark(-1);
        // the others make room first
        const V2={...V,pos:V.pos.slice()};V2.pos[e.who]=to;m.forEach((j,k)=>{if(j===e.who)return;const c=this.pc(j),z=slot(to,m.length,k);const x0=c.x,z0=c.z,k0=c.k,b=BD.at(to),L=to===BD.JAIL?BD.VIS:0,gx=b.lx-L+z.x,gz=b.lz-L+z.z;(this.room??=[]).push([c,x0,z0,k0,gx,gz,z.k])});
        s=S.go(p,n,q);const R=this.room||[];this.room=null;if(R.length)s.at(.1,.4,k=>{for(const[c,a,b,d,x,z,h]of R){c.x=lerp(a,x,k);c.z=lerp(b,z,k);c.k=lerp(d,h,k);c.put()}},E.io);slow=true;break}
      case'cash':s=this.cash(e,V,nx);break;
      case'own':{const L=['buy','auction','quick'].includes(e.why);s=L?S.buy(e.pos,this.pc(e.o),N[e.o]):e.why==='grab'?S.grab(e.pos,N[e.o],V.pos.map((q,j)=>q===e.pos&&V.alive[j]&&!V.jail[j]?this.pc(j):null).filter(Boolean),this.pc(e.o),T_.spaces[e.pos].name):S.newOwner(e.pos,e.o>=0?N[e.o]:null,{look:e.why==='trade'||e.why==='back'});if(e.why==='quick')s=S.pause(.1);at=null;break}
      case'city':at=null;s=S.city(cityPlots(T_,e.c),T_.cities[e.c].hex);break;
      case'house':at=null;s=e.why==='sold'?S.unbuild(e.pos):S.build(e.pos,e.h,{drop:e.why==='moved'||e.why==='back'});break;
      case'mortgage':{const c=W.cover(e.pos,true);s=S.mortgage(e.pos,e.m,c);break}
      case'secret':at=null;s=S.draw(o.open?C(e.k):null,{hold:o.ask?1.25:1.6});keep=true;break;
      case'card':at=null;s=S.draw(C(e.k),{hold:o.ask?1.25:o.tv?4.2:2.6});keep=true;break;
      case'crime':at=null;snd.play('heist');s=S.draw(C(e.k),{used:1,hold:o.tv?3:2.2});keep=true;break;
      case'blocked':s=S.protect(p,C('dog'));break;case'insured':s=S.protect(p,C('insurance'));break;case'solved':s=S.protect(p,C('detective'));break;
      case'success':at=null;s=e.k==='hack'?S.hack():S.pause(.1);if(e.k==='hack')at=S.fit;break;
      case'stolen':at=null;s=S.heist(e.wait?undefined:e.pos,p,this.pc(e.by));break;case'burnt':at=null;s=S.arson(e.wait?undefined:e.pos,p);break;
      case'scam':at=null;s=S.plant(p);break;case'scamhit':at=null;s=S.scam(p,e.n);break;
      case'took':at=null;s=S.cardThief(p,V.n[e.who]);break;case'cardback':s=S.giveBack(this.pc(e.by),p);break;
      case'jail':{at=null;const m=W.mates(V,BD.JAIL,1,e.who);s=S.arrest(p,W.cell(p,m.length,m.indexOf(e.who)),{hands:e.why==='caught'||e.why==='detective',bag:e.why==='frame'});break}
      case'free':{at=null;const i=e.pos??BD.JAIL,m=W.mates(V,i,0,e.who),q=slot(i,m.length,m.indexOf(e.who)),b=BD.at(i),L=i===BD.JAIL?BD.VIS:0;s=S.release(p,{x:b.lx-L+q.x,z:b.lz-L+q.z,k:q.k});slow=true;break}
      case'stay':at=null;s=S.stay(p);break;
      case'auction':at=null;s=S.look(e.pos);s.hold(.8);s.snd(.1,()=>snd.fx('chime',{v:.35}));break;
      case'bid':s=S.pause(.25);s.snd(0,()=>snd.fx('coin',{v:.4,rate:.9+Math.min(.5,e.n/1500)}));break;case'pass':s=S.pause(.25);break;
      case'lastround':s=S.pause(1.2);s.snd(0,()=>snd.fx('chime',{v:.6}));break;
      case'broke':case'quit':at=null;s=e.how==='cpu'?S.pause(.9):S.broke(p);break;
      case'over':at=null;s=S.win(e.win.map(i=>this.pc(i)),(o.rest||[]).map(i=>this.pc(i)));break;
      default:s=S.pause(o.hold??.5)}
    player.pace=o.brisk&&['dice','cash','own','house','card','secret','turn','auction','city','mortgage','free','stay'].includes(e.e)&&!['pickpocket','hack','grab'].includes(e.why)?1.45:1;if(s)await this.run(s,o.skip);player.pace=1;if(this.V===null)return;put();if(!keep)W.tidy();W.sync(this.V,N,slow)}
  cash(e,V,nx){const f=e.from>=0?this.pc(e.from):null,t=e.to>=0?this.pc(e.to):null,w=e.why;
    if(w==='buy'||w==='won')return S.pause(.02);if(w==='pickpocket')return at=null,S.pickpocket(f);if(w==='hack')return S.drain(f,t);
    if(w==='build'||w==='lift'||w==='mortgage'||w==='sold')return S.pause(.05);
    if(f&&t)return at=null,S.transfer(f,t,e.n,{end:nx?.e==='cash'?0:.35});
    if(t)return S.fromBank(t,e.n,{look:HAPPY.includes(w)&&w!=='start'||e.two,big:e.two});return S.toBank(f,e.n)}
  // before the first turn: over the board, and the pieces arrive at the start
  get hasFly(){return !!S.fly}
  async fly(){at=null;const lock=cam.lock,f=cam.flat,i0={...G.inset};cam.lock=false;Object.assign(G.inset,{t:0,r:0,b:0});X.resize();try{W.setPlayers(this.N);await this.run(S.fly(this.N.map((n,i)=>({n,p:this.pc(i),name:this.P[i].name})),{tags:L=>names(L&&L.map((t,i)=>({...t,col:COL[this.N[this.P.findIndex(p=>p.name===t.name)]]})))}))}finally{names(null);cam.flat=f;cam.lock=lock;Object.assign(G.inset,i0)}W.tidy();if(this.V)W.sync(this.V,this.N);cam.user=0;at=S.fit;Object.assign(cam,S.fit());X.wake()}
  // the card a person is looking at
  flip(c){return this.run(S.flipCard(c))}
  putAway(i){return this.run(S.putAway(i>=0?this.pc(i):null)).then(()=>W.tidy())}
  settleMusic(){if(snd.want==='heist')snd.play('table')}
}
export const inside=()=>({...W.count(),P:Object.fromEntries(Object.entries(P).filter(([,p])=>p.lean.visible).map(([n,p])=>[n,[p.x,p.y,p.z,p.k,p.a,p.i].map(v=>+v.toFixed(2))])),face:W.X.cards.map(c=>c.front.material.map===c.back?0:1),frames:G.frames,mem:{...G.R.info.memory}});
