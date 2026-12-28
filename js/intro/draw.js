// Draws the ShelGeek intro at any moment t (seconds) on a 2D canvas. Pure: same t, same picture. No libraries.
// Upright screens end on the stacked logo (block above the name), sideways ones on the logo with the name beside the block.
import {S,G,EYE,TOP,RIGHT,LEFT,NAME} from './shape.js';
export const BG='#080b18';
const C={T:'#5B34C4',X:'#42209E',Y:'#20105C',S:'#63CDFF',G:'#3E8CFF',n:['#EEF4FF','#63CDFF'],e0:'#C9F6FF',e1:'#D7B4FF'};
// the block's own units inside the 915 x 452 logo
const K=1.2857,OX=201.9,OY=380.3,LW=915,LH=452,HALF=121.244,EDGE=171.464;
const TAU=Math.PI*2,rad=d=>d*Math.PI/180,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t;
const span=(t,a,d)=>clamp((t-a)/d);
const io=x=>x<.5?4*x*x*x:1-(-2*x+2)**3/2,out=x=>1-(1-x)**3,out5=x=>1-(1-x)**5,inn=x=>x*x*x,soft=x=>x*x*(3-2*x);
const back=(x,k=1.7)=>1+(k+1)*(x-1)**3+k*(x-1)**2;
const bump=(t,a,up,dn)=>t<a?0:t<a+up?soft((t-a)/up):Math.exp(-(t-a-up)/dn);
let mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},P2=globalThis.Path2D;
export function useCanvas(make,Path){mk=make;P2=Path;R=null}

// ---------- shapes, made once ----------
let R=null;
const pathOf=(cs,P=new P2())=>{for(const c of cs){c.forEach((p,i)=>i?P.lineTo(p[0],p[1]):P.moveTo(p[0],p[1]));P.closePath()}return P};
const flat=d=>{const o=[];let x=0,y=0;for(const m of d.matchAll(/([MLHVQ])([^MLHVQZ]*)/g)){const n=m[2].trim().split(/[ ,]+/).map(Number);
  if(m[1]==='H'){x=n[0];o.push([x,y])}else if(m[1]==='V'){y=n[0];o.push([x,y])}else if(m[1]==='Q')for(let i=0;i<n.length;i+=4){for(let k=1;k<=8;k++){const t=k/8,u=1-t;o.push([u*u*x+2*u*t*n[i]+t*t*n[i+2],u*u*y+2*u*t*n[i+1]+t*t*n[i+3]])}x=n[i+2];y=n[i+3]}
  else for(let i=0;i<n.length;i+=2){x=n[i];y=n[i+1];o.push([x,y])}}return o};
