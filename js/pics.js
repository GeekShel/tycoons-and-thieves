// Little pictures and card faces, drawn here (the look from the mock-up). One back for every card; the front's metal edge shows how rare it is.
const P=(g,d)=>{g.beginPath();const t=d.match(/[MLQCZA]|-?[\d.]+/g);let i=0,n=()=>+t[i++];while(i<t.length){const c=t[i++];if(c==='M')g.moveTo(n(),n());else if(c==='L')g.lineTo(n(),n());else if(c==='Q')g.quadraticCurveTo(n(),n(),n(),n());else if(c==='C')g.bezierCurveTo(n(),n(),n(),n(),n(),n());else if(c==='A'){const x=n(),y=n(),r=n(),a=n(),b=n();g.moveTo(x+r*Math.cos(a),y+r*Math.sin(a));g.arc(x,y,r,a,b)}else g.closePath()}};
const st=(g,d)=>{P(g,d);g.stroke()},fi=(g,d,r)=>{P(g,d);g.fill(r||'nonzero')};
export const ICON={
  Mudwick:g=>{fi(g,'M14 84 L14 48 L34 60 L34 48 L54 60 L54 26 L64 26 L66 60 L72 60 L72 34 L82 34 L86 84 Z');st(g,'M59 20 Q50 12 60 8 Q74 4 82 12')},
  'Pebble Bay':g=>{fi(g,'M50 16 C78 16 90 42 82 58 L58 78 L42 78 L18 58 C10 42 22 16 50 16 Z');g.globalCompositeOperation='destination-out';for(const x of[26,38,50,62,74])st(g,`M50 78 L${x} 24`);g.globalCompositeOperation='source-over';fi(g,'M38 78 L62 78 L58 88 L42 88 Z')},
  Cogford:g=>{g.beginPath();for(let i=0;i<20;i++){const a=(i+.5)*Math.PI/10,r=(i>>0)%2?40:30;for(const d of[-.13,.13]){const x=50+Math.cos(a+d)*r,y=50+Math.sin(a+d)*r;i||d>0?g.lineTo(x,y):g.moveTo(x,y)}}g.closePath();g.moveTo(63,50);g.arc(50,50,13,0,7,true);g.fill('evenodd')},
  'Saffron Hills':g=>{fi(g,'A50 40 15 0 6.3');for(let i=0;i<9;i++){const a=Math.PI+i*Math.PI/8;st(g,`M${50+21*Math.cos(a)} ${40+21*Math.sin(a)} L${50+30*Math.cos(a)} ${40+30*Math.sin(a)}`)}fi(g,'M6 84 Q28 44 50 70 Q72 40 94 84 Z')},
  'Lilac Cross':g=>{for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*.4;g.beginPath();g.ellipse(50+Math.cos(a)*21,46+Math.sin(a)*21,18,12,a,0,7);g.fill()}g.globalCompositeOperation='destination-out';fi(g,'A50 46 7 0 6.3');g.globalCompositeOperation='source-over';st(g,'M50 70 Q50 84 56 94')},
  Snowmere:g=>{for(let i=0;i<6;i++){g.save();g.translate(50,50);g.rotate(i*Math.PI/3);st(g,'M0 0 L0 -40');st(g,'M-11 -36 L0 -25 L11 -36');st(g,'M-9 -23 L0 -14 L9 -23');g.restore()}},
  'Neon Point':g=>{fi(g,'M58 6 L22 56 L46 56 L38 94 L78 40 L53 40 Z')},
  Goldenreach:g=>{fi(g,'M12 74 L8 30 L30 50 L50 18 L70 50 L92 30 L88 74 Z');fi(g,'M13 80 L87 80 L86 90 L14 90 Z');for(const[x,y]of[[8,26],[50,13],[92,26]])fi(g,`A${x} ${y} 6 0 6.3`)},
  'Harbour Ferry':g=>{fi(g,'M8 60 L92 60 L80 80 L20 80 Z');fi(g,'M24 42 L74 42 L80 56 L24 56 Z');fi(g,'M40 24 L52 24 L54 38 L40 38 Z');st(g,'M6 90 Q17 82 28 90 Q39 98 50 90 Q61 82 72 90 Q83 98 94 90')},
  'Night Train':g=>{fi(g,'M24 20 Q50 4 76 20 L82 64 Q50 84 18 64 Z M34 28 L48 28 L48 46 L32 46 Z M52 28 L66 28 L68 46 L52 46 Z M27 58 L37 58 L37 64 L27 64 Z M63 58 L73 58 L73 64 L63 64 Z','evenodd');st(g,'M30 78 L16 94 M70 78 L84 94 M26 86 L74 86')},
  'Sky Shuttle':g=>{g.save();g.translate(50,50);g.rotate(.7);fi(g,'M0 -46 Q10 -34 9 -14 L42 10 L42 20 L9 10 L7 32 L18 40 L18 46 L0 41 L-18 46 L-18 40 L-7 32 L-9 10 L-42 20 L-42 10 L-9 -14 Q-10 -34 0 -46 Z');g.restore()},
  'Motorway Tolls':g=>{fi(g,'M36 10 L64 10 L92 92 L8 92 Z M47 18 L53 18 L54 32 L46 32 Z M45 42 L55 42 L56 58 L44 58 Z M43 68 L57 68 L59 88 L41 88 Z','evenodd')},
  'Solar Farm':g=>{fi(g,'M26 42 L88 42 L78 86 L10 86 Z');g.globalCompositeOperation='destination-out';st(g,'M22 57 L86 57 M17 71 L82 71 M44 40 L34 88 M66 40 L58 88');g.globalCompositeOperation='source-over';fi(g,'A32 20 11 0 6.3');for(let i=0;i<8;i++){const a=i*.785;st(g,`M${32+15*Math.cos(a)} ${20+15*Math.sin(a)} L${32+20*Math.cos(a)} ${20+20*Math.sin(a)}`)}},
  'Data Centre':g=>{for(const y of[12,40,68])fi(g,`M16 ${y} L84 ${y} L84 ${y+22} L16 ${y+22} Z M24 ${y+8} L30 ${y+8} L30 ${y+14} L24 ${y+14} Z M36 ${y+8} L42 ${y+8} L42 ${y+14} L36 ${y+14} Z M52 ${y+9} L78 ${y+9} L78 ${y+13} L52 ${y+13} Z`,'evenodd')},
  // our coin: a keyhole in the middle
  coin:g=>{fi(g,'A50 50 44 0 6.3');g.globalCompositeOperation='destination-out';g.lineWidth=4;st(g,'A50 50 35 0 6.3');fi(g,'A50 42 9 0 6.3');fi(g,'M46 44 L54 44 L59 68 L41 68 Z');g.globalCompositeOperation='source-over'},
  // Make or Break: a crown cracked down the middle, one half standing, the other falling to pieces
  crown:g=>{fi(g,'M47 78 L10 78 L4 30 L25 50 L45 14 L50 23 L43 36 L52 46 L42 58 L50 68 Z');fi(g,'M10 83 L46 83 L43 92 L10 92 Z');fi(g,'A4 25 5 0 6.3');fi(g,'A44 9 5.5 0 6.3');
    g.save();g.translate(56,6);g.rotate(.17);fi(g,'M2 78 L7 66 L-1 58 L9 47 L0 36 L7 24 L4 16 L26 50 L38 38 L36 60 L24 66 L32 74 L33 80 Z');g.restore();g.save();g.translate(88,36);g.rotate(.7);fi(g,'M-7 -9 L8 -11 L4 9 L-5 7 Z');fi(g,'A2 -21 4.6 0 6.3');g.restore();g.save();g.translate(72,92);g.rotate(.22);fi(g,'M-20 -5 L16 -5 L20 4 L-17 4 Z');g.restore();fi(g,'M90 62 L97 66 L91 72 Z')},
  Start:g=>{fi(g,'M50 6 L88 40 L66 40 L66 92 L34 92 L34 40 L12 40 Z')},
  mask:g=>{fi(g,'M4 34 Q26 18 50 32 Q74 18 96 34 Q96 66 72 70 Q58 70 50 56 Q42 70 28 70 Q4 66 4 34 Z M18 44 Q28 36 40 47 Q30 58 18 44 Z M82 44 Q72 36 60 47 Q70 58 82 44 Z','evenodd')},
  safehouse:g=>{fi(g,'M50 8 L94 46 L82 46 L82 90 L18 90 L18 46 L6 46 Z M50 44 L58 50 L56 62 L60 76 L40 76 L44 62 L42 50 Z','evenodd')},
  siren:g=>{fi(g,'M28 74 L28 50 C28 20 72 20 72 50 L72 74 Z');fi(g,'M18 78 L82 78 L82 90 L18 90 Z');g.lineWidth=6;st(g,'M50 16 L50 4 M22 28 L13 19 M78 28 L87 19 M14 52 L3 50 M86 52 L97 50')}};
