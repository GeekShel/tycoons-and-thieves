// Drawing: renderer, light, room, materials, models and the camera. Draws only while something moves.
import * as T from '../../lib/three.js';import {TEX,AO,MODELS,KITS} from './list.js';
const {GLTFLoader,MeshoptDecoder}=T;
export {T};
export const Q={low:{dpr:1.25,half:true,shadow:1024,phys:false,board:2048,refine:0,parts:.5},medium:{dpr:1.75,shadow:2048,phys:true,board:4096,refine:0,parts:.8},high:{dpr:2.5,shadow:4096,phys:true,board:4096,refine:14,parts:1},
  // on a TV, whose graphics chip is small. px: how many dots are drawn at most; the TV enlarges the picture. lite: simpler surfaces, no mirrored room
  tvbest:{dpr:2,px:2.1e6,shadow:2048,phys:false,board:2048,refine:6,parts:.5},tv:{dpr:2,px:.93e6,half:true,lite:true,shadow:1024,phys:false,board:2048,refine:0,parts:.35},tvlow:{dpr:2,px:.5e6,half:true,lite:true,shadow:0,phys:false,board:2048,refine:0,parts:.25}};
// surfaces: full ones, or on a small chip the plain kind with the same colours and pictures
const PLAIN=['name','color','map','alphaMap','aoMap','aoMapIntensity','emissive','emissiveMap','emissiveIntensity','transparent','opacity','side','depthWrite','depthTest','polygonOffset','polygonOffsetFactor','blending','toneMapped','vertexColors','alphaTest'];
export const lite=()=>!!Q[G.q].lite,plain=p=>{const o={};for(const k of PLAIN)if(p[k]!==undefined)o[k]=p[k];const m=new T.MeshLambertMaterial(o);m.color.multiplyScalar(p.metalness>.5&&!p.map?1.25:1);if(!p.map&&!p.transparent){const c=m.color,d=Math.max(0,.035-(c.r+c.g+c.b)/3);c.r+=d;c.g+=d;c.b+=d}return m};
export const stdM=p=>lite()?plain(p):new T.MeshStandardMaterial(p),phyM=p=>lite()?plain(p):new T.MeshPhysicalMaterial(p);
export const G={q:'high',scene:new T.Scene(),cam:new T.PerspectiveCamera(30,1,.3,90),tex:{},mats:{},models:{},upd:new Set(),inset:{b:0,r:0,t:0},manual:false,dirty:true,frames:0};
const S=G.scene;
// each theme's table, with everything that stands on it, hangs in a group of its own (G.root). Only one of them is in the picture
const roots={};G.kit='city';G.root=null;
export function useRoot(k){const o=G.root;G.kit=k;G.root=roots[k];if(!G.root){G.root=roots[k]=new T.Group();S.add(G.root)}if(o&&o!==G.root)o.visible=false;G.root.visible=true}
// the graphics memory of a table that is put away is given back. Shown again, its pictures and shapes go up again by themselves
export function restRoot(k){const r=roots[k];if(!r)return;for(const n of KITS[k]?KITS[k].tex.map(x=>x[0]):[...TEX.map(x=>x[0]),...AO.map(a=>a+'_ao')])G.tex[n]?.dispose();const seen=new Set(),tx=t=>{if(t?.isTexture&&!seen.has(t)){seen.add(t);t.dispose()}};r.traverse(o=>{o.geometry?.dispose?.();for(const m of[].concat(o.material||[])){if(seen.has(m))continue;seen.add(m);for(const q in m)tx(m[q])}})}
const tl=new T.TextureLoader();
export const where={models:'models/',tex:'tex/'};
// a modest picture setting keeps the other theme's big pictures at half size: a quarter of the memory. fullTex() brings them back
const halved=new Map(),KEEP=['deck','view'];async function halve(t,n){const i=t.image;if(!Q[G.q]?.half||KEEP.includes(n)||i.width<1024)return;try{const b=await createImageBitmap(i,{resizeWidth:i.width/2,resizeHeight:i.height/2,resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'});halved.set(t,i);t.image=b}catch{}}
export function fullTex(){if(Q[G.q].half)return;for(const[t,i]of halved){t.image.close?.();t.dispose();t.image=i;t.needsUpdate=true}halved.clear()}
export const loadTex=(n,srgb)=>new Promise((ok,no)=>tl.load(`${where.tex}${n}.webp`,t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;t.anisotropy=8;G.tex[n]=t;ok(t)},undefined,()=>no(Error('picture '+n))));
export async function loadAll(on){let n=0;const N=TEX.length+AO.length+MODELS.length,tick=p=>p.then(v=>{on(++n/N);return v}),ld=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  await Promise.all([...TEX.map(([a,b])=>tick(loadTex(a,b))),...AO.map(a=>tick(loadTex(a+'_ao'))),...MODELS.map(m=>tick(new Promise((ok,no)=>ld.load(`${where.models}${m}.glb`,g=>{G.models[m]=g.scene;ok()},undefined,()=>no(Error('model '+m))))))])}
// the files of a theme of its own, from its own folder; pre: put before a model's name where the first theme has one of the same name
export const got=new Map();export function fetchKit(tex,models,sub,on=()=>{}){let n=0;const N=tex.length+models.length,ld=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),once=(k,f)=>{if(!got.has(k))got.set(k,f().catch(e=>{got.delete(k);throw e}));return got.get(k).then(()=>on(++n/N))};
  return Promise.all([...tex.map(([a,b])=>once('t'+a,()=>new Promise((ok,no)=>tl.load(`${where.tex}${sub}${a}.webp`,t=>{t.colorSpace=b?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;t.anisotropy=Q[G.q].phys?8:4;G.tex[a]=t;halve(t,a).then(ok)},undefined,()=>no(Error('picture '+a)))))),...models.map(m=>once('m'+m,()=>new Promise((ok,no)=>ld.load(`${where.models}${sub}${m}.glb`,g=>{G.models[sub+m]=g.scene;ok()},undefined,()=>no(Error('model '+m))))))])}
/* what every surface is made of: c colour, r roughness, m metal, cc shiny coat, t picture, n bumps, rep repeats, e glow */
const D={
  brick:{t:'brick',n:'brick_n',ns:.8,r:.88,rep:3.4},stone:{c:'#cfc8ba',r:.7,t:'marble',rep:1.1},marble:{c:'#fffaf0',r:.34,t:'marble',rep:1.6},concrete:{c:'#a9a59c',r:.85,t:'marble',rep:2.3},block:{c:'#d5d0c6',t:'block',n:'block_n',ns:.9,r:.9,rep:1.9},plaster:{c:'#e8dcc6',r:.72,t:'marble',rep:2},
  roof:{t:'roof',n:'roof_n',ns:1.1,r:.72,rep:4.2,c:'#c9d2dc'},trim:{c:'#f4f1ea',r:.45},door:{c:'#7d1f28',r:.35,cc:.6},wood:{c:'#c69a68',t:'walnut',n:'walnut_n',r:.55,rep:1.2},terra:{c:'#a9583a',r:.8},leaf:{c:'#3f6b34',r:.8},flower:{c:'#d8486a',r:.7},
  glasswarm:{c:'#3a2a17',r:.12,e:'#ffb765',ei:1.15},glassdark:{c:'#0c1116',r:.05,m:.25,env:1.5},brass:{c:'#c69a4b',r:.27,m:1,rt:1},gold:{c:'#ffc24d',r:.2,m:1,rt:1,env:1.25},bronze:{c:'#6d4a2c',r:.42,m:.9,rt:1},steel:{c:'#9aa0a5',r:.38,m:1,rt:1},chrome:{c:'#e9edf0',r:.07,m:1,env:1.25},iron:{c:'#3d4145',r:.42,m:.9,rt:1},alu:{c:'#b9bdc1',r:.36,m:1,rt:1},
  marbleblack:{t:'marbleblack',r:.2,rep:.7},black:{c:'#0b0b0c',r:.5},plastic:{c:'#1a1b1d',r:.6},rubber:{c:'#111112',r:.86},carpaint:{c:'#0d0e10',r:.38,m:.2,cc:1},whitepaint:{c:'#f3f3f0',r:.3,cc:1},navy:{c:'#172a4d',r:.45},crimson:{c:'#a5162b',r:.5},signwhite:{c:'#fff',r:.4,e:'#fff2d8',ei:.25},sign:{c:'#c01818',r:.4,e:'#ff2a1a',ei:1.5},
  lamp:{c:'#fff',r:.1,e:'#fff1cf',ei:1.1},lampglass:{c:'#fff3da',r:.2,e:'#ffcf85',ei:1.5},redlamp:{c:'#7d0c10',r:.15,e:'#ff1b14',ei:.5},copred:{c:'#b3121b',r:.12,e:'#ff1420',ei:.4,own:1},copblue:{c:'#1238b8',r:.12,e:'#1d52ff',ei:.4,own:1},beacon:{c:'#7a1010',e:'#ff2a1c',ei:2.6},
  facade:{t:'facade',et:'facade_e',e:'#fff',ei:1.5,r:.1,m:.35,rep:1.45,env:1.5},velvet:{c:'#5a1020',r:.95,sheen:'#c05068'},leather:{c:'#4a2616',n:'leather_n',ns:.55,r:.5,rep:5,cc:.15},maskleather:{c:'#141416',n:'leather_n',ns:.35,r:.42,rep:4,cc:.2},glove:{c:'#17181b',n:'leather_n',ns:.5,r:.42,rep:4.2,cc:.22},
  cash:{c:'#b9cfae',r:.8},band:{c:'#efe3c4',r:.7},stitch:{c:'#d9b27a',r:.8},teak:{c:'#ffce98',t:'walnut',r:.6,rep:3},water:{c:'#2f9fc4',r:.05},blanket:{c:'#dfe6ea',r:.95},porcelain:{c:'#f7f6f2',r:.16,cc:1},coffee:{c:'#2a1307',r:.12},ivory:{c:'#f5ecd9',r:.2,cc:.9},pip:{c:'#15110f',r:.4},pip1:{c:'#b5182c',r:.3},
  key:{c:'#1d1f22',r:.7},screen:{c:'#04110b',r:.2},sack:{c:'#b48f5e',t:'weave',n:'weave_n',ns:.8,r:.95,rep:3.2},rope:{c:'#8a6536',n:'weave_n',r:.9,rep:6},livery:{c:'#888',r:.3,cc:.9}};
// the same names in another theme: carved wooden dice, and a gold of its own
const OWN={sarawak:{ivory:{c:'#e8b87c',t:'walnut',n:'walnut_n',r:.42,rep:2.2,cc:.5},pip:{c:'#1a0e08',r:.4},pip1:{c:'#7d1f12',r:.35},gold:{c:'#ffc24d',r:.24,m:1,rt:1,env:1.2}}};
const reps={};const rtex=(n,rep)=>{if(!rep||rep===1)return G.tex[n];const k=n+rep;if(!reps[k]){const t=reps[k]=G.tex[n].clone();t.repeat.set(rep,rep);t.needsUpdate=true}return reps[k]};
export function mat(name,o={}){ // o: ao picture, col livery colour, uniq
  const own=OWN[G.kit]?.[name],key=[own?G.kit+'/'+name:name,o.ao||'',o.col||'',o.uniq||''].join('|');if(G.mats[key])return G.mats[key];const d=own||D[name]||{c:'#f0f'},ph=Q[G.q].phys&&(d.cc||d.sheen),p={color:o.col&&name==='livery'?o.col:d.c||'#fff',roughness:d.r??.6,metalness:d.m||0,name};
  if(d.t)p.map=rtex(d.t,d.rep);if(d.n){p.normalMap=rtex(d.n,d.rep);p.normalScale=new T.Vector2(d.ns||1,d.ns||1)}if(d.rt){p.roughnessMap=rtex('rough',2.2);p.roughness=d.r*1.6}if(d.e){p.emissive=d.e;p.emissiveIntensity=d.ei}if(d.et)p.emissiveMap=rtex(d.et,d.rep);if(o.ao){p.aoMap=G.tex[o.ao+'_ao'];p.aoMap.channel=1;p.aoMapIntensity=1}if(d.env)p.envMapIntensity=d.env;
  if(ph){if(d.cc){p.clearcoat=d.cc;p.clearcoatRoughness=.12}if(d.sheen){p.sheen=1;p.sheenColor=new T.Color(d.sheen);p.sheenRoughness=.5}}
  const m=ph?phyM(p):stdM(p);
  // the baked shade also darkens direct light a little, so corners look deep
  if(o.ao)m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.directDiffuse*=mix(1.,ambientOcclusion,.55);reflectedLight.directSpecular*=mix(1.,ambientOcclusion,.6);')};
  return G.mats[key]=m}
export function model(name,o={}){const m=(o.clone||(x=>x.clone(true)))(G.models[name]);const ao=AO.includes(name)?name:'';m.traverse(n=>{if(n.isMesh){n.material=mat(n.material.name,{ao:n.geometry.attributes.uv1?ao:'',col:o.col,uniq:o.uniq});n.castShadow=n.receiveShadow=true;if(n.isSkinnedMesh)n.frustumCulled=false}});const g=new T.Group();g.add(m);g.part=k=>m.getObjectByName(k);return g}
// ---------- the picture ----------
let still=0,R,sun,pm,fsq,rtA,rtB,size='';
export function initGfx(canvas,q,onlost){G.q=q;R?.dispose();rtA=rtB=fsq=null;size='';fitR=0;G.canvas=canvas;R=G.R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'default'});R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.32;R.shadowMap.enabled=true;R.shadowMap.type=lite()?T.PCFShadowMap:T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.info.autoReset=false;canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onlost?.()})}
let envS,roomM;export function lightEnv(){if(lite())return;pm?.dispose();pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(envS,.012,.1,100).texture;S.environmentIntensity=.62}
export function lightRoom(){
  const es=envS=new T.Scene(),room=G.tex.room;room.wrapS=T.RepeatWrapping;const sg=new T.SphereGeometry(40,48,24);const uv=sg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,1-uv.getX(i)+.25,1-uv.getY(i));
  es.add(new T.Mesh(sg,roomM=new T.MeshBasicMaterial({map:room,side:T.BackSide,color:new T.Color(2.6,2.6,2.6),toneMapped:false})));
  const pan=(w,h,p,c,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide,toneMapped:false}));m.position.set(...p);m.lookAt(0,0,0);es.add(m)};
  pan(13,13,[-9,24,5],'#ffd9a6',9);pan(22,3.2,[0,17,-25],'#a9c4ff',4.6);pan(3,16,[27,10,4],'#ffd2a0',3.2);pan(3,16,[-29,8,-6],'#ffc48a',2.2);
  lightEnv();
  const bg=new T.Mesh(sg,new T.MeshBasicMaterial({map:room,side:T.BackSide,depthWrite:false,color:new T.Color(.34,.34,.36)}));bg.scale.setScalar(1.6);bg.renderOrder=-9;S.add(bg);G.bg=bg;
  sun=G.sun=new T.DirectionalLight('#ffe2b8',3.1);sun.castShadow=!!Q[G.q].shadow;sun.shadow.mapSize.setScalar(Q[G.q].shadow||1024);sun.shadow.camera.near=1;sun.shadow.camera.far=44;sun.shadow.radius=2.2;S.add(sun,sun.target);G.sunDir=new T.Vector3(-.52,1,.34).normalize();
  S.add(lite()?new T.HemisphereLight('#e6e4f0','#7a5a40',1.5):new T.HemisphereLight('#c9d4ff','#3a2212',.32));G.flash=[0,1].map(()=>{const p=new T.PointLight('#fff',0,7,1.6);if(!lite())S.add(p);return p})}
