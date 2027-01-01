// This phone's end of a linked game: the links (mesh.js), the shared game (room.js), the screens for joining, and what the table asks for.
import { h, $, btn, sheet, shut, sheetOpen, store, pick } from '../kit.js'; import * as Table from '../table.js'; import { COL } from '../board.js'; import { Room, MAX } from './room.js'; import { Mesh } from './mesh.js'; import { code, scanner, askCamera, cameraState } from './qr.js'; import { nearby, apple, safari, mayAsk, surely, ask, answer } from './near.js'; import { possessive } from '../words.js'; import * as Tv from './tv.js'; import { answer as knockTv, isTvCode } from './tvlink.js'; import { snd } from '../sound.js'; import { lang, twin } from '../lang.js'; import { look, useLook } from '../look.js';
let T, boards, UI, front, show, wait3, room = null, mesh = null, timer = 0, awake = null, at = '', flow = null, table = false, held = [], showing = false, here = false, goneAt = 0; // here: this phone shows its own board, although there is a TV
export const isTv = Tv.isTv;
const id = () => { let p = store.get('phone'); if (typeof p !== 'string') { p = Array.from(crypto.getRandomValues(new Uint8Array(6)), v => v.toString(16).padStart(2, '0')).join(''); store.set('phone', p) } return p };
const face = (piece, cls = '') => h('img', { className: 'face ' + cls, src: `img/${piece}.webp`, alt: '' });
export const init = o => ({ T, boards, UI, front, show, wait3 } = o);
export const saved = () => { const x = store.get('link'); return x?.v === 1 && boards?.[x.theme] && x.book && x.keep?.length && !x.keep.at(-1).view.over ? x : null };
export const on = () => !!room;
export const busy = () => !!room && !['join', 'none'].includes(room.mode);
export const inside = () => ({ room });

// ---------- starting and stopping ----------
function begin() {
  end(); room = new Room({ T, boards, me: id(), tv: Tv.isTv, net: { linked: p => !!mesh?.linked(p), send: (p, m) => !!mesh?.send(p, m) }, now: () => Date.now(), store: { save: x => x ? store.set('link', x) : store.del('link') }, ui: { skip: () => Table.skipNow(), change, packet, late, ask: askSeat, told } });
  mesh = new Mesh(room.me, { up: p => room?.up(p), down: p => room?.gonePhone(p), message: (p, m) => room?.got(p, m), near }); timer = setInterval(beat, 250); keepAwake(); here = false; if (!Tv.isTv) history.pushState?.({ tat: 1 }, ''); // so that "back" opens the menu
}
function end() { clearInterval(timer); closeFlow(); const m = mesh; if (m) setTimeout(() => m.stop(), 600); room = null; mesh = null; table = false; here = false; goneAt = 0; snd.quiet(false); held = []; showing = false; at = ''; try { awake?.release() } catch {} awake = null }
function beat() { if (!room) return; try { room.tick() } catch (e) { console.warn(e) } if (!room) return; mesh.want(room.crowd); if (Tv.isTv) { if (table) Tv.draw() } else if (table) tvWatch(); const k = table && link.stuck() ? room.host ? room.stopped : isLong() + '' : ''; if (k !== lastKey) { lastKey = k; Table.refresh() } }
let lastKey = ''; const isLong = () => Date.now() - (room.down[room.book.host] || Date.now()) > 9000; // the first seconds of a break need no buttons: most links come back by themselves
async function keepAwake() { try { if (!document.hidden) awake = await navigator.wakeLock.request('screen') } catch {} }
document.addEventListener('visibilitychange', () => { if (!room) return; room.hide(document.hidden); if (!document.hidden) { keepAwake(); beat(); Table.refresh() } });
addEventListener('popstate', () => { if (!room || Tv.isTv) return; history.pushState?.({ tat: 1 }, ''); if (sheetOpen()) { if (!sheetOpen().locked) shut() } else if (table) Table.menu(); else back() });
const told = t => { if (!room) return; if (Tv.isTv) { if (room.mode === 'none') tv(); return } if (room.mode === 'none') { end(); shut(true); UI.title() } sheet('A message', [h('p', { className: 'big' }, t), btn('OK', () => shut(), 'gold wide')], { tag: 'link' }) };
function change() { if (!room) return; if (room.mode === 'none') return; if (Tv.isTv) { if (room.mode === 'lobby') { table = false; Table.leaveTable() } if (table) Table.refresh(); return Tv.draw() } if (room.gather) return gather(); if (room.mode === 'lobby') { table = false; return lobby() } if (room.mode === 'join') return; if (table) Table.refresh(); else if (['play', 'over'].includes(room.mode) && !showing && !held.length) finding() }

