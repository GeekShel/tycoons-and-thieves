// Houses, the Rumah Panjai, the bank, the patrol boat, the winner's stand, gongs, keys and the old fort: one model each, with its own surface.
import {stdM,T,G} from '../gfx.js';
import {skin} from './animals.js';
const mt={};
export function thing(n){const g=new T.Group(),m=G.models['sarawak/'+n].getObjectByName('m_'+n).clone();mt[n]??=Object.assign(skin(n,{env:.8}),n==='gong'?{metalness:.85,envMapIntensity:1.5}:n==='keys'?{metalness:.7,envMapIntensity:1.3}:{});m.material=mt[n];m.castShadow=m.receiveShadow=true;g.add(m);g.m=m;return g}
// the four sights and the fort share one plain surface, coloured point by point
let mm;export function mark(n){mm??=stdM({vertexColors:true,roughness:.62,envMapIntensity:.7});const m=G.models['sarawak/marks'].getObjectByName('m_'+n).clone(),g=new T.Group();m.material=mm;m.castShadow=m.receiveShadow=true;g.add(m);return g}
