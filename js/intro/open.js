// Opens the game with the ShelGeek intro. It starts by itself as soon as this file is here, over the game, which goes on loading behind it.
// index.html decides if it plays (class "opening"): each time the game is opened, not when the same page is loaded again.
// The game never waits for it: main.js only asks when the pictures have stopped moving, so that the heavy 3D work doesn't make them stutter.
import { playIntro } from './play.js';
const root = document.documentElement, sound = { wide: 'audio/shelgeek.mp3', tall: 'audio/shelgeek-tall.mp3' }, bar = document.querySelector('meta[name=theme-color]'), green = bar?.content;
const allowed = () => { try { return localStorage.getItem('tt.fx') !== 'false' } catch { return true } }; // the game's own switch: Sound effects
const after = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
let go, rest, board = null; const loaded = new Promise(r => go = r); export const still = new Promise(r => rest = r), ready = b => { board = b; go() }; // b: when the 3D board (or the flat one) is there
async function play(box, o) { if (bar) bar.content = '#080b18'; try { return await playIntro({ box, sound: allowed() ? sound : null, ...o }) } catch { } finally { box?.remove(); root.classList.remove('opening'); if (bar) bar.content = green } }
const box = document.getElementById('intro');
// if the game is slow to load, the logo waits for it, up to 8 seconds; then up to 1.5 more for the 3D board and its first picture, so that the fade is smooth and shows the finished title
const until = async () => { await Promise.race([loaded, after(8000)]); await Promise.race([after(1500), (async () => { await board; await frame(); await frame(); await frame() })().catch(() => { })]) };
export const done = root.classList.contains('opening') && box ? play(box, { until, onStill: rest }) : Promise.resolve(box?.remove());
done.then(rest);
export const again = o => { const b = document.createElement('div'); b.id = 'intro'; root.classList.add('opening'); document.body.append(b); return play(b, o) };