// another theme's table stands in another room: t its picture, c how bright it lights, b how bright it is seen
export function setRoom(t,c,b){if(roomM.map===t)return;t.wrapS=T.RepeatWrapping;roomM.map=G.bg.material.map=t;roomM.color.setRGB(...c);G.bg.material.color.setRGB(...b);lightEnv();if(sun){sun.intensity=3.1}wake()}
// ---------- camera: x,y,z looked at, r how much is in view, yaw, pitch; flat 0..1 mixes in the view from straight above ----------
const D2=Math.PI/180;
export const cam={x:0,y:0,z:0,r:7,yaw:0,pitch:52,flat:0,user:0,lock:false};
export function placeCam(){const c=G.cam,w=G.w,h=G.h,I=G.inset,vw=Math.max(80,w-I.r),vh=Math.max(80,h-I.b-I.t),f=cam.flat,th=.235+(.105-.235)*f,k=Math.min(vw,vh),p=(cam.pitch+(89.9-cam.pitch)*f)*D2,y=cam.yaw*(1-f)*D2;
  let need=cam.r;if(cam.fitH){const vis=vh/k*cam.r;need=Math.max(cam.r,cam.fitH*Math.sin(p)*k/vh)}c.fov=2*Math.atan(th*h/k)/D2;const d=need/th;c.aspect=w/h;
  c.position.set(cam.x+Math.sin(y)*Math.cos(p)*d,cam.y+Math.sin(p)*d,cam.z+Math.cos(y)*Math.cos(p)*d);c.up.set(-Math.sin(y)*Math.sin(p),Math.cos(p),-Math.cos(y)*Math.sin(p));c.lookAt(cam.x,cam.y,cam.z);c.near=Math.max(.12,d*.12);c.far=d+75;
  c.setViewOffset(w,h,I.r/2,(I.b-I.t)/2,w,h);c.updateProjectionMatrix();c.updateMatrixWorld();G.dist=d;G.need=need;G.bg.position.copy(c.position).multiplyScalar(.4)}
