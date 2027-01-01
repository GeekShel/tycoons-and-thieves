// The table: replays what the rules decided, and asks the person whose move it is.
import * as R from './rules.js'; import { decide } from './computer.js'; import { h, $, btn, num, sheet, shut, sheetOpen, redraw, onSheet, store, flip } from './kit.js'; import { Board, COL } from './board.js'; import { words, threat, possessive } from './words.js'; import { pic, faceURL, backURL } from './pics.js'; import { snd } from './sound.js'; import { settings, set, keep, picture } from './settings.js'; import * as Deal from './deal.js'; import { lang } from './lang.js'; import { useLook } from './look.js';
let T, W = lang(), s, V, B, UI, log = [], left = 0, busy = false, skip = false, wake = null, last = 0, acc = 0, line = '', tint = '', queue = Promise.resolve(), alive = 0, okay = null, pending = false;
// linked phones: net is this phone's end of the shared game (net/play.js), or null when everybody plays on this one
let net = null, inbox = [], feeding = false, askedAt = -1;
export const opt = { get fast() { return set.fast }, x: 1 }; // x: only the automatic tests change it
let D3 = null, mus = 0; export const use3D = m => { D3 = m; if (s) board() }; // m: the 3D board, or null for the flat one
const wait = ms => skip ? Promise.resolve() : new Promise(r => { const t = setTimeout(done, ms * opt.x * (opt.fast ? .5 : 1)); function done() { clearTimeout(t); if (wake === done) wake = null; r() } wake = done });
const P = i => s.players[i], here = i => i >= 0 && (net ? net.seats.includes(i) : P(i).kind === 'human'), people = () => s.players.filter(p => p.alive && p.kind === 'human' && here(p.id)), secretMode = () => people().length > 1;
const brain = () => { const w = s.ask?.who; if (w === undefined || w < 0) return null; const p = P(w); return p.kind !== 'human' ? p.kind : s.turn.cpu && w === s.turn.p ? 'normal' : null };
const img = (p, cls = '') => h('img', { className: 'face ' + cls, src: `img/${p.piece}.webp`, alt: '' });
const coin = n => W.money === 'rm' ? h('span', { className: 'coin rm' }, W.m(n)) : h('span', { className: 'coin' }, num(n)); // money on its own: the first theme has a coin for it, others write it out

// ---------- start, save, stop ----------
export function start(theme, game, ui, saved, link = null) {
  T = theme; W = lang(T); useLook(T); s = game; UI = ui; net = link; inbox = []; feeding = false; askedAt = -1; alive++; const me = alive; log = saved?.log || []; left = saved?.left ?? s.cfg.timer * 1000; busy = false; skip = false; line = saved?.line || ''; tint = ''; okay = null; last = performance.now(); acc = 0; pending = false; queue = Promise.resolve();
  V = view(); flying = false; board(); clock(); if (!net) save(); if (s.over) return net ? arrive() : UI.over(T, s);
  if ((saved ? saved.fly : !net) && (set.fly || B.quiet && net.tv)) return opening(me, saved?.r).then(() => { if (me === alive) net ? arrive() : loop(me) });
  if (net) arrive(); else loop(me);
}
// ---------- before the first turn: a short flight over the board, and the pieces arrive at Start. It is no part of the game: no clock runs, and a tap skips it ----------
let flying = false;
async function opening(me, r) {
  flying = busy = feeding = true; skip = false; const say1 = line; line = B.quiet ? 'Watch the TV' : ''; tint = ''; say(); panel(); buttons();
  try { if (B.quiet) { B.mid.replaceChildren(h('div', { className: 'mine1' }, ...people().map(p => h('div', {}, h('img', { src: `img/${p.piece}.webp`, alt: '' }), h('b', {}, p.name)))), h('p', { className: 'big' }, 'Watch the TV')); await net.done(r) } else if (B.three && B.hasFly) { document.body.classList.add('flyby'); await B.fly() } else await slide() } catch (e) { console.warn('opening: ' + (e.stack || e)) }
  document.body.classList.remove('flyby'); if (me !== alive) return; if (snd.want !== 'table') snd.play('table'); flying = busy = feeding = skip = false; line = say1; last = performance.now(); if (B.quiet) B.mid.replaceChildren(); V = view(); all(); panel(); buttons(); if (net && inbox.length) await pump();
}
// the same on the flat board, in 4 seconds: the board slides past and the pieces hop onto Start
async function slide() {
  const bd = B.bd, [sx, sy] = B.center(0), x = opt.x * (opt.fast ? .5 : 1), still = matchMedia('(prefers-reduced-motion:reduce)').matches, to = (cx, cy, k) => `scale(${k}) translate(${50 - cx}%,${50 - cy}%)`, L = []; if (!bd.animate) return; B.root.classList.add('sliding');
  if (!still) L.push(bd.animate([{ transform: to(78, 22, 2.1), easing: 'ease-in-out' }, { transform: to(24, 22, 2.1), offset: .28, easing: 'ease-in-out' }, { transform: to(Math.max(24, sx), Math.min(76, sy), 2.1), offset: .5 }, { transform: to(Math.max(24, sx), Math.min(76, sy), 2.1), offset: .8, easing: 'ease-in-out' }, { transform: to(50, 50, 1) }], { duration: 4000 * x }));
  B.tok.forEach((t, i) => { const d = { delay: (1900 + i * 200) * x, duration: 420 * x, fill: 'backwards' }; L.push(t.animate([{ translate: '0 -160%', opacity: 0, easing: 'ease-in' }, { translate: '0 0', opacity: 1, offset: .55, easing: 'ease-out' }, { translate: '0 -45%', offset: .78, easing: 'ease-in' }, { translate: '0 0' }], d)); setTimeout(() => { if (!skip && flying) snd.fx('tick', { v: .35, rate: .9 + i * .08 }) }, d.delay + 230 * x) });
  await wait(still ? 1900 + B.tok.length * 200 + 500 : 4000); for (const a of L) a.cancel(); B.root.classList.remove('sliding');
}
export const leaveTable = () => { document.body.classList.remove('ctl'); alive++; s = null; net = null; inbox = []; flat = null; B?.leave?.(); B = null; wake?.(); clearTimeout(mus) };
// with a TV this phone is only the controls: no board, no scenes and no sound
const ctl = () => !!net && !net.isTv && !!net.tv && !net.here;
class NoBoard { constructor(box) { this.quiet = true; this.mid = h('div', { className: 'ctlbox' }); box.replaceChildren(this.mid) } setPlayers() { } zoom() { } land() { } place() { } mark() { } follow() { } }
export const newBoard = () => { if (!s || !net) return; if (ctl() && B?.quiet) return tvbox(); if (ctl() !== !!B?.quiet) board() };
const tvbox = () => $('#tvbox')?.replaceChildren(...net.tvBox(), btn('See the flat board', () => flatBoard(), 'wide'));
// puts the board on the table: in 3D when it is ready, else flat. It can change in the middle of a game, because the board only shows V
function board() {
  B?.leave?.(); const box = $('#board'), no = ctl(), three = !!D3 && !no && D3.has(T); document.body.classList.toggle('ctl', no); document.body.classList.toggle('d3', three); box.replaceChildren(); box.classList.remove('big');
  if (three) { D3.player.fast = set.fast; D3.cam.flat = set.flat ? 1 : 0; D3.cam.lock = !set.follow; B = new D3.Board3D(T, i => i === -2 ? hurry() : space(i), buttons); inset() } else B = no ? new NoBoard(box) : new Board(T, box, space);
  B.setPlayers(s.players); if (!three) B.zoom(false); all(); buttons();
}
const inset = () => { if (B?.three) B.insets(matchMedia('(orientation:landscape)').matches ? 0 : $('#who').offsetHeight) }; addEventListener('resize', () => requestAnimationFrame(inset));
function hurry() { skip = true; wake?.(); B?.skip?.() }
function buttons() { const z = $('#zoom'); z.hidden = !!B?.quiet || !!net?.isTv; if (net?.isTv) { $('#fit').hidden = $('#skip').hidden = true; return } if (B?.three) { z.textContent = set.flat ? 'Angle view' : 'Flat view'; z.removeAttribute('aria-pressed') } else { z.textContent = B?.big ? 'Whole board' : 'Zoom in' } $('#fit').hidden = !B?.three || busy || B.whole; $('#skip').hidden = !B?.three || !busy }
picture.fast = v => { if (D3) D3.player.fast = v }; picture.follow = v => { if (B?.three) { B.follow(v); buttons() } };
const view = () => ({ cash: s.players.map(p => p.cash), pos: s.players.map(p => p.pos), jail: s.players.map(p => p.jail), alive: s.players.map(p => p.alive), n: s.players.map(p => p.cards.length), land: s.land.map(l => l && { ...l }), turn: s.turn.p });
export const snapshot = () => s && !net && !s.over ? { s, log: log.slice(-200), left, line } : null;
export let canSave = true;
function save() { if (s.over) { store.del('game'); return } canSave = store.set('game', snapshot()) }