const cum=p=>{const l=[0];for(let i=1;i<p.length;i++)l.push(l[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return l};
// face squares: a runs away from the front edge, q runs down
const fromFace=(side,a,q)=>[side*a*HALF,-120-70*a+140*q];
// cube units (0 to 7) to picture units: right, down, towards the viewer
const iso=(x,y,z)=>[(x-y)*17.3205,-120+(x+y)*10-z*20,(x+y+z-10.5)*14.1421];
const boxes=cut=>{const o=[],add=(k,a,b)=>o.push({k,a,b,c:[0,1,2].map(i=>(a[i]+b[i])/2)});
  const run=(k,ax,lo,hi,f)=>{const n=cut?Math.max(1,Math.round((hi-lo)/cut)):1;for(let i=0;i<n;i++){const p=[...f],q=f.map(v=>v+1);p[ax]=lo+(hi-lo)*i/n;q[ax]=lo+(hi-lo)*(i+1)/n;add(k,p,q)}};
  run('post',2,3,6,[0,0,0]);const m=o.length;run('post',2,0,3,[0,0,0]);for(let i=m;i<o.length;i++)o[i].lie=1;o.at(-1).open=1;add('top',[0,0,6],[1,1,7]);run('side',2,0,7,[6,0,0]);run('side',2,0,7,[0,6,0]);run('front',2,0,6,[6,6,0]);o.at(-1).open=1;add('top',[6,6,6],[7,7,7]);
  for(const y of[0,6])for(const z of[0,6])if(y||z)run(z?'top':'low',0,1,6,[0,y,z]);for(const x of[0,6])for(const z of[0,6])if(x||z)run(z?'top':'low',1,1,6,[x,0,z]);
  return sort(o)};
// far to near. The one lie in the picture: the lower half of the back post goes in front of the front corner.
const front=b=>b.k==='top'&&b.c[0]+b.c[1]>6,hides=(A,B)=>[0,1,2].every(i=>A.b[i]>B.a[i]+1e-6);
const before=(A,B)=>front(A)&&(B.lie||B.k==='front')||!(A.k==='front'&&front(B))&&!(A.lie&&B.k==='top')&&!(A.lie&&B.k==='post'&&!B.lie)&&hides(B,A)&&!hides(A,B);
const hull=B=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<8;i++){const p=iso(i&1?B.b[0]:B.a[0],i&2?B.b[1]:B.a[1],i&4?B.b[2]:B.a[2]);a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])}return[a,b,c,d]};
const hits=(A,B)=>{const a=A.h??=hull(A),b=B.h??=hull(B);return a[0]<b[1]-.01&&b[0]<a[1]-.01&&a[2]<b[3]-.01&&b[2]<a[3]-.01};
const sort=o=>{const left=[...o],r=[];let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;while(left.length){const free=left.filter(b=>!left.some(a=>a!==b&&hits(a,b)&&before(a,b)));const pick=(free.length?free:left)[Math.floor(rnd()*(free.length||left.length))];r.push(pick);left.splice(left.indexOf(pick),1)}return r};

function ready(){
  if(R)return R;R={};
  R.S=pathOf(S);R.G=pathOf(G);R.T=pathOf(TOP);R.X=pathOf(RIGHT);R.Y=pathOf(LEFT);
  // one eye around its own middle, bottom at 0
  const xs=EYE[0].map(p=>p[0]);R.ex=(Math.min(...xs)+Math.max(...xs))/2;R.eye0=EYE.map(c=>c.map(p=>[p[0]-R.ex,p[1]+102.96]));R.eye=pathOf(R.eye0);R.ew=(Math.max(...xs)-Math.min(...xs))/2;
  R.win=new P2();for(const s of[-1,1]){[[1/7,1/7],[6/7,1/7],[6/7,6/7],[1/7,6/7]].forEach(([a,q],i)=>{const p=fromFace(s,a,q);i?R.win.lineTo(...p):R.win.moveTo(...p)});R.win.closePath()}
  R.out=pathOf([[[0,-260],[HALF,-190],[HALF,-50],[0,20],[-HALF,-50],[-HALF,-190]]]);
  R.name=NAME.map(([k,d])=>{const p=flat(d),x=p.map(q=>q[0]),y=p.map(q=>q[1]);return{k,p:new P2(d),pts:p,x0:Math.min(...x),x1:Math.max(...x),cx:(Math.min(...x)+Math.max(...x))/2,cy:(Math.min(...y)+Math.max(...y))/2,y1:Math.max(...y)}});
  R.boxes=boxes(0);
  // the glow: the block itself, blurred, kept small because a blur has no detail
  const k=.4,m=52,w=Math.ceil((HALF+m)*2*k),h=Math.ceil((280+2*m)*k),c=mk(w,h),x=c.getContext('2d',{willReadFrequently:true});x.setTransform(k,0,0,k,(HALF+m)*k,(260+m)*k);block(x,{});
  const im=x.getImageData(0,0,w,h),d=im.data,n=w*h,f=new Float32Array(n*4),g=new Float32Array(n*4),sg=11*k,r=Math.ceil(sg*3),ke=[];let sum=0;for(let i=-r;i<=r;i++){const v=Math.exp(-i*i/2/sg/sg);ke.push(v);sum+=v}
  for(let i=0;i<n;i++){const a=d[i*4+3]/255;f[i*4+3]=a;for(let j=0;j<3;j++)f[i*4+j]=d[i*4+j]*a}
  for(const[A,B,sx,sy]of[[f,g,1,0],[g,f,0,1]])for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)for(let j=0;j<4;j++){let v=0;for(let i=-r;i<=r;i++){const X=xx+i*sx,Y=yy+i*sy;if(X>=0&&Y>=0&&X<w&&Y<h)v+=A[(Y*w+X)*4+j]*ke[i+r]}B[(yy*w+xx)*4+j]=v/sum}
  for(let i=0;i<n;i++){const a=f[i*4+3];d[i*4+3]=a*255+.5;for(let j=0;j<3;j++)d[i*4+j]=a?f[i*4+j]/a:0}x.setTransform(1,0,0,1,0,0);x.putImageData(im,0,0);
  R.glow={c,x:-(HALF+m),y:-(260+m),w:w/k,h:h/k};
  return R}

