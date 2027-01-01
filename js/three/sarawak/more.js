// The other four pieces: crocodile, longboat, sape and Rafflesia. Their skins and how each one bends.
import {lite,stdM,phyM,T,G,Q} from '../gfx.js';
import {Rig,skin,eyeMat} from './animals.js';
const lp=(a,b,k)=>a+(b-a)*k,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
// ---------- the crocodile ----------
export class Croc extends Rig{
  constructor(){super('croc',{croc:()=>skin('croc',{env:.85}),eye:()=>eyeMat('eye_croc'),lid:()=>stdM({color:'#6d6448',roughness:.55,side:T.DoubleSide})});this.set({})}
  // curl: how the tail lies, left or right; wag: an extra wave that runs down it
  static REST={y:0,wide:0,curl:1,wagA:0,wagP:0,tip:0,neck:0,headY:0,headP:0,headR:0,jaw:0,blink:0,winkL:0,breath:0,body:0,roll:0,pitch:0,step:0,stepA:0,tuck:0};
  set(p){const q=this.ps={...Croc.REST,...p},b=this.b,R=this.rest;b.body.position.copy(R.body);b.body.position.y+=q.breath*.003-.02*q.tuck;b.body.rotation.set(q.pitch,q.body,q.roll);b.body.scale.set(1+q.breath*.014,1+q.breath*.010,1);b.chest.rotation.set(0,q.body*-.6-q.curl*.10,0);b.neck.rotation.set(-.02+q.neck,q.headY*.45,0);b.head.rotation.set(q.headP,q.headY*.55,q.headR);b.jaw.rotation.set(q.jaw,0,0);
    for(let i=0;i<6;i++){const w=q.wagA*(.35+.22*i)*Math.sin(q.wagP-i*.85);b['t'+i].rotation.set(i===0?-.02:-q.tip*(i>3?.34:.06),q.curl*[.16,.24,.34,.42,.46,.40][i]+w,0)}
    for(const n of['L','R']){const s=n==='L'?1:-1;b['lid'+n].rotation.set(0,0,0);b['lid'+n].rotateOnAxis(Croc.LA[n],(1-Math.max(.30*(1-q.wide),q.blink,n==='L'?q.winkL:0))*1.45);
      for(const f of['f','h']){const ph=q.step+(f==='f'?0:Math.PI)+(s>0?0:Math.PI),a=q.stepA;b[f+n+'1'].rotation.set(0,s*(f==='f'?1:1)*(.34*a*Math.sin(ph)*s-.55*q.tuck*(f==='f'?1:-1)*0),s*(-.22*a*Math.max(0,Math.cos(ph))-.0));b[f+n+'2'].rotation.set(0,0,s*.25*a*Math.max(0,Math.cos(ph)));b[f+n+'3'].rotation.set(0,0,0)}}}
  static LA={L:null,R:null};
}
{const ax=s=>{const a=new T.Vector3(s*.86,.18,.46).normalize();return new T.Vector3().crossVectors(a,new T.Vector3(0,1,0)).normalize()};Croc.LA={L:ax(1),R:ax(-1)}}
// ---------- the longboat, on its own patch of river ----------
const RR=13,RA=44;let wMat;
export class Water{ // rings of points around the hull: ripples, a pale line of foam along the planks and a wake behind
  constructor(){const n=RR*RA,g=this.g=new T.BufferGeometry();this.p=new Float32Array(n*3);this.n=new Float32Array(n*3);this.c=new Float32Array(n*4);const ix=[];for(let i=0;i<RR-1;i++)for(let j=0;j<RA;j++){const a=i*RA+j,b=i*RA+(j+1)%RA;ix.push(a,b,a+RA,b,b+RA,a+RA)}g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('normal',new T.BufferAttribute(this.n,3));g.setAttribute('color',new T.BufferAttribute(this.c,4));g.setIndex(ix);wMat??=stdM({vertexColors:true,transparent:true,...(lite()?{color:new T.Color(2.4,2.4,2.4),emissive:'#10261e'}:{}),roughness:.30,metalness:.0,envMapIntensity:.34,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3});this.o=new T.Mesh(g,wMat);this.o.frustumCulled=false;this.o.receiveShadow=true;this.o.renderOrder=2;this.key=''}
  // t time, k how much water there is 0..1, m how fast the boat goes 0..1
  set(t,k,m){this.o.visible=k>.02;if(!this.o.visible)return;const key=[t.toFixed(3),k.toFixed(3),m.toFixed(3)].join();if(key===this.key)return;this.key=key;const P=this.p,N=this.n,C=this.c;for(let i=0;i<RR;i++){const f=i/(RR-1);for(let j=0;j<RA;j++){const a=j/RA*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),q=i*RA+j,back=Math.max(0,-ca),wob=1+.07*Math.sin(a*3+t*1.7)+.05*Math.sin(a*5-t*2.3),z0=ca*.60,x0=sa*.085,z1=ca*(.93+.10*k+back*.55*m)*(.72+.28*k)*(1+(wob-1)*.5),x1=sa*(.33+.10*k+.12*back*m)*(.6+.4*k)*wob,e=f**1.15,x=lp(x0,x1,e),z=lp(z0,z1,e);
      const w1=7,w2=17,A1=.0050+.007*m,A2=.0024+.0036*m,d=Math.hypot(x*1.6,z*.7),p1=d*w1*2.6-t*5.2,p2=(z*1.0+Math.abs(x)*1.7)*w2+t*(6+6*m),h=(A1*Math.sin(p1)+A2*Math.sin(p2)+.0016*Math.sin(x*44+z*21+t*4.1))*(1-f*.6),dx=A1*Math.cos(p1)*w1*2.6*x*2.56/(d+.02)+A2*Math.cos(p2)*w2*1.7*Math.sign(x)+.07*Math.cos(x*44+z*21+t*4.1),dz=A1*Math.cos(p1)*w1*2.6*z*.49/(d+.02)+A2*Math.cos(p2)*w2+.034*Math.cos(x*44+z*21+t*4.1),l=1/Math.hypot(dx,1,dz);
      const dome=.052*(1-sm(.62,1,f));P[q*3]=x;P[q*3+1]=dome+h+.004;P[q*3+2]=z;const sl=.22*sm(.62,1,f);N[q*3]=(-dx+sl*sa)*l;N[q*3+1]=l;N[q*3+2]=(-dz+sl*ca)*l;
      const r=Math.sin(j*12.9898+i*78.233)*43758.5453,rn=r-Math.floor(r),hull=(1-sm(.05,.24+.12*m,f)),wake=m*back*sm(.25,.6,f)*(1-sm(.7,1,f))*(.45+.55*Math.sin(p2*1.1)**2),foam=cl((hull*(.45+.55*m)+wake*.9)*(.55+.8*rn)+.35*m*sm(.86,.95,f)*rn);C[q*4]=lp(.060,.78,foam);C[q*4+1]=lp(.130,.82,foam);C[q*4+2]=lp(.078,.76,foam);C[q*4+3]=(1-sm(.80,1,f))*lp(.88,.96,foam)*sm(0,.35,k)}}
    for(const n of['position','normal','color'])this.g.attributes[n].needsUpdate=true}}