// ---------- the table ----------
const link = {
  get seats() { return room?.seats || [] }, get host() { return !!room?.host }, move: a => room ? room.move(a) : Promise.resolve('The game has ended'), seen: r => room?.seen(r), clock: () => room ? room.clock() : { left: 0, acc: 0, timed: false }, choice: () => room?.st?.choice || null,
  away: i => { const p = room?.phoneOf(i); return !!p && p.pid !== room.me && !p.left && (room.host ? room.away(p.pid) : p.pid === room.book.host ? !mesh.linked(p.pid) : !!room.st?.away?.includes(i)) },
  isTv: Tv.isTv, get tv() { return room?.screen() || null }, get here() { return here }, skipTv: () => room?.say(room.book.tv, { k: 'skip' }), tvAway: () => goneAt && Date.now() - goneAt > 6000, tvBox, version: () => Tv.speed(),
  // waits until the TV has shown packet r, or the TV is gone
  async done(r) { const me = room, t0 = Date.now(); while (room === me && !here && me.screen() === 'on' && !me.tvDone(r) && Date.now() - t0 < 42000) await new Promise(f => setTimeout(f, 60)) },
  stuck: () => !!room && (room.host ? !!room.stopped && room.stopped !== 'check' : room.mode === 'play' && !mesh.linked(room.book.host)), notice,
};
async function packet(m) {
  if (table) return void Table.feed(m); held.push(m); if (showing) return; showing = true; const me = room; if (Tv.isTv || !room.screen()) await wait3(room.T); if (me !== room || !held.length) { showing = false; return }
  shut(true); const first = held.shift(); table = true; showing = false; if (!Tv.isTv) { show('game'); hush() } const up = Table.start(room.T, first.view, UI, { log: first.log || room.log, fly: !!first.first, r: first.r }, link); for (const x of held.splice(0)) Table.feed(x); await up; if (me !== room) return; room.seen(first.r); if (first.first && first.view.cfg.timer && !Tv.isTv && table) rules(first.view);
}
const rules = s => sheet('The turn timer', [h('p', { className: 'big' }, `Each turn has ${s.cfg.timer} seconds.`), h('p', {}, timerText(room.host ? 'you, the host, decide' : `${hostName()} decides`)), btn('OK', () => shut(), 'gold wide')], { tag: 'link' });
const timerText = who => `If it runs out, ${who}: skip the turn, pause, or let the computer play that one turn. Everyone sees the choice. When it is the host’s own turn, the next person decides.`;
const hostName = () => room.book ? room.names(room.book.host) : 'The host';
// shown in place of the buttons when the game can't go on
function notice() {
  if (!room || Tv.isTv) return null; const box = (...k) => h('div', { className: 'ask' }, ...k);
  if (room.host) {
    if (room.stopped === 'alone') return box(h('p', {}, 'The other phones are out of reach, so the game waits. They may be playing on with a new host.'), h('div', { className: 'two' }, btn('Show my code', addPhone, 'gold'), btn('Scan their code', () => sure('Look for the others?', 'If another phone runs the game now, this phone joins it again.', 'Scan their code', () => { room.stepDown(room.book.host, room.book.term); scanHost() }))), btn('Play on without them', () => sure('Play on without them?', 'Do this only if they have stopped. If they play on as well, the game with the newest host wins when the phones meet, and the other one’s moves are lost.', 'Play on', () => room.playAlone()), 'soft wide'));
    if (room.stopped === 'newer') return box(h('p', {}, 'Another phone has a newer save of this game. It opens as soon as more of its players are here.'), h('div', { className: 'two' }, btn('Show my code', addPhone, 'gold'), btn('Go on now', () => sure('Go on now?', 'This takes the newest save that the phones here can open. Later moves are lost.', 'Go on', () => room.claim(true))))); return null;
  }
  if (room.mode !== 'play' || mesh.linked(room.book.host)) return null; const N = possessive(hostName()), long = isLong();
  if (!long) return box(h('p', {}, `${N} phone is out of reach. Trying to get it back.`)); const others = room.others.filter(p => mesh.linked(p)).length;
  if (room.book.host === room.me) return box(h('p', {}, 'Looking for the phone that hosts the game now.'), h('div', { className: 'two' }, btn('Scan its code', scanHost, 'gold'), btn('Host it here', () => room.openGather())));
  return box(h('p', {}, `${N} phone hosts the game, and it is out of reach.` + (others ? ' If it stays away, one of you takes over.' : '')), h('div', { className: 'two' }, btn('Scan the host’s code', scanHost, 'gold'), btn('Host it here', () => sure('Host the game here?', `Do this only if ${N} phone is really gone. Otherwise scan the code on it: the game goes on from there.`, 'Host it here', () => others ? room.claim(true) : room.openGather()))));
}
const sure = (title, text, yes, f) => sheet(title, [h('p', { className: 'big' }, text), btn(yes, () => { shut(); f() }, 'gold wide'), btn('No, go back', () => shut(), 'wide')], { tag: 'link' });
export function phones(back) {
  const s = room.s || room.view, B = room.book; sheet('Players and phones', [h('div', { className: 'lands' }, ...B.phones.filter(p => !p.left).map(p => h('div', { className: 'lot', style: { '--city': COL[s.players[p.seats[0]]?.piece] || '#d8c9a8' } }, h('div', {}, h('b', {}, room.names(p.pid)), h('small', {}, (p.pid === room.me ? 'This phone' : mesh.linked(p.pid) ? 'Linked' : 'Out of reach') + (p.pid === B.host ? ', hosts the game' : '')))))),
    room.book.tv && h('div', { className: 'lot', style: { '--city': '#f0bf5c' } }, h('div', {}, h('b', {}, 'The TV'), h('small', {}, room.screen() === 'on' ? 'Shows the board' : 'Out of reach')), room.host && btn('Stop using it', () => { room.dropTv(); shut(); }, 'small')), room.host && room.screen() !== 'on' && btn(room.book.tv ? 'Scan the TV' : 'Show the board on a TV', scanTv, 'wide'), room.book.tv && !room.host && room.screen() !== 'on' && h('p', { className: 'fine' }, `Only ${possessive(hostName())} phone, which hosts, can scan the TV.`),
    h('p', { className: 'fine' }, 'Every phone keeps a copy of the save. If the host’s phone goes, another one takes over.'), room.host ? btn('Show a code to join or come back', addPhone, 'gold wide') : !mesh.linked(B.host) && btn('Scan the host’s code', scanHost, 'gold wide')], { back, tag: 'link' });
}