// ---------- time: thinking time only counts while the page is on screen and no menu is open ----------
const held = () => s?.paused || !!sheetOpen()?.hold;
function tick() { const n = performance.now(), d = n - last; last = n; if (net && s) return clock(); if (!s || s.over || document.hidden || flying || held() || d > 3000) return; acc += d; if (timed() && left > 0) { left -= d; if (left <= 0) timeUp() } clock() }
setInterval(tick, 250); document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden && s && !net && !s.over) save() });
const timed = () => net ? !busy && net.clock().timed : s.cfg.timer && !busy && !brain() && s.ask?.who === s.turn.p && ['turn', 'buy', 'debt'].includes(s.ask.t);
const mmss = ms => { const t = Math.max(0, Math.ceil(ms / 1000)); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0') };
function clock() { if (!s) return; if (net) { const x = net.clock(); left = x.left; acc = x.acc } const c = $('#clock'); if (c) c.textContent = `Round ${s.round}` + (s.cfg.end === 'time' ? s.last ? ', the last one' : `, ${Math.max(1, Math.ceil((s.cfg.minutes * 6e4 - s.ms - acc) / 6e4))} min left` : ''); const t = $('#timer'); if (t) { t.hidden = !timed(); t.textContent = mmss(left); t.classList.toggle('low', left < 10000) } }

// ---------- moves ----------
const take = () => { tick(); const d = Math.round(acc); acc = 0; return d };
async function apply(a) { // one move at a time
  const r = R.act(T, s, a, take()); if (r.err) { return r.err } busy = true; clearTimeout(mus); skip = false; s = r.s; const back = B.three && sheetOpen()?.redraw && r.ev.some(e => e.e === 'house' && e.why === 'built') ? sheetOpen().veil : null; back?.classList.add('away'); const me = alive;
  for (const e of r.ev) { const w = words(T, s, e); if (w) log.push([s.turn.n, w, e.e === 'turn' ? 1 : 0]) } if (log.length > 400) log = log.slice(-400); save(); panel(); buttons(); await play(r.ev, me); back?.classList.remove('away'); if (me !== alive) return; V = view(); busy = false; skip = false; all(); redraw(); panel(); clock(); buttons(); clearTimeout(mus); if (!s.crime) mus = setTimeout(() => { if (snd.want === 'heist') snd.play('table') }, 3000);
}
const go = f => queue = queue.then(f, f);
export function move(a, keep) { // a person's move
  if (pending) return Promise.resolve(); pending = true; if (!keep) shut(); if (net) return moveAway(a); return go(async () => { const me = alive; let e; try { e = await apply(a) } finally { pending = false; busy = false } if (me !== alive) return; if (e) { note(e); redraw(); return e } loop(me) });
}
// a move in a linked game goes to the host, and comes back to every phone as something to replay
async function moveAway(a) {
  const me = alive, slow = setTimeout(() => { if (me === alive && pending && !busy) { line = 'Waiting for the other screens'; tint = ''; say() } }, 900); let e; try { e = await net.move(a) } catch (x) { e = 'That didn’t work. Try again'; console.warn(x) } clearTimeout(slow); if (me !== alive) return; pending = false; if (e) { note(e); askedAt = -1; if (!busy) arrive() } return e;
}
const rushing = () => !!net && (inbox.some(m => m.snap || m.ev.length || !net.isTv) || document.hidden);
// what the host sent: replayed one after another. When this screen falls behind the others, it hurries
export async function feed(m) {
  if (!s || !net) return; inbox.push(m); if (feeding) { if (flying ? m.ev.length : busy && !(net.isTv && !m.snap && !m.ev.length)) { hurry(); okay?.done?.() } return } await pump();
}
async function pump() {
  feeding = true; const me = alive;
  try { while (inbox.length && me === alive) { const m = inbox.shift(); try { await show(m, me) } catch (e) { console.warn(e); s = m.view } if (me === alive) net.seen(m.r) } } finally { if (me === alive) feeding = false } if (me === alive) arrive();
}
async function show(m, me) {
  const same = s?.n === m.n && !m.first; s = m.view; const w = sheetOpen(); if (w && !same && (w.locked && w.tag !== 'link' || w.tag === 'turn' && !here(s.ask?.who))) shut(true);
  if (m.snap || !m.ev.length) { okay?.done?.(); if (m.log) log = m.log.slice(); if (!same) { askedAt = -1; line = log.at(-1)?.[1] || ''; tint = '' } V = view(); all(); return }
  if (B.quiet) return watch(m, me); busy = true; clearTimeout(mus); skip = rushing(); const back = B.three && w?.redraw && here(s.turn.p) && m.ev.some(e => e.e === 'house' && e.why === 'built') ? sheetOpen()?.veil : null; back?.classList.add('away');
  for (const e of m.ev) { const w = words(T, s, e); if (w) log.push([s.turn.n, w, e.e === 'turn' ? 1 : 0]) } if (log.length > 400) log = log.slice(-400); panel(); buttons(); await play(m.ev, me); back?.classList.remove('away'); if (me !== alive) return; V = view(); busy = false; skip = false; all(); clearTimeout(mus); if (!s.crime) mus = setTimeout(() => { if (snd.want === 'heist') snd.play('table') }, 3000);
}
// the TV shows it. This phone waits for that, so its buttons never tell what is still to be seen, and then only shows the cards that just its own player may read
async function watch(m, me) {
  busy = true; skip = false; line = 'Look at the TV'; tint = ''; for (const e of m.ev) { const w = words(T, s, e); if (w) log.push([s.turn.n, w, e.e === 'turn' ? 1 : 0]) } if (log.length > 400) log = log.slice(-400); say(); panel(); await net.done(m.r); if (me !== alive) return;
  for (const e of m.ev) { upd(e); const who = e.e === 'secret' ? e.who : e.e === 'took' ? e.by : -1; if (who >= 0 && here(who) && e.k && !(s.turn.cpu && s.turn.p === who)) { people_(); await peek(e.k, e.e === 'secret' ? `${P(who).name} drew a secret card` : `${P(who).name} took a secret card from ${P(e.who).name}`, who); if (me !== alive) return } }
  $('#stage')?.replaceChildren(); V = view(); busy = false; line = log.at(-1)?.[1] || ''; all();
}
// nothing left to replay: ask, if it is this phone's turn to answer
function arrive() {
  if (!net || !s || busy) return; const o = sheetOpen(); if (o?.redraw) { if (o.tag !== 'look' && !here(s.ask?.who)) shut(true); else redraw() } panel(); clock(); buttons(); say(); refresh();
  if (s.over) { const me = alive; if (askedAt !== 'over') { askedAt = 'over'; setTimeout(() => me === alive && UI.over(T, s), 600 * opt.x) } return }
  if (askedAt === s.n || s.paused || net.stuck()) return; askedAt = s.n; if (here(s.ask.who) && !(s.turn.cpu && s.ask.who === s.turn.p) || s.ask.t === 'watch' && net.host) ask();
}
// something changed that isn't a move: a phone dropped out or came back, or somebody has to choose
export function refresh() {
  if (!net || !s) return; if (V) people_(); if (busy) return; if (!okay) panel(); clock(); const c = net.choice(), o = sheetOpen();
  if (c && here(c.by) && !net.stuck()) { if (!o || o.tag !== 'choice' && o.tag !== 'link') choose(c) } else if (o?.tag === 'choice') shut(true); else if (!o && ['guard', 'cover'].includes(s.ask?.t) && here(s.ask.who) && askedAt === s.n && !net.stuck() && !pending) ask();
}
onSheet(o => { if (!o && net) setTimeout(refresh, 0) });
const note = t => { line = W.say[t] || t; tint = 'warn'; say() };
let looping = false;
async function loop(me) { // computer players, until a person has to decide
  if (looping) return; looping = true;
  try { while (me === alive && s && !s.over) {
    if (held()) { await new Promise(r => setTimeout(r, 200)); continue }
    const b = brain(); if (!b) { if (s.ask.t === 'cover' && !secretMode() && !P(s.ask.who).cards.some(k => ['insurance', 'detective'].includes(k))) { await go(() => apply({ t: 'cover', who: s.ask.who, use: null })); continue } panel(); ask(); break }
    panel(); await new Promise(r => setTimeout(r, opt.x * (opt.fast ? .45 : 1) * (B?.three ? .6 : 1) * ({ bid: 420, turn: s.turn.did ? 550 : 750 }[s.ask.t] || 650))); if (me !== alive) return; if (held()) continue;
    await go(async () => { if (me !== alive || held() || !brain()) return; const e = await apply(decide(T, R.forSeat(s, s.ask.who), brain())); if (e) throw Error(e) });
  } } finally { looping = false }
  if (me === alive && s?.over) setTimeout(() => me === alive && UI.over(T, s), 600 * opt.x);
}
function ask() { const a = s.ask; if (a.t === 'guard' || a.t === 'cover') private_(); if (a.t === 'watch' || a.t === 'solo') lastOne() }

// ---------- replaying what happened ----------
// what an event changes on the board and in the row of players
function upd(e) {
  if (e.e === 'cash') { if (e.from >= 0) V.cash[e.from] -= e.n; if (e.to >= 0) V.cash[e.to] += e.n } if (e.e === 'own') { const l = V.land[e.pos]; l.o = e.o; if (e.o < 0) { l.h = 0; l.m = false } } if (e.e === 'house' || (e.e === 'stolen' || e.e === 'burnt') && e.pos !== undefined) V.land[e.pos].h = e.h;
  if (e.e === 'mortgage') V.land[e.pos].m = e.m; if (e.e === 'move') V.pos[e.who] = e.path.at(-1); if (e.e === 'jail') { V.pos[e.who] = R.jailOf(T); V.jail[e.who] = 1 } if (e.e === 'free') { V.jail[e.who] = 0; if (e.pos !== undefined) V.pos[e.who] = e.pos }
  if (e.e === 'secret') V.n[e.who]++; if (e.e === 'took') { V.n[e.who]--; V.n[e.by]++ } if (e.e === 'cardback') { V.n[e.by]--; V.n[e.who]++ } if (e.e === 'broke') V.land.forEach(l => { if (l && l.o === e.who) l.h = 0 }); if (e.e === 'broke' || e.e === 'quit' && e.how !== 'cpu' && !s.players[e.who].alive) V.alive[e.who] = false; if (e.e === 'turn') V.turn = e.who;
  if (['cash', 'jail', 'free', 'secret', 'took', 'cardback', 'broke', 'quit', 'turn'].includes(e.e)) people_(e);
}
// one event on the 3D board
async function play3(e, nx, quick) {
  D3.player.x = opt.x; let done = false; const put = () => { if (!done) { done = true; upd(e) } }, hum = i => here(i) && !(s.turn.cpu && s.turn.p === i), tv = !!net?.isTv, person = i => P(i).kind === 'human' && !(s.turn.cpu && s.turn.p === i), was = { ...V, pos: V.pos.slice(), jail: V.jail.slice(), alive: V.alive.slice(), n: V.n.slice() };
  if (e.e === 'card' || e.e === 'secret') {
    const mine = hum(e.who), open = e.e === 'card' || mine && !secretMode(); await B.show(e, was, put, nx, { open, ask: mine, skip, tv, brisk: !person(e.who) }); if (mine) await look(e.k, e.e === 'card' ? null : `${P(e.who).name} drew a secret card`, e.who, open); return B?.three && B.putAway(e.e === 'secret' ? e.who : -1);
  }
  if (quick && !(e.e === 'house' && e.why === 'built') || skip) { put(); B.all(V) } else await B.show(e, was, put, nx, { human: e.e === 'turn' && (hum(e.who) || tv && person(e.who)), tv, hold: DUR[e.e] / 1000, rest: e.e === 'over' && s.over ? s.over.rank.filter(r => r.alive && !s.over.win.includes(r.id)).map(r => r.id) : null, brisk: !person(s.turn.p) && !s.crime });
  if (e.e === 'took' && hum(e.by) && B?.three) { const open = !secretMode(); await B.show({ e: 'secret', who: e.by, k: e.k }, V, () => { }, null, { open, ask: true }); await look(e.k, `${P(e.by).name} took a secret card from ${P(e.who).name}`, e.by, open); if (B?.three) await B.putAway(e.by) }
}
// the owner of a drawn card reads it; a secret one only while the button is held
function look(k, text, who, open) {
  const c = R.card(T, k); if (open) return ok(h('p', {}, h('b', {}, c.name + '. '), c.text + (text ? ' Keep it until you need it.' : '')));
  return ok(h('p', {}, `${text}. Only ${P(who).name} may look.`), holdBtn(on => B?.three && B.flip(on ? c : null)));
}
// the flat board has no scenes, only their sounds
const FX = { dice: 'dice1', stop: 'dice2', cash: 'coin', own: 'pin', house: 'build', jail: 'cell', card: 'card', secret: 'card', crime: 'sneak', blocked: 'snap', stolen: 'crunch', burnt: 'fire', took: 'cloth', city: 'chime', scam: 'snap', over: 'firework', broke: 'caught', free: 'chime', solved: 'siren' };
const DUR = { turn: 500, cash: 420, own: 650, house: 450, mortgage: 350, jail: 1000, free: 700, stay: 800, home: 450, norent: 700, rest: 500, lap: 500, decline: 500, auction: 800, bid: 250, pass: 250, unsold: 700, crime: 1700, blocked: 1500, success: 700, foiled: 900, stolen: 1100, burnt: 1100, scam: 900, scamhit: 1100, took: 900, cardback: 800, insured: 1100, solved: 1500, offer: 500, deal: 1000, nodeal: 1000, broke: 1600, quit: 1200, lastround: 1400, timeup: 1200, city: 1100, nocard: 700, shuffle: 700, over: 600, waitsold: 400, scamoff: 700, waitback: 700, resume: 400 };
async function play(ev, me) {
  const quick = !!sheetOpen()?.redraw && (!net || here(s.turn.p) && sheetOpen().tag !== 'look'); // building or selling from the list: no waiting
  for (let n = 0; n < ev.length; n++) {
    const e = ev[n]; if (me !== alive) return; const w = words(T, s, e); if (w) { line = w; tint = ['crime', 'stolen', 'burnt', 'jail', 'broke', 'took', 'scam', 'scamhit'].includes(e.e) ? 'bad' : ''; say() } if (e.e === 'turn' || e.e === 'crime') { stage(); skip = rushing() }
    if (e.e === 'turn' || e.e === 'timeup' || e.e === 'resume') left = s.cfg.timer * 1000; if (B.three) { await play3(e, ev[n + 1], quick); continue } if (FX[e.e] && !quick) snd.fx(FX[e.e], { v: .5, dur: 2 }); if (e.e === 'crime') snd.play('heist'); if (e.e === 'over') snd.play('win');
    if (e.e === 'dice' || e.e === 'stop') { await roll(e); if (e.e === 'stop') await wait(1000); continue }
    if (e.e === 'move') { const p = e.path; await B.move(V, e.who, p, opt.x * (opt.fast ? 150 : 300), () => skip || me !== alive); B.mark(p.at(-1)); await wait(200); continue }
    if (e.e === 'card' || e.e === 'secret') { await drawn(e); if (e.e === 'secret') { V.n[e.who]++; people_() } continue }
    if (e.e === 'crime') scene(R.card(T, e.k).pic, 'crime'); if (e.e === 'blocked') scene('dog'); if (e.e === 'solved') scene('lens'); if (e.e === 'insured') scene('shield'); if (e.e === 'jail') scene('siren', 'crime'); if (e.two && !quick) { $('#stage').replaceChildren(h('p', { className: 'extra' }, '+' + W.n(e.n))); snd.fx('chime', { v: .5 }) }
    if (e.e === 'cash') { if (e.from >= 0) V.cash[e.from] -= e.n; if (e.to >= 0) V.cash[e.to] += e.n; people_(e) } if (e.e === 'own') { V.land[e.pos].o = e.o; if (e.o < 0) { V.land[e.pos].h = 0; V.land[e.pos].m = false } B.land(e.pos, V.land[e.pos]); B.mark(e.pos) }
    if (e.e === 'house') { V.land[e.pos].h = e.h; B.land(e.pos, V.land[e.pos]); B.mark(e.pos) } if ((e.e === 'stolen' || e.e === 'burnt') && e.pos !== undefined) { V.land[e.pos].h = e.h; B.land(e.pos, V.land[e.pos]); B.mark(e.pos) } if (e.e === 'mortgage') { V.land[e.pos].m = e.m; B.land(e.pos, V.land[e.pos]) }
    if (e.e === 'jail') { V.pos[e.who] = R.jailOf(T); V.jail[e.who] = 1; B.place(V); B.mark(R.jailOf(T)); B.follow(R.jailOf(T)) } if (e.e === 'free') { V.jail[e.who] = 0; if (e.pos !== undefined) V.pos[e.who] = e.pos; B.place(V) } if (e.e === 'took') { V.n[e.who]--; V.n[e.by]++; people_(); if (here(e.by) && !(s.turn.cpu && s.turn.p === e.by)) { await wait(700); await peek(e.k, `${P(e.by).name} took a secret card from ${P(e.who).name}`, e.by); continue } }
    if (e.e === 'broke') { V.land.forEach((l, i) => { if (l && l.o === e.who && l.h) { l.h = 0; B.land(i, l) } }) }
    if (e.e === 'turn') { V.turn = e.who; left = s.cfg.timer * 1000; people_(); B.place(V); B.mark(V.pos[e.who]); B.follow(V.pos[e.who]) } if (e.e === 'timeup' || e.e === 'resume') left = s.cfg.timer * 1000;
    if (w || e.e === 'cash') await wait(quick ? 60 : e.auto ? 200 : e.two ? 1800 : DUR[e.e] || 400);
  }
}
const PIP = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const die = n => h('span', { className: 'die' }, ...Array.from({ length: 9 }, (_, i) => h('i', { className: PIP[n].includes(i + 1) ? 'on' : '' })));
function dice(d, cls = '') { return h('div', { className: 'dice ' + cls, role: 'img', 'aria-label': `Dice: ${d[0]} and ${d[1]}` }, die(d[0]), die(d[1])) }
async function roll(e) { const st = $('#stage'); for (let i = 0; i < 5 && !skip; i++) { st.replaceChildren(dice([1 + Math.random() * 6 | 0, 1 + Math.random() * 6 | 0], 'spin')); await wait(90) } st.replaceChildren(dice(e.d, e.d[0] === e.d[1] ? 'same' : '')); await wait(550) }
const scene = (p, cls = '') => $('#stage').replaceChildren(h('img', { className: 'scene ' + cls, src: pic(p, '#ffe2a6', 200), alt: '' }));
function stage() { $('#stage')?.replaceChildren(...(B?.quiet || s.turn.n === 1 && !s.turn.rolled ? [] : [dice(s.dice)])) }
// a card is drawn: events are shown to all; a secret card stays face down, and its owner may hold to look
async function drawn(e) {
  const c = R.card(T, e.k), hum = here(e.who) && !(s.turn.cpu && s.turn.p === e.who);
  if (e.e === 'secret') { if (hum) return peek(e.k, `${P(e.who).name} drew a secret card`, e.who); $('#stage').replaceChildren(h('img', { className: 'big', src: backURL(T.deck), alt: 'A face-down card' })); return wait(1100) }
  $('#stage').replaceChildren(h('img', { className: 'big', src: faceURL(c), alt: `${c.name}. ${c.text}` })); if (hum) await ok(h('p', {}, h('b', {}, c.name + '. '), c.text)); else await wait(2400);
}
function ok(...kids) { return new Promise(r => { const done = () => { okay = null; stage(); r() }; if (rushing()) return done(); if (flat?.on() && !flat.d) shut(); /* the card is behind it */ okay = h('div', { className: 'ask' }, ...kids, btn('OK', done, 'gold wide')); okay.done = done; panel() }) }
function peek(k, text, who) {
  const open = !secretMode(), i = h('img', { className: 'big', src: open ? faceURL(R.card(T, k)) : backURL(T.deck), alt: open ? R.card(T, k).name : 'A face-down card' }); $('#stage').replaceChildren(i); if (open) return ok(h('p', {}, h('b', {}, R.card(T, k).name + '. '), R.card(T, k).text + ' Keep it until you need it.'));
  return ok(h('p', {}, `${text}. Only ${P(who).name} may look.`), holdBtn(on => i.src = on ? faceURL(R.card(T, k)) : backURL(T.deck)));
}
function holdBtn(f) { const b = btn('Hold to peek', null, 'soft hold'); let on = false; const set = x => { if (x !== on) { on = x; b.classList.toggle('down', x); f(x) } }; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); set(true) }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(n, () => set(false)); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true) } }); b.addEventListener('keyup', () => set(false)); document.addEventListener('visibilitychange', () => set(false)); return b }