export class Boat extends Rig{
  constructor(again){super('boat',{boat:()=>skin('boat',{env:.85})},again);this.w=new Water();this.o.add(this.w.o);this.set({})}
  // padL/R: where each paddle is in its stroke; lay: 1 the paddles lie back along the side, 0 they work; tap: the shaft knocks on the rail
  static REST={y:0,pitch:0,roll:0,pad:0,lay:1,tapL:0,tapR:0,t:0,water:.55,m:0,alt:0};
  set(p){const q=this.ps={...Boat.REST,...p},b=this.b,R=this.rest;b.boat.position.copy(R.boat);b.boat.position.y+=.006*sm(0,.5,q.water)+q.y;b.boat.rotation.set(q.pitch,0,q.roll);
    for(const n of['L','R']){const s=n==='L'?1:-1,ph=q.pad+(n==='R'?q.alt:0),sw=Math.cos(ph),out=Math.max(0,-Math.sin(ph));const e=new T.Vector3(lp(-.62*sw,1.02,q.lay),0,lp(s*.42*out,s*-.10,q.lay)+s*-.16*(n==='L'?q.tapL:q.tapR));b['pad'+n].rotation.set(e.x,e.y,e.z);b['pad'+n].position.copy(R['pad'+n]);b['pad'+n].position.y+=lp(.045*out,.055,q.lay)}
    this.w.set(q.t,q.water,q.m)}}