// ---------- a TV shows the board ----------
// the TV's page: it waits for a phone to scan it
export function tv() { begin(); room.join([{ name: 'TV' }]); shut(true); Tv.start({ restart: tv, room: () => room, mesh: () => mesh, front, show }) }
const hush = () => snd.quiet(!!room?.screen() && !here && room.screen() === 'on'); // the sound is on the TV
function tvWatch() { const x = room.screen(); if (x === 'away') goneAt ||= Date.now(); else { if (goneAt && x === 'on') here = false; goneAt = 0 } hush(); const k = x + here + !!link.tvAway(); if (k !== tvKey) { tvKey = k; Table.newBoard() } }
let tvKey = '';
// on a phone, in the place of the board
function tvBox() {
  if (room.screen() === 'on') return [h('p', { className: 'tvline' }, 'The board is on the TV')]; if (!link.tvAway()) return [h('p', { className: 'tvline' }, 'Looking for the TV')];
  return [h('p', { className: 'tvline' }, 'The TV is out of reach. You can play on.'), h('div', { className: 'two' }, room.host ? btn('Scan the TV', scanTv, 'small') : '', btn('Show the board here', () => { here = true; tvWatch() }, 'small'))];
}

// ---------- leaving ----------
export function leave() {
  const h_ = room.host, others = room.others.some(p => mesh.linked(p)), over = room.mode === 'over'; if (over) return away(false);
  sheet('Leave for now?', [h('p', { className: 'big' }, h_ && others ? 'Another phone takes over as the host, and your seat waits for you.' : h_ ? 'The game is saved on this phone.' : 'Your seat, money and cards wait for you.'), h('p', {}, others ? 'To come back, open the game, tap Carry on, and scan the host’s code.' : 'To play on, open the game and tap Carry on.'), btn('Leave for now', () => away(false), 'gold wide'), btn('No, keep playing', () => shut(), 'wide')], { tag: 'link' });
}
function away(quit) { room.leave(quit); end(); shut(true); UI.title() }
export async function quit(p) { // one person quits. The last one on this phone takes the phone out of the game
  const me = room, rest = room.seats.filter(i => i !== p.id && (room.s || room.view).players[i].alive && (room.s || room.view).players[i].kind === 'human'); if (link.stuck()) return leave(); const e = await room.move({ t: 'quit', who: p.id }); if (e || me !== room || rest.length) { if (e) told(e + '.'); return }
  if (room.mode === 'over') return; if (!room.others.some(q => mesh.linked(q)) && room.host) return; // nobody to hand over to: the table asks how to go on
  sheet('You left the game', [h('p', { className: 'big' }, room.host ? 'Another phone hosts it from now on.' : 'The others play on.'), btn('Back to the title', () => { shut(true); UI.title() }, 'gold wide')], { locked: true, tag: 'link' }); room.leave(true); end();
}

