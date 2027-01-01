// The board: where each space is, the stone tiles with their lettering, the leather middle, the frame and the table.
import {lite,stdM,phyM,T,G,Q,mat,model} from './gfx.js';import {icon,halves,crackLine,cardBack,F1,F2} from '../pics.js';
export const H=5.96,BAND=.40; // half the board, always the same, so the cameras fit every board; the coloured band
// spaces between two corners, corner, space width, space depth, all spaces, the jail, corner size against the first board's, how far visitors stand from the jail's middle
export let SIDE,C,W,DD,N,JAIL,CK,VIS;let m;
export let B=null;export const setBoard=b=>{B=b;DECK=b.deck;N=b.spaces.length;SIDE=N/4-1;C=DD=SIDE>8?1.6:1.72;W=2*(H-C)/SIDE;m=H-DD/2;CK=C/1.72;VIS=.5*CK;JAIL=b.spaces.findIndex(s=>s.type==='jail')};
// middle of a space, the way a piece travels there, and the lane where pieces stand
export function at(i){i=((i%N)+N)%N;const s=i/(SIDE+1)|0,k=i%(SIDE+1),a=k?-H+C+W*(k-.5):-m;let x,z,dx,dz; // a: distance along the side
  const along=k?H-C-W*(k-.5):m;
  if(s===0){x=-m;z=along;dx=0;dz=-1}else if(s===1){x=-along;z=-m;dx=1;dz=0}else if(s===2){x=m;z=-along;dx=0;dz=1}else{x=along;z=m;dx=-1;dz=0}
  const ox=s===0?-1:s===2?1:0,oz=s===1?-1:s===3?1:0,o=k?.19:0;return{x,z,dx,dz,ox,oz,lx:x+ox*o,lz:z+oz*o,side:s,corner:!k,yaw:Math.atan2(-dz,dx),bx:x-ox*(DD/2-BAND/2),bz:z-oz*(DD/2-BAND/2),i}}