// ---------- drawing ----------
const L0 = () => s.players.filter(p => here(p.id) && p.alive);
function all() { flat?.draw(); people_(); if (B.three) B.all(V); else { V.land.forEach((l, i) => B.land(i, l)); B.place(V) } B.mark(s.over ? -1 : s.ask?.pos ?? V.pos[s.turn.p]); if (B.quiet && !$('#stage')) { B.mid.replaceChildren(h('div', { id: 'tvbox' }), h('p', { id: 'clock' }), h('div', { id: 'stage' }), h('div', { id: 'mine' })); tvbox() } if (B.quiet) $('#mine').replaceChildren(...L0().flatMap(p => [h('h3', {}, L0().length > 1 ? W.landsOf(possessive(p.name)) : W.mine), R.lands(s, p.id).length ? lands(p.id, false) : h('p', { className: 'fine' }, W.nothing)])); if (!B.three && !$('#stage')) { B.mid.replaceChildren(h('p', { className: 'name' }, T.game), h('div', { id: 'stage', on: hurry }), h('p', { id: 'clock' })); stage() } clock(); say() }
function people_(e) { // the row of players
  const L = B?.quiet ? s.players.filter(p => here(p.id)) : s.players, tv = !!net?.isTv; $('#who').className = 'n' + L.length; $('#who').replaceChildren(...L.map(p => [p, p.id]).map(([p, i]) => h('button', { type: 'button', className: 'p' + (V.turn === i ? ' now' : '') + (V.alive[i] ? '' : ' out') + (V.alive[i] && net?.away(i) ? ' gone' : '') + (!e ? '' : e.from === i ? ' minus' : e.to === i ? ' plus' : ''), style: { '--k': COL[p.piece] }, on: () => tv || player(i), 'aria-label': `${p.name}, ${W.n(V.cash[i])}` }, img(p), h('span', {}, h('b', {}, p.name), V.alive[i] ? h('small', {}, coin(V.cash[i]), h('span', { className: 'cards', title: 'Secret cards' }, h('img', { src: pic('cards', '#ffe2a6'), alt: 'Secret cards' }), V.n[i]), V.jail[i] ? h('img', { className: 'mini', src: pic('cuffs', '#ff9c8a'), alt: 'In jail' }) : null, net?.away(i) ? h('em', {}, 'Away') : null) : h('small', {}, p.out === 'quit' ? 'Left' : 'Out')))));
}
function say() { const e = $('#say'); e.textContent = line; e.className = tint }
const deedName = i => h('button', { type: 'button', className: 'link', on: () => space(i, sheetOpen()) }, T.spaces[i].name);
const list = L => { const o = []; L.forEach((i, k) => { if (k) o.push(k === L.length - 1 ? ' and ' : ', '); o.push(deedName(i)) }); return o };
function deed(i) {
  const x = T.spaces[i], l = s.land[i], ct = T.cities[x.city]; if (!l) return h('p', {}, { start: s.cfg.double ? `Collect ${W.n(T.bonus)} each time you pass, or ${W.n(T.bonus * 2)} when you stop right here.` : `Collect ${W.n(T.bonus)} each time you pass.`, jail: `Just visiting, unless you were sent here. To leave: pay ${W.n(T.bail)}, use a Good lawyer, or roll a double.`, safe: W.safeHere, busted: 'Go straight to jail.', card: `Draw the top card of the ${T.deck} deck.` }[x.type]);
  const rows = x.type === 'plot' ? [['Rent', x.rent[0]], [W.full, x.rent[0] * 2], ...[1, 2, 3, 4].map(n => [W.houses(n), x.rent[n]]), [W.hotel, x.rent[5]]] : x.type === 'transport' ? T.transport.map((r, n) => [`Owner has ${n + 1}`, r]) : [['Owner has one', `dice × ${T.utility[0]}`], ['Owner has both', `dice × ${T.utility[1]}`]];
  const now = l.o < 0 ? -1 : x.type === 'plot' ? l.h ? l.h + 1 : R.isFull(T, s, l.o, x.city) ? 1 : 0 : s.land.filter((y, k) => y && y.o === l.o && T.spaces[k].type === x.type).length - 1;
  return h('div', { className: 'deed' }, h('p', { className: 'own' }, l.o < 0 ? 'Not owned yet' : h('span', {}, 'Owned by ', h('b', {}, P(l.o).name), l.m ? W.shutRent : ''), ct && h('span', {}, W.ofCity(ct.name, ct.house))), h('table', {}, ...rows.map(([a, b], k) => h('tr', { className: k === now && !l.m ? 'now' : '' }, h('td', {}, a), h('td', {}, typeof b === 'number' ? coin(b) : b)))));
}
function space(i, back) { if (net?.isTv) return; const x = T.spaces[i], ct = T.cities[x.city]; const r = back?.redraw, bx = sheet(x.name, [x.price && h('p', { className: 'price' }, 'Price ', coin(x.price)), deed(i)], { hold: back?.hold, locked: back?.locked, back: r ? () => r() : null }); if (ct) bx.style.setProperty('--city', ct.hex), bx.classList.add('city') }
function player(i, look) {
  const p = P(i), L = R.lands(s, i); sheet(p.name, [h('div', { className: 'prow' }, img(p), h('p', {}, p.alive ? [coin(p.cash), ' in cash, worth ', W.m(R.worth(T, s, i)), ' in all'] : 'Out of the game', h('br'), h('small', {}, p.kind === 'human' ? net ? here(i) ? 'On this phone' : net.away(i) ? 'Their phone is out of reach' : 'On their own phone' : 'Person' : p.left ? 'The computer plays on for them' : p.kind === 'easy' ? 'Easy computer player' : 'Computer player'))),
    p.alive && h('ul', { className: 'facts' }, h('li', {}, `Secret cards: ${p.cards.length}`), p.law > 0 && h('li', {}, `Good lawyer cards: ${p.law}`), p.jail > 0 && h('li', {}, 'In jail'), !p.lap && h('li', {}, 'Safe from crimes until they pass Start'), p.scam && h('li', {}, `${P(p.scam.by).name} takes their next rent`), p.wait.length > 0 && h('li', {}, W.waits(p.wait.map(c => T.cities[c].name).join(', ')))), lands(i, false)], look ? { redraw: () => player(i, true), tag: 'look' } : {});
}