// ---------- the list of players before the game ----------
const minutes = c => c.end === 'last' ? 'Until one player is left' : `${c.minutes} minutes, then the richest wins`;
function lobby() {
  if (!room || room.mode !== 'lobby') return; const T = room.T, W = lang(T), L = room.lobby, H = room.host, c = L.cfg, why = H ? room.ready() : null; useLook(T); if (at !== 'lobby') { at = 'lobby'; early(); show('setup'); if (sheetOpen()?.tag !== 'link') shut(true); scrollTo(0, 0) }
  const list = L.seats.map((s, i) => { const mine = s.pid === room.me, gone = s.pid && !mine && !mesh.linked(s.pid) && (H || s.pid === room.book.host); return h('div', { className: 'seat slim' + (gone ? ' gone' : ''), style: { '--k': COL[s.piece] } }, mine ? h('button', { type: 'button', className: 'piece', 'aria-label': 'Change your piece', on: () => change1(s, i) }, face(s.piece)) : face(s.piece), h('div', {}, h('b', {}, s.name), h('small', {}, !s.pid ? (s.kind === 'easy' ? 'Easy computer' : 'Computer') : mine ? 'This phone. Tap the picture to change it' : gone ? 'Out of reach' : s.pid === room.book.host ? 'Hosts the game' : 'On their own phone')), H && !(mine && L.seats.filter(x => x.pid === room.me).length < 2) ? h('button', { type: 'button', className: 'x', 'aria-label': `Remove ${s.name}`, on: () => room.drop(i) }, '×') : '') });
  const li = [minutes(c), c.quit === 'cpu' ? 'If someone quits, the computer plays on for them' : 'If someone quits, everything goes back to the bank', c.auctions ? W.lobbyAuction : 'No auctions', c.double && `Double on Start: stopping right on it pays ${W.n(T.bonus * 2)}`, c.quick && W.lobbyQuick, c.timer ? `Turn timer: ${c.timer} seconds. ${timerText('the host decides')}` : 'No turn timer'].filter(Boolean);
  front.replaceChildren(h('div', { className: 'setup lobby' }, h('header', {}, h('h1', {}, H ? 'Who plays?' : 'You’re in'), btn('Leave', back, 'soft')), h('section', {}, h('h2', {}, `Players (${L.seats.length} of ${MAX})`), ...list, H && L.seats.length < MAX && btn('Let a phone join', addPhone, L.seats.length < 2 ? 'gold wide' : 'wide'), H && L.seats.length < MAX && btn('Add a computer', () => room.addComputer(UI.bots.find(n => !L.seats.some(s => s.name === n))), 'soft wide')),
    h('section', {}, h('h2', {}, 'The board'), h('p', { className: 'big' }, `${W.label}${H ? '' : ', chosen by the host'}`), !room.book.tv ? h('p', {}, H ? 'Every phone shows it. Or put it on a TV, and the phones are the controls.' : 'Every phone shows the board.') : h('p', { className: 'big' }, room.screen() === 'on' ? 'The board is on the TV.' : 'The TV is out of reach. Keep its page open' + (H ? ', or scan it again.' : '.')), H && room.screen() !== 'on' && btn(room.book.tv ? 'Scan the TV again' : 'Show the board on a TV', scanTv, 'wide'), H && room.book.tv && btn('Without the TV', () => room.dropTv(), 'soft wide')),
    h('section', {}, h('h2', {}, 'Rules for this game'), h('ul', { className: 'rules' }, ...li.map(t => h('li', {}, t)))), h('section', { className: 'go' }, H ? [why && h('p', { className: 'fine' }, why), btn('Start the game', () => { const e = room.ready(); if (e) return told(e); room.start() }, 'gold wide', { disabled: !!why })] : h('p', { className: 'big' }, mesh.linked(room.book.host) ? `Waiting for ${room.phone(room.book.host).name} to start.` : `${possessive(room.phone(room.book.host).name)} phone is out of reach. Keep it on, or scan its code again.`), !H && !mesh.linked(room.book.host) && btn('Scan the host’s code', scanHost, 'gold wide'))));
}
function change1(s, i) { const L = room.lobby.seats, used = L.filter((x, j) => j !== i).map(x => x.piece); sheet('Choose a piece', h('div', { className: 'pieces' }, ...room.T.pieces.map(p => h('button', { type: 'button', 'aria-pressed': String(p.id === s.piece), disabled: used.includes(p.id), on() { shut(); const mine = L.filter(x => x.pid === room.me); room.setMine(mine.map(x => ({ name: x.name, piece: x === s ? p.id : x.piece }))) } }, face(p.id), p.name, h('small', {}, used.includes(p.id) ? 'Taken' : '')))), { tag: 'link' }) }
function back() { if (!room) return UI.title(); const others = room.others.some(p => mesh.linked(p)); if (room.mode === 'lobby' && others) return sheet(room.host ? 'Close this game?' : 'Leave this game?', [h('p', { className: 'big' }, room.host ? 'The other phones go back to their title.' : 'The host has to let you join again.'), btn(room.host ? 'Close it' : 'Leave', () => away(false), 'red wide'), btn('No, go back', () => shut(), 'wide')], { tag: 'link' }); away(false) }
export function host(cfg, seats, board) { begin(); room.openLobby(cfg, seats, seats.find(s => s.kind === 'human').name, board) }
export function again() { table = false; at = ''; shut(true); room.again() } // the same phones once more

