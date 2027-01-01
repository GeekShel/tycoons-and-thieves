// One game shared by several phones. No drawing and no real links in here, so it can be tested with made-up phones and time.
// One phone hosts: it alone runs the rules, and after every move it sends each phone what that phone may see, the events to
// replay, and a copy of the save (its secret part split, see vault.js). A phone that comes back gets the newest state.
// A TV can show the board (book.tv). It is not one of the phones: it has no seat, no copy of the save and no vote, and never hosts. It gets what everybody may see,
// and the phones wait with their buttons until the TV has shown what happened.
// Every host has its own, ever higher term. A phone only follows the highest term it knows, so an old host that returns steps down.
import * as R from '../rules.js'; import { decide } from '../computer.js'; import { words } from '../words.js'; import { split, combine } from './vault.js'; import { twin } from '../lang.js';
// what this version understands. 1: the first board, of 36 spaces. 2: also the one of 40. A game only asks for what its own board needs
// (proto in the theme file), so phones with an older version can still play on in an older game. 3: a TV shows the board.
// 4: boards with a look, words and pieces of their own
export const PROTO = 4, FIRST = 'made-up-cities';
// all in milliseconds. grace: how long a silent host is waited for. away: when a silent player counts as away. gate: how long
// the others wait for a slow screen after the first one is done. tv: how long the TV may take to show one move
export const TIME = { tv: 40000, grace: 20000, rank: 6000, away: 8000, hidden: 15000, gate: 5000, cap: 45000, keep: 3, vote: 5000, nap: 5000 };
export const MAX = 6;
const newer = (a, b) => a.term - b.term || a.r - b.r, hex = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), v => v.toString(16).padStart(2, '0')).join('');
const TURN = ['turn', 'buy', 'debt'];

export class Room {
  // net: {linked(pid), send(pid, message)}. ui: {change(), packet(pk), late(list), ask(pid, names, old), told(text)}. store: {save(x)}
  constructor({ T, boards, me, name, net, ui, store, tv = false, now = () => performance.now(), rand = Math.random }) { Object.assign(this, { tv, T, newest: T, boards: boards || { [T.id]: T }, can: {}, me, name: name || '', net, ui, store, now, rand }); this.reset() }
  reset() { this.mode = 'none'; this.role = 'guest'; this.book = null; this.lobby = null; this.people = []; this.s = null; this.r = 0; this.keep = []; this.log = []; this.left = 0; this.acc = 0; this.voted = 0; this.down = {}; this.met = {}; this.bg = {}; this.seenBy = {}; this.gotBy = {}; this.queue = []; this.choice = null; this.st = null; this.stAt = 0; this.oldOn = []; this.bid = null; this.want = null; this.sent = null; this.think = 0; this.last = 0; this.hold = 0; this.newerCopy = null; this.waitHost = null; this.mv = 0; this.stSent = ''; this.stTime = 0; this.gone = false; this.denied = null; this.shown = 0; this.tvInfo = null }

  use(id = FIRST) { const T = this.boards[id]; if (T) this.T = T; return !!T } // the board of the game that this phone is in
  get proto() { return Math.max(this.book?.tv ? 3 : 1, this.mode === 'join' ? 1 : this.T.proto || 1) }

  // ---------- who is who ----------
  get host() { return this.role === 'host' }
  get idx() { return Math.max(0, this.book?.phones.findIndex(p => p.pid === this.me) ?? 0) }
  phone(pid) { return this.book?.phones.find(p => p.pid === pid) }
  phoneOf(seat) { return this.book?.phones.find(p => p.seats.includes(seat)) }
  get seats() { return this.phone(this.me)?.seats || [] }
  get view() { return this.keep.at(-1)?.view || null }
  linked(pid) { return pid === this.me || this.net.linked(pid) }
  get others() { return (this.book?.phones || []).filter(p => p.pid !== this.me && !p.left).map(p => p.pid) }
  // everybody this one keeps a link with: the phones, and the TV
  get crowd() { const t = this.book?.tv; return t && t !== this.me ? [...this.others, t] : this.others }
  get tvHere() { const t = this.book?.tv; return !!t && this.linked(t) && !this.bg[t] }
  // the TV as the players see it: 'on', 'away' or null. Only the host really knows
  screen() { return !this.book?.tv ? null : this.host ? this.tvHere ? 'on' : 'away' : this.st?.tv || 'on' }
  tvDone(r) { return this.host ? (this.seenBy[this.book?.tv] || 0) >= r : this.shown >= r }
  names(pid) { const p = this.phone(pid), s = this.s || this.view; const n = p && s ? p.seats.map(i => s.players[i].name) : []; return n.length ? n.join(' and ') : p?.name || 'The other phone' }
  term(...x) { return (Math.floor(Math.max(this.book?.term || 0, this.voted, ...x) / 8) + 1) * 8 + this.idx } // no two phones can ever make the same one
  heirs(s, on) { const plays = p => this.phone(p)?.seats.some(i => s.players[i].alive && s.players[i].kind === 'human'), L = this.book.order.filter(p => on.includes(p) && !this.phone(p)?.left); return [...L.filter(plays), ...L.filter(p => !plays(p))] }
  say(pid, m) { return this.net.send(pid, { ...m, gid: this.book?.gid }) }
  all(m) { for (const p of this.crowd) if (this.linked(p)) this.say(p, m) }
  hostLives() { return !!this.st && this.linked(this.book.host) && this.now() - this.stAt < 9000 } // the host's game is really running
  live() { return !!this.book && !this.gather && this.mode === 'play' && (this.host || this.hostLives()) } // is this phone in a game that is running now?
  awayFor(pid) { if (pid === this.me) return 0; if (!this.linked(pid)) return this.now() - (this.down[pid] ??= this.now()); return this.bg[pid] ? Math.max(0, this.now() - this.bg[pid] - TIME.hidden + TIME.away) : 0 }
  away(pid) { return this.awayFor(pid) >= TIME.away }

