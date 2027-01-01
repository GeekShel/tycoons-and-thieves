// Play money of our own: a tall RM25 note with a longboat on a river, and a plain gold coin with a river swirl. Neither looks like real money.
import {lite,stdM,phyM,T} from '../gfx.js';
import {F1,F2,icon} from '../../pics.js';
const PI=Math.PI,W=720,HH=1160;
const river=(g,y0,n,col,a,amp=14,gap=26)=>{g.strokeStyle=col;for(let k=0;k<n;k++){g.globalAlpha=a*(1-k/n*.4);g.lineWidth=2.4;g.beginPath();for(let x=0;x<=W;x+=8){const y=y0+k*gap+Math.sin(x/70+k*.8)*amp+Math.sin(x/31+k*1.7)*amp*.25;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}g.globalAlpha=1};
const base=()=>{const c=document.createElement('canvas');c.width=W;c.height=HH;const g=c.getContext('2d'),r=g.createLinearGradient(0,0,0,HH);r.addColorStop(0,'#fbe9cf');r.addColorStop(.45,'#f3d2b0');r.addColorStop(1,'#e59f7c');g.fillStyle=r;g.fillRect(0,0,W,HH);return[c,g]};
const edge=g=>{g.strokeStyle='#5a2130';g.lineWidth=9;g.strokeRect(26,26,W-52,HH-52);g.lineWidth=2.5;g.strokeRect(42,42,W-84,HH-84)};
const INK='#5a2130',txt=(g,t,x,y,z,f,al='center',c=INK,w=600)=>{g.fillStyle=c;g.font=(f===F2?w+' ':'')+z+'px '+f;g.textAlign=al;g.textBaseline='alphabetic';g.fillText(t,x,y)};
function front(){const[c,g]=base();
  // sun, far hills, river
  const s=g.createRadialGradient(W/2,430,20,W/2,430,190);s.addColorStop(0,'#fff3d0');s.addColorStop(.55,'#f9c37a');s.addColorStop(1,'rgba(249,195,122,0)');g.fillStyle=s;g.fillRect(0,200,W,420);g.fillStyle='#f7b45e';g.beginPath();g.arc(W/2,440,104,0,7);g.fill();
  const hill=(y,h,col,q,f)=>{g.fillStyle=col;g.beginPath();g.moveTo(0,660);for(let x=0;x<=W;x+=6)g.lineTo(x,y-h*(.5+.5*Math.sin(x/f+q))-h*.35*Math.sin(x/f*2.3+q*2)-3*Math.sin(x/9+q));g.lineTo(W,660);g.fill()};hill(560,60,'#c98a7e',.6,95);hill(600,44,'#a7606a',2.4,120);hill(632,26,'#7f3f52',4.1,80);
  const w=g.createLinearGradient(0,630,0,900);w.addColorStop(0,'#f2b98a');w.addColorStop(.35,'#d98a78');w.addColorStop(1,'#a9566a');g.fillStyle=w;g.fillRect(0,636,W,270);for(let i=0;i<26;i++){g.fillStyle=`rgba(255,236,200,${.55-.018*i})`;const y=648+i*9.4,q=70+i*3;g.fillRect(W/2-q/2+Math.sin(i*2.1)*q*.28,y,q*(.5+.4*Math.abs(Math.sin(i*1.7))),3.2)}
  river(g,662,9,'#5a2130',.22,7,27);
  // the longboat, empty, with a small roof
  g.save();g.translate(W/2,765);g.fillStyle='#43162a';g.beginPath();g.moveTo(-300,-34);g.quadraticCurveTo(-210,16,-120,18);g.lineTo(150,18);g.quadraticCurveTo(245,14,312,-46);g.quadraticCurveTo(268,52,170,56);g.lineTo(-150,56);g.quadraticCurveTo(-250,50,-300,-34);g.fill();g.fillStyle='#6b2738';g.beginPath();g.moveTo(-120,18);g.lineTo(150,18);g.quadraticCurveTo(200,16,236,2);g.lineTo(230,12);g.quadraticCurveTo(190,28,150,28);g.lineTo(-130,28);g.fill();
  g.strokeStyle='#43162a';g.lineWidth=7;for(const x of[-92,-6,80]){g.beginPath();g.moveTo(x,18);g.lineTo(x,-46);g.stroke()}g.fillStyle='#43162a';g.beginPath();g.moveTo(-122,-40);g.quadraticCurveTo(-6,-92,112,-40);g.lineTo(104,-30);g.quadraticCurveTo(-6,-76,-114,-30);g.fill();g.lineWidth=6;g.beginPath();g.moveTo(190,-52);g.lineTo(236,74);g.stroke();g.beginPath();g.ellipse(241,86,9,22,-.34,0,7);g.fill();
  g.globalAlpha=.30;g.scale(1,-.45);g.translate(0,-190);g.fillStyle='#43162a';g.beginPath();g.moveTo(-290,-20);g.quadraticCurveTo(-210,16,-120,18);g.lineTo(150,18);g.quadraticCurveTo(245,14,300,-26);g.quadraticCurveTo(250,52,170,56);g.lineTo(-150,56);g.quadraticCurveTo(-250,50,-290,-20);g.fill();g.restore();
  g.fillStyle='#f6d9b9';g.fillRect(0,906,W,HH-906);river(g,930,8,'#b5546a',.30,10,26);edge(g);g.fillStyle='rgba(251,233,207,.92)';g.fillRect(44,44,W-88,178);
  txt(g,'City Bank',W/2,132,86,F1);txt(g,'Play money',W/2,196,50,F2,'center','#a33a4e',700);
  g.fillStyle='rgba(251,233,207,.94)';g.beginPath();g.ellipse(W/2,1010,196,84,0,0,7);g.fill();g.strokeStyle=INK;g.lineWidth=4;g.stroke();txt(g,'RM25',W/2,1045,104,F1);txt(g,'25',92,1098,56,F1,'left');txt(g,'25',W-92,1098,56,F1,'right');return c}
const tx=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
// what the scenes throw about: small notes, both sides the same picture, and small coins
export function makeMoney(){const g=new T.PlaneGeometry(.215,.345,1,6),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getY(i)*11)*.022);g.computeVertexNormals();const t=tx(front()),mat=stdM({map:t,side:T.DoubleSide,roughness:.8,emissive:'#fff',emissiveMap:t,emissiveIntensity:.24});
  const N=256,c=document.createElement('canvas');c.width=c.height=N;const k=c.getContext('2d');k.fillStyle='#ffc24d';k.fillRect(0,0,N,N);icon(k,'swirl',N/2+3,N/2+4,150,'#a8701a',9);icon(k,'swirl',N/2,N/2,150,'#ffe2a0',9);k.strokeStyle='#a8701a';k.lineWidth=8;k.beginPath();k.arc(N/2,N/2,104,0,7);k.stroke();
  const o={color:'#ffc24d',roughness:.27,metalness:lite()?0:.82,envMapIntensity:1.5,emissive:'#6b4208',emissiveIntensity:.3},R=.085,d=.016,coin=new T.Group(),rim=new T.Mesh(new T.CylinderGeometry(R,R,d,28,1,true),stdM(o)),fm=stdM({...o,color:'#fff',map:tx(c)});coin.add(rim);for(const s of[1,-1]){const f=new T.Mesh(new T.CircleGeometry(R,28).rotateX(-s*PI/2),fm);f.position.y=s*d/2;coin.add(f)}coin.traverse(e=>{e.castShadow=true});
  return{geo:g,mat,coin}}