// where things are on the middle of the board; each theme has its own places. UP: where a drawn card is held, LAP: where the laptop opens, WIN: where the winner stands
export const PL={};export const CITY_PL={BANK:{x:0,y:.5,z:-1.9},DECK:{x:-2.75,z:1.82},USED:{x:2.75,z:1.82},UP:{a:-2.35,b:2.35,y:1.05,z:2.35},DICE:{x:0,z:2.42},REST:[[-.28,2.35],[.34,2.57]],WIN:2.35};Object.assign(PL,CITY_PL);
// ---------- lettering ----------
let DECK='';
export const isCard=s=>s.type==='card';
function canvasPair(px,sq){const a=document.createElement('canvas'),b=document.createElement('canvas');a.width=a.height=px;b.width=b.height=px/2;return[a.getContext('2d'),b.getContext('2d')]}
const wrap2=t=>{const w=t.split(' ');return w.length<3?w:[w[0],w.slice(1).join(' ')]};
const wrap=(g,t,w)=>{const o=[];let l='';for(const x of t.split(' ')){const n=l?l+' '+x:x;if(l&&g.measureText(n).width>w){o.push(l);l=x}else l=n}o.push(l);return o};
function paintTiles(){const px=Q[G.q].board;let u=px/(2*H);const[g,o]=canvasPair(px),X=x=>(x+H)*u;g.fillStyle='#8a6a34';g.fillRect(0,0,px,px);
  // o: green = roughness, blue = metal. Starts as polished stone.
  o.scale(.5,.5);o.fillStyle='rgb(255,100,0)';o.fillRect(0,0,px,px);const both=(col,met,fn)=>{g.fillStyle=g.strokeStyle=col;fn(g);if(met!==null){o.fillStyle=o.strokeStyle=met;fn(o)}};
  const GOLD='#d9a441',MET='rgb(255,80,190)',MATTE='rgb(255,140,0)';const mb=G.tex.marble.image,bk=G.tex.marbleblack.image;let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const slab=(img,x,y,w,h,tint)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();const s=u*3.1;g.translate(x+w/2,y+h/2);g.rotate((rnd()*4|0)*Math.PI/2);g.drawImage(img,-s/2+(rnd()-.5)*s*.4,-s/2+(rnd()-.5)*s*.4,s,s);if(tint){g.globalCompositeOperation='multiply';g.fillStyle=tint;g.fillRect(-s,-s,2*s,2*s);}g.restore()};
  const txt=(t,x,y,sz,font,col,met,al='center')=>both(col,met,k=>{k.font=`${sz}px ${font}`;k.textAlign=al;k.textBaseline='middle';k.fillText(t,x,y)});
  const fw=SIDE>8?.9:1;
  // the size of a name: as large as the longest word allows
  const big=(t,w,one)=>{let z=u*(SIDE>8?.222:.205);g.font=`600 ${z}px ${F2}`;const l=Math.max(...(one?[t]:t.split(' ')).map(x=>g.measureText(x).width));if(l>w){z*=w/l;g.font=`600 ${z}px ${F2}`}return z};
  B.spaces.forEach((s,I)=>{const p=at(I),hor=p.side%2===0,w=(p.corner?C:hor?DD:W)*u,h=(p.corner?C:hor?W:DD)*u,x=X(p.x)-w/2,y=X(p.z)-h/2,b=BAND*u,kd=isCard(s);
    if(p.corner){const u0=u;u*=CK;corner(s.type,x,y,w,h);u=u0;return}
    // the part beside the band, where the name goes
    const r=hor?{x:x+(p.side===0?0:b),y,w:w-b,h}:{x,y:y+(p.side===3?b:0),w,h:h-b},bx=hor?(p.side===0?x+w-b:x):x,by=hor?y:p.side===3?y:y+h-b,bw=hor?b:w,bh=hor?h:b,cx=r.x+r.w/2,cy=r.y+r.h/2;
    if(kd){slab(bk,x,y,w,h);const pp=halves(g,x,y,w,h,.88);both('#f0c062',MET,k=>crackLine(k,pp,u*.016));both(GOLD,MET,k=>{k.lineWidth=u*.014;k.strokeRect(x+u*.075,y+u*.075,w-u*.15,h-u*.15)});
      const cX=x+w/2,cY=y+h/2,iz=u*(hor?.52:.62),oy=hor?-.15*u:-.24*u;icon(g,'crown',cX,cY+oy,iz,'#ffd27a');icon(o,'crown',cX,cY+oy,iz,MET);if(hor)txt(DECK,cX,cY+.30*u,u*.215*fw,F1,'#ffe0a0',MET);else{const L=wrap2(DECK);L.forEach((t,i)=>txt(t,cX,cY+(.30+i*.24)*u,u*.235*fw,F1,'#ffe0a0',MET))}return}
    slab(mb,x,y,w,h);
    if(s.type==='plot'){const c=B.cities[s.city],col=c.hex;g.fillStyle=col;g.fillRect(bx,by,bw,bh);const gr=hor?g.createLinearGradient(bx,0,bx+bw,0):g.createLinearGradient(0,by,0,by+bh);gr.addColorStop(0,'rgba(255,255,255,.16)');gr.addColorStop(.5,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(0,0,0,.20)');g.fillStyle=gr;g.fillRect(bx,by,bw,bh);o.fillStyle='rgb(255,120,0)';o.fillRect(bx,by,bw,bh);
      both(GOLD,MET,k=>{const t=u*.022;hor?k.fillRect(p.side===0?bx-t/2:bx+bw-t/2,by,t,bh):k.fillRect(bx,p.side===3?by+bh-t/2:by-t/2,bw,t)});
      g.save();g.globalAlpha=.5;icon(g,c.name,cx,cy-(hor?.22:.34)*u,u*(hor?.42:.52),shade(col,.50));g.restore();
      const Z=big(s.name,r.w*.93),L=wrap(g,s.name,r.w*.93),yy=cy+(hor?.10*fw:.12)*u-(L.length-1)*Z*.5;L.forEach((t,i)=>txt(t,cx,yy+i*Z*.98,Z,F2w(600),'#231a14',MATTE));cost(s.price,cx,cy+(hor?.37*fw:.47)*u,u*.18)}
    else{const ty=s.type==='transport'?'#2a2f36':'#2b4b46';icon(g,s.name,x+w/2,y+h/2-(hor?.14:.24)*u,u*(hor?.56:.68),ty);icon(o,s.name,x+w/2,y+h/2-(hor?.14:.24)*u,u*(hor?.56:.68),MATTE);const Z=big(s.name,w*.93,hor),L=hor?[s.name]:wrap(g,s.name,w*.93);const y0=y+h/2+(SIDE>8?hor?.19:.22:hor?.24:.26)*u;L.forEach((t,i)=>txt(t,x+w/2,y0+i*Z*.98,Z,F2w(600),'#231a14',MATTE));cost(s.price,x+w/2,y+h/2+(hor?.42*fw:SIDE>8?.63:.66)*u,u*.17)}
  });
  function cost(v,x,y,z){g.font=`700 ${z}px ${F2}`;const w=g.measureText(v).width,s=z*.98,q=x-(w+s*1.15)/2;icon(g,'coin',q+s/2,y-z*.02,s,'#b9811f');icon(o,'coin',q+s/2,y-z*.02,s,MET);txt(v,q+s*1.15,y+z*.05,z,F2w(700),'#231a14',MATTE,'left')}
  function corner(k,x,y,w,h){const cx=x+w/2,cy=y+h/2;
    if(k==='start'){slab(mb,x,y,w,h);const gr=g.createRadialGradient(cx,cy,0,cx,cy,w*.7);gr.addColorStop(0,'rgba(20,110,84,.95)');gr.addColorStop(1,'rgba(8,58,46,.98)');g.fillStyle=gr;g.fillRect(x,y,w,h);for(let i=0;i<28;i++)both('rgba(217,164,65,.55)','rgb(255,90,190)',q=>{q.lineWidth=u*.008;const a=i*Math.PI/14;q.beginPath();q.moveTo(cx+Math.cos(a)*u*.52,cy+Math.sin(a)*u*.52);q.lineTo(cx+Math.cos(a)*u*.80,cy+Math.sin(a)*u*.80);q.stroke()});icon(g,'Start',cx,cy-u*.14,u*.74,GOLD);icon(o,'Start',cx,cy-u*.14,u*.74,MET);txt('Start',cx,cy+u*.44,u*.34,F1,GOLD,MET);frame(x,y,w,h)}
    else if(k==='jail'){slab(mb,x,y,w,h);g.fillStyle='rgba(120,124,130,.45)';g.fillRect(x+u*.58,y+u*.58,w-u*.58,h-u*.58);txt('Just visiting',x+u*1.12,y+u*.30,u*.25,F2w(600),'#231a14',MATTE);g.save();g.translate(x+u*.30,y+u*1.12);g.rotate(-Math.PI/2);o.save();o.translate(x+u*.30,y+u*1.12);o.rotate(-Math.PI/2);txt('Just visiting',0,0,u*.25,F2w(600),'#231a14',MATTE);g.restore();o.restore();frame(x,y,w,h)}
    else if(k==='safe'){slab(mb,x,y,w,h);g.fillStyle='rgba(43,75,70,.16)';g.fillRect(x,y,w,h);icon(g,'safehouse',cx,cy-u*.17,u*.86,'#24443f');icon(o,'safehouse',cx,cy-u*.17,u*.86,MATTE);txt('Safe House',cx,cy+u*.51,u*.29,F1,'#24443f',MATTE);frame(x,y,w,h)}
    else{slab(bk,x,y,w,h);g.fillStyle='rgba(16,34,92,.72)';g.fillRect(x,y,w/2,h);g.fillStyle='rgba(148,14,30,.78)';g.fillRect(x+w/2,y,w/2,h);icon(g,'siren',cx,cy-u*.16,u*.76,GOLD);icon(o,'siren',cx,cy-u*.16,u*.76,MET);txt('Busted!',cx,cy+u*.48,u*.36,F1,GOLD,MET);frame(x,y,w,h)}}
  function frame(x,y,w,h){both(GOLD,MET,k=>{k.lineWidth=u*.016;k.strokeRect(x+u*.085,y+u*.085,w-u*.17,h-u*.17)})}
  return[g.canvas,o.canvas]}