const p=(g,d)=>g.fill(new Path2D(d),'evenodd'),s=(g,d,w=5)=>{g.lineWidth=w;g.stroke(new Path2D(d))},cut=(g,f)=>{g.globalCompositeOperation='destination-out';f();g.globalCompositeOperation='source-over'};
Object.assign(ICON,{
  bill:g=>{p(g,'M20 8 H80 V92 L70 84 L60 92 L50 84 L40 92 L30 84 L20 92 Z M32 24 H68 V31 H32 Z M32 40 H68 V47 H32 Z M32 56 H54 V63 H32 Z')},
  tools:g=>{g.save();g.translate(50,50);g.rotate(-.7);p(g,'M-7 -20 H7 V44 Q7 48 0 48 Q-7 48 -7 44 Z M-26 -42 H18 Q28 -42 28 -30 L18 -24 H-26 Z');g.restore();s(g,'M70 40 L88 88',9)},
  scales:g=>{s(g,'M50 10 V86 M28 90 H72 M16 26 H84',6);p(g,'M18 28 L4 60 H32 Z M18 38 L25 56 H11 Z M82 28 L68 60 H96 Z M82 38 L89 56 H75 Z');p(g,'M3 62 H33 Q30 76 18 76 Q6 76 3 62 Z M67 62 H97 Q94 76 82 76 Q70 76 67 62 Z')},
  wallet:g=>{p(g,'M22 30 L66 12 L72 30 Z M34 30 L78 20 L82 30 Z');p(g,'M12 34 Q8 34 8 40 V80 Q8 88 16 88 H84 Q92 88 92 80 V42 Q92 34 84 34 Z M66 54 H92 V70 H66 Q58 62 66 54 Z M72 58 a4.500 4.500 0 1 0 .1 0 Z')},
  laptop:g=>{p(g,'M18 16 H82 Q86 16 86 20 V66 H14 V20 Q14 16 18 16 Z M22 24 V58 H78 V24 Z');p(g,'M4 72 H96 L92 82 Q91 85 87 85 H13 Q9 85 8 82 Z');p(g,'M42 40 V36 a8 8 0 0 1 16 0 V40 H61 V54 H39 V40 Z M46 40 H54 V36 a4 4 0 0 0 -8 0 Z')},
  house:g=>{p(g,'M50 10 L90 44 H80 V80 H60 V58 H42 V80 H20 V44 H10 Z M66 14 H76 V30 L66 22 Z');s(g,'M8 92 H70 M62 85 L72 92 L62 99',5)},
  land:g=>{p(g,'M50 34 L94 56 L50 78 L6 56 Z');p(g,'M6 62 L50 84 L94 62 V70 L50 92 L6 70 Z');s(g,'M50 50 V12',5);p(g,'M52 10 L78 19 L52 29 Z')},
  case:g=>{p(g,'M36 26 V18 Q36 12 42 12 H58 Q64 12 64 18 V26 H86 Q92 26 92 32 V50 H8 V32 Q8 26 14 26 Z M42 26 H58 V18 H42 Z');p(g,'M8 55 H42 V62 H58 V55 H92 V80 Q92 86 86 86 H14 Q8 86 8 80 Z')},
  flame:g=>{p(g,'M52 4 C58 24 84 36 80 64 C78 82 64 94 50 94 C34 94 20 82 20 64 C20 50 30 44 32 30 C40 36 42 42 42 48 C52 38 54 22 52 4 Z M52 52 C50 62 38 66 38 76 C38 84 44 88 50 88 C58 88 63 82 62 74 C61 66 54 62 52 52 Z')},
  cards:g=>{g.save();g.translate(38,54);g.rotate(-.28);p(g,'M-22 -34 H18 Q22 -34 22 -30 V30 Q22 34 18 34 H-18 Q-22 34 -22 30 Z');g.restore();cut(g,()=>{g.save();g.translate(62,50);g.rotate(.18);p(g,'M-28 -40 H28 V40 H-28 Z');g.restore()});g.save();g.translate(62,50);g.rotate(.18);p(g,'M-22 -34 H18 Q22 -34 22 -30 V30 Q22 34 18 34 H-18 Q-22 34 -22 30 Z M0 -12 a10 10 0 1 0 .1 0 Z M-4 4 H4 L7 20 H-7 Z');g.restore()},
  cuffs:g=>{s(g,'M50 60 a20 20 0 1 0 -40 0 a20 20 0 1 0 40 0',8);s(g,'M92 44 a20 20 0 1 0 -40 0 a20 20 0 1 0 40 0',8);s(g,'M36 36 Q48 14 62 24',5);p(g,'M22 34 H40 V42 H22 Z M62 60 H80 V68 H62 Z')},
  dog:g=>{p(g,'M22 14 L38 22 Q50 18 62 22 L78 14 L80 44 Q78 58 68 64 L62 82 Q50 90 38 82 L32 64 Q22 58 20 44 Z M36 40 a4 4 0 1 0 .1 0 Z M64 40 a4 4 0 1 0 .1 0 Z M42 62 Q50 57 58 62 L50 71 Z');p(g,'M24 86 Q50 100 76 86 L74 94 Q50 106 26 94 Z')},
  shield:g=>{p(g,'M50 6 L88 20 V48 Q86 78 50 95 Q14 78 12 48 V20 Z M46 28 V44 H30 V54 H46 V72 H54 V54 H70 V44 H54 V28 Z')},
  lens:g=>{s(g,'M66 40 a26 26 0 1 0 -52 0 a26 26 0 1 0 52 0',8);s(g,'M60 60 L90 90',13);p(g,'M28 34 Q34 24 44 25 Q34 30 33 40 Z')}});