// ---------- the panel: what the person can do now ----------
// the TV has no buttons: whose turn it is, the time, and what everybody waits for
function tvPanel(o, a) {
  const c = net.choice(), t = P(s.turn.p), w = a?.who, me = w >= 0 ? P(w) : null, x = s.paused ? `Paused until ${t.name} is ready` : c ? `${P(c.by).name} decides what happens now` : busy || !a || s.over ? '' : w < 0 ? 'Waiting for the host to choose' : brain() ? `${me.name} is thinking` : net.away(w) ? `Waiting for ${me.name}, whose phone is out of reach` : { turn: w === s.turn.p ? 'Play on your phone' : '', buy: `${me.name}, buy it?`, bid: `${me.name} may bid`, debt: `${me.name} has to pay`, trade: `${me.name}, do you agree?`, guard: `${me.name}, answer on your phone`, cover: `${me.name}, answer on your phone`, solo: `${me.name} chooses how to go on` }[a.t] || '';
  const turn = V?.turn ?? s.turn.p, q = P(turn); o.replaceChildren(h('div', { className: 'ask tvask' }, h('div', { className: 'whose' }, img(q), h('b', {}, possessive(q.name) + ' turn'), h('span', { id: 'timer', hidden: true })), h('p', { className: 'tvwait' }, x), h('p', { id: 'clock' }), h('p', { className: 'speed' }, net.version()))); clock();
}
// while others play, people on their own phone can still look at their cards and land
function idle(text, ...more) { const m = net ? people() : []; return h('div', { className: 'ask idle' }, text && h('p', {}, text), m.length > 0 && h('div', { className: 'two' }, ...m.flatMap(p => [btn(m.length > 1 ? `${p.name}: cards (${p.cards.length})` : `My cards (${p.cards.length})`, () => cardSheet(p.id)), btn(m.length > 1 ? `${p.name}: ${W.land.toLowerCase()}` : W.mine, () => player(p.id, true))])), ...more) }
function panel() {
  const o = $('#do'), a = s?.ask; if (!s) return; if (net?.isTv) return tvPanel(o, a); if (okay) return o.replaceChildren(okay); const me = a && a.who >= 0 ? P(a.who) : null; clock();
  if (net) { const x = net.notice(); if (x) return o.replaceChildren(x) }
  if (s.paused && net && !here(s.turn.p) && !net.host) return o.replaceChildren(idle(`Paused until ${P(s.turn.p).name} is ready.`));
  if (s.paused) return o.replaceChildren(h('div', { className: 'ask' }, h('p', {}, `Paused until ${P(s.turn.p).name} is ready.`), btn('Carry on', () => move({ t: 'resume' }), 'gold wide')));
  if (busy || !a || s.over) return o.replaceChildren(s.over ? h('div', { className: 'ask idle' }) : flying ? B?.quiet ? idle('', net.tv === 'on' && btn('Skip ahead on the TV', net.skipTv, 'soft wide')) : idle('Tap the board to skip ahead.') : B?.quiet ? idle('', net.tv === 'on' && btn('Skip ahead on the TV', net.skipTv, 'soft wide')) : idle(B?.three ? 'Tap the board to skip ahead.' : 'Tap the middle of the board to skip ahead.'));
  if (net) { const c = net.choice(), w = a.who; if (c) return o.replaceChildren(idle(`${c.why === 'away' ? `${possessive(P(c.who).name)} phone is out of reach.` : `Time’s up for ${P(c.who).name}.`} ${here(c.by) ? 'You decide' : P(c.by).name + ' decides'} what happens now.`)); if (!here(w) && !(w < 0 && net.host) || s.turn.cpu && w === s.turn.p) return o.replaceChildren(idle(w < 0 ? 'Waiting for the host to choose.' : brain() ? `${me.name} is thinking.` : net.away(w) ? `Waiting for ${me.name}, whose phone is out of reach.` : a.t === 'turn' ? `${possessive(me.name)} turn.` : `Waiting for ${me.name}.`)) }
  if (brain()) return o.replaceChildren(idle(`${me.name} is thinking.`));
  const who = me && h('p', { className: 'whose' }, img(me), h('b', {}, a.t === 'turn' && a.who === s.turn.p ? possessive(me.name) + ' turn' : me.name)), k = [], w = a.who;
  if (a.t === 'turn') {
    const can = R.canRoll(s), jail = me.jail && !s.turn.rolled; if (jail) k.push(h('p', {}, `In jail. ${me.jail === 1 ? 'Three tries' : me.jail === 2 ? 'Two tries' : 'One try'} left to roll a double, or pay ${W.n(T.bail)}.`)); else if (s.turn.again) k.push(h('p', {}, 'A double, so roll again.'));
    k.push(can ? btn(jail ? 'Try for a double' : s.turn.again ? 'Roll again' : 'Roll the dice', () => move({ t: 'roll', who: w }), 'gold wide') : btn('End turn', () => move({ t: 'end', who: w }), 'gold wide'));
    if (jail) k.push(h('div', { className: 'two' }, btn(`Pay ${W.n(T.bail)}`, () => move({ t: 'bail', who: w }), '', { disabled: me.cash < T.bail }), btn(`Good lawyer (${me.law})`, () => move({ t: 'lawyer', who: w }), '', { disabled: !me.law })));
    k.push(h('div', { className: 'three' }, btn(`Cards (${me.cards.length})`, () => cardSheet()), btn(W.land, () => manage()), btn('Trade', () => trade())));
  }
  if (a.t === 'buy') {
    const x = T.spaces[a.pos], ct = T.cities[x.city], can = me.cash >= a.price; k.push(h('div', { className: 'offer', style: ct ? { '--city': ct.hex } : {} }, h('div', {}, h('b', {}, deedName(a.pos)), h('small', {}, ct ? `${ct.name}. Rent ${W.n(x.rent[0])}${W.hotelRent(x.rent[5])}` : x.type === 'transport' ? `${W.transport}. Rent ${W.n(T.transport[0])} to ${W.n(T.transport[3])}` : `Rent ${T.utility[0]} or ${T.utility[1]} times the dice`)), coin(a.price)));
    k.push(h('div', { className: 'two' }, btn(W.buy(a.price), () => move({ t: 'buy', who: w }), 'gold', { disabled: !can }), btn(s.cfg.auctions ? 'Auction it' : 'Leave it', () => move({ t: 'decline', who: w })))); if (!can) k.push(btn(W.raise, () => manage(), 'soft wide', { disabled: R.canRaise(T, s, w) < a.price }));
  }
  if (a.t === 'bid') {
    const x = T.spaces[a.pos]; k.push(h('p', {}, 'Auction: ', deedName(a.pos), `, listed at ${W.n(x.price)}. `, a.by >= 0 ? h('b', {}, `${P(a.by).name} leads with ${W.n(a.high)}.`) : 'No bids yet.')); const st = a.high ? [10, 50, 100].map(n => a.high + n) : [10, 50, 100]; k.push(h('div', { className: 'four' }, ...st.map(n => btn(W.m(n), () => move({ t: 'bid', who: w, n }), 'gold', { disabled: n > me.cash, 'aria-label': 'Bid ' + W.n(n) })), btn('Pass', () => move({ t: 'pass', who: w }))));
  }
  if (a.t === 'debt') { const sh = a.n - me.cash; k.push(h('p', {}, `${me.name} owes ${a.to < 0 ? 'the bank' : P(a.to).name} ${W.m(a.n)}`, sh > 0 ? ` and needs ${W.m(sh)} more.` : '.'), btn(`Pay ${W.m(a.n)}`, () => move({ t: 'settle', who: w }), 'gold wide', { disabled: sh > 0 }), h('div', { className: 'two' }, btn(W.sellOr, () => manage(), '', { disabled: sh <= 0 }), btn('Choose for me', () => move({ t: 'auto', who: w }), '', { disabled: sh <= 0 }))) }
  if (a.t === 'trade') { const [g, t] = given(a); k.push(h('p', {}, h('b', {}, P(a.by).name + ' gives '), g, h('br'), h('b', {}, me.name + ' gives '), t), btn('Look at the trade', () => review(offered()), 'gold wide'), btn('No thanks', () => move({ t: 'refuse', who: w }), 'wide')) }
  if (a.t === 'guard' || a.t === 'cover') k.push(btn(`${me.name}, answer the crime`, private_, 'gold wide')); if (a.t === 'watch' || a.t === 'solo') k.push(btn('Choose how to go on', lastOne, 'gold wide'));
  o.replaceChildren(h('div', { className: 'ask' }, who && h('div', { className: 'top' }, who, h('span', { id: 'timer', hidden: true })), ...k)); clock();
}