// ---------- Rafflesia ----------
export class Raff extends Rig{
  constructor(){super('raff',{raff:()=>skin('raff',{env:.8})});this.ax=[0,1,2,3,4].map(i=>{const a=(-90+72*i)*Math.PI/180;return new T.Vector3(Math.cos(a),0,-Math.sin(a)).cross(new T.Vector3(0,1,0)).normalize()});this.set({})}
  // shut: 0 in full bloom .. 1 a round bud; br: breathing
  static REST={shut:0,br:0,sink:0,tilt:.16,wave:0,t:0,grow:1};
  set(p){const q=this.ps={...Raff.REST,...p},b=this.b,R=this.rest,o=b.base;o.position.copy(R.base);o.position.y-=q.sink*.30;const g=lp(1,.42,q.sink)*q.grow;o.scale.setScalar(g);b.cup.rotation.set(q.tilt*(1-q.shut*.6),0,0);b.cup.position.copy(R.cup);b.cup.position.y+=.012*q.shut;b.cup.scale.setScalar(1+.012*q.br);b.disc.scale.setScalar(1+.03*q.br);
    for(let i=0;i<5;i++){const late=(i*2%5)*.05,k=cl((q.shut*1.2-late)/1.0),e=k*k*(3-2*k),w=q.wave*Math.sin(q.t*3.1+i*1.3)*.07*(1-e)+q.br*.03,A=this.ax[i];const f=(n,a)=>b['l'+i+n].quaternion.setFromAxisAngle(A,a);f('a',lp(.0,1.46+.05*(i%2),e)+w);f('b',lp(.02,1.02,e)+w*1.1);f('c',lp(.0,.92,e)+w*1.3);b['l'+i+'a'].scale.setScalar(lp(1,.80,e))}}}
// ---------- the sape, with four strings that really move ----------
const SN=26,NUT=1.047,BRG=.135,FACE=.040;let sMat;
export class Sape extends Rig{
  constructor(){super('sape',{sape:()=>skin('sape',{env:1.05,phys:{clearcoat:.5,clearcoatRoughness:.2}})});const nv=4*SN*4,g=this.g=new T.BufferGeometry(),ix=[];this.p=new Float32Array(nv*3);this.n=new Float32Array(nv*3);for(let s=0;s<4;s++)for(let i=0;i<SN-1;i++)for(let j=0;j<4;j++){const a=(s*SN+i)*4+j,b=(s*SN+i)*4+(j+1)%4;ix.push(a,a+4,b,b,a+4,b+4)}g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('normal',new T.BufferAttribute(this.n,3));g.setIndex(ix);sMat??=stdM({color:'#e9dfc6',roughness:.28,metalness:.55,envMapIntensity:1.6,side:T.DoubleSide});this.s=new T.Mesh(g,sMat);this.s.frustumCulled=false;this.s.castShadow=true;this.o.add(this.s);this.a=[0,0,0,0];this.set({})}
  pluck(i,v=1){this.a[i]=Math.max(this.a[i],v)}
  fade(dt){for(let i=0;i<4;i++){this.a[i]*=Math.exp(-dt*4.2);if(this.a[i]<.01)this.a[i]=0}}
  // t: the clock the strings shiver by
  static REST={t:0};
  set(p){const q=this.ps={...Sape.REST,...p},P=this.p,N=this.n;for(let s=0;s<4;s++){const xb=(s-1.5)*.0150,xn=(s-1.5)*.0118,am=this.a[s]*.0085,r=.00135+.00025*s+.0006*this.a[s],osc=Math.sin(q.t*(61+s*9)+s);for(let i=0;i<SN;i++){const f=i/(SN-1);let y,x,z;if(f<.93){const k=f/.93;y=lp(BRG,NUT,k);x=lp(xb,xn,k)+am*Math.sin(Math.PI*k)*osc;z=FACE+.0155-.0052*k+am*.5*Math.sin(Math.PI*k)*Math.cos(q.t*(47+s*7))}else{const k=(f-.93)/.07,up=s===0||s===3?1.115:1.180;y=lp(NUT,up,k);x=lp(xn,(s<2?-1:1)*.017,k);z=FACE+lp(.0103,.0085-.035*sm(1.05,1.25,up),k)}
        for(let j=0;j<4;j++){const a=j*Math.PI/2,m=((s*SN+i)*4+j)*3;P[m]=x+Math.cos(a)*r;P[m+1]=y;P[m+2]=z+Math.sin(a)*r;N[m]=Math.cos(a);N[m+1]=0;N[m+2]=Math.sin(a)}}}
    this.g.attributes.position.needsUpdate=this.g.attributes.normal.needsUpdate=true}}