const F2w=w=>F2,shade=(h,k)=>{const c=new T.Color(h);c.multiplyScalar(k);return'#'+c.getHexString()};
const ct=(c,srgb,flip=true)=>{const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=Q[G.q].phys?12:6;t.flipY=flip;return t};
export function roundBox(w,h,d,r,seg=3){const s=new T.Shape(),a=w/2-r,b=d/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:h-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:seg,curveSegments:1});g.translate(0,0,r);g.rotateX(-Math.PI/2);return g}
function paintMiddle(){const px=Q[G.q].board/2,I=H-DD,u=px/(2*I),[g,o]=canvasPair(px),c=px/2;o.scale(.5,.5);const gr=g.createRadialGradient(c,c,0,c,c,px*.72);gr.addColorStop(0,'#17513f');gr.addColorStop(.6,'#0f3d30');gr.addColorStop(1,'#0a2a22');g.fillStyle=gr;g.fillRect(0,0,px,px);o.fillStyle='rgb(255,132,0)';o.fillRect(0,0,px,px);
  const GO='#f2c263',ME='rgb(255,92,165)',both=(a,f)=>{g.save();g.globalAlpha=a;g.fillStyle=g.strokeStyle=GO;f(g);g.restore();o.save();o.globalAlpha=Math.min(1,a*1.2);o.fillStyle=o.strokeStyle=ME;f(o);o.restore()};
  both(1,k=>{k.lineWidth=u*.03;k.strokeRect(u*.16,u*.16,px-u*.32,px-u*.32);k.lineWidth=u*.010;k.strokeRect(u*.24,u*.24,px-u*.48,px-u*.48)});
  // a skyline pressed in gold, all the way round the title
  let s=11;const rn=()=>(s=(s*16807)%2147483647)/2147483647;both(.62,k=>{k.lineWidth=u*.011;const y0=c-u*.36;k.beginPath();let x=c-u*2.75;k.moveTo(x,y0);while(x<c+u*2.72){const w=u*(.12+rn()*.16),d=Math.min(1,(x-(c-u*2.75))/(u*1.1),((c+u*2.75)-x)/(u*1.1)),h=u*(.16+rn()*.72)*(.25+.75*Math.max(0,d));if(rn()<.18){k.lineTo(x,y0-h);k.lineTo(x+w/2,y0-h-u*.17);k.lineTo(x+w,y0-h)}else if(rn()<.2){k.lineTo(x,y0-h);k.lineTo(x+w/2,y0-h);k.lineTo(x+w/2,y0-h-u*.16);k.lineTo(x+w/2,y0-h);k.lineTo(x+w,y0-h)}else{k.lineTo(x,y0-h);k.lineTo(x+w,y0-h)}for(let q=0;q<h/(u*.095)-1;q++)for(let e=0;e<2;e++)if(rn()<.55)k.rect(x+w*(.25+e*.36),y0-h+u*(.05+q*.095),u*.024,u*.036);k.moveTo(x+w,y0-h);k.lineTo(x+w,y0);x+=w}k.stroke()});
  both(1,k=>{k.textAlign='center';k.textBaseline='middle';k.font=`${u*.80}px ${F1}`;k.fillText(B.game,c,c+u*.10,u*5.5);k.font=`500 ${u*.27}px ${F2}`;k.fillText(B.tagline,c,c+u*.66)});
  both(.8,k=>{k.lineWidth=u*.014;k.beginPath();k.arc(c,c+u*2.45,u*1.05,0,7);k.stroke();k.lineWidth=u*.007;k.beginPath();k.arc(c,c+u*2.45,u*1.11,0,7);k.stroke()});
  for(const[x,n]of[[-2.75,DECK],[2.75,'Used cards']])both(.95,k=>{k.lineWidth=u*.012;const w=u*1.16,h=u*1.64,X=c+x*u-w/2,Y=c+u*1.0;k.strokeRect(X,Y,w,h);k.font=`${u*.26}px ${F1}`;k.textAlign='center';k.textBaseline='middle';k.fillText(n,c+x*u,Y+h+u*.20)});
  return[g.canvas,o.canvas]}