// ---------- joining ----------
export function join() {
  const T = look(), S = store.get('join') || [{ name: '', piece: T.pieces[1].id }]; for (const p of S) p.piece = twin(T, p.piece); at = 'join'; const list = h('div', { className: 'seats' }), warn = h('p', { className: 'warn' }); show('setup');
  const draw = () => { more.hidden = S.length > 2; list.replaceChildren(...S.map((p, i) => { const inp = h('input', { type: 'text', maxLength: 12, value: p.name, placeholder: 'Your name', 'aria-label': `Name of person ${i + 1}`, autocomplete: 'off', spellcheck: false }); inp.addEventListener('input', () => p.name = inp.value); return h('div', { className: 'seat', style: { '--k': COL[p.piece] } }, face(p.piece), h('div', {}, inp, h('div', { className: 'mini6' }, ...T.pieces.map(x => h('button', { type: 'button', 'aria-label': x.name, 'aria-pressed': String(x.id === p.piece), on() { p.piece = x.id; draw() } }, face(x.id))))), S.length > 1 ? h('button', { type: 'button', className: 'x', 'aria-label': 'Remove', on() { S.splice(i, 1); draw() } }, '×') : '') })) };
  const more = btn('Someone else plays on this phone too', () => { S.push({ name: '', piece: T.pieces.find(x => !S.some(p => p.piece === x.id)).id }); draw() }, 'soft wide');
  front.replaceChildren(h('div', { className: 'setup lobby' }, h('header', {}, h('h1', {}, 'Join a game'), btn('Back', UI.title, 'soft')), h('section', {}, list, more), h('section', { className: 'go' }, first(), warn, btn('Scan the host’s code', () => { S.forEach(p => p.name = p.name.trim()); if (S.some(p => !p.name)) return void (warn.textContent = 'Type a name first.'); store.set('join', S); begin(); at = 'join'; room.join(structuredClone(S)); scanHost() }, 'gold wide')))); draw(); scrollTo(0, 0); early();
}
const first = () => [h('p', { className: 'fine' }, 'All phones must be on the same Wi-Fi, or on the hotspot of one of them. It needs no internet.'), useSafari()];
// iPhones and iPads: other browsers there may need a permission, Safari doesn't
export const useSafari = () => apple && !safari && h('p', { className: 'tip' }, 'On an iPhone or iPad, use Safari to play on several phones. Open this same page there.');
// the game has started already: maybe this phone takes the seat of one that is gone
function late(free) { if (!room) return; sheet('The game has started', free.length ? [h('p', { className: 'big' }, 'Are you one of these players? Then you can carry on from this phone.'), ...free.map(f => btn(`I’m ${f.names}`, () => { room.takeSeat(f.pid); sheet('One moment', [h('p', { className: 'big' }, 'The host has to say yes on their phone.')], { tag: 'link' }) }, 'wide')), btn('No, go back', () => away(false), 'soft wide')] : [h('p', { className: 'big' }, 'All seats are taken. You can join when the next game starts.'), btn('OK', () => away(false), 'gold wide')], { locked: true, tag: 'link' }) }
function askSeat(from, names, old) { const me = room, a = yes => { shut(); if (me === room) room.allow(from, old, yes) }; sheet(`Is this ${names}?`, [h('p', { className: 'big' }, `A new phone wants to take over the seat of ${names}, with ${lang(room.T).seat}.`), btn('Yes, let them in', () => a(true), 'gold wide'), btn('No', () => a(false), 'wide')], { locked: true, tag: 'link' }) }

