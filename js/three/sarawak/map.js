// The ring that shows, on the gold map, where a piece has just arrived.
import {T,G,wake} from '../gfx.js';
import {clamp} from '../time.js';
import {onMap} from './board.js';
let m=null,t=9;
function make(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,2,64,64,62);for(const[k,a]of[[0,1],[.16,1],[.22,.25],[.5,.12],[.56,.9],[.66,.9],[.72,.12],[1,0]])r.addColorStop(k,`rgba(255,255,255,${a})`);g.fillStyle=r;g.fillRect(0,0,128,128);const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;m=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:x,transparent:true,depthWrite:false,toneMapped:false,color:'#fff2c4'}));m.renderOrder=3;m.visible=false;G.root.add(m);
  G.upd.add(dt=>{if(!m.visible||t>1.6)return false;t+=dt;const k=clamp(t/1.6);m.scale.setScalar(.42+.9*Math.exp(-k*5)*(1+.4*Math.cos(k*16)));m.material.opacity=Math.min(1,k*6);return true})}
export function ringOn(s){if(!m)make();const p=onMap(s);m.position.set(p.x,.03,p.z);m.visible=true;t=0;m.scale.setScalar(1.4);wake()}
export const ringOff=()=>{if(m)m.visible=false};