Object.assign(ICON,{
  letter:g=>{p(g,'M8 24 H92 V80 H8 Z M16 32 L50 58 L84 32 Z M16 40 V72 H84 V40 L50 66 Z')},
  uturn:g=>{s(g,'M74 88 V44 Q74 18 50 18 Q26 18 26 44 V62',12);p(g,'M6 58 H46 L26 86 Z')},
  cake:g=>{p(g,'M14 56 Q14 48 22 48 H78 Q86 48 86 56 V66 Q74 74 68 66 Q59 76 50 66 Q41 76 32 66 Q26 74 14 66 Z M14 74 Q26 80 32 74 Q41 82 50 74 Q59 82 68 74 Q74 80 86 74 V90 H14 Z M47 26 H53 V46 H47 Z M50 6 Q58 16 50 24 Q42 16 50 6 Z M27 30 H33 V46 H27 Z M30 12 Q37 20 30 28 Q23 20 30 12 Z M67 30 H73 V46 H67 Z M70 12 Q77 20 70 28 Q63 20 70 12 Z')},
  cup:g=>{p(g,'M14 34 H72 V62 Q72 82 54 82 H32 Q14 82 14 62 Z');s(g,'M74 42 H80 Q90 42 90 52 Q90 64 74 64',7);s(g,'M30 26 Q24 18 30 10 M44 26 Q38 18 44 10 M58 26 Q52 18 58 10',5);p(g,'M8 87 H80 V93 H8 Z')},
  briefcase:g=>ICON.case(g),
  jet:g=>ICON['Sky Shuttle'](g),yacht:g=>ICON['Harbour Ferry'](g),
  van:g=>{p(g,'M6 26 H66 Q72 26 75 31 L88 50 Q94 52 94 58 V72 H86 A10 10 0 0 0 66 72 H36 A10 10 0 0 0 16 72 H6 Z M66 34 H58 V50 H78 Z');p(g,'M26 64 a8 8 0 1 0 .1 0 Z M76 64 a8 8 0 1 0 .1 0 Z')},
  skyscraper:g=>{p(g,'M48 2 H52 V14 H62 V28 H72 V92 H28 V28 H38 V14 H48 Z M36 36 V44 H44 V36 Z M56 36 V44 H64 V36 Z M36 52 V60 H44 V52 Z M56 52 V60 H64 V52 Z M36 68 V76 H44 V68 Z M56 68 V76 H64 V68 Z')},
  safe:g=>{p(g,'M10 12 H90 V84 H82 V92 H70 V84 H30 V92 H18 V84 H10 Z M20 22 V74 H80 V22 Z');s(g,'M66 48 a16 16 0 1 0 -32 0 a16 16 0 1 0 32 0 M50 32 V64 M34 48 H66',6)},
  handcuffs:g=>ICON.cuffs(g),
  hotel:g=>{p(g,'M16 24 H84 V92 H58 V74 H42 V92 H16 Z M26 34 V44 H38 V34 Z M44 34 V44 H56 V34 Z M62 34 V44 H74 V34 Z M26 52 V62 H38 V52 Z M44 52 V62 H56 V52 Z M62 52 V62 H74 V52 Z M10 12 H90 V20 H10 Z')},
  home:g=>{p(g,'M50 10 L92 48 H82 V90 H18 V48 H8 Z')}});
