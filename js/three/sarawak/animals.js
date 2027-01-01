// The two animals: their skins, hair and feathers, and their joints.
import {lite,stdM,phyM,T,G,Q} from '../gfx.js';
const V3=T.Vector3,D=Math.PI/180;
const U={g:{value:new V3(0,-1,0)},bend:{value:.55},t:{value:0}};
// ---------- skins ----------
export const skin=(n,o={})=>{const t=G.tex,p={map:t[n],normalMap:t[n+'_n'],normalScale:new T.Vector2(o.b||1,-(o.b||1)),roughnessMap:t[n+'_r'],aoMap:t[n+'_r'],roughness:o.r??1,metalness:0,aoMapIntensity:.9,envMapIntensity:o.env??.75,name:n};return o.phys&&Q[G.q].phys?phyM({...p,...o.phys}):stdM(p)};
// strips of hair: they sag with gravity and swing behind the body; the light runs along the strands
function hairMat(u,o={}){const m=stdM({map:G.tex.hair,vertexColors:true,side:T.DoubleSide,alphaTest:.42,roughness:.92,metalness:0,envMapIntensity:.62,name:'hair'});m.alphaToCoverage=!lite();
  const vs=s=>{Object.assign(s.uniforms,{uG:u.g,uBend:u.bend,uSw:u.sw});s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec3 _hair;attribute vec3 _dir;uniform vec3 uG;uniform float uBend;uniform vec3 uSw;varying vec3 vHd;varying float vHt;`).replace('#include <skinning_vertex>',`#include <skinning_vertex>
{vec3 d=_dir,hn=normal;
#ifdef USE_SKINNING
mat4 sm=skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW;d=(bindMatrixInverse*(sm*(bindMatrix*vec4(_dir,0.)))).xyz;hn=(bindMatrixInverse*(sm*(bindMatrix*vec4(normal,0.)))).xyz;
#endif
d=normalize(d);float t=_hair.x,L=_hair.y;vec3 g=uG*uBend*(.75+.5*_hair.z)+uSw*(.6+.8*_hair.z);float al=dot(g,d);hn=normalize(hn);vec3 pg=g-d*al*step(0.,al);float in_=dot(pg,hn);pg-=hn*min(0.,in_)*.93;float tt=t*(.45+.55*t);transformed+=pg*L*tt;vHd=normalize(d+pg*(.45+1.1*t));vHt=t;}`)};
  if(lite()){m.onBeforeCompile=vs;const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:G.tex.hair,alphaTest:.5,side:T.DoubleSide});d.onBeforeCompile=vs;m.userData.depth=d;return m}
  m.onBeforeCompile=s=>{vs(s);s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvHd=normalize((modelViewMatrix*vec4(vHd,0.)).xyz);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vHd;varying float vHt;').replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;'))
    .replace('#include <opaque_fragment>',`#if NUM_DIR_LIGHTS>0
{vec3 L=directionalLights[0].direction,V=normalize(vViewPosition),H=normalize(L+V),h=normalize(vHd);float w=clamp(dot(normal,L)*.6+.4,0.,1.);float a=dot(h,H)+.10,b=dot(h,H)-.12;float s1=pow(max(0.,1.-a*a),46.),s2=pow(max(0.,1.-b*b),14.);float rim=pow(1.-clamp(dot(normal,V),0.,1.),3.)*clamp(dot(-V,L)*.5+.6,0.,1.);
outgoingLight+=directionalLights[0].color*(w*(s1*vec3(.045,.034,.024)+s2*diffuseColor.rgb*.13)*(.4+.6*vHt)+rim*diffuseColor.rgb*.22);}
#endif
#include <opaque_fragment>`)};
  const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:G.tex.hair,alphaTest:.5,side:T.DoubleSide});d.onBeforeCompile=vs;m.userData.depth=d;return m}