// ---------- property: build, sell, mortgage ----------
function lands(p, act) {
  const L = R.lands(s, p); if (!L.length) return h('p', {}, W.none); const mine = act && s.ask?.who === p && !busy, t = s.ask?.t, D = (i, a, lab, cls = '') => btn(lab, () => move({ t: a, who: p, pos: i }, true), 'small ' + cls);
  return h('div', { className: 'lands' }, ...L.map(i => { const x = T.spaces[i], l = s.land[i], ct = T.cities[x.city], full = ct && R.isFull(T, s, p, x.city); return h('div', { className: 'lot', style: { '--city': ct?.hex || '#d8c9a8' } }, h('div', {}, deedName(i), h('small', {}, l.m ? W.shut : (l.h === 5 ? `${W.hotel}, rent ` : l.h ? `${W.houses(l.h)}, rent ` : full ? W.fullRent : 'Rent ') + (x.type === 'utility' ? `dice × ${T.utility[s.land.filter((y, k) => y && y.o === p && T.spaces[k].type === 'utility').length - 1]}` : W.m(R.rentOf(T, s, i))))), mine && h('span', { className: 'acts' }, t === 'turn' && R.canBuild(T, s, p, i) && D(i, 'build', W.build(l.h, ct.house), 'gold'), R.canSell(T, s, p, i) && D(i, 'sell', W.sell(R.half(ct.house))), R.canMortgage(T, s, p, i) && D(i, 'mortgage', W.close(R.half(x.price))), t === 'turn' && l.m && (R.canLift(T, s, p, i) ? D(i, 'lift', W.open(R.liftCost(T, i))) : h('small', {}, W.openCost(R.liftCost(T, i)))))) }));
}
function manage() {
  const p = s.ask?.who, me = P(p); if (!me || !here(p)) return shut(); const owe = s.ask.t === 'debt' ? s.ask.n : s.ask.t === 'buy' ? s.ask.price : 0;
  sheet(W.land, [h('p', {}, coin(me.cash), ' in cash', owe ? me.cash >= owe ? `. Enough for the ${W.m(owe)}.` : `. ${W.m(owe - me.cash)} more needed.` : W.ownAll), s.ask.t === 'debt' && me.wait.map(c => h('div', { className: 'lot', style: { '--city': T.cities[c].hex } }, h('div', {}, W.waiting, h('small', {}, T.cities[c].name)), btn(W.sell(R.half(T.cities[c].house)), () => move({ t: 'sellwait', who: p, c }, true), 'small'))), lands(p, true)], { redraw: manage });
}