const barIn=S=>(w,h,d,x,y,z,m,r=.008)=>{const e=new T.Mesh(roundBox(w,h,d,r),m);e.position.set(x,y,z);e.castShadow=e.receiveShadow=true;S.add(e);return e};
export const out={};let own=null;
// the parts that every board shares
export function buildBoard(){const S=G.root;
  // table
  const tb=G.tex.walnut.clone();tb.repeat.set(4,4);tb.needsUpdate=true;const tn=G.tex.walnut_n.clone();tn.repeat.set(4,4);tn.needsUpdate=true;
  const tm=stdM({map:tb,normalMap:tn,normalScale:new T.Vector2(.35,.35),roughness:.42,color:'#b8a594'});tm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <opaque_fragment>','{float d=length(vWp.xz-vec2(-1.,.5));outgoingLight*=mix(.12,1.,smoothstep(24.,7.,d));float e=max(abs(vWp.x),abs(vWp.z))-6.30;outgoingLight*=mix(.42,1.,smoothstep(-.05,.75,e));}\n#include <opaque_fragment>')};
  const tg=new T.PlaneGeometry(56,56);tg.rotateX(-Math.PI/2);const tu=tg.attributes.uv;for(let i=0;i<tu.count;i++)tu.setXY(i,tu.getX(i)*2.6,tu.getY(i)*2.6);const table=new T.Mesh(tg,tm);table.position.y=-.36;table.receiveShadow=true;S.add(table);
  // frame of dark lacquered wood with a brass line
  const fr=.36,fm=phyM({map:G.tex.walnut,color:'#8b5e42',roughness:.46,clearcoat:.25,clearcoatRoughness:.3,normalMap:G.tex.walnut_n,normalScale:new T.Vector2(.2,.2)});
  for(let k=0;k<4;k++){const L=2*H+fr*2,sh=new T.Shape();sh.moveTo(-L/2,0);sh.lineTo(L/2,0);sh.lineTo(L/2-fr,-fr);sh.lineTo(-L/2+fr,-fr);const g=new T.ExtrudeGeometry(sh,{depth:.36,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:4});g.rotateX(-Math.PI/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.22+k*.3,uv.getY(i)*.55+k*.17);g.translate(0,-.345,-H-fr);const me=new T.Mesh(g,fm);me.rotation.y=k*Math.PI/2;me.castShadow=me.receiveShadow=true;S.add(me)}
  const br=mat('brass'),bar=barIn(S);for(const s of[-1,1]){bar(2*H+.07,.05,.04,0,.0,s*(H+.035),br);bar(.04,.05,2*H+.07,s*(H+.035),0,0,br);for(const q of[-1,1]){const e=new T.Mesh(new T.CylinderGeometry(.11,.12,.05,28),br);e.position.set(s*(H+.2),.055,q*(H+.2));e.castShadow=true;S.add(e)}}
  // brass bed under the tiles
  const bed=new T.Mesh(new T.PlaneGeometry(2*H,2*H).rotateX(-Math.PI/2),br);bed.position.y=-.032;bed.receiveShadow=true;S.add(bed);
  const bank=out.bank=model('bank');bank.position.set(0,-.02,-2.35);S.add(bank);
  // the deck, and the place for used cards
  const f=ct(cardBack(Q[G.q].phys?512:256,DECK,''),true),bk=out.back=phyM({map:f,roughness:.5,clearcoat:.12,clearcoatRoughness:.3,envMapIntensity:.7}),ed=out.edge=stdM({color:'#efe6d2',roughness:.8}),g=out.deck=new T.Group();
  if(lite()){const e=new T.Mesh(new T.BoxGeometry(.98,.252,1.40),ed),q=new T.Mesh(new T.PlaneGeometry(.98,1.40).rotateX(-Math.PI/2),bk);e.position.y=.126;q.position.y=.2535;e.castShadow=true;g.add(e,q)}else for(let i=0;i<14;i++){const e=new T.Mesh(new T.BoxGeometry(.98,.0175,1.40),[ed,ed,bk,ed,ed,ed]);e.position.set(Math.sin(i*2.3)*.012,.009+i*.018,Math.cos(i*1.7)*.012);e.rotation.y=Math.sin(i*3.1)*.018;e.castShadow=e.receiveShadow=true;g.add(e)}g.position.set(-2.75,-.02,1.82);S.add(g);
  buildSpaces();return out}