let fitR=0;
function placeSun(j){let R0=Math.min(11.5,Math.max(1.6,G.need*1.9*(1+.5*Math.max(G.w,G.h)/Math.min(G.w,G.h)-.5)));R0=1.6*1.3**Math.ceil(Math.log(R0/1.6)/Math.log(1.3));R0=Math.min(R0,12);const s=sun.shadow.camera;if(R0!==fitR){fitR=R0;s.left=s.bottom=-R0;s.right=s.top=R0;s.updateProjectionMatrix();sun.shadow.normalBias=R0*.0016;sun.shadow.bias=-.0002}
  const q=2*R0/sun.shadow.mapSize.x*4,x=R0>=11?0:Math.round(cam.x/q)*q,z=R0>=11?0:Math.round(cam.z/q)*q;sun.target.position.set(x,0,z);sun.position.copy(G.sunDir).multiplyScalar(22);if(j){sun.position.x+=j[0];sun.position.z+=j[1]}sun.position.x+=x;sun.position.z+=z;sun.target.updateMatrixWorld()}
export function resize(){const w=G.w=G.canvas.clientWidth||G.w||innerWidth,h=G.h=G.canvas.clientHeight||G.h||innerHeight,pr=Math.min(devicePixelRatio||1,Q[G.q].dpr,Math.sqrt((Q[G.q].px||3.2e6)/(w*h))),k=[w,h,pr].join();if(k!==size){size=k;R.setPixelRatio(pr);R.setSize(w,h,false);dropRt();G.dirty=true}}
G.requality=()=>{size='';resize();still=99};
const dropRt=()=>{rtA?.dispose();rtB?.dispose();rtA=rtB=null};
let old=false;export function draw(){placeCam();placeSun();old=lite()&&G.frames%2===1;R.shadowMap.needsUpdate=!old;if(old)R.info.render.frame++;/* or three.js thinks that the joints are up to date, from the last shadow */R.setRenderTarget(null);R.info.reset();R.render(S,G.cam);G.frames++;still=0}
// When the picture has come to rest, it is drawn a few more times with the light and the camera moved by a hair, and the average is shown: soft shadows and clean edges. Then nothing is drawn at all.
const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=i/b|0}return r};
function refine(){const N=Q[G.q].refine;if(!N||still>=N||G.noRefine)return false;const w=R.domElement.width,h=R.domElement.height;
  if(!rtA){rtA=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType});rtB=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false});}
  if(!fsq){const add=new T.ShaderMaterial({uniforms:{t:{value:null},k:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;uniform float k;varying vec2 u;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(6.))*k,1.);}',blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,depthTest:false,depthWrite:false,toneMapped:false}),show=new T.ShaderMaterial({uniforms:{t:{value:null}},vertexShader:add.vertexShader,fragmentShader:'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',depthTest:false,depthWrite:false});
    fsq={add,show,mesh:new T.Mesh(new T.PlaneGeometry(2,2),add),cam:new T.OrthographicCamera(-1,1,1,-1,0,1)};fsq.mesh.frustumCulled=false}
  const i=still++,a=hal(i+1,2)*Math.PI*2,r=Math.sqrt(hal(i+1,3))*1.15;placeCam();const c=G.cam,v=c.view;v.offsetX+=hal(i+1,2)-.5;v.offsetY+=hal(i+1,3)-.5;v.offsetX+=(hal(i+1,2)-.5)*(1/R.getPixelRatio()-1);v.offsetY+=(hal(i+1,3)-.5)*(1/R.getPixelRatio()-1);c.updateProjectionMatrix();placeSun([Math.cos(a)*r,Math.sin(a)*r]);const rad=sun.shadow.radius;R.shadowMap.needsUpdate=true;R.setRenderTarget(rtA);R.info.reset();R.render(S,c);
  const au=R.autoClear;fsq.mesh.material=fsq.add;fsq.add.uniforms.t.value=rtA.texture;fsq.add.uniforms.k.value=1/N;R.setRenderTarget(rtB);R.autoClear=false;if(i===0){const cc=R.getClearColor(new T.Color()).clone();R.setClearColor(0,1);R.clear();R.setClearColor(cc,1)}R.render(fsq.mesh,fsq.cam);
  if(still>=N){fsq.mesh.material=fsq.show;fsq.show.uniforms.t.value=rtB.texture;R.setRenderTarget(null);R.render(fsq.mesh,fsq.cam);G.refined=(G.refined||0)+1}R.setRenderTarget(null);R.autoClear=au;return still<N}