// the pieces' logos come with the theme, as a shape or as one of the pictures here
export const logos=L=>{for(const q of L)if(q.logo)ICON[q.id]=g=>p(g,q.logo)};
export function icon(g,n,x,y,s,col,lw=5){const c=document.createElement('canvas');c.width=c.height=Math.ceil(s);const k=c.getContext('2d');k.scale(s/100,s/100);k.fillStyle=k.strokeStyle=col;k.lineWidth=lw;k.lineCap=k.lineJoin='round';(ICON[n]||ICON.coin)(k);g.drawImage(c,x-s/2,y-s/2)}
export const F1='"Abril Fatface",Georgia,serif',F2='"Barlow Condensed","Arial Narrow",sans-serif';
const TIER={Common:['#e3e8ed','#8a939d'],Uncommon:['#6fdca0','#1c7444'],Rare:['#7dbbff','#164f98'],Legendary:['#ffdc78','#ad7610']};
const CRACK=[[.52,0],[.46,.11],[.57,.20],[.44,.33],[.55,.45],[.42,.57],[.54,.68],[.45,.80],[.56,.90],[.48,1]];
export function halves(g,x,y,w,h,al=1){const p=CRACK.map(([a,b])=>[x+a*w,y+b*h]);g.save();g.globalAlpha=al;let gr=g.createLinearGradient(x,y,x+w*.6,y+h);gr.addColorStop(0,'#0e6b52');gr.addColorStop(1,'#063528');g.fillStyle=gr;g.beginPath();g.moveTo(x,y);p.forEach(q=>g.lineTo(...q));g.lineTo(x,y+h);g.fill();gr=g.createLinearGradient(x+w*.4,y,x+w,y+h);gr.addColorStop(0,'#b2182f');gr.addColorStop(1,'#4d0812');g.fillStyle=gr;g.beginPath();g.moveTo(x+w,y);p.forEach(q=>g.lineTo(...q));g.lineTo(x+w,y+h);g.fill();g.restore();return p}
export const crackLine=(g,p,w)=>{g.lineWidth=w;g.lineJoin='miter';g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()};
const BG={crime:['#a3152b','#3d0610'],protection:['#0f6d55','#052a20'],event:['#8a5a12','#2c1a05']},KN={crime:'Crime',protection:'Protection',event:'Event'};
export function face(card,w=512){const c={t:card.name,k:card.type==='keep'?'event':card.type,R:card.rarity,i:card.pic,d:card.text},h=w*1.42|0,cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d'),t=TIER[c.R],b=BG[c.k]||BG.event;let r=g.createLinearGradient(0,0,w,h);r.addColorStop(0,t[0]);r.addColorStop(.35,t[1]);r.addColorStop(.5,t[0]);r.addColorStop(.72,t[1]);r.addColorStop(1,t[0]);g.fillStyle=r;g.fillRect(0,0,w,h);const m=w*.045;
  const rr=(x,y,W,H,q)=>{g.beginPath();g.roundRect(x,y,W,H,q)};g.fillStyle='#f6efe0';rr(m,m,w-2*m,h-2*m,w*.035);g.fill();const ph=h*.52;g.save();rr(m*1.7,m*1.7,w-3.4*m,ph,w*.02);g.clip();r=g.createRadialGradient(w/2,ph*.48,w*.05,w/2,ph*.5,w*.62);r.addColorStop(0,b[0]);r.addColorStop(1,b[1]);g.fillStyle=r;g.fillRect(0,0,w,ph+m*2);g.globalAlpha=.13;g.strokeStyle='#fff';g.lineWidth=w*.006;for(let i=0;i<36;i++){const a=i*Math.PI/18;g.beginPath();g.moveTo(w/2+Math.cos(a)*w*.27,ph*.55+Math.sin(a)*w*.27);g.lineTo(w/2+Math.cos(a)*w*.8,ph*.55+Math.sin(a)*w*.8);g.stroke()}g.globalAlpha=1;g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(w/2,ph*.88,w*.22,w*.03,0,0,7);g.fill();icon(g,c.i,w/2,ph*.53,w*.44,'#ffe2a6');g.restore();
  g.fillStyle='#231a14';g.textAlign='center';g.textBaseline='middle';let fs=w*.118;g.font=`${fs}px ${F1}`;const N=[c.t];if(g.measureText(c.t).width>w*1.12){const x=c.t.split(' ');let k=1,best=1e9;for(let i=1;i<x.length;i++){const m=Math.max(...[x.slice(0,i),x.slice(i)].map(a=>g.measureText(a.join(' ')).width));if(m<best){best=m;k=i}}N.splice(0,1,x.slice(0,k).join(' '),x.slice(k).join(' '));fs=w*.096;g.font=`${fs}px ${F1}`}const tw=Math.max(...N.map(x=>g.measureText(x).width));if(tw>w*.82){fs*=w*.82/tw;g.font=`${fs}px ${F1}`}N.forEach((x,i)=>g.fillText(x,w/2,h*(N.length>1?.648:.665)+i*fs*1.02));const D=N.length>1?h*.020:0;g.font=`600 ${w*.070}px ${F2}`;const L=[];let l='';for(const x of c.d.split(' ')){const n=l?l+' '+x:x;if(l&&g.measureText(n).width>w*.78){L.push(l);l=x}else l=n}L.push(l);L.forEach((x,i)=>g.fillText(x,w/2,h*.765+D+i*w*.077));
  g.font=`600 ${w*.060}px ${F2}`;g.fillStyle='#6b5b49';g.fillText(KN[c.k]+' · '+c.R,w*.5,h*.930);return cv}