// ---------- parts of the picture, all in block units ----------
const glow=(c,a)=>{if(a<=0)return;const g=R.glow;c.globalAlpha=Math.min(1,a);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(g.c,g.x,g.y,g.w,g.h);if(a>1){c.globalCompositeOperation='lighter';c.globalAlpha=a-1;c.drawImage(g.c,g.x,g.y,g.w,g.h);c.globalCompositeOperation='source-over'}c.globalAlpha=1};
const paint=(c,p,col,a=1,w=.8,rule='evenodd')=>{if(a<=0)return;c.globalAlpha=a;c.fillStyle=col;c.fill(p,rule);if(w){c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.stroke(p)}c.globalAlpha=1};
// open: 0 shut (a line of light) to 1. dx, dy: where the eyes look
function eyes(c,{open=1,dx=0,dy=0,a=1,clip=true}){
  if(a<=0)return;c.save();if(clip)c.clip(R.win);
  for(const s of[-1,1]){const o=Array.isArray(open)?open[s<0?0:1]:open;if(o==null)continue;c.save();c.translate(s*HALF/2+(R.ex+HALF/2)+dx,-102.96+dy);eye(c,o,a);c.restore()}c.restore()}
function eye(c,o,a=1){const h=Math.max(o,.1);c.save();c.scale(1+.06*(1-Math.min(o,1)),h);const g=c.createLinearGradient(-R.ew,-28.7,R.ew,0);g.addColorStop(0,C.e0);g.addColorStop(1,C.e1);c.globalAlpha=a;c.fillStyle=g;c.fill(R.eye,'evenodd');
  // shut, the arch is too thin to see through, so the gap closes
  if(o<.45){c.globalAlpha=a*clamp((.45-o)/.25);c.fillRect(-R.ew*.5,-9,R.ew,9)}c.restore();c.globalAlpha=1}