// ---------- the clock ----------
let raf=0,last=0,prev=0,rest=0,gaps=[],hz=60;
export function wake(){G.dirty=true;rest=0;if(!raf&&!G.manual&&!G.off){last=prev=performance.now();raf=requestAnimationFrame(loop)}}
export function step(dt){let busy=false;for(const f of [...G.upd])if(f(dt)!==false)busy=true;return busy}
function loop(t){raf=0;const g=t-prev;prev=t;if(g>3&&g<100){gaps.push(g);if(gaps.length>=20){gaps.sort((a,b)=>a-b);hz=1000/gaps[5];gaps=[]}}
  if(document.hidden||G.off){return}
  const k=hz<=80?1:Math.ceil(hz/62);if(t-last<(k-.45)*1000/hz){raf=requestAnimationFrame(loop);return}
  const real=(t-last)/1000,dt=Math.min(Q[G.q].px?.14:.05,real);last=t;resize();let busy=true;try{busy=step(dt)}catch(e){console.error('scene: '+(e.stack||e));G.onSlip?.()}
  if(busy)rate(real);if(busy||G.dirty){G.dirty=false;rest=0;draw();raf=requestAnimationFrame(loop);return}
  rest+=dt;if(rest<.22){raf=requestAnimationFrame(loop);return}
  if(old){draw();old=false}if(refine())raf=requestAnimationFrame(loop)}
// how many pictures a second while something moves: over the last stretch, and the slowest second so far
const sp=G.fps={now:0,low:0,n:0,t:0};function rate(dt){if(dt>2)return;sp.n++;sp.t+=dt;if(sp.t>=1){sp.now=sp.n/sp.t;sp.low=sp.low?Math.min(sp.low,sp.now):sp.now;sp.n=sp.t=0;G.onRate?.(sp.now)}}
export const stillShot=()=>{while(refine());};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