export const eyeMat=(n,o={})=>phyM({map:G.tex[n],roughness:.18,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:o.env??1.5,name:n});
// a small chip draws only part of the hairs: whole strips are left out, here and there
const thinned=new WeakSet();function thin(g,keep){if(thinned.has(g)||!g.index)return;thinned.add(g);const I=g.index.array,u=new Int32Array(g.attributes.position.count).map((_,i)=>i),f=i=>{while(u[i]!==i)i=u[i]=u[u[i]];return i};for(let i=0;i<I.length;i+=3){const a=f(I[i]);u[f(I[i+1])]=a;u[f(I[i+2])]=a}const O=[];for(let i=0;i<I.length;i+=3){const r=f(I[i]);if((Math.sin(r*12.9898)*43758.5453%1+1)%1<keep)O.push(I[i],I[i+1],I[i+2])}g.setIndex(O)}
// ---------- an animal on its joints ----------
export class Rig{
  constructor(name,mats,again){this.o=new T.Group();const m=this.m=again?T.skClone(G.models['sarawak/'+name]):G.models['sarawak/'+name];this.o.add(m);this.b={};this.rest={};this.u={g:{value:new V3(0,-1,0)},bend:{value:1.05},sw:{value:new V3()}};
    m.traverse(n=>{if(n.isBone){this.b[n.name]=n;this.rest[n.name]=n.position.clone();n.rotation.order='ZXY'}});
    m.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=n.receiveShadow=true;const f=mats[n.material.name];n.material=f?f(this,n):n.material;if(n.material.userData.depth)n.customDepthMaterial=n.material.userData.depth;if(lite()&&n.name==='m_hair'){n.castShadow=false;thin(n.geometry,.6)}this[n.name]=n})}
  // where 'down' is for the hair, seen from the animal
  settle(){this.o.updateWorldMatrix(true,true);const q=this.o.getWorldQuaternion(new T.Quaternion()).invert();this.u.g.value.set(0,-1,0).applyQuaternion(q)}
}
// ---------- the hornbill: wing and tail feathers are placed here, one by one, so that a wing can fold, open and bend ----------
const LEAN=52*D,UP=new V3(0,Math.sin(LEAN),Math.cos(LEAN)),BK=new V3(0,Math.cos(LEAN),-Math.sin(LEAN));
const lp=(a,b,k)=>a+(b-a)*k,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
class Feathers{ // a bundle of feathers in one drawing; f: length, width, slot on the picture, rows, colour
  constructor(list,mat){this.L=list;let n=0,q=0;for(const f of list){f.at=n;n+=f.rows*3;q+=(f.rows-1)*4}const g=this.g=new T.BufferGeometry(),uv=new Float32Array(n*2),c=new Float32Array(n*3),ix=new Uint16Array(q*3);this.p=new Float32Array(n*3);this.n=new Float32Array(n*3);let o=0;
    for(const f of list)for(let r=0;r<f.rows;r++){const t=r/(f.rows-1);for(let k=0;k<3;k++){const i=f.at+r*3+k;uv[i*2]=(f.slot+.015+.97*(f.flip?1-k/2:k/2))/4;uv[i*2+1]=f.vm?f.vm(t):t;const s=f.sh?lp(f.sh,1,cl(t*1.6)):1;const e=f.cf?f.cf(t,k):f.c;c[i*3]=e.r*s;c[i*3+1]=e.g*s;c[i*3+2]=e.b*s}if(r)for(let k=0;k<2;k++){const a=f.at+(r-1)*3+k,b=a+3;ix.set([a,b,a+1,a+1,b,b+1],o);o+=6}}
    g.setAttribute('position',new T.BufferAttribute(this.p,3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(this.n,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(c,3));g.setIndex(new T.BufferAttribute(ix,1));this.o=new T.Mesh(g,mat);this.o.frustumCulled=false;this.o.castShadow=this.o.receiveShadow=true;this.o.customDepthMaterial=mat.userData.depth}
  // b root, d the way it points, u its flat side's normal, bend, how hollow
  set(f,b,d,u,bend=0,hol=.16){const sx=u.y*d.z-u.z*d.y,sy=u.z*d.x-u.x*d.z,sz=u.x*d.y-u.y*d.x,P=this.p,N=this.n;for(let r=0;r<f.rows;r++){const t=r/(f.rows-1),l=f.len*t,h=bend*t*t*f.len,w=f.w/2;for(let k=0;k<3;k++){const e=k-1,y=h-hol*f.w*.5*Math.abs(e),i=(f.at+r*3+k)*3;P[i]=b.x+d.x*l+sx*e*w+u.x*y;P[i+1]=b.y+d.y*l+sy*e*w+u.y*y;P[i+2]=b.z+d.z*l+sz*e*w+u.z*y;const a=e*hol*1.6,c=-2*bend*t;let nx=u.x+sx*a+d.x*c,ny=u.y+sy*a+d.y*c,nz=u.z+sz*a+d.z*c;const q=1/Math.hypot(nx,ny,nz);N[i]=nx*q;N[i+1]=ny*q;N[i+2]=nz*q}}}
  done(){this.g.attributes.position.needsUpdate=this.g.attributes.normal.needsUpdate=true}}
const plumeMat=({thru,...o}={})=>{const q0=thru??.42;const p={map:G.tex.feather,vertexColors:true,side:T.DoubleSide,alphaTest:.45,roughness:.62,metalness:0,envMapIntensity:.9,name:'plume'},m=Q[G.q].phys?phyM({...p,specularIntensity:.45,sheen:.35,sheenColor:new T.Color('#2c4a66'),sheenRoughness:.4,...o}):stdM(p);m.alphaToCoverage=!lite();if(!lite())m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;')+'\nif(dot(normal,vViewPosition)<0.)normal=-normal;').replace('#include <opaque_fragment>',`#if NUM_DIR_LIGHTS>0
outgoingLight+=diffuseColor.rgb*(directionalLights[0].color*max(0.,-dot(normal,directionalLights[0].direction))*${q0.toFixed(2)}+vec3(${q0>0?'.10,.11,.13':'0.'}));
#endif
#include <opaque_fragment>`)};m.userData.depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:G.tex.feather,alphaTest:.5,side:T.DoubleSide});return m};
const rnd1=i=>{const s=Math.sin(i*91.7+3.1)*43758.5;return s-Math.floor(s)};
class Wing{
  constructor(s,mat){this.s=s;const L=[],bl=(k,j)=>new T.Color('#1b1f26').lerp(new T.Color('#262d37'),k).multiplyScalar(.75+.55*rnd1(j)),add=(kind,n,len,w,slot,rows,k,sh)=>{for(let i=0;i<n;i++)L.push({kind,i,n,len:typeof len==='function'?len(i/(n-1)):len*(.93+.14*rnd1(i*3+kind.length)),w,slot,rows,flip:s<0,c:bl(k,L.length),sh})};
    add('p',10,k=>[.30,.33,.355,.375,.39,.40,.40,.385,.35,.29][Math.round(k*9)],.066,0,7,.10,.6);add('s',13,k=>.300-.035*k,.068,1,5,.16,.55);add('t',8,k=>.235+.060*k,.074,1,5,.20,.55);add('gc',22,.150,.056,1,4,.32,.5);add('mc',22,.105,.050,1,3,.42,.55);add('lc',22,.076,.046,1,3,.5,.6);add('ld',18,.060,.044,1,3,.5,.65);add('sc',14,.125,.064,1,4,.36,.55);this.f=new Feathers(L,mat);this.o=this.f.o;this.key=''}
  // open 0 folded .. 1 spread, flap angle, twist, bend of the tips, ruffle
  pose(k,flap,tw,bend,ruf=0){const key=[k,flap,tw,bend,ruf].map(x=>x.toFixed(3)).join();if(key===this.key)return;this.key=key;const s=this.s,e=k*k*(3-2*k),ph=lp(-80*D,flap,sm(0,.75,k)),a=new V3().copy(UP),o=new V3(s*Math.cos(ph),0,0).addScaledVector(BK,Math.sin(ph)),n=new V3().crossVectors(a,o).multiplyScalar(-s).normalize();
    if(tw){a.addScaledVector(n,Math.sin(tw)*sm(.2,1,k)).normalize();n.crossVectors(a,o).multiplyScalar(-s).normalize()}
    const dir=(t,out=new V3())=>out.copy(o).multiplyScalar(Math.cos(t)).addScaledVector(a,Math.sin(t)); // angle from 'outwards', + is towards the head
    const S=new V3(s*.082,0,0).addScaledVector(UP,.128).addScaledVector(BK,.048);S.x-=s*.012*(1-e);
    const E=S.clone().addScaledVector(dir(lp(-128,-12,e)*D),.115),W=E.clone().addScaledVector(dir(lp(84,14,e)*D),.160),H=W.clone().addScaledVector(dir(lp(-88,-8,e)*D),.115),d=new V3(),b=new V3(),u=new V3(),F=this.f,mid=1-e;
    // folded, a wing lies on the flank: place each feather on the body's own egg shape; spread, it hangs on the bones of the arm
    const flank=(A,B,lay,P,Nn)=>{const q=Math.sqrt(Math.max(.03,1-((A-.02)/.235)**2-(B/.122)**2)),x=.112*q;Nn.copy(UP).multiplyScalar((A-.02)/.055*.118).addScaledVector(BK,B/.0149*.118);Nn.x+=s*x/.0125*.118;Nn.normalize();P.set(s*x,0,0).addScaledVector(UP,A).addScaledVector(BK,B).addScaledVector(Nn,lay)};
    const b0=new V3(),u0=new V3(),d0=new V3(),d1=new V3();
    for(const f of F.L){const t=f.n>1?f.i/(f.n-1):0,j=(rnd1(f.at)-.5);let th,lay,bd=0,hol=.16,A,B,L0,sw=0,b1;u.copy(n);
      if(f.kind==='p'){b.lerpVectors(W,H,t);th=lp(-84,-14,t**1.15);lay=-.0012*f.i;bd=bend*(.35+.65*t);b1=-.06;hol=.10;A=.03-.004*f.i;B=-.030+.0035*f.i;L0=.004+.0008*(9-f.i);sw=.10+.012*f.i}
      else if(f.kind==='s'){b.lerpVectors(E,W,t);th=lp(-98,-86,t);lay=.0012*(12-f.i)*.5+.001;bd=bend*.30;b1=-.10;hol=.14;A=.035-.05*(1-t);B=.066-.098*t;L0=.0115+.0011*(11-f.i);sw=.02}
      else if(f.kind==='t'){b.lerpVectors(S,E,t*1.02-.30);b.addScaledVector(dir(90*D),.012);th=lp(-97,-97,t);lay=.0075+.0011*(7-f.i);bd=bend*.12;b1=-.12;hol=.14;A=.058-.040*(1-t);B=.084-.030*t;L0=.0240+.0011*(7-f.i);sw=.03}
      else if(f.kind==='gc'||f.kind==='mc'||f.kind==='lc'){const w=f.kind==='gc'?0:f.kind==='mc'?1:2,q=t*2.72-1.22;if(q<0)b.lerpVectors(S,E,1+q);else if(q<1)b.lerpVectors(E,W,q);else b.lerpVectors(W,H,(q-1)*1.7);th=(q<1?lp(-97,-84,cl(q)):lp(-80,-34,(q-1)*2))+j*3;b.addScaledVector(dir(86*D),[.004,.016,.028][w]);lay=[.014,.0195,.024][w]+.0012*(f.i%2);bd=-.10;b1=-.16;hol=.2;A=[.050,.085,.115][w]-.018*Math.abs(t-.45)+j*.012;B=.076-.120*t;L0=[.0245,.0275,.0300][w]+.0012*(f.i%2);sw=j*.14}
      else if(f.kind==='ld'){const q=t*2.95-.25;if(q<1)b.lerpVectors(S,E,q);else if(q<2)b.lerpVectors(E,W,q-1);else b.lerpVectors(W,H,q-2);b.addScaledVector(dir(86*D),.030);th=(q>2?-52:-82)+j*6;lay=.026+.0014*(f.i%2);bd=-.30;b1=-.30;hol=.26;A=.150-.035*Math.abs(t-.5)*2+j*.02;B=.070-.108*t;L0=.031+.0014*(f.i%2);sw=j*.2}
      else{A=.120-.10*t+j*.01;B=.092-.012*(f.i%3);flank(A,B,.016+.003*(f.i%3)+ruf*.012,b,u);d.copy(UP).multiplyScalar(-1).addScaledVector(BK,-.10);d.x+=s*(j*.14+.04);d.addScaledVector(u,-d.dot(u)*.9+ruf*.35).normalize();F.set(f,b,d,u,-.12,.2);continue}
      dir(th*D,d1);b.addScaledVector(n,lay);flank(A,B,L0+ruf*.012,b0,u0);d0.copy(UP).multiplyScalar(-1).addScaledVector(BK,sw);d0.x+=s*.0;d0.addScaledVector(u0,-d0.dot(u0)*.85).normalize();const g=sm(0,.55,e);b.lerpVectors(b0,b,g);d.lerpVectors(d0,d1,g);d.addScaledVector(u.lerpVectors(u0,n,g).normalize(),ruf*(.10+.16*rnd1(f.i+7))-d.dot(u)*0).normalize();u.addScaledVector(d,-u.dot(d)).normalize();F.set(f,b,d,u,lp(b1,bd,g),hol)}
    F.done()}}
class Tail{
  constructor(mat){const L=[];for(let i=0;i<10;i++){const y=.84+.22*rnd1(i*5+2),e=i<5?0:2,W0=new T.Color('#f6f2e8'),Y0=new T.Color('#cf9c00').multiplyScalar(.92+.12*rnd1(i*3)),o=new T.Color();L.push({i,len:.42*(1-.018*Math.abs(i-4.5)**1.6),w:.074,slot:2,rows:14,vm:t=>t<.50?t*1.24:t<.74?.62+(t-.50)*1.125:.89+(t-.74)*.423,flip:i<5,sh:.9,c:W0,cf:(t,k)=>o.copy(W0).lerp(Y0,cl(y*(k===e?(i===0||i===9?.10:.55+.5*rnd1(i+t*3)):1)*(.80+.35*Math.sin(t*7+i*2.3))))})};for(let i=0;i<9;i++)L.push({i:i+20,len:.12+.04*rnd1(i),w:.06,slot:1,rows:3,c:new T.Color('#f3ecdb').lerp(new T.Color('#d8a820'),.15+.6*rnd1(i+40)),sh:.8});this.f=new Feathers(L,mat);this.o=this.f.o;this.key=''}
  pose(fan,ang){const key=fan.toFixed(3)+ang.toFixed(3);if(key===this.key)return;this.key=key;const d=new V3(),u=new V3(),b=new V3(),a=UP.clone().multiplyScalar(-1),n=BK.clone();a.applyAxisAngle(new V3(1,0,0),ang);n.applyAxisAngle(new V3(1,0,0),ang);
    for(const f of this.f.L){if(f.i<20){const k=(f.i-4.5)/4.5,t=k*fan;d.copy(a).multiplyScalar(Math.cos(t));d.x+=Math.sin(t);b.set(k*.026,0,0).addScaledVector(n,.012-.0022*Math.abs(f.i-4.5)-.010*k*k);u.copy(n);u.x+=k*.22;u.normalize();this.f.set(f,b,d,u,-.05,.12)}else{const k=(f.i-24)/4;b.set(k*.05,0,0).addScaledVector(n,.020-.012*k*k).addScaledVector(a,-.05);d.copy(a);d.x+=k*.18;d.normalize();u.copy(n);u.x+=k*.5;u.normalize();this.f.set(f,b,d,u,-.12,.2)}}this.f.done()}}
export class Hornbill extends Rig{
  constructor(){super('hornbill',{bird:()=>skin('bird',{r:1,env:.9,phys:{sheen:.4,sheenColor:new T.Color('#24405c'),sheenRoughness:.45}}),plume:()=>plumeMat({thru:0}),eye:()=>eyeMat('eye_bird'),lid:()=>stdM({color:'#6b2a1e',roughness:.6,side:T.DoubleSide})});
    this.pm=plumeMat();this.w=[1,-1].map(s=>{const w=new Wing(s,this.pm);this.b.body.add(w.o);return w});this.t=new Tail(this.pm);this.b.tail.add(this.t.o);this.ps={};this.m.position.y-=.074;this.set({})}
  // every part of a pose has a resting value; a scene gives only what differs
  static REST={y:0,pitch:0,roll:0,neck:0,neck2:0,headP:0,headY:0,headR:0,jaw:0,open:0,flap:.1,tw:0,bend:0,ruf:0,fan:.16,tail:.60,legs:0,blink:0,breath:0,sq:0,wl:0};
  set(p){const q=this.ps={...Hornbill.REST,...p},b=this.b,R=this.rest;b.body.position.copy(R.body);b.body.position.y+=q.breath*.004-q.sq*.04-.020*(1-q.legs);b.body.rotation.set(q.pitch+q.sq*.10,0,q.roll);b.body.scale.set(1+q.breath*.008+q.ruf*.05,1,1+q.breath*.012+q.ruf*.04);
    b.neck.rotation.set(q.neck,q.headY*.25,0);b.neck2.rotation.set(q.neck2,q.headY*.35,0);b.head.rotation.set(q.headP,q.headY*.4,q.headR);b.jaw.rotation.x=q.jaw;for(const n of['lidL','lidR']){b[n].rotation.set(0,0,0);b[n].scale.setScalar(q.blink>.02?1:.001);const s=n==='lidL'?1:-1;b[n].rotateOnAxis(new V3(-.21,0,s*-1).normalize(),-(1-q.blink)*1.9)}
    // on the ground the feet stay where they are; in the air the legs fold back into the feathers under the tail and the toes close
    const t=q.legs,cp=-(q.pitch+q.sq*.10);for(const n of['L','R']){const g=b['leg'+n],k=n==='L'?1:-1;g.rotation.set(lp(cp,.74,t),0,lp(-q.roll,-.12*k,t));b['foot'+n].rotation.set(lp(0,.02,t),0,0);b['toe'+n].rotation.set(lp(0,1.20,t),0,0);b['toe'+n].scale.setScalar(lp(1,.82,t));g.scale.setScalar(lp(1,.90,t));g.position.copy(R['leg'+n]).addScaledVector(BK,.012*t);g.position.y+=.020*(1-t)+q.sq*.04-q.breath*.004}
    this.w[0].pose(q.open,q.flap+q.wl,q.tw,q.bend,q.ruf);this.w[1].pose(q.open,q.flap-q.wl,q.tw,q.bend,q.ruf);this.t.pose(q.fan,q.tail+q.pitch*0)}
}

// ---------- the orangutan: arms and legs are led by where the hands and feet have to be ----------
const Q4=T.Quaternion,frameQ=(d0,n0,d1,n1)=>{const m=(d,n)=>{const a=d.clone().normalize(),b=n.clone().addScaledVector(a,-n.dot(a)).normalize();return new T.Matrix4().makeBasis(a,b,new V3().crossVectors(a,b))};return new Q4().setFromRotationMatrix(m(d1,n1).multiply(m(d0,n0).transpose()))};
const yv=(x,y,z)=>new V3(x,z,-y); // from the modelling script's directions to the page's
const v=(x,y,z)=>new V3(x,y,z),mir=a=>new V3(-a.x,a.y,a.z);
export class Orang extends Rig{
  constructor(n,M,dirs){super(n||'orang',M||{orang_head:()=>skin('orang_head',{r:1,phys:{sheen:.35,sheenColor:new T.Color('#c9875a'),sheenRoughness:.6}}),orang_body:()=>skin('orang_body'),hair:me=>hairMat(me.u),eye:()=>eyeMat('eye_orang'),lid:()=>stdM({color:'#4c342a',roughness:.6,side:T.DoubleSide})});this.m_eyeL.castShadow=this.m_eyeR.castShadow=false;
    // the way each part points at rest
    const[dH,nH,dF,nF]=dirs||[yv(.30,-.16,-.94).normalize(),yv(-.90,-.30,-.24),yv(.22,-.97,-.03),yv(0,0,-1)];this.bind={handL:[dH,nH],handR:[mir(dH),mir(nH)],footL:[dF,nF],footR:[mir(dF),mir(nF)]};
    this.arm={L:[this.rest.arm2L,this.rest.handL],R:[this.rest.arm2R,this.rest.handR]};this.leg={L:[this.rest.leg2L,this.rest.footL],R:[this.rest.leg2R,this.rest.footR]};this.hair=this.m_hair;this.nh=this.hair.geometry.index.count;this.set(this.constructor.SIT)}
  thick(k){this.hair.geometry.setDrawRange(0,Math.round(this.nh/24*k)*24)}
  // two straight parts that together reach a point; pole = the side the elbow or knee goes
  reach(b1,b2,r1,r2,pq,pp,target,pole){const S=pp,to=target.clone().sub(S),a=r1.length(),b=r2.length(),d=Math.min(a+b-.002,Math.max(Math.abs(a-b)+.01,to.length())),x=to.normalize(),y=pole.clone().addScaledVector(x,-pole.dot(x)).normalize(),c=(a*a+d*d-b*b)/(2*a*d),s=Math.sqrt(Math.max(0,1-c*c)),E=S.clone().addScaledVector(x,a*c).addScaledVector(y,a*s),W=S.clone().addScaledVector(x,d);
    // turn about the bone as little as possible: line up the bend as well as the direction
    const nx=new V3().crossVectors(r1,r2);if(nx.lengthSq()<1e-6)nx.set(1,0,0);const nw=new V3().crossVectors(E.clone().sub(S),W.clone().sub(E));if(nw.lengthSq()<1e-7)nw.crossVectors(x,y);const q1=frameQ(r1,nx,E.clone().sub(S),nw),q2=frameQ(r2,nx,W.clone().sub(E),nw);b1.quaternion.copy(pq.clone().invert().multiply(q1));b2.quaternion.copy(q1.clone().invert().multiply(q2));return[q2,W]}
  set(p){this.ps=p;const b=this.b,R=this.rest,eu=(n,e)=>b[n].rotation.set(e.x,e.y,e.z);
    b.hips.position.copy(p.hip);b.hips.rotation.set(p.hipR.x,p.hipR.y,p.hipR.z);eu('spine',p.spine);eu('chest',p.chest);b.neck.rotation.set(p.neck.x,p.neck.y,p.neck.z);eu('head',p.head);b.head.position.copy(R.head).add(p.headO||HO);b.jaw.rotation.x=p.jaw;const br=1+p.breath*.012;b.chest.scale.set(br,1,br);
    for(const n of['L','R']){b['lid'+n].rotation.set(-1.75*(1-Math.max(.0,p.blink))-.0,0,0);b['eye'+n].rotation.set(p.look.x,p.look.y,0)}
    b.hips.updateMatrixWorld(true);const inv=this.o.matrixWorld.clone().invert();const wq=n=>{const m=inv.clone().multiply(b[n].matrixWorld),q=new Q4(),t=new V3();m.decompose(t,q,new V3());return[q,t]};
    for(const s of['L','R']){const k=s==='L'?1:-1;for(const[u,l,e,tg,po,d,nn,par]of[['arm1','arm2','hand',p['h'+s],p['e'+s],p['hd'+s],p['hn'+s],'chest'],['leg1','leg2','foot',p['f'+s],p['k'+s],p['fd'+s],p['fn'+s],'hips']]){const B1=b[u+s],pq=wq(par)[0];const sp=R[u+s].clone();if(u==='arm1'&&p['sh'+s])sp.add(p['sh'+s]);B1.position.copy(sp);const m=inv.clone().multiply(b[par].matrixWorld);const S=sp.clone().applyMatrix4(m);const L=u==='arm1'?this.arm[s]:this.leg[s];const[q2]=this.reach(B1,b[l+s],L[0],L[1],pq,S,tg,po);const f=this.bind[e+s];b[e+s].quaternion.copy(q2.clone().invert().multiply(frameQ(f[0],f[1],d,nn)))}
      const c=p['c'+s],ax=new V3().crossVectors(this.bind['hand'+s][0],this.bind['hand'+s][1]).normalize();b['f1'+s].quaternion.setFromAxisAngle(ax,c);b['f2'+s].quaternion.setFromAxisAngle(ax,c*1.15);b['th'+s].quaternion.setFromAxisAngle(this.bind['hand'+s][0],-k*c*.5);const af=new V3().crossVectors(this.bind['foot'+s][0],this.bind['foot'+s][1]).normalize();b['toe'+s].quaternion.setFromAxisAngle(af,p['t'+s]||0)}
  }
  static mix(a,b,k,o={}){for(const n in a){const x=a[n],y=b[n]??x;if(typeof x==='number')o[n]=lp(x,y,k);else o[n]=(o[n]||new V3()).lerpVectors(x,y,k)}return o}
}
const HO=v(0,-.030,.030),Z=()=>v(0,0,0),both=(n,a,o={})=>({[n+'L']:a,[n+'R']:mir(a)});
const P0={spine:Z(),chest:Z(),neck:Z(),head:Z(),jaw:0,breath:0,blink:0,look:Z(),hipR:Z(),headO:HO,shL:Z(),shR:Z()};
// sitting, one hand on the ground, the other over the knee
Orang.SIT={...P0,hip:v(0,.150,-.075),hipR:v(-.10,0,0),spine:v(.12,0,0),chest:v(.16,0,0),neck:v(.10,0,0),head:v(-.20,0,0),
  ...both('f',v(.205,.070,.190)),...both('k',v(.55,.75,.45)),...both('fd',v(-.10,-.06,1)),...both('fn',v(-.35,-1,0)),tL:.25,tR:.25,
  hL:v(.262,.350,.262),eL:v(.8,-.25,-.55),hdL:v(-.10,-.90,.42),hnL:v(-.55,-.30,-.75),cL:.42,hR:v(-.365,.105,.190),eR:v(-.9,.10,-.45),hdR:v(-.05,-.42,.90),hnR:v(.10,-.90,-.42),cR:.18};
// hanging by the right arm from a point straight above
Orang.HANG={...P0,hip:v(.060,.470,0),hipR:v(.05,.15,.16),spine:v(.05,0,.05),chest:v(0,0,.10),neck:v(.10,.05,-.12),head:v(-.10,.10,-.16),shR:v(.035,.085,0),shL:Z(),
  fL:v(.200,.235,.170),kL:v(.55,.25,.9),fdL:v(.10,-.75,.65),fnL:v(-.4,-.6,-.6),fR:v(-.020,.160,.130),kR:v(-.6,.2,.9),fdR:v(-.05,-.8,.6),fnR:v(.4,-.6,-.6),tL:.45,tR:.55,
  hR:v(-.085,1.560,.020),eR:v(-.7,-.1,-.5),hdR:v(.05,1,.12),hnR:v(.10,-.10,1),cR:.95,hL:v(.400,.640,.180),eL:v(.8,-.3,-.5),hdL:v(.3,-.9,.3),hnL:v(-.8,-.2,-.3),cL:.25};
Orang.WAVE={...Orang.HANG,hL:v(.520,1.120,.190),eL:v(.7,-.7,-.2),hdL:v(.12,1,.10),hnL:v(-.1,-.05,1),cL:.02};

// ---------- the thief: a long-tailed macaque in a cloth mask ----------
const M0={...P0,headO:v(0,-.030,.012),tail:[0,0,0,0,0,0],wag:0};
export class Macaque extends Orang{
  constructor(){super('macaque',{mac_head:()=>skin('mac_head',{r:1}),mac_body:()=>skin('mac_body'),hair:me=>hairMat(me.u),eye:()=>eyeMat('eye_orang'),lid:()=>stdM({color:'#c39f8b',roughness:.6,side:T.DoubleSide}),mask:()=>stdM({color:'#17161c',roughness:.86,envMapIntensity:.6,side:T.DoubleSide})},[yv(.34,-.12,-.93).normalize(),yv(-.90,-.30,-.24),yv(.22,-.97,-.03),yv(0,0,-1)]);this.u.bend.value=.55}
  set(p){super.set(p);if(p.tail)for(let i=0;i<6;i++){this.b['tail'+(i+1)].rotation.set(p.tail[i],0,(p.wag||0)*(.5+.25*i))}}
  static mix(a,b,k,o={}){const q=Orang.mix({...a,tail:0},{...b,tail:0},k,o);q.tail=a.tail.map((x,i)=>lp(x,b.tail[i],k));return q}
}
// on two legs, knees bent, both hands up like a burglar
Macaque.STAND={...M0,hip:v(0,.400,-.030),hipR:v(.30,0,0),spine:v(.14,0,0),chest:v(.10,0,0),neck:v(-.18,0,0),head:v(-.34,0,0),
  ...both('f',v(.092,.044,.010)),...both('k',v(.45,.10,1)),...both('fd',v(.25,-.02,1)),...both('fn',v(0,-1,0)),tL:0,tR:0,
  ...both('h',v(.150,.640,.300)),...both('e',v(.8,-.6,-.2)),...both('hd',v(-.05,.85,.5)),...both('hn',v(-.25,-.45,.85)),cL:.55,cR:.55,tail:[-.5,-.3,-.1,.2,.3,.3]};
Macaque.SIT={...M0,hip:v(0,.108,-.060),hipR:v(.02,0,0),spine:v(.10,0,0),chest:v(.10,0,0),neck:v(0,0,0),head:v(-.14,0,0),
  ...both('f',v(.118,.044,.175)),...both('k',v(.35,1,.35)),...both('fd',v(.2,-.02,1)),...both('fn',v(0,-1,0)),tL:0,tR:0,
  ...both('h',v(.118,.330,.220)),...both('e',v(.9,-.3,-.3)),...both('hd',v(-.1,-.7,.7)),...both('hn',v(-.2,-.7,-.6)),cL:.5,cR:.5,tail:[.55,.1,-.1,-.25,-.3,-.3]};