// the finished block, exactly as in the logo
function block(c,{T=1,X=1,Y=1,s=1,g=1,eye=1,dx=0,dy=0,ea=1}={}){paint(c,R.T,C.T,T);paint(c,R.X,C.X,X);paint(c,R.Y,C.Y,Y);eyes(c,{open:eye,dx,dy,a:ea});paint(c,R.S,C.S,s,0);paint(c,R.G,C.G,g,0)}
const inBlock=(c,f)=>{c.save();c.translate(OX,OY);c.scale(K,K);f();c.restore()};
const names=(c,a=1)=>{for(const g of R.name)paint(c,g.p,C.n[g.k],a,0,'nonzero')};
const line=(c,p,w,a,mid='#7ddcff',far='#2f7bff')=>{if(a<=0)return;c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';for(const[k,q,s]of[[7,.05,far],[4,.1,far],[2.2,.28,mid],[1,.95,'#e6fbff']]){c.globalAlpha=a*q;c.lineWidth=w*k;c.strokeStyle=s;c.stroke(p)}c.globalAlpha=1;c.globalCompositeOperation='source-over'};
const dot=(c,x,y,r,a,col='125,220,255')=>{if(a<=0)return;c.globalCompositeOperation='lighter';const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(235,252,255,${a})`);g.addColorStop(.12,`rgba(${col},${a*.75})`);g.addColorStop(.4,`rgba(${col},${a*.16})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.globalCompositeOperation='source-over'};
// a soft band of light crossing something
const sweep=(c,clip,x0,x1,y0,y1,p,a)=>{if(p<=0||p>=1)return;c.save();if(clip)c.clip(clip);c.globalCompositeOperation='lighter';const w=(x1-x0)*.22,x=mix(x0-w*2,x1+w*2,p),g=c.createLinearGradient(x-w,0,x+w,w*.7);g.addColorStop(0,'rgba(150,225,255,0)');g.addColorStop(.5,`rgba(190,240,255,${a})`);g.addColorStop(1,'rgba(150,225,255,0)');c.fillStyle=g;c.fillRect(x0,y0,x1-x0,y1-y0);c.restore()};
const wink=(t,at,d=.2)=>{const p=(t-at)/d;return p<=0||p>=1?1:Math.abs(2*p-1)**1.6};

// ---------- 1. one line ----------
// G from the end of its bar, over the roof, then S: one path, never lifted, never drawn twice
function wire(){
  if(R.wire)return R.wire;const pts=[];
  const face=(side,P,r)=>{const o=[];P.forEach((p,i)=>{const a=P[i-1],b=P[i+1];if(!a||!b||!p[2]){o.push(p);return}const q=p[2],A=Math.hypot(a[0]-p[0],a[1]-p[1]),B=Math.hypot(b[0]-p[0],b[1]-p[1]),s=[p[0]+(a[0]-p[0])*q/A,p[1]+(a[1]-p[1])*q/A],e=[p[0]+(b[0]-p[0])*q/B,p[1]+(b[1]-p[1])*q/B];for(let k=0;k<=10;k++){const t=k/10,u=1-t;o.push([u*u*s[0]+2*u*t*p[0]+t*t*e[0],u*u*s[1]+2*u*t*p[1]+t*t*e[1]])}});
    const d=[];o.forEach((p,i)=>{if(i){const l=o[i-1],n=Math.ceil(Math.hypot(p[0]-l[0],p[1]-l[1])/.04);for(let k=1;k<=n;k++)d.push([mix(l[0],p[0],k/n),mix(l[1],p[1],k/n)])}else d.push(p)});return d.map(p=>({f:p,side,p:fromFace(side,p[0],p[1])}))};
  const g=face(1,[[.585,.5],[.9375,.5,.05],[.9375,.9375,.05],[.0625,.9375,.05],[.0625,.0625,.05],[.9375,.0625]]),
    s=face(-1,[[.0625,.0625],[.9375,.0625,.05],[.9375,.5,.2],[.0625,.5,.2],[.0625,.9375,.05],[.9375,.9375,.05],[.9375,.765]]);
  const roof=[[HALF,-190],[0,-260],[-HALF,-190],[0,-120]],r=[];roof.forEach((p,i)=>{if(!i)return r.push({p});for(let k=1;k<=16;k++)r.push({p:[mix(roof[i-1][0],p[0],k/16),mix(roof[i-1][1],p[1],k/16)]})});
  pts.push(...g,...r,...s);const l=cum(pts.map(p=>p.p));return R.wire={pts,l,L:l.at(-1),g:g.length,s0:g.length+r.length}}
const upTo=(W,s0,s1,add)=>{let on=false;for(let i=0;i<W.pts.length;i++){if(W.l[i]<s0)continue;if(W.l[i]>s1){if(on&&i){const t=(s1-W.l[i-1])/(W.l[i]-W.l[i-1]||1);add([mix(W.pts[i-1].p[0],W.pts[i].p[0],t),mix(W.pts[i-1].p[1],W.pts[i].p[1],t)],false)}break}add(W.pts[i].p,!on);on=true}};
const at=(W,s)=>{let r=W.pts[0].p;upTo(W,Math.max(0,s-40),s,p=>r=p);return r};
function ribbons(c,W,s){ // S and G as far as the line has gone, in their true shape
  for(const[side,p,col]of[[1,R.G,C.G],[-1,R.S,C.S]]){let on=false;const q=new P2();for(let i=0;i<W.pts.length;i++){const k=W.pts[i];if(k.side!==side)continue;if(W.l[i]>s)break;on?q.lineTo(k.f[0],k.f[1]):q.moveTo(k.f[0],k.f[1]);on=true}if(!on)continue;
    c.save();c.clip(p,'evenodd');c.transform(side*HALF,-70,0,140,0,-120);c.lineWidth=.23;c.lineJoin='miter';c.lineCap='butt';c.strokeStyle=col;c.stroke(q);c.restore()}}
// the block being drawn: a = the line starts, d = how long it runs, fill = the beams light up, post = the last post climbs
function drawn(c,t,o){
  const W=wire(),run=span(t,o.a,o.d),e=mix(run,soft(run),.75),s=e*W.L,F=o.fill,cool=1-soft(span(t,F,.55));
  if(o.under){ // without the post first, then the post climbs from the front corner to the back one
    const fT=soft(span(t,F,.4)),fX=soft(span(t,F+.08,.4)),fY=soft(span(t,F+.16,.4)),full=soft(span(t,F,.25)),up=soft(span(t,o.post,.36));for(const b of R.boxes)if(b.k!=='post')cube(c,b,v=>v,{T:fT,X:fX,Y:fY});
    if(up>0){c.save();c.beginPath();c.rect(-30,-120-up*110,60,400);c.clip();let on=0;for(const b of R.boxes){if(b.k==='post')on=1;if(on)cube(c,b,v=>v,{})}c.restore();
      if(up<1){const y=-120-up*110;dot(c,0,y,46,.9*Math.sin(Math.PI*up)**.5)}}
    if(full<1)ribbons(c,W,Math.max(0,s-W.L*.045));paint(c,R.S,C.S,full,0);paint(c,R.G,C.G,full,0);return}
  // the line itself, bright at the tip, cooling behind it
  if(s>0&&cool>0){const p=new P2();upTo(W,0,s,(q,m)=>m?p.moveTo(...q):p.lineTo(...q));line(c,p,2.2,cool*.75);const tip=new P2();upTo(W,Math.max(0,s-110),s,(q,m)=>m?tip.moveTo(...q):tip.lineTo(...q));line(c,tip,3,cool*(1-run**8))}
  const q=at(W,s),a=soft(span(t,0,.28))*(1-soft(span(t,F+.1,.25)));dot(c,q[0],q[1],mix(26,58,soft(span(t,.05,.35)))*(1+.1*Math.sin(t*22)*(1-run)),a)}
// ---------- 1b. one line, and the eyes float in ----------
// line, block, name, then the tops of the two e's in Geek drift over and become the eyes.
// On an upright screen the name stands under a big block, so the face is large when it wakes, and it stays that way: it ends on the stacked logo.
// the stacked logo: the same block and the same letters, both lines centred under the block
export const STACK={s:.8,gap:40,cy:(46+406+40+324.2*.8)/2,h:360+40+324.2*.8,w:463.4*.8};
const lines=()=>R.lines??=[0,1].map(k=>{const g=R.name.filter(n=>n.k===k);return(g[0].x0+g[3].x1)/2}),under=(k,x,y)=>[OX+(x-lines()[k])*STACK.s,406+STACK.gap+(y-64.8)*STACK.s],tallFit=(w,h)=>Math.min(w*.84/STACK.w,h*.8/STACK.h);
export const upright=(w,h)=>h>w;
const stacked=c=>{for(const g of R.name){const a=under(g.k,0,0);c.save();c.translate(a[0],a[1]);c.scale(STACK.s,STACK.s);paint(c,g.p,C.n[g.k],1,0,'nonzero');c.restore()}};
const FL={a:.22,d:1.6,fill:1.76,post:2.0,lock:2.36,name:2.42,lift:[3.12,3.34],fly:1.2,blink:4.98,settle:5.12,move:.78};
function v4(c,t,L){
  const o=FL,up=L.stack,B=io(span(t,2.36,.75)),p=span(t,o.settle,o.move),E=io(p),land=o.lift.map(x=>x+o.fly);
  // where the name stands: beside the block as in the logo, or under it as in the stacked logo
  const place=(g,x,y)=>up?under(g.k,x,y):[x,y],ns=up?STACK.s:1,big=up?tallFit(L.w,L.h):L.lock*Math.min(1.16,L.w*.97/(880*L.lock));
  // upright: a slow lean in while the eyes fly, then it drops back and lands
  const lean=up?.04*soft(span(t,3.0,1.4))*(1-back(span(t,o.settle,.4),1.4)):0,kick=bump(t,o.lock,.02,.09),z=up?mix(L.hero,big,B)*(1+lean):mix(mix(L.hero,big,B),L.lock,E);
  L.cam(c,up?OX:mix(OX,mix(LW/2-14,LW/2,E),B),(up?mix(LH/2,STACK.cy,B):LH/2)+kick*2,z*(1+.012*kick));
  // the name comes out from behind the block: sideways, or downwards when it stands under it
  if(t>o.name){const out=span(t,o.name+.9,.01)<1;c.save();if(out){c.beginPath();up?c.rect(-900,OY+20*K+6,3000,2000):c.rect(OX+HALF*K+8,-200,2000,900);c.clip()}
    R.name.forEach((g,i)=>{const k=i%4,q=span(t,o.name+k*.05+g.k*.07,.62);if(q<=0)return;const m=1-out5(q),a=place(g,0,0);c.save();c.translate(a[0],a[1]);c.scale(ns,ns);c.translate(up?0:-190*m,up?-150*m:0);paint(c,g.p,C.n[g.k],soft(clamp(q*2.2)),0,'nonzero');c.restore()});c.restore()}
  // the eyes on their way. mel: how far each has sunk in behind the S and the G
  const fl=[0,1].map(i=>span(t,o.lift[i],o.fly)),mel=fl.map(q=>soft(span(q,.84,.16))),wk=wink(t,o.blink,.24),wake=bump(t,land[1]-.06,.14,.5);
  const spot=fl.map((q,i)=>{const g=R.name[5+i],w=soft(span(t,o.lift[i]-.24,.24)),a=place(g,g.cx,344.2-7*w),b=[OX+K*((i?1:-1)*HALF/2+R.ex+HALF/2),OY-102.96*K],s0=(g.x1-g.x0)/2/R.ew*ns;
    // up out of the letter first, then a long level drift, and a small settle at the end
    const h=up?soft(q):soft(span(q,.2,.8)),v=up?mix(soft(q),q,.15):soft(span(q,0,.5)),bow=up?(i?1:-1)*26*Math.sin(Math.PI*q):0,bob=3.2*Math.sin(q*Math.PI*3)*(1-q)*(q>0?1:0),sink=2.4*bump(t,land[i]-.03,.1,.12);
    return{x:mix(a[0],b[0],h)+bow,y:mix(a[1],b[1],v)+bob*(up?.6:1)+sink,s:mix(s0,K,soft(q))*(1+.1*Math.sin(Math.PI*q)),r:(up?(i?.1:-.1):-.13)*Math.sin(Math.PI*q),w,q}});
  inBlock(c,()=>{
    glow(c,.75*soft(span(t,o.fill,.7))+.35*bump(t,o.lock,.04,.25)+.22*bump(t,land[0],.12,.3)+.5*wake+(up?.3*bump(t,o.settle+.22,.12,.22):0));
    if(t<o.lock)drawn(c,t,{...o,under:1});
    else{const ins=spot.map((s,i)=>mel[i]>0?s:null);paint(c,R.T,C.T);paint(c,R.X,C.X);paint(c,R.Y,C.Y);
      c.save();c.clip(R.win);ins.forEach((s,i)=>{if(!s)return;c.save();c.translate((s.x-OX)/K,(s.y-OY)/K);c.rotate(s.r);c.scale(s.s/K,s.s/K);eye(c,wk,mel[i]);c.restore()});c.restore();paint(c,R.S,C.S,1,0);paint(c,R.G,C.G,1,0)}
    drawn(c,t,o);sweep(c,R.out,-HALF,HALF,-260,20,span(t,land[1]-.02,.7),.26)});
  spot.forEach((s,i)=>{const a=s.w*(1-mel[i]);if(a<=0)return;dot(c,s.x,s.y-14*s.s,82*s.s/K,.36*a);c.save();c.translate(s.x,s.y);c.rotate(s.r);c.scale(s.s,s.s);const rim=a*clamp(Math.min(s.q*6,(up?.86-s.q:.7-s.q)*5));if(rim>0){c.globalAlpha=rim*.8;c.strokeStyle=BG;c.lineWidth=5.5;c.lineJoin='round';c.stroke(R.eye);c.globalAlpha=1}eye(c,1,a);c.restore()})}

// ---------- solid beams, seen from anywhere ----------
const FACES=[['X',1,[1,3,7,5]],['Xn',-1,[0,4,6,2]],['Y',1,[2,6,7,3]],['Yn',-1,[0,1,5,4]],['T',1,[4,5,7,6]],['Tn',-1,[0,2,3,1]]],SH={...C,Xn:'#2c1674',Yn:'#4a27ad',Tn:'#170a45'};
function cube(c,b,turn,{T=1,X=1,Y=1,move=[0,0,0],push=0,edge=0,fog=0,cap=0}={}){
  const p=[];for(let i=0;i<8;i++){const q=iso((i&1?b.b[0]:b.a[0])+move[0],(i&2?b.b[1]:b.a[1])+move[1],(i&4?b.b[2]:b.a[2])+move[2]);q[2]+=push;p.push(turn(q))}
  for(const[k,,f]of FACES){if(k==='T'&&b.open&&!cap)continue;const[a,d,e]=f.map(i=>p[i]);if((d[0]-a[0])*(e[1]-a[1])-(d[1]-a[1])*(e[0]-a[0])<=.01)continue;const al=k[0]==='T'?T:k[0]==='X'?X:Y;if(al<=0)continue;
    c.beginPath();f.forEach((i,j)=>j?c.lineTo(p[i][0],p[i][1]):c.moveTo(p[i][0],p[i][1]));c.closePath();c.globalAlpha=al;c.fillStyle=c.strokeStyle=SH[k];c.lineWidth=.8;c.lineJoin='round';c.fill();c.stroke();if(fog>0){c.globalAlpha=al*fog;c.fillStyle=BG;c.fill()}
    if(edge>0){c.globalAlpha=al*edge*(1-fog);c.strokeStyle='#8f7bff';c.lineWidth=1.1;c.stroke()}}c.globalAlpha=1}

export const prepare=()=>{ready();wire()};
const WIDE={dur:6,settle:5.92},TALL={dur:5.7,settle:6.3}; // the pictures move until settle, and it may leave from dur on
export const times=(w,h)=>upright(w,h)?TALL:WIDE;
// draws one whole picture. w, h in CSS pixels
export function draw(c,w,h,t,dpr=1){
  ready();const V=times(w,h),L={w,h,stack:upright(w,h),lock:Math.min(w*.88/LW,h*.62/LH),hero:Math.min(w*.66/(HALF*2*K),h*.62/(280*K)),cam:(c,x,y,s)=>{c.translate(w/2,h/2);c.scale(s,s);c.translate(-x,-y)}};
  c.setTransform(dpr,0,0,dpr,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle=BG;c.fillRect(0,0,w,h);
  c.save();if(t<V.settle)v4(c,Math.max(0,t),L);else{if(L.stack)L.cam(c,OX,STACK.cy,tallFit(w,h));else L.cam(c,LW/2,LH/2,L.lock);inBlock(c,()=>{glow(c,.75);block(c,{})});if(L.stack)stacked(c);else names(c)}c.restore()}