// ---------- opening a saved linked game ----------
export function carryOn() {
  const x = saved(); if (!x) return UI.title(); useLook(boards[x.theme]); at = 'carry'; show('setup'); const was = x.role === 'host', N = x.book.phones.find(p => p.pid === x.book.host)?.name || 'the host', go = as => () => { begin(); at = as === 'host' ? 'gather' : 'find'; room.load(x, as); if (as === 'host') gather(); else { finding(); scanHost() } };
  const host_ = btn(was ? 'Host it from this phone' : 'Host it here instead', go('host'), was ? 'gold wide' : 'wide'), scan = btn('Scan the host’s code', go('guest'), was ? 'wide' : 'gold wide');
  front.replaceChildren(h('div', { className: 'setup lobby' }, h('header', {}, h('h1', {}, 'Carry on'), btn('Back', UI.title, 'soft')), h('section', {}, h('p', { className: 'big' }, `Round ${x.keep.at(-1).view.round}, with ${x.keep.at(-1).view.players.filter(p => p.alive).map(p => p.name).join(', ')}.`), h('p', {}, was ? 'This phone hosted the game. If another phone runs it now, scan the code on that one.' : `${N} hosted the game. If that phone runs it again, scan its code.`)), h('section', { className: 'go' }, first(), ...(was ? [host_, scan] : [scan, host_])))); scrollTo(0, 0);
}
function finding() { if (at === 'finding') return; at = 'finding'; show('setup'); front.replaceChildren(h('div', { className: 'setup lobby' }, h('header', {}, h('h1', {}, 'Carry on'), btn('Back', () => away(false), 'soft')), h('section', { className: 'go' }, h('p', { className: 'big' }, 'Scan the code on the host’s phone. On that phone it is under Menu, Players and phones.'), btn('Scan the host’s code', scanHost, 'gold wide')))) }
function gather() {
  if (!room?.gather) return; if (at !== 'gather') { at = 'gather'; table = false; if (sheetOpen()?.tag !== 'link') shut(true); show('setup'); scrollTo(0, 0) } const g = room.gathered(), all = g.phones.every(p => p.here);
  front.replaceChildren(h('div', { className: 'setup lobby' }, h('header', {}, h('h1', {}, 'Who is here?'), btn('Leave', () => away(false), 'soft')), h('section', {}, ...g.phones.map(p => h('div', { className: 'lot', style: { '--city': p.here ? '#8df0b2' : '#5a6b62' } }, h('div', {}, h('b', {}, p.names), h('small', {}, p.me ? 'This phone' : p.here ? 'Here' : 'Not here yet')))), !all && btn('Let a phone join', addPhone, g.can ? 'wide' : 'gold wide')),
    h('section', { className: 'go' }, h('p', { className: 'fine' }, !g.can ? 'One phone alone can’t open this save, because the secret cards of the others are in it. One more phone from the game has to join.' : g.old ? 'The very last move needs one more phone. Without it, the game goes on from just before.' : all ? 'Everyone is here.' : 'You can start before everyone is here. The others can join later and get their seat back.'), btn('Carry on the game', () => { if (!room.carryOn()) gather() }, 'gold wide', { disabled: !g.can }))));
}

