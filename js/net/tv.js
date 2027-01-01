// The TV's own screens: the code to scan, who plays, and the small menu for the remote. The board itself is table.js. A TV has no seat and never hosts.
import { h, btn, sheet, shut, sheetOpen, flip, pick } from '../kit.js'; import { COL } from '../board.js'; import { code } from './qr.js'; import { show } from './tvlink.js'; import { set, keep, picture, sound, flyFlip } from '../settings.js'; import { snd } from '../sound.js'; import { possessive } from '../words.js'; import { app, VERSION } from '../app.js'; import { lang } from '../lang.js'; import { useLook } from '../look.js'; import { LOGO_URL } from '../pics-sarawak.js';
const ua = navigator.userAgent, wait = ms => new Promise(r => setTimeout(r, ms)), face = p => h('img', { className: 'face', src: `img/${p}.webp`, alt: '' });
export const isTv = /[?&]tv\b/.test(location.search) || !/[?&]phone\b/.test(location.search) && /Tizen|SMART-TV|SmartTV/i.test(ua);
if (isTv) document.documentElement.classList.add('tv');
let o = null, run = 0, qr = null, awayAt = 0, note = '';
// x: {room(), mesh(), front, show(w), T}
export function start(x) { o = x; document.body.classList.add('tv'); loop(++run); draw() }
const host = () => o.room()?.book?.host, near = () => { const p = host(); return !!p && o.mesh().linked(p) }, hostName = () => { const r = o.room(); return r?.book ? r.names(r.book.host) : 'The host' };
// a fresh code is on the screen whenever the host's phone isn't linked
async function loop(me) {
  for (; me === run;) {
    const r = o.room(); if (!r) { await wait(300); continue } if (r.mode === 'over' && !near()) { awayAt ||= Date.now(); if (Date.now() - awayAt > 5000) return o.restart(); await wait(400); continue } const play = r.mode === 'play'; if (near()) { awayAt = 0; if (qr) { qr = null; draw() } await wait(400); continue } if (play) { awayAt ||= Date.now(); if (Date.now() - awayAt < 7000) { await wait(400); continue } }
    let S; const m = o.mesh(), l = m.make('first'); try { S = await show(l) } catch (e) { m.drop(l); note = 'No network found. Put the TV on the home Wi-Fi, or on a phone’s hotspot.'; qr = null; draw(); await wait(3000); continue }
    note = ''; qr = await code(S.text); draw(); let got = null; S.wait().then(v => got = v, () => got = false); while (got === null && me === run && m === o.mesh() && !near()) await wait(200); S.close(); if (got) { note = 'A phone answers. One moment.'; draw(); for (let i = 0; i < 60 && l.state !== 'linked'; i++) await wait(250); note = '' } if (!l.pid && l.state !== 'linked') m.drop(l); else await wait(1500);
  }
}
export const stop = () => { run++; qr = null; if (sheetOpen()?.tag === 'tv') shut(true) };
const steps = L => h('ol', { className: 'steps' }, ...L.map(t => h('li', {}, t)));
const tools = () => h('div', { className: 'tvtools' }, !snd.on && btn('Turn on sound', () => { snd.start(); draw() }, 'gold'), full() && btn('Full screen', () => { snd.start(); whole() }), btn('Settings', () => { menu() }), !near() && btn('Play on this TV alone', () => location.replace(location.pathname + '?phone')));
const full = () => document.fullscreenEnabled && !document.fullscreenElement, whole = () => document.documentElement.requestFullscreen().catch(() => { }); document.addEventListener('fullscreenchange', () => o && draw());
// everything but the board
export function draw() {
  const r = o?.room(); if (!r) return; const play = ['play', 'over'].includes(r.mode), linked = near();
  if (play) { // over the board
    const s = sheetOpen(); if (qr && !linked) { if (s?.tag !== 'tv' || s.qr !== qr) { sheet(`${possessive(hostName())} phone is out of reach`, h('div', { className: 'tvscan' }, qr, h('div', {}, h('p', { className: 'big' }, 'It comes back by itself when its screen is on.'), h('p', {}, 'If it doesn’t: on that phone, open Menu, Players and phones, then “Scan the TV”.'), h('p', { className: 'warn' }, note))), { kind: 'wide', tag: 'tv', locked: true }); sheetOpen().qr = qr } } else if (s?.tag === 'tv') shut(true); return;
  }
  if (['tv', 'over'].includes(sheetOpen()?.tag)) shut(true); o.show('setup'); const L = r.lobby?.seats || []; if (r.lobby) useLook(r.T); const own = linked && r.lobby && r.T.look.css === 'sarawak';
  o.front.replaceChildren(h('div', { className: 'tvhome' }, linked ? h('div', { className: 'tvseats' }, ...L.map(s => h('div', { className: 'seat slim', style: { '--k': COL[s.piece] } }, face(s.piece), h('div', {}, h('b', {}, s.name), h('small', {}, s.kind === 'human' ? s.pid === host() ? 'Hosts the game' : 'On their own phone' : 'Computer'))))) : qr || h('div', { className: 'qr empty' }, h('p', {}, note || 'Making a code')),
    h('div', { className: 'tvtext' }, own && h('img', { className: 'sign', src: LOGO_URL, alt: '' }), h('h1', {}, 'Tycoons ', h('i', {}, '&'), ' Thieves'), h('p', { className: 'tag' }, 'This TV shows the board. The phones are the controls.'), linked && h('p', { className: 'big' }, `Linked. Waiting for ${hostName()} to start the game.`), linked && r.lobby && h('p', {}, `The board: ${lang(r.T).label}`), !linked && steps(['Put the TV and the phones on the same Wi-Fi. It needs no internet.', 'On the host’s phone: New game, On several phones, then “Show the board on a TV”.', 'Scan this code.']), note && qr && !linked && h('p', { className: 'warn' }, note), tools(), h('p', { className: 'foot' }, `Created by ShelGeek. Version ${VERSION}. `, { yes: 'Opens without internet. ', saving: 'Saving it for offline play. ', no: '' }[app.saved], getting()))));
}
export const speed = () => { const f = picture.speed?.(); return f ? f.text : picture.state === 'flat' ? 'Flat board' : picture.state === 'loading' ? 'Getting the 3D board ready' : '' };
const getting = () => picture.state === 'loading' ? speed() : '';
// the menu for the remote
export function menu() {
  const f = picture.speed?.(); sheet('TV settings', [h('div', { className: 'menu' }, flip('Music', set.music, v => { snd.start(); keep('music', v); sound() }), flip('Sound effects', set.fx, v => { snd.start(); keep('fx', v); sound() }), flip('Fast animations', set.fast, v => { keep('fast', v); picture.fast?.(v) }, 'Halves the waiting'), flyFlip(),
    h('div', { className: 'row' }, h('span', {}, 'Picture', h('small', {}, 'Auto picks what this TV can draw. A change to or from Best opens the page again, and a phone has to scan once more')), pick([['auto', 'Auto'], ['best', 'Best'], ['light', 'Light'], ['lighter', 'Lighter'], ['flat', 'Flat']], set.tvq, v => { const was = set.tvq; keep('tvq', v); picture.level?.(v, was) }, 'Picture')),
    full() && btn('Full screen', () => { shut(); whole() }), f && h('p', { className: 'fine' }, f.text), h('p', { className: 'fine' }, `Version ${VERSION}`))], { tag: 'tvmenu' });
}