// ---------- trading ----------
let tr = null; const cityHex = i => T.cities[T.spaces[i].city]?.hex || '#d8c9a8';
const draft = () => ({ by: tr.who, to: tr.to, give: [...tr.give], get: [...tr.get], cash: tr.cash, mine: true }), offered = () => ({ by: s.ask.by, to: s.ask.who, give: s.ask.give, get: s.ask.get, cash: s.ask.cash });
// is this trade still being made (mine), or still waiting for an answer?
const open_ = d => d.mine ? s.ask?.t === 'turn' && s.ask.who === d.by : s.ask?.t === 'trade' && s.ask.by === d.by && s.ask.who === d.to;
// what each side gives, in a few words
const given = d => [[d.give, d.cash], [d.get, -d.cash]].map(([L, c]) => { const o = list(L); if (c > 0) o.push(o.length ? ' and ' : '', coin(c)); return o.length ? o : ['nothing'] });
function trade(again) {
  if (again && (s.ask?.t !== 'turn' || s.ask.who !== tr.who)) return shut(); const p = s.ask.who, me = P(p), O = R.alive(s).filter(q => q.id !== p); if (!again) tr = { who: p, to: O[0].id, give: new Set(), get: new Set(), cash: 0 }; const q = P(tr.to), pay = h('b', {}), sum = h('p', { className: 'fine' }), err = h('p', { className: 'warn' });
  const upd = () => {
    pay.replaceChildren(...(tr.cash > 0 ? [`${me.name} pays `, coin(tr.cash)] : tr.cash < 0 ? [`${q.name} pays `, coin(-tr.cash)] : ['No cash'])); const d = draft(), any = d.give.length + d.get.length, e = R.badDeal(T, s, p, d), [a] = Deal.sums(T, s, d); send.disabled = !!e; see.disabled = !any; err.textContent = any ? W.say[e] || e || '' : ''; sum.textContent = any ? `In all, ${me.name} gives ${W.m(a.gives)} and gets ${W.m(a.gets)}.` : W.change;
  }, add = n => () => { tr.cash = Math.max(-q.cash, Math.min(me.cash, tr.cash + n)); upd() };
  const col = (o, set, t) => h('div', {}, h('h3', {}, t), ...R.lands(s, o).map(i => { const x = T.spaces[i], l = s.land[i], ok = R.canTrade(T, s, i), b = h('button', { type: 'button', className: 'tick', disabled: !ok, 'aria-pressed': String(set.has(i)), style: { '--city': cityHex(i) }, on() { set.has(i) ? set.delete(i) : set.add(i); b.setAttribute('aria-pressed', String(set.has(i))); upd() } }, x.name, h('small', {}, !ok ? W.stuck : l.m ? W.shutValue(Deal.value(T, s, i)) : `Value ${W.m(x.price)}, rent ${Deal.rent(T, s, i)}`), ok && h('small', {}, Deal.group(T, s, i))); return b }), !R.lands(s, o).length && h('p', {}, W.none));
  const send = btn('Check the trade', () => review(draft()), 'gold wide'), see = btn('See it on the board', () => flatBoard(draft(), () => trade(true)), 'wide');
  sheet('Trade', [h('div', { className: 'pickp' }, ...O.map(o => h('button', { type: 'button', 'aria-pressed': String(o.id === tr.to), style: { '--k': COL[o.piece] }, on() { tr = { who: p, to: o.id, give: tr.give, get: new Set(), cash: Math.max(0, tr.cash) }; trade(true) } }, img(o), o.name))), h('div', { className: 'cols' }, col(p, tr.give, `${me.name} gives`), col(tr.to, tr.get, `${q.name} gives`)), h('div', { className: 'cash' }, h('p', {}, pay), h('div', { className: 'four' }, ...[-100, -10, 10, 100].map(n => btn((n < 0 ? '−' : '+') + W.n(Math.abs(n)), add(n), 'small'))), sum), err, h('div', { className: 'stick' }, see, send), h('small', { className: 'fine' }, W.cards)], { kind: 'wide', redraw: () => trade(true) }); upd();
}
// the whole trade on one sheet, before the offer goes out and again before it is accepted
function review(d) {
  if (!open_(d)) return shut(); const A = P(d.by), B_ = P(d.to), t = Deal.after(s, d), S = Deal.sums(T, s, d), fx = Deal.effects(T, s, d), here_ = () => review(d);
  const lot = i => { const l = s.land[i], x = T.spaces[i], r = Deal.rent(T, s, i), r2 = Deal.rent(T, t, i); return h('div', { className: 'lot', style: { '--city': cityHex(i) } }, h('div', {}, deedName(i), h('small', {}, l.m ? W.shutTrade(R.liftCost(T, i), x.price) : `Rent ${r}` + (r2 !== r ? `, and ${r2} for ${P(t.land[i].o).name}` : '') + W.notShut), h('small', {}, Deal.group(T, s, i))), coin(Deal.value(T, s, i))) };
  const side = (p, L, c) => h('section', { className: 'side', style: { '--k': COL[p.piece] } }, h('h3', {}, img(p), `${p.name} gives`), ...L.map(lot), c > 0 && h('div', { className: 'lot', style: { '--city': '#f0bf5c' } }, h('div', {}, h('b', {}, 'Cash')), coin(c)), !L.length && c <= 0 && h('p', {}, 'Nothing'));
  const row = (n, f) => h('tr', {}, h('td', {}, n), ...S.map(x => h('td', {}, f(x))));
  sheet(d.mine ? 'Check the trade' : `${possessive(A.name)} offer`, [side(A, d.give, d.cash), side(B_, d.get, -d.cash), h('h3', {}, 'Summary'), h('table', { className: 'sums' }, h('tr', {}, h('th', {}), ...S.map(x => h('th', {}, P(x.id).name))), row('Gives in all', x => W.m(x.gives)), row('Gets in all', x => W.m(x.gets)), row('Cash after it', x => W.m(x.cash)), row('Worth after it', x => [W.m(x.worth), h('small', { className: x.more < 0 ? 'less' : 'more' }, ` ${Deal.signed(T, x.more)}`)]), row(W.fulls, x => x.full)), fx.length > 0 && h('ul', {}, ...fx.map(x => h('li', {}, x))),
    h('div', { className: 'stick' }, btn('See it on the board', () => flatBoard(d, here_), 'wide'), d.mine ? btn(`Send the offer to ${B_.name}`, () => move({ t: 'offer', who: d.by, to: d.to, give: d.give, get: d.get, cash: d.cash }), 'gold wide') : h('div', { className: 'two' }, btn('Accept', () => move({ t: 'accept', who: d.to }), 'gold'), btn('No thanks', () => move({ t: 'refuse', who: d.to }))))], { kind: 'wide', redraw: here_, back: d.mine ? () => trade(true) : null, tag: 'turn' });
}