  // ---------- before the game ----------
  openLobby(cfg, seats, name, T = this.newest) { // seats: people on this phone and computers. T: the board that the host chose, for everybody
    this.reset(); this.T = T; this.name = name; this.mode = 'lobby'; this.role = 'host'; this.book = { gid: hex(), term: 8, host: this.me, phones: [{ pid: this.me, name, seats: [] }], on: [this.me], order: [] };
    this.lobby = { cfg: { ...cfg }, seats: seats.map(s => ({ name: s.name, piece: twin(T, s.piece), kind: s.kind, pid: s.kind === 'human' ? this.me : null })) }; this.sendLobby();
  }
  join(people) { this.reset(); this.people = people; this.name = people[0].name; this.mode = 'join'; this.ui.change() }
  // the people of one phone take their seats: free piece, own name, and a computer makes room when the table is full
  seat(pid, people) {
    const L = this.lobby.seats, old = L.filter(s => s.pid === pid), at = L.findIndex(s => s.pid === pid), rest = L.filter(s => s.pid !== pid), out = [];
    for (const p of people.slice(0, MAX)) {
      const all = [...rest, ...out]; if (all.length >= MAX) { const c = rest.findLastIndex(s => s.kind !== 'human'); if (c < 0) break; rest.splice(c, 1) }
      const used = [...rest, ...out], base = String(p.name || '').trim().slice(0, 12) || 'Player'; let n = base, k = 2; while (used.some(s => s.name.toLowerCase() === n.toLowerCase())) n = base.slice(0, 10) + ' ' + k++;
      const free = this.T.pieces.map(x => x.id).filter(x => !used.some(s => s.piece === x)); out.push({ name: n, kind: 'human', pid, piece: free.includes(twin(this.T, p.piece)) ? twin(this.T, p.piece) : free.includes(old[out.length]?.piece) ? old[out.length].piece : free[0] });
    }
    rest.splice(at < 0 ? rest.length : Math.min(at, rest.length), 0, ...out); this.lobby.seats = rest; const ph = this.phone(pid); if (ph && out[0]) ph.name = out[0].name; return out.length;
  }
  setMine(people) { if (this.host) { this.seat(this.me, people); this.sendLobby() } else { this.people = people; this.say(this.book.host, { k: 'mine', people }) } }
  addComputer(name, kind = 'normal') { const L = this.lobby.seats; if (L.length >= MAX) return; L.push({ name, kind, pid: null, piece: this.T.pieces.map(p => p.id).find(x => !L.some(s => s.piece === x)) }); this.sendLobby() }
  drop(i) { const s = this.lobby.seats[i]; if (!s) return; if (s.pid && s.pid !== this.me && this.lobby.seats.filter(x => x.pid === s.pid).length < 2) { this.say(s.pid, { k: 'out' }); this.book.phones = this.book.phones.filter(p => p.pid !== s.pid) } this.lobby.seats.splice(i, 1); this.sendLobby() }
  sendLobby() { this.all({ k: 'lobby', proto: this.proto, theme: this.T.id, book: this.book, lobby: this.lobby }); this.ui.change() }
  ready() { // why the game can't start yet, or null
    const L = this.lobby.seats; if (L.length < 2) return 'Add at least one more player.'; const gone = this.others.find(p => !this.linked(p)); if (gone) return `${this.phone(gone).name}’s phone is out of reach. Wait for it, or take that player off the list.`; return null;
  }
  start(seed = crypto.getRandomValues(new Uint32Array(1))[0]) {
    const L = this.lobby.seats, B = this.book; for (const p of B.phones) p.seats = L.map((s, i) => s.pid === p.pid ? i : -1).filter(i => i >= 0); B.phones = B.phones.filter(p => p.pid === this.me || p.seats.length);
    B.order = B.phones.map(p => p.pid); for (let i = B.order.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1));[B.order[i], B.order[j]] = [B.order[j], B.order[i]] }
    B.on = B.phones.map(p => p.pid).filter(p => this.linked(p)); this.s = R.newGame(this.T, this.lobby.cfg, L.map(s => ({ name: s.name, piece: s.piece, kind: s.kind })), seed).s; this.r = 0; this.mode = 'play'; this.left = this.s.cfg.timer * 1000; this.log = []; this.fresh(); this.opening = true; this.commit([], { snap: true, first: true });
  }
  again() { // the same phones, a new game: back to the lobby. It keeps its board, and only the first one, of 36, gives way to the one of 40 when every phone knows that
    const s = this.s, B = this.book, on = B.phones.filter(p => !p.left && this.linked(p.pid)), seats = s.players.map((p, i) => { const ph = B.phones.find(q => q.seats.includes(i)); return { name: p.name, piece: p.piece, kind: ph ? 'human' : p.kind === 'human' ? 'normal' : p.kind, pid: ph?.pid || null } }).filter(x => !x.pid || on.some(p => p.pid === x.pid));
    const cfg = { ...s.cfg }, name = this.name, term = B.term, met = this.met, tv = B.tv; if (this.T.id === FIRST && on.every(p => p.pid === this.me || this.can[p.pid] >= (this.newest.proto || 1))) this.T = this.newest; this.reset(); this.met = met; this.name = name; this.mode = 'lobby'; this.role = 'host'; this.book = { gid: hex(), term, tv, host: this.me, phones: on.map(p => ({ pid: p.pid, name: p.name, seats: [] })), on: on.map(p => p.pid), order: [] }; this.lobby = { cfg, seats }; this.sendLobby();
  }
  fresh() { for (const q of this.queue) q.done?.('Try again'); this.queue = []; if (this.want) { const w = this.want; this.want = null; w.done('Try again') } this.choice = null; this.seenBy = {}; this.gotBy = {}; this.oldOn = []; this.sent = { at: this.now(), first: null }; this.think = 0; this.bid = null; this.newerCopy = null; this.waitHost = null; this.denied = null; this.stSent = '' }

  // ---------- the host: every change is one save, sent to all ----------
  commit(ev, { snap = false, only = null, first = false } = {}) { // snap: jump to the state, without replaying. only: just this phone jumps
    const B = this.book, s = this.s, on = B.on.filter(p => this.linked(p)), rest = on.filter(p => p !== this.me); this.r++; B.term = B.term || 8; B.host = this.me;
    const need = B.on.length > 2 ? 2 : 1, xs = rest.map(p => B.phones.findIndex(q => q.pid === p) + 1), parts = split(R.hiddenOf(s), xs, need), book = structuredClone(B);
    const make = (pid, part) => { const seats = this.phone(pid)?.seats || [], j = snap || only === pid; return { k: 'pk', proto: this.proto, gid: B.gid, term: B.term, r: this.r, n: s.n, book, view: R.forSeat(s, seats), ev: j ? [] : ev.map(e => R.eventFor(e, seats)), snap: j, first, tv: this.screen(), left: this.left, part, log: j ? this.log.slice(-120) : undefined } };
    if (ev.length || snap || s.n !== this.keep.at(-1)?.n) { this.sent = { at: this.now(), first: null, r: this.r }; this.think = 0 } for (const [i, p] of rest.entries()) this.net.send(p, make(p, parts[i])); if (B.tv && this.linked(B.tv)) this.net.send(B.tv, make(B.tv, null));
    const mine = make(this.me, null); this.saved = this.now(); const was = this.keep.at(-1)?.n; this.keep = [{ term: B.term, r: this.r, n: s.n, view: mine.view, part: null, book, left: this.left }]; this.mode = s.over ? 'over' : 'play'; this.save(); if (mine.snap || mine.ev.length || was !== s.n) this.ui.packet({ ...mine, log: mine.log || this.log }); else this.seen(this.r); this.status(true);
  }
  act(a) { // one move by the rules
    const x = R.act(this.T, this.s, a, Math.round(this.acc)); if (x.err) return x.err; this.acc = 0; this.s = x.s; this.choice = null;
    for (const e of x.ev) { const w = words(this.T, x.s, e); if (w) this.log.push([x.s.turn.n, w, e.e === 'turn' ? 1 : 0]); if (['turn', 'timeup', 'resume'].includes(e.e)) this.left = x.s.cfg.timer * 1000 } if (this.log.length > 400) this.log = this.log.slice(-300);
    this.commit(x.ev); return null;
  }
  roster(on, only) { // who is linked changed
    const B = this.book; if (on.length < B.on.length || on.some(p => !B.on.includes(p))) { this.oldOn.push({ r: this.r + 1, on: B.on }); B.on = on } this.commit([], { only });
  }
  add(pid) { const B = this.book; delete this.down[pid]; this.seenBy[pid] = this.r + 1; this.roster(B.on.includes(pid) ? [...B.on] : [...B.on, pid], pid) }
  // the TV: the newest one that asks is the board
  setTv(pid) { const B = this.book, old = B.tv; if (this.others.some(p => this.can[p] < 3)) { this.net.send(pid, { k: 'out' }); return this.ui.told('One of the phones has a version of the game that doesn’t know the TV. Open the newest one on every phone.') } if (old && old !== pid) this.say(old, { k: 'out' }); B.tv = pid; delete this.down[pid]; if (this.gather) return this.ui.change(); if (this.mode === 'lobby') return this.sendLobby(); this.shownAt(pid, this.r); this.commit([], { only: pid }); this.ui.change() }
  dropTv() { const B = this.book; if (!this.host || !B?.tv) return; this.say(B.tv, { k: 'out' }); B.tv = null; if (this.mode === 'lobby') return this.sendLobby(); if (this.s && !this.gather) this.commit([], {}); this.ui.change() }
  shownAt(pid, r) { this.seenBy[pid] = Math.max(this.seenBy[pid] || 0, r); this.all({ k: 'shown', r: this.seenBy[pid] }) }
  // may this phone go on as the host? Not when the phones it lost could be playing on without it
  quorum() {
    this.oldOn = this.oldOn.filter(o => (1 + o.on.filter(p => p !== this.me && this.gotBy[p] >= o.r).length) * 2 < o.on.length);
    return [this.book.on, ...this.oldOn.map(o => o.on)].every(L => L.filter(p => p === this.me || this.linked(p) && this.met[p]).length * 2 >= L.length);
  }
  turnAsk() { const s = this.s, a = s.ask; return a && a.who === s.turn.p && TURN.includes(a.t) && s.players[a.who].kind === 'human' && !s.turn.cpu }
  chooser() { // the host decides; when it is about the host's own turn, the next person whose phone is here
    const s = this.s, c = s.turn.p, own = this.seats.filter(i => i !== c); if (own.length && !this.seats.includes(c)) return own[0]; if (own.some(i => s.players[i].alive && s.players[i].kind === 'human')) return own.find(i => s.players[i].alive && s.players[i].kind === 'human');
    const N = s.players.length; for (let k = 1; k < N; k++) { const i = (c + k) % N, p = s.players[i], ph = this.phoneOf(i); if (p.alive && p.kind === 'human' && ph && ph.pid !== this.me && !this.away(ph.pid)) return i } return this.seats[0] ?? c;
  }
  allSeen() {
    const tv = this.book.tv; if (this.tvHere && (this.seenBy[tv] || 0) < (this.sent?.r || 0) && this.now() - this.sent.at < TIME.tv) return false; // nobody goes on before the TV has shown it
    const L = this.book.on.filter(p => this.linked(p) && !this.bg[p]), t = this.now(), x = this.sent, r = x?.r || 0; if (L.every(p => (this.seenBy[p] || 0) >= r)) return true;
    if (x.first === null && L.some(p => (this.seenBy[p] || 0) >= r)) x.first = t; return x.first !== null && t - x.first > TIME.gate || t - x.at > TIME.cap;
  }
  tickHost(t, dt) {
    const s = this.s, B = this.book; if (!['play', 'over'].includes(this.mode)) return;
    if (!this.newerCopy) for (const p of this.others) if (this.linked(p) && this.met[p] && (this.gotBy[p] || 0) < this.r && t - this.saved > 4000 && !(t - this.sentTo?.[p] < 6000)) { (this.sentTo ??= {})[p] = t; return this.add(p) } // something got lost on the way
    if (this.tvHere && this.met[B.tv] && (this.gotBy[B.tv] || 0) < this.r && t - this.saved > 4000 && !(t - this.sentTo?.[B.tv] < 6000)) { (this.sentTo ??= {})[B.tv] = t; return this.commit([], { only: B.tv }) }
    if (s.over) return; if (t < this.hold) { this.stopped = 'check'; return } const ok = this.quorum();
    if (ok) { const gone = B.on.filter(p => !this.linked(p) && this.awayFor(p) >= TIME.away); if (gone.length) this.roster(B.on.filter(p => !gone.includes(p))) }
    this.stopped = this.newerCopy ? 'newer' : ok ? null : 'alone'; if (this.newerCopy) this.tickNewer(t); if (this.stopped) return;
    const ready = this.allSeen(); if (ready) this.opening = false; const a = s.ask, ph = a.who >= 0 && s.players[a.who].kind === 'human' ? this.phoneOf(a.who) : null, gone = !!ph && this.away(ph.pid);
    if (this.choice && this.choice.n !== s.n) this.choice = null; if (this.choice?.why === 'away' && !gone) this.choice = null;
    if (this.choice) { const p = this.phoneOf(this.choice.by); if (p && this.away(p.pid) || !p) this.choice.by = this.chooser() }
    if (!s.paused && !this.choice) { if (!this.opening) this.acc += dt; /* the flight before the first turn is no game time */ if (ready && s.cfg.timer && this.turnAsk()) this.left = Math.max(0, this.left - dt) }
    if (!ready) return;
    while (this.queue.length) { const q = this.queue.shift(), e = this.take(q); if (q.id) q.from === this.me ? q.done(e) : this.say(q.from, e ? { k: 'no', id: q.id, err: e } : { k: 'ok', id: q.id }); if (!e) return }
    if (s.paused || this.choice) return;
    if (this.turnAsk()) { if (gone || s.cfg.timer && this.left <= 0) this.choice = { n: s.n, who: a.who, why: gone ? 'away' : 'time', by: this.chooser() }; return }
    const p = s.players[a.who], brain = p && (p.kind !== 'human' ? p.kind : s.turn.cpu && a.who === s.turn.p ? 'normal' : null);
    // someone who is away is asked something in another player's turn: the game answers for them, without using their cards
    if (gone && !brain) return void this.act({ who: a.who, ...({ guard: { t: 'guard', use: null }, cover: { t: 'cover', use: null }, bid: { t: 'pass' }, trade: { t: 'refuse' }, solo: { t: 'on' } }[a.t]) });
    if (!brain) return;
    if (!this.think) { this.think = t + ({ bid: 250, turn: s.turn.did ? 330 : 450 }[a.t] || 390); return } if (t >= this.think) { const e = this.act(decide(this.T, R.forSeat(s, a.who), brain, this.rand)); if (e) throw Error('computer: ' + e) }
  }
  take({ from, a, n }) { // a move from one of the phones: may it?
    const s = this.s, ph = this.phone(from), own = i => ph?.seats.includes(i); if (!ph) return 'Not a player';
    if (a.t === 'quit') return own(a.who) ? this.act({ t: 'quit', who: a.who }) : 'Not now';
    if (n !== s.n) return 'Not now'; if (a.t === 'resume') return s.paused && (own(s.turn.p) || from === this.me) ? this.act({ t: 'resume' }) : 'Not now';
    if (a.t === 'timeup') return this.choice && own(this.choice.by) && ['skip', 'pause', 'cpu'].includes(a.how) ? this.act({ t: 'timeup', how: a.how, by: this.choice.by }) : 'Not now';
    if (s.paused || this.choice && this.choice.why === 'time') return 'Not now'; if (s.ask.who < 0 ? from !== this.me : !own(s.ask.who) || a.who !== s.ask.who) return 'Not now'; if (s.turn.cpu && a.who === s.turn.p) return 'The computer plays this turn'; return this.act(a);
  }
  // small things that change without a move
  state() { const s = this.s; return { stop: this.stopped || null, choice: this.choice, away: this.book.phones.filter(p => p.pid !== this.me && !p.left && this.away(p.pid)).flatMap(p => p.seats), timed: !!(s?.cfg.timer && !s.over && this.turnAsk() && !s.paused && !this.choice), run: !s?.paused && !this.choice && !this.stopped, on: this.book.on.length, tv: this.screen() } }
  status(now) { if (!this.s) return; const t = this.now(), x = this.state(), j = JSON.stringify(x); if (j === this.stSent && !now && t - this.stTime < (x.timed ? 1000 : 4000)) return; const ch = j !== this.stSent; this.stSent = j; this.stTime = t; this.st = { ...x, left: this.left, acc: this.acc }; this.stAt = t; this.all({ k: 'st', term: this.book.term, st: this.st }); if (ch) this.ui.change() }
  // what the clock shows now, on any phone
  clock() { const x = this.st, d = x ? Math.min(3000, this.now() - this.stAt) : 0; if (!x) return { left: 0, acc: 0, timed: false }; return this.host ? { left: this.left, acc: this.acc, timed: x.timed && this.allSeen() } : { left: Math.max(0, x.left - (x.timed && x.run ? d : 0)), acc: x.acc + (x.run ? d : 0), timed: x.timed } }

  // ---------- moves, from this phone's own buttons ----------
  move(a) { // gives a promise: an error text, or null
    const n = this.view?.n; return new Promise(done => {
      const id = ++this.mv; if (this.host) { this.queue.push({ from: this.me, a, n, id, done }); this.tick(); return }
      if (!this.linked(this.book.host) || !this.say(this.book.host, { k: 'mv', term: this.book.term, id, n, a })) return done('The host’s phone is out of reach'); this.want = { id, done, at: this.now() };
    });
  }
  seen(r) { if (this.host) { this.seenBy[this.me] = Math.max(this.seenBy[this.me] || 0, r) } else if (this.book) this.say(this.book.host, { k: 'seen', r }) }
  hide(on) { this.hidden = on; if (this.book) this.all({ k: 'bg', on }) }

  // ---------- messages ----------
  hello(re) { const B = this.book, k = this.keep.at(-1); return { k: 'hello', proto: this.proto, can: PROTO, pid: this.me, name: this.name, mode: this.mode, re, people: this.mode === 'join' ? this.people : undefined, gid: B?.gid, term: this.host ? B.term : k?.term || 0, r: this.host ? this.r : k?.r || 0, host: B?.host, live: this.live(), bg: !!this.hidden, tv: this.tv || undefined } }
  up(pid) { delete this.down[pid]; delete this.met[pid]; // it counts again once it has said where its game stands
    if (this.mode === 'none') return; this.net.send(pid, this.hello()); this.ui.change() }
  gonePhone(pid) { this.down[pid] = this.now(); delete this.bg[pid]; if (this.want && pid === this.book?.host) { const w = this.want; this.want = null; w.done('The host’s phone is out of reach') } this.ui.change() }
  got(from, m) {
    if (m.k === 'hello') return this.onHello(from, m); const B = this.book; if (this.mode === 'none') return;
    if (m.k === 'pk') return this.onPacket(from, m); if (m.k === 'lobby') return this.onLobby(from, m);
    if (this.mode === 'join') { if (m.k === 'late') { this.hostPid = from; this.lateGid = m.gid; this.ui.late(m.free) } if (m.k === 'nope') this.ui.told(m.text || 'The host said no.'); return }
    if (!B || m.gid !== B.gid) return;
    switch (m.k) {
      case 'st': if (!this.host && from === B.host && m.term === B.term) { const f = s => JSON.stringify([s?.stop, s?.choice, s?.away, s?.timed, s?.tv]), ch = f(m.st) !== f(this.st); this.st = m.st; this.stAt = this.now(); if (ch) this.ui.change() } break;
      case 'bg': m.on ? this.bg[from] ??= this.now() : delete this.bg[from]; break;
      case 'mine': if (this.host && this.mode === 'lobby' && this.phone(from)) { this.seat(from, m.people); this.sendLobby() } break;
      case 'mv': if (this.host && this.mode === 'play') { this.queue.push({ from, a: m.a, n: m.n, id: m.id }); this.tick() } break;
      case 'ok': case 'no': if (this.want?.id === m.id) { const w = this.want; this.want = null; w.done(m.k === 'no' ? m.err : null) } break;
      case 'got': if (this.host) this.gotBy[from] = Math.max(this.gotBy[from] || 0, m.r); break;
      case 'shown': if (!this.host && from === B.host) { this.shown = Math.max(this.shown, m.r); this.ui.change() } break; case 'tvinfo': this.tvInfo = m; if (this.host) this.all({ ...m, k: 'tvinfo' }); break;
      case 'seen': if (this.host) { if (from === B.tv) this.shownAt(from, m.r); this.seenBy[from] = Math.max(this.seenBy[from] || 0, m.r); this.gotBy[from] = Math.max(this.gotBy[from] || 0, m.r) } break;
      case 'stale': if (this.host && !this.gather && m.term > B.term) m.live ? this.stepDown(m.host, m.term) : this.newerFrom(from, m.term); break;
      case 'claim': this.onClaim(from, m); break; case 'grant': this.onGrant(from, m); break;
      case 'deny': if (this.bid && m.term === this.bid.term) { if (m.host) { this.denied = { by: from, host: m.host, at: this.now() }; this.bid = null; if (this.gather) this.leaveGather(m.host, m.hterm); else if (this.host) this.stepDown(m.host, m.hterm) } else { this.voted = Math.max(this.voted, m.high || 0); this.bid = null; this.retry = this.now() + 1500 } this.ui.change() } break;
      case 'crown': this.voted = Math.max(this.voted, m.term); this.become({ s: m.s, r: m.r, left: m.left, log: m.log, book: m.book }, m.term, m.book.phones.filter(p => p.pid === this.me || this.linked(p.pid) && !p.left && p.pid !== from).map(p => p.pid)); break;
      case 'bye': if (this.host) this.goodbye(from, m.quit); else { const p = this.phone(from); if (p && m.quit) p.left = true } break;
      case 'out': this.gone = true; this.mode = 'none'; this.ui.told('The host took you off the list.'); this.ui.change(); break;
      case 'end': if (from === B.host && this.mode === 'lobby') { this.mode = 'none'; this.ui.told('The host closed the game.'); this.ui.change() } break;
      case 'take': this.onTake(from, m); break;
      case 'skip': if (this.tv) this.ui.skip?.(); break;
    }
  }
  onHello(from, m) {
    if (this.mode === 'none') return; this.can[from] = m.can || m.proto; if (Math.max(this.proto, m.proto) > Math.min(PROTO, this.can[from])) { this.ui.told('The two phones have different versions of the game. Open it on both with internet once, then try again.'); return }
    if (!m.re) this.net.send(from, this.hello(true)); this.met[from] = true; if (m.bg) this.bg[from] ??= this.now(); else delete this.bg[from]; if (m.tv) return void (this.host && this.book && this.setTv(from)); const B = this.book, same = B && m.gid === B.gid, theirs = { term: m.term, r: m.r }, H = this.host;
    if (this.mode === 'lobby' && H) { if (m.mode === 'join') { if (!this.phone(from)) this.book.phones.push({ pid: from, name: m.name, seats: [] }); if (!this.seat(from, m.people || [])) { this.book.phones = this.book.phones.filter(p => p.pid !== from); return void this.net.send(from, { k: 'nope', text: 'The table is full.' }) } this.sendLobby() } else if (same && this.phone(from)) this.sendLobby(); return }
    if (!B || !['play', 'over'].includes(this.mode)) return;
    if (!same || !this.phone(from) || this.phone(from).left) { if (H && !this.gather && m.mode === 'join') this.net.send(from, { k: 'late', gid: B.gid, free: this.mode === 'play' ? B.phones.filter(p => p.pid !== this.me && !p.left && !this.linked(p.pid) && p.seats.some(i => this.s.players[i].alive && this.s.players[i].kind === 'human')).map(p => ({ pid: p.pid, names: this.names(p.pid) })) : [] }); return }
    if (this.gather) { if (m.live && m.mode === 'play') this.leaveGather(m.host, m.term); else this.retry = 0; this.ui.change(); return }
    if (H) {
      if (newer(theirs, { term: B.term, r: this.r }) > 0) { if (m.host === from && m.mode === 'play' && m.live) return this.stepDown(from, m.term); if (m.live && m.host !== this.me) return this.stepDown(m.host, m.term); return this.newerFrom(from, m.term) }
      return this.add(from);
    }
    if (m.host === from && m.term < B.term) this.say(from, { k: 'stale', term: B.term, host: B.host, live: this.live() });
  }
  // the TV: another game takes it over. What the first one still had on its way then doesn't count
  newGame(gid) { if (this.left0?.gid === gid && this.now() - this.left0.at < 5000) return false; if (this.book && this.book.gid !== gid) { this.left0 = { gid: this.book.gid, at: this.now() }; const met = this.met; this.all({ k: 'bye' }); this.reset(); this.met = met; this.mode = 'join' } return true }
  onLobby(from, m) {
    if (m.proto > PROTO) return; const mine = this.tv ? m.book.tv === this.me : m.book.phones.find(p => p.pid === this.me); if (!mine) return; if (this.tv && !this.newGame(m.book.gid)) return; if (!(this.tv || this.mode === 'join' || this.mode === 'lobby' && !this.host || this.mode === 'over' && !this.host && from === this.book.host)) return;
    const name = this.name, people = this.people; if (this.book?.gid !== m.book.gid) { const met = this.met; this.reset(); this.met = met; this.name = name; this.people = people } this.use(m.theme); this.mode = 'lobby'; this.role = 'guest'; this.book = m.book; this.lobby = m.lobby; this.people = m.lobby.seats.filter(s => s.pid === this.me).map(s => ({ name: s.name, piece: s.piece })); this.ui.change();
  }
  onPacket(from, m) {
    if (this.tv && !this.newGame(m.gid)) return;
    const B = this.book; if (m.proto > PROTO || !(this.mode === 'join' || B && m.gid === B.gid)) return; if (B && m.gid === B.gid && m.term < B.term) return void this.say(from, { k: 'stale', term: B.term, host: B.host, live: this.live() });
    if (this.host) { if (m.term <= B.term) return; this.role = 'guest'; this.s = null; this.fresh() }
    this.use(m.view.theme); const k = this.keep.at(-1), jump = m.snap || !k || m.n !== k.n && m.n !== k.n + 1 || m.term !== k.term || this.gather; this.gather = false; this.role = 'guest'; if (m.term !== B?.term) this.shown = 0; this.book = m.book; if (this.st) this.st.tv = m.tv; this.voted = Math.max(this.voted, m.term); this.bid = null; this.denied = null; this.waitHost = null; this.mode = m.view.over ? 'over' : 'play';
    this.keep = [...this.keep.filter(x => x.term < m.term || x.term === m.term && x.r < m.r), { term: m.term, r: m.r, n: m.n, view: m.view, part: m.part, book: m.book, left: m.left }].slice(-TIME.keep); if (m.log) this.log = m.log; for (const e of m.ev) { const w = words(this.T, m.view, e); if (w) this.log.push([m.view.turn.n, w, e.e === 'turn' ? 1 : 0]) } if (this.log.length > 400) this.log = this.log.slice(-300);
    this.left = m.left; this.say(from, { k: 'got', r: m.r }); this.save(); if (jump && !m.snap && m.ev.length) { this.ui.packet({ ...m, ev: [], snap: true, log: this.log }) } else if (jump || m.ev.length || m.n !== k?.n) this.ui.packet({ ...m, snap: jump, log: this.log }); else if (this.tv) this.ui.packet({ ...m, same: true }); else this.seen(m.r); this.ui.change();
  }
  onTake(from, m) { if (!this.host || this.mode !== 'play') return; const old = this.phone(m.pid); if (!old || old.left || this.linked(m.pid) || this.phone(from)) return void this.net.send(from, { k: 'nope', text: 'That seat isn’t free any more.' }); this.ui.ask(from, this.names(m.pid), m.pid) }
  takeSeat(pid) { this.net.send(this.hostPid, { k: 'take', gid: this.lateGid, pid }) }
  allow(from, old, yes) { const p = this.phone(old); if (!yes || !p || this.linked(old)) return void this.net.send(from, { k: 'nope', text: 'The host said no.' }); p.pid = from; const B = this.book; B.order = B.order.map(x => x === old ? from : x); this.add(from) }

  // ---------- another phone takes over as the host ----------
  tickGuest(t) {
    const B = this.book; if (this.tv) return; if (this.gather) return this.tickGather(t); if (this.mode !== 'play' || !B) return; if (this.linked(B.host)) { this.waitHost = null; this.denied = null; this.bid = null; return }
    this.waitHost ??= { at: t }; const v = this.view, silent = t - Math.max(this.down[B.host] ?? this.waitHost.at, this.napped || 0), here = B.on.filter(p => p !== B.host && this.linked(p)), rank = this.heirs(v, here).indexOf(this.me);
    if (this.bid) { if (this.bid.force ? t - this.bid.at > 1500 || here.every(p => this.bid.votes[p]) : here.every(p => this.bid.votes[p]) || t - this.bid.at > 2500) this.count(); if (this.bid && t - this.bid.at > TIME.vote) { this.bid = null; this.retry = t + 4000; this.ui.change() } return }
    if (silent < TIME.grace + Math.max(0, rank) * TIME.rank || t < (this.retry || 0) || this.denied && t - this.denied.at < 15000) return; if (here.length * 2 > B.on.length) this.claim(false);
  }
  // some phones are here without their host. Automatically only when most of them agree; force: a person here pressed the button
  claim(force) { const t = this.now(), term = this.term(); this.voted = term; this.bid = { term, at: t, force, votes: { [this.me]: this.own() } }; const L = this.others.filter(p => this.linked(p)); for (const p of L) this.say(p, { k: 'claim', term, force }); if (!L.length) this.count(); this.ui.change() }
  onClaim(from, m) {
    const B = this.book, live = this.host && !this.gather && this.mode === 'play' && !this.stopped || !this.host && !this.gather && this.mode === 'play' && this.hostLives() && B.host !== from; if (live) return void this.say(from, { k: 'deny', term: m.term, host: B.host, hterm: B.term });
    if (m.term <= Math.max(this.voted, B.term)) return void this.say(from, { k: 'deny', term: m.term, high: Math.max(this.voted, B.term) }); this.voted = m.term; this.hold = this.now() + 5000; if (this.bid && !this.gather) this.bid = null; this.save(); this.say(from, { k: 'grant', term: m.term, keep: this.own() });
  }
  onGrant(from, m) { if (!this.bid || m.term !== this.bid.term) return; this.bid.votes[from] = m.keep; if (this.gather) return void this.ui.change(); this.host ? this.newerCopy && this.tickNewer(this.now()) : this.tickGuest(this.now()) }
  best(votes) { // the newest save that these phones can open together
    const by = {}; for (const [pid, K] of Object.entries(votes)) for (const k of K) (by[k.term + '/' + k.r] ??= []).push({ ...k, pid }); let blocked = false;
    for (const L of Object.values(by).sort((a, b) => newer(b[0], a[0]))) { const f = L.find(k => k.full); if (f) return { s: f.full, r: f.r, term: f.term, left: f.left, book: f.book, log: f.log, blocked }; const h = combine(L.map(k => k.part).filter(Boolean)); if (h && h.n === L[0].n) return { s: R.reveal(L[0].view, h), r: L[0].r, term: L[0].term, left: L[0].left, book: L[0].book, blocked }; blocked = true } return null;
  }
  count() {
    const v = this.bid.votes, b = this.best(v), term = this.bid.term, force = this.bid.force, on = Object.keys(v); if (!b) { this.bid = null; this.retry = this.now() + 5000; if (force) this.openGather(); else this.ui.change(); return }
    if (!force && (this.newerCopy && b.blocked || on.filter(p => b.book.on.includes(p)).length * 2 <= b.book.on.length)) { this.bid = null; this.retry = this.now() + 5000; this.ui.change(); return } this.become(b, term, on);
  }
  become(b, term, on) { // from now on this phone runs the game
    const log = b.log || this.log; this.gather = false; this.role = 'host'; this.s = structuredClone(b.s); this.r = b.r; this.left = b.left; this.acc = 0; this.log = log.slice(-300); this.book = structuredClone(b.book); this.book.term = term; this.book.host = this.me; this.book.on = [...new Set([this.me, ...on])].filter(p => this.linked(p)); this.voted = Math.max(this.voted, term); this.fresh(); this.stopped = null; this.commit([], { snap: true }); this.ui.change();
  }
  newerFrom(from, term) { if (this.newerCopy?.from !== from) { this.newerCopy = { from, term }; this.bid = null; this.retry = 0 } this.voted = Math.max(this.voted, term); this.ui.change() } // someone holds a newer save, but no phone is running it
  stepDown(host, term) { // a newer host exists
    this.role = 'guest'; this.s = null; const B = this.book; B.host = host; B.term = term; this.voted = Math.max(this.voted, term); this.fresh(); this.st = null; this.gather = false; this.waitHost = { at: this.now() }; if (this.linked(host)) this.net.send(host, this.hello()); this.save(); this.ui.change();
  }
  // this phone runs an older save than one of the others holds: like a change of host, so most of the phones of the newer game must agree
  tickNewer(t) { const L = this.others.filter(p => this.linked(p)); if (this.bid) { if (L.every(p => this.bid.votes[p]) || t - this.bid.at > 2500) this.count() } else if (t >= (this.retry || 0)) this.claim(false) }

  // ---------- opening a saved game again, or hosting it from here ----------
  openGather() { this.gather = true; this.bid = null; this.retry = 0; this.ui.change() }
  leaveGather(host, term) { this.gather = false; this.role = 'guest'; this.s = null; this.book.host = host; this.voted = Math.max(this.voted, term || 0); this.waitHost = { at: this.now() }; this.st = null; if (this.linked(host)) this.net.send(host, this.hello()) }
  own() { return this.s ? [{ term: this.book.term, r: this.r, n: this.s.n, full: this.s, book: this.book, left: this.left, log: this.log.slice(-120) }] : this.keep }
  tickGather(t) { const L = this.others.filter(p => this.linked(p)); if (!this.bid) { if (t < (this.retry || 0)) return; const term = this.term(); this.voted = term; this.bid = { term, at: t, force: true, votes: { [this.me]: this.own() }, asked: {} } } for (const p of L) if (!this.bid.votes[p] && !(t - this.bid.asked[p] < 2500)) { this.bid.asked[p] = t; this.say(p, { k: 'claim', term: this.bid.term, force: true }) } for (const p of Object.keys(this.bid.votes)) if (p !== this.me && !this.linked(p)) delete this.bid.votes[p] }
  gathered() { const v = this.bid?.votes || { [this.me]: this.own() }, b = this.best(v); return { can: !!b, old: !!b?.blocked, here: Object.keys(v), phones: (this.book?.phones || []).filter(p => !p.left).map(p => ({ pid: p.pid, names: this.names(p.pid), me: p.pid === this.me, here: !!v[p.pid] })) } }
  carryOn() { const v = this.bid?.votes || { [this.me]: this.own() }, b = this.best(v); if (!b) return false; this.become(b, this.bid?.term || this.term(), Object.keys(v)); return true }

  // ---------- leaving ----------
  heir() { const s = this.s; return this.heirs(s, this.others.filter(p => this.linked(p) && !this.bg[p]))[0] || this.heirs(s, this.others.filter(p => this.linked(p)))[0] }
  // leaves the phones' game. quit: for good, after the rules let these seats go. The host hands the game over first
  leave(quit) {
    const B = this.book; if (this.mode === 'lobby') this.all({ k: this.host ? 'end' : 'bye' });
    else if (B && this.host && !this.gather && this.mode === 'play') { if (quit) this.phone(this.me).left = true; const h = this.heir(); if (h) { const i = B.phones.findIndex(p => p.pid === h), term = (Math.floor(Math.max(B.term, this.voted) / 8) + 1) * 8 + i; this.say(h, { k: 'crown', term, s: this.s, r: this.r, left: this.left, log: this.log.slice(-120), book: B }) } }
    else if (B) this.all({ k: 'bye', quit: !!quit }); if (quit || this.mode === 'over') this.store.save(null); this.mode = 'none'; this.book = null; this.s = null;
  }
  goodbye(from, quit) { if (from === this.book.tv) { this.book.tv = null; return this.mode === 'lobby' ? this.sendLobby() : this.commit([], {}) } const p = this.phone(from); if (!p) return; if (this.mode === 'lobby') { this.lobby.seats = this.lobby.seats.filter(s => s.pid !== from); this.book.phones = this.book.phones.filter(q => q !== p); return this.sendLobby() } if (quit) p.left = true; this.down[from] = this.now() - TIME.away; if (this.mode === 'play') this.roster(this.book.on.filter(x => x !== from)) }
  save() { if (this.tv || !this.book || !['play', 'over'].includes(this.mode)) return; if (this.mode === 'over') return this.store.save(null); this.store.save({ v: 1, theme: this.T.id, name: this.name, role: this.role, book: this.book, voted: this.voted, r: this.r, left: this.left, log: this.log.slice(-120), keep: this.keep, s: this.host ? this.s : null }) }
  // opens a saved game. as 'host': it waits here for the others. as 'guest': it looks for the phone that hosts
  load(x, as) {
    this.use(x.theme); this.reset(); Object.assign(this, { name: x.name, book: x.book, voted: x.voted, r: x.r, left: x.left, log: x.log || [], keep: x.keep, s: x.s || null, mode: 'play' }); this.fresh();
    if (as === 'host') { this.role = this.s ? 'host' : 'guest'; this.openGather() } else { this.keep = this.own().map(k => ({ ...x.keep.at(-1), ...k })); this.s = null; this.role = 'guest' } for (const p of this.others) this.down[p] = this.now() - TIME.away; this.ui.change();
  }
  // the host lost too many phones, and a person here says to go on without them
  playAlone() { if (!this.host) return; this.become({ s: this.s, r: this.r, left: this.left, book: this.book }, this.term(), this.others) }

  // ---------- called a few times a second ----------
  tick() {
    const t = this.now(), d = this.last ? t - this.last : 0; this.last = t; if (this.mode === 'none') return;
    if (d > TIME.nap) { this.napped = t; this.hold = t + 3000; this.met = {}; for (const p of this.crowd) if (this.linked(p)) this.net.send(p, this.hello()); else this.down[p] = t } // this phone was asleep: look around first
    if (this.want && t - this.want.at > 20000) { const w = this.want; this.want = null; w.done('That took too long. Try again') }
    if (this.gather) this.tickGather(t); else if (this.host) { this.tickHost(t, d > 3000 ? 0 : d); if (this.mode === 'play' && !this.gather) this.status() } else this.tickGuest(t);
  }
}