// ---------- the two codes ----------
const early = async () => { if (await cameraState() === 'granted') nearby() }; // so that the answer is there when the codes are wanted
function closeFlow() { flow?.scan?.stop(); clearInterval(flow?.timer); const l = flow?.link; flow = null; if (l && !l.pid) mesh?.drop(l) }
function near(l, state) { if (state === 'known' && flow?.link === l) { const f = flow; flow = null; f.scan?.stop(); clearInterval(f.timer); if (sheetOpen()?.tag === 'link' && f.box === sheetOpen().veil) shut(); f.done?.(l.pid) } }
function step(title, kids) { const f = flow; sheet(title, [...kids, f.tip, btn('Cancel', () => { closeFlow(); shut(); change() }, 'soft wide')], { locked: true, kind: 'wide', tag: 'link' }); f.box = sheetOpen().veil }
function newFlow() { closeFlow(); const f = flow = { tip: h('div', { className: 'tip', hidden: true }) }; mayAsk().then(v => f.may = v); return f }
// Android 17 keeps a browser away from other phones until it is allowed
const inSettings = 'Settings, Apps, Chrome, Permissions, Nearby devices: Allow. If Tycoons & Thieves has its own entry in Apps, allow it there too. Then close the game fully and open it again.';
function tip(f, tv) { f.tip.hidden = false; f.tip.replaceChildren(...[h('p', {}, h('b', {}, tv ? 'Not linked yet, still trying. Check these:' : 'Not linked yet, still trying. Check on both phones:')), h('ul', {}, apple ? !safari && h('li', {}, 'On an iPhone or iPad, use Safari. Another browser may have to be allowed under Settings, Privacy & Security, Local Network.') : f.may && h('li', {}, inSettings), h('li', {}, 'Both are on the same Wi-Fi, or on the hotspot of one of them.'), h('li', {}, 'Both screens are on.'), tv ? h('li', {}, 'Then cancel, and scan the TV once more.') : h('li', {}, 'Mobile data off can help. Some Wi-Fi keeps phones apart: then use a hotspot.'))]) }
// ...so before the codes the game looks at the network, and only stops where something is clearly in the way. "Go on" is always there
const skip = { net: false, allow: false };
async function ready(f) {
  for (; ;) {
    if (flow !== f) return false; if (skip.net || room?.others.some(p => mesh.linked(p))) return true; const t = setTimeout(() => { if (flow === f) step('One moment', [h('p', { className: 'big' }, 'Checking the network.')]) }, 300), r = await surely(); clearTimeout(t); if (flow !== f) return false;
    if (r === 'mobile' || r === 'none') { if (!await noNet(f, r)) return flow === f } else if (r === 'blocked' && !skip.allow && await mayAsk()) return allow(f); else return true;
  }
}
// looks again and again while a sheet is up, and stops when now() says so
function watch(f, now, ms = 700) { let busy = false; clearInterval(f.timer); f.timer = setInterval(async () => { if (busy || document.hidden) return; busy = true; try { const r = await nearby(); if (flow === f && f.timer) await now(r) } finally { busy = false } }, ms) }
// true: there is a network now, look once more. false: go on without
const noNet = (f, r) => new Promise(ok => {
  const end = v => { f.timer = clearInterval(f.timer); ok(v) };
  step('Join the same network first', [h('p', { className: 'big' }, r === 'none' ? 'This phone isn’t on a network yet.' : 'This phone seems to be on mobile data only.'), h('p', {}, 'Put it on the same Wi-Fi as the other phones, or turn on the hotspot of one of them. It needs no internet.'), h('p', { className: 'fine', role: 'status' }, 'The game goes on by itself once it finds one.'), btn('Go on anyway', () => { skip.net = true; end(false) }, 'wide')]);
  watch(f, r => { if (r !== 'mobile' && r !== 'none') end(true) });
});
const allow = f => new Promise(ok => {
  const live = h('p', { role: 'status', hidden: true }), steps = h('div', { className: 'tip', hidden: true }, h('p', {}, inSettings)), go = btn('Allow', () => press(), 'gold wide'), on = btn('Go on without it', () => { skip.allow = true; end() }, 'wide'), end = () => { f.timer = clearInterval(f.timer); ok(flow === f) }; let tries = 0, was = null;
  const press = async () => {
    tries = 0; steps.hidden = true; live.hidden = false; live.textContent = 'Tap Allow on each question that comes up.'; go.textContent = 'Ask again'; go.className = 'b gold wide'; on.className = 'b wide'; was = await answer(); if (flow !== f) return; ask();
    watch(f, async r => { // goes on by itself, also when the permission was given in the phone's settings. The browser's own yes counts more than the check here
      const a = await answer(); if (flow !== f || !f.timer) return; if (r !== 'blocked' || a === 'granted' && was !== 'granted' && tries) return end(); if (++tries < 2 && a !== 'denied') return;
      steps.hidden = false; live.textContent = 'The game still can’t see other phones, but it may be wrong. If Nearby devices is already allowed, just go on.'; on.textContent = 'Go on'; on.className = 'b gold wide'; go.className = 'b wide';
    });
  };
  step('Allow nearby devices', [h('p', { className: 'big' }, 'This phone seems to keep the game away from other phones.'), h('p', {}, 'Tap Allow, and the browser asks for it. Your phone may ask once more after that.'), live, steps, go, on]);
});
async function camera(f, why) { if (await cameraState() === 'granted') return flow === f; return new Promise(ok => { step('The camera', [h('p', { className: 'big' }, why), h('p', {}, 'It only reads the codes. No picture is kept or sent.'), btn('Go on', async () => { await askCamera(); ok(flow === f) }, 'gold wide')]) }) }
function linking(f) {
  const live = h('p', { className: 'fine', role: 'status' }, 'This takes a few seconds.'), t0 = Date.now(); step('Linking the phones', [h('p', { className: 'big' }, 'Keep both screens on.'), live]);
  f.timer = setInterval(async () => { if (flow !== f) return; const w = await f.link.wire(), n = Math.round((Date.now() - t0) / 1000); live.textContent = (w.back ? 'The phones reach each other. Almost there.' : w.heard ? 'The other phone is calling this one.' : 'Calling the other phone.') + (n > 9 ? ` ${n} s` : ''); if (n > 20 && f.tip.hidden) tip(f) }, 1000);
}
// the host: shows a code, then reads the other phone's
export async function addPhone() {
  if (!room) return; const f = newFlow(); if (!await camera(f, 'To let a phone join, the two phones scan one code each. For that the game needs the camera.') || !await ready(f)) return; step('Let a phone join', [h('p', {}, 'Making a code')]);
  let c; try { f.link = mesh.make('first'); c = await f.link.offer() } catch (e) { c = null } if (flow !== f) return;
  if (!c || !f.link.myAddrs.length) return step('No network', [h('p', { className: 'big' }, c ? 'This phone isn’t on a network yet. Join a Wi-Fi, or turn on its hotspot. It needs no internet.' : 'This browser can’t link phones.'), btn('Try again', addPhone, 'gold wide')]);
  const show1 = async () => { f.scan?.stop(); f.scan = null; const q = await code(c); if (flow !== f) return; step('1. Let them scan this', [h('p', {}, room.mode === 'lobby' ? 'On the other phone: open the game, tap Join a game, then scan.' : 'On the other phone: open the game, tap Carry on, then scan.'), q, btn('Next: scan their code', scan2, 'gold wide')]) };
  const scan2 = () => { f.scan = scanner(async t => { await f.link.accept(t); f.scan?.stop(); linking(f) }); step('2. Scan the code on their phone', [...f.scan.box, btn('Show my code again', show1, 'wide')]) }; show1();
}
// the TV: the phone that hosts scans its code, and nothing else is needed
export async function scanTv() {
  if (!room?.host) return; const f = newFlow(); if (!await camera(f, 'To link the TV, this phone scans the code on it. For that the game needs the camera.') || !await ready(f)) return; let busy = false;
  f.scan = scanner(async t => {
    if (busy) return; if (!isTvCode(t)) throw Error(/^TAT1/.test(t) ? 'wrong code' : 'not a link code'); busy = true; f.scan.stop(); const live = h('p', { className: 'fine', role: 'status' }, 'This takes a few seconds.'), t0 = Date.now(), l = mesh.make('second'); step('Linking the TV', [h('p', { className: 'big' }, 'Keep this screen on.'), live]); let k = null;
    try { f.link = l; k = await knockTv(t, l) } catch (e) { console.warn(e); if (flow !== f) return; f.link = null; mesh.drop(l); return step('No link with the TV', [h('p', { className: 'big' }, e.message === 'TV not found' ? 'The TV isn’t on this phone’s network. Put both on the same Wi-Fi.' : 'That didn’t work. Scan the newest code on the TV.'), btn('Try again', scanTv, 'gold wide')]) }
    if (flow !== f) return; f.timer = setInterval(async () => { if (flow !== f) return; const g = await k.got().catch(() => ({ ok: 0 })), n = Math.round((Date.now() - t0) / 1000); if (flow !== f) return; live.textContent = (g.ok ? 'The TV hears this phone. Almost there.' : 'Calling the TV.') + (n > 6 ? ` ${n} s` : ''); if (n > 12 && f.tip.hidden) tip(f, true) }, 700);
  });
  step('Scan the TV', [h('p', {}, 'On the TV’s Internet app, open ', h('b', {}, location.host + location.pathname.replace(/index\.html$/, '')), '. It shows a code.'), ...f.scan.box]);
}
// the others: read the host's code, then show their own
export async function scanHost() {
  if (!room) return; const f = newFlow(); if (!await camera(f, 'To link the phones, each scans a code on the other one. For that the game needs the camera.') || !await ready(f)) return;
  f.scan = scanner(async t => { const l = mesh.make('second'); let c; try { c = await l.reply(t) } catch (e) { mesh.drop(l); throw e } if (flow !== f) return mesh.drop(l); f.link = l; f.scan.stop(); const q = await code(c); if (flow !== f) return; const live = h('p', { className: 'fine', role: 'status' }, 'This closes by itself when the phones are linked.'), t0 = Date.now(); step('2. Let the host scan this', [h('p', {}, 'On the host’s phone, tap “Next: scan their code”.'), q, live]);
    f.timer = setInterval(async () => { if (flow !== f) return; const w = await l.wire(); if (w.back || w.heard) live.textContent = 'The phones reach each other. Keep this screen on.'; if (Date.now() - t0 > 45000 && f.tip.hidden) tip(f) }, 1000) });
  step('1. Scan the host’s code', [h('p', {}, 'On the host’s phone it is under “Let a phone join”.'), ...f.scan.box]);
}
