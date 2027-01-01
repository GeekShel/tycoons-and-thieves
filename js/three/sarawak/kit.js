// The Sarawak table as a whole: what it needs, how it is built, and which scenes it plays. view.js asks for this file when the theme is wanted.
import * as CITY from '../scenes.js';
import {G,fetchKit,setRoom,lite} from '../gfx.js';
import {PL} from '../board.js';
import * as W from '../world.js';
import {setMoney} from '../fx.js';
import {KITS} from '../list.js';
import * as BO from './board.js';
import * as SH from './show.js';
import {fly,hide} from './fly.js';
import {initPieces} from './pieces.js';
import {makeMoney} from './money.js';
import {ringOff} from './map.js';
const L=KITS.sarawak;let money=null;
export const load=on=>fetchKit(L.tex.filter(([,,x])=>!x||!lite()),L.models,L.sub,on);
// where things are on this board
const PLACES={BANK:{x:-1.9,y:.5,z:3.30},DECK:{x:2.02,z:2.90},USED:{x:3.42,z:2.90},UP:{a:1.95,b:3.05,y:1.05,z:3.0},DICE:{x:.05,z:2.72},REST:[[-3.45,2.95],[-2.95,3.2]],WIN:.55};
const{arson,grab,heist,arrest,release,stay,pickpocket,hack,plant,scam,cardThief,win}=SH;
export const kit={fns:{...CITY,fly,arson,grab,heist,arrest,release,stay,pickpocket,hack,plant,scam,cardThief,win},
  build(){Object.assign(PL,PLACES);BO.buildBoard();BO.furnish();initPieces();BO.out.tidy=()=>{SH.tidy();hide()};return BO.out},
  enter(){Object.assign(PL,PLACES);setMoney(money??=makeMoney());setRoom(G.tex.view,[1.25,1.22,1.18],[.62,.62,.62])},
  spaces(){BO.buildSpaces();W.newSpaces()},leave(){ringOff();BO.dropSpaces()},
  title:L=>L?{x:-.9,y:.3,z:2.9,r:2.7,pitch:21,yaw:-20}:{x:-.2,y:.2,z:2.9,r:2.7,pitch:28,yaw:-14}};