// ---------- the flat board on a sheet ----------
// for a phone whose board is on the TV, and for a trade (d): what changes hands stands out in the colour of the player who owns it now.
// It shows V, so never more than the TV has shown. It stays in place while the game goes on
let flat = null;
function flatBoard(d = null, back = null) {
  if (d && !open_(d)) return shut(); const again = () => flatBoard(d, back); if (flat?.d === d && flat.on()) return flat.draw(); const was = flat?.d === d ? flat : null, root = h('div', { className: 'fb' }), foot = h('div', { className: 'fbfoot' }), z = btn('', () => { b.zoom(!b.big, at()); label() }, 'wide'), L = d ? [...d.give, ...d.get] : [], at = () => L[0] ?? V.pos[V.turn], label = () => z.textContent = b.big ? 'Whole board' : 'Zoom in';
  const b = new Board(T, root, i => { me.pos = [root.scrollLeft, root.scrollTop]; space(i, sheetOpen()) }), me = flat = { d, b, root, on: () => root.isConnected, draw() {
    if (!me.on()) return; V.land.forEach((l, i) => b.land(i, l)); b.place(V); b.mark(d ? -1 : V.pos[V.turn]); b.deal(d ? [[d.give, d.by], [d.get, d.to]] : []); const w = s.ask?.who, mine = !busy && here(w) && !(s.turn.cpu && w === s.turn.p);
    b.mid.replaceChildren(h('p', { className: 'name' }, T.game)); foot.replaceChildren(...(d ? given(d).map((g, k) => { const p = P(k ? d.to : d.by); return h('p', { className: 'dl', style: { '--k': COL[p.piece] } }, img(p), h('span', {}, h('b', {}, p.name + ' gives '), g)) }) : [h('div', { className: 'keys' }, ...s.players.filter((_, i) => V.alive[i]).map(p => h('span', { className: V.turn === p.id ? 'now' : '', style: { '--k': COL[p.piece] } }, img(p), p.name))), h('p', { className: 'fbline' + (mine ? ' me' : '') }, s.over ? 'The game is over.' : mine ? `${P(w).name}, the game waits for you. Close this to go on.` : possessive(P(V.turn).name) + ' turn. Tap a place to see more.')]));
  } };
  b.setPlayers(s.players); sheet(d ? 'The trade on the board' : 'The board', [root, foot, z], { kind: 'wide fbs', redraw: again, back, tag: d ? 'turn' : 'look' }); me.draw(); if (was?.b.big) { b.zoom(true, at()); requestAnimationFrame(() => was.pos && root.scrollTo(...was.pos)) } label();
}

// ---------- secret cards ----------
function fan(cards, sel) { // face down until held, when more than one person plays
  const hide = secretMode(); let chosen = -1; const row = h('div', { className: 'fan' }, ...cards.map((k, i) => { const c = R.card(T, k), b = h('button', { type: 'button', className: 'hc', 'aria-label': hide ? `Card ${i + 1}` : c.name, 'aria-pressed': 'false', on() { chosen = chosen === i ? -1 : i;[...row.children].forEach((x, j) => x.setAttribute('aria-pressed', String(j === chosen))); sel?.(chosen < 0 ? null : cards[chosen]) } }, h('img', { src: hide ? backURL(T.deck, 300) : faceURL(c, 300), alt: hide ? 'Face down' : `${c.name}. ${c.text}`, draggable: false })); return b }));
  const show = on => [...row.children].forEach((b, i) => { const c = R.card(T, cards[i]); b.firstChild.src = on ? faceURL(c, 300) : backURL(T.deck, 300) }); return [row, hide && cards.length > 0 && holdBtn(show)];
}
function cardSheet(seat) {
  const p = seat ?? s.ask.who, me = P(p), look = seat !== undefined, C = [...me.cards], why = look ? 'You can play a crime card on your own turn.' : me.jail ? 'No crimes from jail.' : s.turn.crime ? 'One crime a turn, and this turn’s is played.' : null; let k = null; const msg = h('p', { className: 'warn' });
  const play = btn('Play the chosen card', () => { if (!k) return void (msg.textContent = 'Tap a card first.'); if (R.card(T, k).type !== 'crime' || !R.mayCrime(s, p) || !R.targets(T, s, p, k).length) return void (msg.textContent = secretMode() ? 'That card can’t be played now.' : R.card(T, k).type !== 'crime' ? 'Protection waits until someone plays a crime on you.' : 'Nobody can be picked for that one now.'); victims(p, k) }, 'red wide');
  sheet(`${possessive(me.name)} cards`, [C.length ? [fan(C, x => { k = x; msg.textContent = '' })] : h('p', {}, `No secret cards yet. Land on ${T.deck} to draw one.`), me.law > 0 && h('p', {}, `Good lawyer: ${me.law}, kept in the open for jail.`), C.length > 0 && (why ? h('p', {}, why) : [msg, play]), C.length > 0 && secretMode() && h('small', { className: 'fine' }, 'The cards stay face down until you hold the button. Then tap the one you want.')], look ? { kind: 'cards', redraw: () => cardSheet(p), tag: 'look' } : { kind: 'cards', tag: 'turn' });
}
function victims(p, k) {
  const c = R.card(T, k), all = R.targets(T, s, p, k), go = (o, on) => move({ t: 'crime', who: p, k, on, ...o });
  if (k === 'hack') return sheet(c.name, [h('p', {}, `Take up to ${W.n(c.do[1])} from each: ${all.map(x => P(x.who).name).join(', ')}. Each of them rolls, and any double sends you to jail.`), btn('Hack the bank', () => go({}), 'red wide')], { back: () => cardSheet(), tag: 'turn' });
  sheet(c.name, [h('p', {}, c.text + ' They roll once. A double sends you to jail.'), ...s.players.filter(q => q.id !== p && q.alive).map(q => { const t = all.find(x => x.who === q.id), sh = R.shielded(T, s, p, q.id), no = sh === 'lap' ? 'Safe until they pass Start once' : sh === 'safe' ? W.safeNow : { pickpocket: 'No cash', heist: W.no.heist, arson: W.no.arson, grab: 'Nothing that can be taken', scam: q.scam ? 'Already scammed' : W.no.scam, thief: 'No secret cards', frame: 'In jail already' }[k]; return h('button', { type: 'button', className: 'prow pickv', disabled: !t, on: () => t.pos || t.cities ? what(p, k, t, go) : go({}, q.id) }, img(q), h('span', {}, h('b', {}, q.name), h('small', {}, t ? { pickpocket: `${W.m(q.cash)} in cash`, thief: `Secret cards: ${q.cards.length}`, heist: W.inCities(t.cities?.length || 0, t.wait?.length), arson: W.inCities(t.cities?.length || 0, t.wait?.length), grab: W.canTake(t.pos?.length), scam: W.lands(R.lands(s, q.id).length), frame: `On ${T.spaces[q.pos].name}` }[k] : no))) })], { back: () => cardSheet(), tag: 'turn' });
}
function what(p, k, t, go) { const q = P(t.who); sheet(R.card(T, k).name + ': ' + q.name, t.pos ? t.pos.map(i => h('button', { type: 'button', className: 'lot', style: { '--city': T.cities[T.spaces[i].city]?.hex || '#d8c9a8' }, on: () => go({ pos: i }, t.who) }, h('div', {}, T.spaces[i].name, h('small', {}, (T.cities[T.spaces[i].city]?.name || (T.spaces[i].type === 'transport' ? W.transport : W.utility)) + (s.land[i].m ? W.shutLow : ''))), coin(T.spaces[i].price))) : [...t.cities.map(c => h('button', { type: 'button', className: 'lot', style: { '--city': T.cities[c].hex }, on: () => go({ city: c }, t.who) }, h('div', {}, T.cities[c].name, h('small', {}, `From ${T.spaces[R.pickHouse(T, s, c)].name}`)), coin(T.cities[c].house))), ...t.wait.map(c => h('button', { type: 'button', className: 'lot', style: { '--city': T.cities[c].hex }, on: () => go({ wait: c }, t.who) }, h('div', {}, W.aWaiting, h('small', {}, T.cities[c].name)), coin(T.cities[c].house)))], { back: () => victims(p, k), tag: 'turn' }) }

