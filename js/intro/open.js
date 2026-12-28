// Opens the game with the ShelGeek intro. It starts by itself as soon as this file is here, over the game, which goes on loading behind it.
// index.html decides if it plays (class "opening"): each time the game is opened, not when the same page is loaded again.
// The game never waits for it: main.js only asks when the pictures have stopped moving, so that the heavy 3D work doesn't make them stutter.
import { playIntro } from './play.js';
const root = document.documentElement, sound = { wide: 'audio/shelgeek.mp3', tall: 'audio/shelgeek-tall.mp3' };
// The phone's own strip at the top (time, battery) takes the page's theme colour: the intro's dark blue while it plays, then, along with the fade, the title's dark green
const bar = document.querySelector('meta[name=theme-color]'), BLUE = [8, 11, 24], GREEN = [12, 23, 20], tint = k => { if (bar) bar.content = '#' + BLUE.map((v, i) => Math.round(v + (GREEN[i] - v) * k).toString(16).padStart(2, '0')).join('') };
const turn = async ms => { for (let i = 1; i <= 6; i++) { await after(ms / 7); tint(i / 6) } };
const allowed = () => { try { return localStorage.getItem('tt.fx') !== 'false' } catch { return true } }; // the game's own switch: Sound effects
const after = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
let go, rest, board = null; const loaded = new Promise(r => go = r); export const still = new Promise(r => rest = r), ready = b => { board = b; go() }; // b: when the 3D board (or the flat one) is there
async function play(box, o) { tint(0); let t = null; try { return await playIntro({ box, sound: allowed() ? sound : null, onFade: ms => t = turn(ms), ...o }) } catch { } finally { box?.remove(); root.classList.remove('opening'); await t; tint(1) } }
const box = document.getElementById('intro');
// if the game is slow to load, the logo waits for it, up to 8 seconds; then up to 1.5 more for the 3D board and its first picture, so that the fade is smooth and shows the finished title
const until = async () => { await Promise.race([loaded, after(8000)]); await Promise.race([after(1500), (async () => { await board; await frame(); await frame(); await frame() })().catch(() => { })]) };
export const done = root.classList.contains('opening') && box ? play(box, { until, onStill: rest }) : Promise.resolve(box?.remove());
done.then(rest);
export const again = o => { const b = document.createElement('div'); b.id = 'intro'; root.classList.add('opening'); document.body.append(b); return play(b, o) };