let back='';export const backs=k=>back=k;
export function cardBack(w,DECK,kind=back){if(kind==='sarawak')return backSarawak(w,DECK);const h=w*1.42|0,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),p=halves(g,0,0,w,h);g.strokeStyle='#f0c062';g.save();g.globalAlpha=.16;for(let i=0;i<30;i++){const a=i*Math.PI/15;g.lineWidth=w*.005;g.beginPath();g.moveTo(w/2+Math.cos(a)*w*.33,h*.44+Math.sin(a)*w*.33);g.lineTo(w/2+Math.cos(a)*w*.60,h*.44+Math.sin(a)*w*.60);g.stroke()}g.restore();crackLine(g,p,w*.013);g.lineWidth=w*.016;g.strokeRect(w*.06,w*.06,w*.88,h-w*.12);g.lineWidth=w*.005;g.strokeRect(w*.095,w*.095,w*.81,h-w*.19);
  icon(g,'crown',w/2,h*.44,w*.60,'#ffd27a');g.fillStyle='#ffe0a0';g.textAlign='center';g.textBaseline='middle';g.font=`${w*.118}px ${F1}`;g.fillText(DECK,w/2,h*.80);return c}
import{SARAWAK,back as backSarawak}from'./pics-sarawak.js';Object.assign(ICON,SARAWAK);
const memo={},url=(k,f)=>memo[k]??=f().toDataURL();
export const pic=(n,col='#21170d',size=96)=>url('i'+n+col+size,()=>{const c=document.createElement('canvas');c.width=c.height=size;icon(c.getContext('2d'),n,size/2,size/2,size,col);return c});
export const faceURL=(card,w=420)=>url('f'+card.name+card.text+w,()=>face(card,w));
export const backURL=(name,w=420)=>url('b'+back+w,()=>cardBack(w,name));
