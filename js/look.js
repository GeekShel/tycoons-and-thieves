// The look of the board in use: its colours on the page, its card back, its sounds and its 3D table. Everything that follows the theme hangs on this one call.
import { snd } from './sound.js'; import { backs } from './pics.js';
let T = null; const L = [];
export const look = () => T, onLook = f => L.push(f);
export function useLook(t) { if (!t || t === T) return; T = t; document.documentElement.dataset.theme = t.look.css || ''; backs(t.look.css || ''); snd.theme(t.look); for (const f of L) f(t) }
