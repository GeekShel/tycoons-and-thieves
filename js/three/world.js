// What stands on the board: houses, hotels, owners' badges, mortgage covers, pieces, dice, cards, and the things the scenes use.
// sync() sets all of it from the game, so a scene can only ever show a result, never change one.
import {stdM,phyM,T,G,cam,model,mat,wake} from './gfx.js';
import {at,B,W,DD,C,CK,SIDE,JAIL,N,roundBox,PL} from './board.js';
import {icon,F1,F2,face as cardFace,cardBack} from '../pics.js';
import {lerp,E} from './time.js';
import * as F from './fx.js';
import {P,COL,Piece,slot,lane} from './pieces.js';
const S={add:(...o)=>G.root.add(...o),remove:(...o)=>{for(const x of o)x.removeFromParent()}},PI=Math.PI;export let O=null; // O: the table of the theme in use, as its board.js built it
// ---------- houses: one drawing call per material for all of them ----------
const pool=[];let hp=null;const M=new T.Matrix4();
function initHouses(){const src=O.house?O.house():model('house');src.updateMatrixWorld(true);hp=[];src.traverse(n=>{if(n.isMesh){const i=new T.InstancedMesh(n.geometry,n.material,96);i.userData.src=n.matrixWorld.clone();i.castShadow=i.receiveShadow=true;i.frustumCulled=false;i.count=0;S.add(i);hp.push(i)}});sizes()}
G.upd.add(()=>{if(hp?.dirty)place();return false});
// four houses fit beside each other on every board
export let HK=1;function sizes(){HK=O.fits?1:W/1.06;for(const i of hp)i.userData.base=new T.Matrix4().makeScale(HK,HK,HK).multiply(i.userData.src);BR=.34*W/1.06}
function place(){hp.dirty=false;let n=0;for(const h of pool){if(!h.on)continue;h.updateMatrix();for(const i of hp)i.setMatrixAt(n,M.multiplyMatrices(h.matrix,i.userData.base));n++}for(const i of hp){i.count=n;i.instanceMatrix.needsUpdate=true}}
export const newHouse=()=>{let h=pool.find(x=>!x.on);if(!h){h=new T.Object3D();pool.push(h)}h.on=true;h.scale.setScalar(1);h.rotation.set(0,0,0);hp.dirty=true;return h};
export const moved=()=>{hp.dirty=true;wake()};
// s: how large a house is when there are n of them (the first theme's are always the same)
export const spot=(i,k,n)=>{const p=at(i),[w,s]=O.fits?.[n]||[.262*HK,1],o=(k-(n-1)/2)*w,hz=p.side%2===0;return{s,x:p.bx+(hz?0:o),z:p.bz+(hz?o:0),r:p.side===0?-PI/2:p.side===2?PI/2:0}};
export const HS={},HOT={},PIN={},HN={};
export function houses(i,n){(HS[i]||[]).forEach(h=>h.on=false);HS[i]=[];HN[i]=n;if(HOT[i]){S.remove(HOT[i]);delete HOT[i]}if(n===5){const h=HOT[i]=O.hotel?O.hotel():model('hotel'),p=spot(i,0,1);h.position.set(p.x,0,p.z);h.rotation.y=p.r;S.add(h)}else for(let k=0;k<n;k++){const h=newHouse(),p=spot(i,k,n);h.position.set(p.x,0,p.z);h.rotation.y=p.r;h.scale.setScalar(p.s);HS[i].push(h)}moved()}
// ---------- owner's mark: a badge with the logo of the owner's piece in the player's colour, on the leather beside the land ----------
// Beside it and not on it, so it never covers a name, a price, houses, a piece or the mortgage sheet, and always has the same light ground
export let BR=.34;let badG=null;const badM={};
export const pinAt=i=>{const p=at(i),k=p.i%(SIDE+1),o=DD/2+.07+BR,n=SIDE,s=k===1?.42:k===2?.15:k===n?-.42:k===n-1?-.15:0;return{x:p.x-p.ox*o+p.dx*s,z:p.z-p.oz*o+p.dz*s}}; // those near a corner move over, so two sides don't meet there
const badge=n=>badM[n]??=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),dot=(r,f)=>{g.fillStyle=f;g.beginPath();g.arc(128,128,r,0,7);g.fill()};dot(128,COL[n]);dot(106,'#fffaf0');icon(g,n,128,128,150,COL[n]);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return stdM({map:t,roughness:.45,envMapIntensity:.5})})();
export function owner(i,n){if(PIN[i]){S.remove(PIN[i]);delete PIN[i]}if(!n)return null;badG??=[new T.CylinderGeometry(BR+.022,BR+.03,.04,48),new T.CircleGeometry(BR,48).rotateX(-PI/2)];const g=new T.Group(),a=new T.Mesh(badG[0],mat('brass')),b=new T.Mesh(badG[1],badge(n));a.castShadow=a.receiveShadow=b.receiveShadow=true;a.position.y=.008;b.position.y=.0285;g.add(a,b);const p=pinAt(i);g.position.set(p.x,0,p.z);g.n=n;S.add(g);PIN[i]=g;wake();return g}
// ---------- a mortgaged space is covered with a stamped sheet of smoked glass ----------
const COV={};let covM=null,covG=null;
export function cover(i,on){if(COV[i]&&!on){S.remove(COV[i]);delete COV[i];wake()}if(!on||COV[i])return COV[i];
  if(!covM){const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');g.fillStyle='rgba(28,24,20,.52)';g.fillRect(0,0,512,512);g.save();g.beginPath();g.rect(0,176,512,160);g.clip();g.fillStyle='rgba(120,18,32,.92)';g.fillRect(0,176,512,160);g.restore();g.strokeStyle='rgba(255,214,140,.9)';g.lineWidth=7;g.strokeRect(-20,184,552,144);g.fillStyle='#ffe2ae';g.textAlign='center';g.textBaseline='middle';g.font=`700 ${O.shut?92:108}px ${F2}`;g.fillText(O.shut||'Mortgaged',256,262,470);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=6;covM=stdM({map:t,transparent:true,roughness:.25,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});covG=new T.PlaneGeometry(1,1).rotateX(-PI/2)}
  const p=at(i),hz=p.side%2===0,m=COV[i]=new T.Mesh(covG,covM);m.scale.set((hz?DD:W)-.05,1,(hz?W:DD)-.05);m.position.set(p.x,.004,p.z);m.renderOrder=1;m.receiveShadow=true;S.add(m);wake();return m}
export const covers=COV;
// ---------- a gold edge around the space that matters now ----------
let ed=null;export function mark(i){if(!ed){const g=new T.Group();const m=mat('gold');for(let k=0;k<4;k++){const b=new T.Mesh(new T.BoxGeometry(1,.02,.034),m);g.add(b)}S.add(g);ed=g}ed.visible=i>=0;ed.i=i;if(i>=0){const p=at(i),hz=p.side%2===0,w=(p.corner?C:hz?DD:W)-.03,d=(p.corner?C:hz?W:DD)-.03,[a,b,c,e]=ed.children;a.scale.set(w,1,1);b.scale.set(w,1,1);a.position.set(0,.008,-d/2+.017);b.position.set(0,.008,d/2-.017);c.rotation.y=e.rotation.y=PI/2;c.scale.set(d,1,1);e.scale.set(d,1,1);c.position.set(-w/2+.017,.008,0);e.position.set(w/2-.017,.008,0);ed.position.set(p.x,0,p.z)}wake()}
// ---------- things used in the scenes ----------
export let X={};const out=new Set();
export function prop(n,o={}){const k=n+(o.uniq||'');let m=X[k];if(!m){m=X[k]=model(n,o);S.add(m)}m.visible=true;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.setScalar(1);out.add(m);return m}
export let dice,A; // A: the invisible thief's mask, whichever piece plays the crime
const tx={},faceTex=(c)=>tx[c.name+c.text]??=(()=>{const t=new T.CanvasTexture(cardFace(c,640));t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t})();
// a card shows its back until setFace gives it a face; nothing of a hidden card is ever put into the picture
export const setFace=(g,c)=>{g.front.material.map=c?faceTex(c):g.back;g.front.material.needsUpdate=true};
export function initWorld(o,names){O=o;initHouses();initPiecesProps();dice.forEach((d,i)=>setDie(d,[5,3][i],...PL.REST[i],.4+i));A=null;if(!O.own){A=new Piece('mask');A.show(false)}}
// the things of one table are put aside, and those of the other taken out (or made, the first time)
const kept={};export function swap(k,o){if(G.stash)kept[G.stash]={hp,X,dice,A,O,badG,BR,HK,covM,covG,ed,pool:pool.splice(0)};G.stash=k;const q=kept[k];if(q){({hp,X,dice,A,O,badG,BR,HK,covM,covG,ed}=q);pool.push(...q.pool)}else{X={};hp=dice=A=badG=covM=covG=ed=null;initWorld(o)}}
function initPiecesProps(){dice=[0,1].map(()=>{const d=model('dice');d.scale.setScalar(.86);S.add(d);return d});if(!O.own){const g=new T.Group(),w=new T.Mesh(new T.CylinderGeometry(.006,.006,.20,8),mat('wood')),h=new T.Mesh(new T.SphereGeometry(.011,10,8),mat('crimson'));w.rotation.z=PI/2;h.position.x=-.10;g.add(w,h);g.visible=false;S.add(g);X.match=g;
  X.podium=new T.Group();for(const[r,y,m]of[[1.0,.05,'gold'],[.88,.13,'marble'],[.80,.20,'marbleblack']]){const c=new T.Mesh(new T.CylinderGeometry(r,r+.03,.085,56),mat(m));c.position.y=y;c.castShadow=c.receiveShadow=true;X.podium.add(c)}X.podium.visible=false;S.add(X.podium)}
  const cg=roundBox(.46,.012,.655,.005,2);cg.rotateX(PI/2);const bt=new T.CanvasTexture(cardBack(512,B.deck,O.own?G.kit:''));bt.colorSpace=T.SRGBColorSpace;bt.anisotropy=8;const bm=stdM({map:bt,roughness:.55});
  X.cards=[0,1,2].map(()=>{const g=new T.Group(),f=new T.Mesh(new T.PlaneGeometry(.445,.64),bm),b=new T.Mesh(cg,stdM({color:'#efe6d2',roughness:.7})),k=new T.Mesh(f.geometry,stdM({roughness:.55,map:bt,emissive:'#fff',emissiveIntensity:0}));f.position.z=.0135;k.position.z=-.0009;k.rotation.y=PI;b.castShadow=true;g.add(f,b,k);g.front=k;g.back=bt;g.visible=false;S.add(g);return g});
  const c=document.createElement('canvas');c.width=512;c.height=320;const l=model('laptop',{uniq:'t'});l.visible=false;S.add(l);X.laptop=l;const sc=l.part('screen');sc.material=stdM({color:'#000',roughness:.3,emissive:'#fff',emissiveIntensity:1.35,emissiveMap:null});const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.flipY=false;sc.material.emissiveMap=t;X.term={c,g:c.getContext('2d'),t}}
export function term(k,ok){const{c,g,t}=X.term;g.fillStyle=ok?'#0b3b24':'#03140c';g.fillRect(0,0,512,320);g.font='600 21px monospace';g.fillStyle='#4dffa0';if(ok){icon(g,O.own?'swirl':'coin',256,118,150,'#7dffb6');g.font=`600 58px ${F2}`;g.textAlign='center';g.fillText('Vault open',256,262);g.textAlign='left'}else{const L=['open city.bank','find vault','door 1 ... open','door 2 ... open','door 3 ... open','copy keys','read accounts',O.own?'move money':'move loot'],n=k*L.length;for(let i=0;i<n&&i<L.length;i++)g.fillText('> '+L[i].slice(0,Math.max(0,(n-i)*22|0)),24,40+i*29);g.strokeStyle='#4dffa0';g.lineWidth=3;g.strokeRect(24,280,464,20);g.fillRect(24,280,464*k,20)}t.needsUpdate=true}
// ---------- dice at rest ----------
const DF={1:[0,1,0],6:[0,-1,0],2:[0,0,1],5:[0,0,-1],3:[1,0,0],4:[-1,0,0]},Y=new T.Vector3(0,1,0);export const DS=.155;
export const dieFace=(v,yaw)=>new T.Quaternion().setFromAxisAngle(Y,yaw).multiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(...DF[v]),Y));
export function setDie(d,v,x,z,yaw){d.quaternion.copy(dieFace(v,yaw));d.position.set(x,DS-.012,z);d.v=v}
// ---------- the pieces, each on its own part of the space ----------
let L=[],tw=null; // L: the player's pieces, in player order
export const pieceOf=i=>L[i];
export function setPlayers(names){for(const n in P)P[n].show(false);L=names.map(n=>P[n]);L.forEach(p=>p.rest(0))}
// one bed for each prisoner
const CELL=[[0,0,.86],[-.17,-.12,.5],[.17,-.12,.5],[-.17,.14,.5],[.17,.14,.5],[0,0,.5]];
export const cell=(p,n,j)=>{if(O.seat)return O.seat(p,n,j);const[a,b,k]=CELL[n>1?j+1:0],c=O.cell;return{x:c.x+(.03+a)*CK,z:c.z+(.02+b)*CK,y:p.n==='mask'?(n>1?.36:.46):c.y,k:n>1?k:p.n==='yacht'?.74:.86,yaw:p.front?0:.35}};
export function mates(V,i,jail,who){const o=[];V.pos.forEach((q,j)=>{if(V.alive[j]&&q===i&&!!V.jail[j]===!!jail)o.push(j)});if(who!==undefined&&!o.includes(who))o.push(who);return o.sort((a,b)=>a-b)}
const goal=(V,i)=>{const p=L[i],m=mates(V,V.pos[i],V.jail[i],i),j=m.indexOf(i);if(V.jail[i])return{...cell(p,m.length,j),i:JAIL,cell:1};const q=slot(V.pos[i],m.length,j),a=lane(V.pos[i]);return{x:a.lx+q.x,z:a.lz+q.z,k:q.k,q,i:V.pos[i]}};
const sit=(p,g)=>{p.rest(g.i,g.q||{x:0,z:0,k:g.k});if(g.cell){p.x=g.x;p.z=g.z;p.y=g.y;p.yaw=g.yaw;p.put()}};
export function endTween(){if(!tw)return;const t=tw;tw=null;G.upd.delete(t.f);for(const[p,g]of t.L)sit(p,g)}
export function arrange(V,slow){endTween();const mv=[];L.forEach((p,i)=>{p.show(!!V.alive[i]);if(!V.alive[i])return;const g=goal(V,i),far=Math.hypot(p.x-g.x,p.z-g.z);if(slow&&(far>.02||Math.abs(p.k-g.k)>.02)&&far<1.8&&!g.cell)mv.push([p,g,{x:p.x,z:p.z,k:p.k}]);else sit(p,g)});
  if(!mv.length)return;const t=tw={L:mv};let k=0;t.f=dt=>{k=Math.min(1,k+dt*4*(G.speed?.()||1));const e=E.io(k);for(const[p,g,a]of mv){p.x=lerp(a.x,g.x,e);p.z=lerp(a.z,g.z,e);p.k=lerp(a.k,g.k,e);p.put()}if(k>=1)endTween();return true};G.upd.add(t.f);wake()}