// a crime against a person: only they look, then they answer
function private_() {
  const a = s.ask, me = P(a.who); const body = () => {
    const msg = h('p', { className: 'warn' }), use = u => async () => { if (u && !me.cards.includes(u)) return void (msg.textContent = `You don’t hold ${{ dog: 'a Guard dog', insurance: 'Insurance', detective: 'a Detective' }[u]}.`); move({ t: a.t, who: a.who, use: u }) }, hide = secretMode(), B2 = (u, t, sub) => (hide || me.cards.includes(u)) && h('button', { type: 'button', className: 'b two-line', on: use(u) }, h('b', {}, t), h('small', {}, sub));
    const guardable = me.cards.filter(k => R.card(T, k).type === 'protection'), what_ = { pickpocket: 'took your cash', hack: 'took your cash', heist: W.did.heist, grab: W.did.grab(a.pos !== undefined ? T.spaces[a.pos].name : ''), scam: 'will take your next rent', arson: W.did.arson, thief: 'took one of your cards', frame: 'framed you' }[a.k];
    sheet(hide ? `For ${possessive(me.name)} eyes only` : R.card(T, a.k).name, a.t === 'guard' ? [h('p', { className: 'big' }, threat(T, s, a.k, a.by)), h('p', {}, 'Any protection? If not, roll. A double stops the crime and sends them to jail.'), (hide ? me.cards : guardable).length > 0 && fan(hide ? me.cards : guardable), msg, B2('dog', 'Use a Guard dog', 'Stops the crime, no roll'), btn('Roll the dice', use(null), 'gold wide')]
      : [h('p', { className: 'big' }, `It worked: ${P(a.by).name} ${what_}.`), h('p', {}, 'Any protection?'), (hide ? me.cards : guardable).length > 0 && fan(hide ? me.cards : guardable), msg, B2('insurance', 'Use Insurance', a.k === 'scam' ? 'The bank pays you the rent when it is taken' : `The bank pays you ${W.m(a.pay)}`), B2('detective', 'Use a Detective', a.k === 'frame' ? 'You go free, and they go to jail' : 'You get it back, and they go to jail'), btn(hide || guardable.length ? 'No protection' : 'Carry on', use(null), 'gold wide')], { locked: true, kind: 'cards secret' });
  };
  if (!secretMode()) return body(); sheet(`Pass to ${me.name}`, [h('div', { className: 'pass' }, img(me, 'huge'), h('p', { className: 'big' }, a.t === 'guard' ? `${P(a.by).name} plays ${R.card(T, a.k).name} on ${me.name}.` : `The crime worked. ${me.name} can still answer.`), h('p', {}, 'Everyone else, look away.')), btn(`I’m ${me.name}`, body, 'gold wide')], { locked: true, kind: 'cards' });
}
function lastOne() { const w = s.ask.t === 'watch'; sheet(w ? 'No people left in the game' : `${P(s.ask.who).name} is the last person left`, [h('p', {}, w ? 'The computers can finish the game while you watch, or it can end now with the richest winning.' : 'Play on against the computers, or end the game now with the richest winning.'), btn(w ? 'Watch them finish' : 'Play on', () => move({ t: 'on', who: s.ask.who }), 'gold wide'), btn('End the game now', () => move({ t: 'stop', who: s.ask.who }), 'wide')], { locked: true }) }

// ---------- the turn timer ran out ----------
function timeUp() {
  left = 0; const c = s.turn.p, H = people(); const by = (H[0].id === c && H[1] ? H[1] : H[0]).id; const f = how => () => { left = s.cfg.timer * 1000; move({ t: 'timeup', how, by }) };
  sheet(`Time’s up for ${P(c).name}`, [h('p', {}, by === c ? 'What should happen now?' : `${P(by).name} decides what happens now. Everyone can see the choice.`), btn('Skip this turn', f('skip'), 'wide'), btn('Pause until they’re ready', f('pause'), 'wide'), btn('Computer plays this turn', f('cpu'), 'wide')], { locked: true, hold: true });
}

// linked phones: the host, or the next person when it is about the host, decides on their own phone
function choose(c) {
  const N = P(c.who).name, f = how => () => { move({ t: 'timeup', how, by: c.by }) }, gone = c.why === 'away';
  sheet(gone ? `${possessive(N)} phone is out of reach` : `Time’s up for ${N}`, [h('p', {}, secretMode() ? `${P(c.by).name} decides. Everyone can see the choice.` : 'You decide what happens now. Everyone can see the choice.'), btn('Skip this turn', f('skip'), 'wide'), btn(gone ? 'Pause until they’re back' : 'Pause until they’re ready', f('pause'), 'wide'), btn('Computer plays this turn', f('cpu'), 'wide'), gone && net.host && btn('Show them a code to come back', () => UI.addPhone(), 'soft wide')], { locked: true, tag: 'choice' });
}

// ---------- menu ----------
export function menu() {
  if (net?.isTv) return UI.tvMenu(); if (!s) return; const H = people();
  sheet('Menu', [h('p', { className: 'fine' }, net ? 'The game goes on while this is open.' : 'The game clock stops while this is open.'), h('div', { className: 'menu' }, net && btn('Players and phones', () => UI.phones(menu)), btn('How to play', () => UI.help(menu)), btn('What happened', history), btn('Settings', () => settings({ hold: true, back: menu })), document.fullscreenEnabled && btn(document.fullscreenElement ? 'Leave full screen' : 'Full screen', () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { }); shut() }), ...H.map(p => btn(H.length > 1 ? `${p.name} quits` : 'Quit the game', () => quit(p))), net ? btn('Leave for now', () => UI.leave()) : btn('Back to the title', () => { save(); shut(); UI.title() })), !net && !canSave && h('p', { className: 'warn' }, 'This browser won’t save the game. It is lost if you close the page.')], { hold: true });
}
function quit(p) { const cpu = s.cfg.quit === 'cpu'; sheet(`${p.name} quits?`, [h('p', {}, cpu ? W.quits : W.quitsBank), btn('Yes, quit', () => { shut(); net ? UI.quit(p) : move({ t: 'quit', who: p.id }) }, 'red wide'), btn('No, keep playing', menu, 'wide')], { hold: true }) }
function history() { const box = h('ol', { className: 'log' }, ...log.slice(-150).map(([, t, n]) => h('li', { className: n ? 'turn' : '' }, t))); sheet('What happened', box, { hold: true, back: menu }); box.parentNode.scrollTop = 1e6 }
export const zoom = () => { if (!B) return; if (B.three) { keep('flat', !set.flat); B.view(set.flat) } else B.zoom(!B.big, V.pos[V.turn]); buttons() };
export const wholeBoard = () => { if (!B?.three || busy) return; const n = B.home(); buttons(); n.then(buttons) }; export const skipNow = hurry;
export const peekState = () => s; // for the automatic tests