// small chips: all spaces in one drawing call. pull(i) takes one out of it, for the scene that lifts it; pull(-1) puts it back
export function oneTile(S,gs,m,to=out){const L=gs.map(e=>e.geometry.index?e.geometry.toNonIndexed():e.geometry),n=L.reduce((a,g)=>a+g.attributes.position.count,0),g=new T.BufferGeometry(),P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),at0=[];let o=0;gs.forEach((e,i)=>{const p=L[i].attributes.position,q=L[i].attributes.normal,u=L[i].attributes.uv;at0.push([o,p.count]);for(let k=0;k<p.count;k++,o++){P.set([p.getX(k)+e.position.x,p.getY(k)+e.position.y,p.getZ(k)+e.position.z],o*3);N.set([q.getX(k),q.getY(k),q.getZ(k)],o*3);U.set([u.getX(k),u.getY(k)],o*2)}e.visible=false});
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));const all=new T.Mesh(g,m),Y=P.slice();all.receiveShadow=true;S.add(all);let now=-1;to.pull=i=>{if(i===now)return;if(now>=0){const[a,c]=at0[now];P.set(Y.subarray(a*3,(a+c)*3),a*3);gs[now].visible=false}if(i>=0){const[a,c]=at0[i];P.fill(0,a*3,(a+c)*3);gs[i].visible=true}now=i;g.attributes.position.needsUpdate=true}}
// the spaces, the green leather and the jail: made again when the game changes to another board
export function dropSpaces(){if(own){own.traverse(e=>{if(e.isMesh&&!e.userData.keep){e.geometry.dispose()}});for(const m of[out.tileMat,out.midMat]){m.map.dispose();m.roughnessMap?.dispose();m.normalMap?.dispose();m.dispose()}own.removeFromParent();own=null}}
export function buildSpaces(){dropSpaces();
  const S=own=new T.Group();G.root.add(S);const br=mat('brass'),bar=barIn(S);
  const[a,b]=paintTiles(),ta=ct(a,true,false),tb2=ct(b,false,false),tmL=phyM({map:ta,roughnessMap:tb2,metalnessMap:tb2,roughness:1,metalness:1,clearcoat:.10,clearcoatRoughness:.25,envMapIntensity:.62});out.tileMat=tmL;
  const gs=[];const gap=.022;B.spaces.forEach((s,I)=>{const p=at(I),hor=p.side%2===0,w=(p.corner?C:hor?DD:W)-gap,d=(p.corner?C:hor?W:DD)-gap,g=roundBox(w,.05,d,.010,2);const ps=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<ps.count;i++)uv.setXY(i,(ps.getX(i)+p.x+H)/(2*H),(ps.getZ(i)+p.z+H)/(2*H));const e=new T.Mesh(g,tmL);e.position.set(p.x,-.05,p.z);e.receiveShadow=true;S.add(e);gs[I]=e});out.tiles=gs;out.pull=()=>{};if(lite())oneTile(S,gs,tmL);
  const[c,d]=paintMiddle(),I=H-DD,ln=G.tex.leather_n.clone();ln.repeat.set(9,9);ln.needsUpdate=true;const mm=phyM({map:ct(c,true),roughnessMap:ct(d),metalnessMap:ct(d),roughness:1,metalness:1,normalMap:ln,normalScale:new T.Vector2(.42,.42),clearcoat:.12,clearcoatRoughness:.4});out.midMat=mm;const mid=new T.Mesh(new T.PlaneGeometry(2*I-.03,2*I-.03).rotateX(-Math.PI/2),mm);mid.position.y=-.012;mid.receiveShadow=true;S.add(mid);
  for(const s of[-1,1]){bar(2*I+.03,.035,.03,0,-.025,s*I,br,.006);bar(.03,.035,2*I+.03,s*I,-.025,0,br,.006)}
  const jl=out.jail??=model('jail'),j=at(JAIL);jl.scale.setScalar(CK);jl.position.set(j.x+C/2-.55*CK,0,j.z+C/2-.55*CK);G.root.add(jl);out.door=jl.part('door');out.doorX=out.door.position.x;out.cell={x:jl.position.x+.06*CK,z:jl.position.z+.06*CK,y:.045};
}