// the game changes to a board with other spaces: everything that stands on one goes first
export function clearSpaces(){for(let i=0;i<N;i++){houses(i,0);owner(i,null);cover(i,false)}mark(-1)}
export function newSpaces(){sizes();badG?.forEach(g=>g.dispose());badG=null;hp.dirty=true}
// everything a scene brought is put away again
export function tidy(keep){for(const m of out)m.visible=false;out.clear();if(!keep)X.cards.forEach(c=>{c.visible=false;setFace(c,null)});if(X.match)X.match.visible=X.podium.visible=false;X.laptop.visible=false;A?.show(false);O.tidy?.();F.gl.hide();F.gr.hide();for(const f of G.flash)f.intensity=0;if(O.door)O.door.position.x=O.doorX;O.pull(-1);O.tiles.forEach((t,i)=>{if(!t)return;const p=at(i);t.position.set(p.x,-.05,p.z);t.quaternion.identity()});dice.forEach(d=>d.visible=true);wake()}
// the board as the game says it is. V: {pos,jail,alive,land}, names: piece of each player
export function sync(V,names,slow){for(const h of pool)if(h.on&&h.tmp){h.on=false;h.tmp=0;hp.dirty=true}
  V.land.forEach((l,i)=>{if(!l)return;const n=l.o>=0?names[l.o]:null;if((HN[i]||0)!==l.h||(HS[i]||[]).some(h=>h.off)){houses(i,l.h)}else for(let k=0;k<(HS[i]||[]).length;k++){const h=HS[i][k],p=spot(i,k,l.h);h.on=true;h.position.set(p.x,0,p.z);h.rotation.set(0,p.r,0);h.scale.setScalar(p.s);hp.dirty=true}
    if(HOT[i]){HOT[i].visible=true;HOT[i].position.y=0;HOT[i].scale.setScalar(HOT[i].base||1)}
    if((PIN[i]?.n||null)!==n)owner(i,n);else if(PIN[i]){const p=pinAt(i);PIN[i].position.set(p.x,0,p.z);PIN[i].rotation.set(0,0,0);PIN[i].scale.setScalar(1)}cover(i,!!l.m);if(COV[i]){COV[i].visible=true;COV[i].position.y=.004}});arrange(V,slow);wake()}
export const money=n=>(O?.own?'RM':'')+n;
export const count=()=>({houses:pool.filter(h=>h.on).length,kit:G.kit,hotels:Object.keys(HOT).length,pins:Object.keys(PIN).length,covers:Object.keys(COV).length}); // for the tests
