// The rules of the game. No drawing and no place names in here: the theme (T) brings places, prices and cards.
// A game is one plain object (s). act() takes one small move, decides everything at once, and gives back the new
// game plus an ordered list of events that say what happened. The screen only replays the events.
// Later, linked phones send moves to the host, and the host sends back the events (see forSeat).
export const VERSION = 1;
export const CRIMES = ['pickpocket', 'hack', 'heist', 'grab', 'scam', 'arson', 'thief', 'frame'];
const BANK = -1;
export const jailOf = T => T.jail ??= T.spaces.findIndex(x => x.type === 'jail'); // boards can differ in size

// ---------- chance: the game carries its own dice, so a reload can't change a roll ----------
function rnd(s) { s.seed = (s.seed + 0x6D2B79F5) | 0; let t = Math.imul(s.seed ^ s.seed >>> 15, 1 | s.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const ri = (s, n) => Math.floor(rnd(s) * n);
const shuffle = (s, a) => { for (let i = a.length - 1; i > 0; i--) { const j = ri(s, i + 1);[a[i], a[j]] = [a[j], a[i]] } return a };

// ---------- questions anyone may ask about a game ----------
export const card = (T, id) => T.byId ? T.byId[id] : (T.byId = Object.fromEntries(T.cards.map(c => [c.id, c])))[id];
export const cityPlots = (T, c) => (T.plots ||= T.cities.map((_, i) => T.spaces.map((x, p) => x.city === i ? p : -1).filter(p => p >= 0)))[c];
export const secret = (T, id) => ['crime', 'protection'].includes(card(T, id).type);
export const alive = s => s.players.filter(p => p.alive);
export const lands = (s, p) => s.land.map((l, i) => l && l.o === p ? i : -1).filter(i => i >= 0);
export const isFull = (T, s, p, c) => cityPlots(T, c).every(i => s.land[i].o === p);
export const built = (T, s, c) => cityPlots(T, c).some(i => s.land[i].h);
export const half = n => Math.floor(n / 2);
export const liftCost = (T, pos) => Math.ceil(T.spaces[pos].price * 11 / 20);
export const house = (T, pos) => T.cities[T.spaces[pos].city].house;
export function rentOf(T, s, pos, dice = 7) {
  const l = s.land[pos], x = T.spaces[pos]; if (!l || l.o < 0 || l.m) return 0;
  if (x.type === 'plot') return l.h ? x.rent[l.h] : x.rent[0] * (isFull(T, s, l.o, x.city) ? 2 : 1);
  const n = s.land.filter((y, i) => y && y.o === l.o && T.spaces[i].type === x.type).length;
  return x.type === 'transport' ? T.transport[n - 1] : dice * T.utility[n - 1];
}
export function worth(T, s, p) {
  const q = s.players[p]; let w = q.cash;
  for (const i of lands(s, p)) { const l = s.land[i], x = T.spaces[i]; w += l.m ? half(x.price) : x.price; if (l.h) w += l.h * house(T, i) }
  for (const c of q.wait) w += half(T.cities[c].house);
  return w;
}
// what a player could raise by selling houses and mortgaging everything
export function canRaise(T, s, p) {
  let w = s.players[p].cash;
  for (const i of lands(s, p)) { const l = s.land[i]; if (!l.m) w += half(T.spaces[i].price); if (l.h) w += l.h * half(house(T, i)) }
  for (const c of s.players[p].wait) w += half(T.cities[c].house);
  return w;
}
const levels = (T, s, pos) => cityPlots(T, T.spaces[pos].city).map(i => s.land[i].h);
const isPlot = (T, pos) => T.spaces[pos]?.type === 'plot';
export const canBuild = (T, s, p, pos) => isPlot(T, pos) && isFull(T, s, p, T.spaces[pos].city) && s.land[pos].h < 5 && s.land[pos].h === Math.min(...levels(T, s, pos)) && !cityPlots(T, T.spaces[pos].city).some(i => s.land[i].m) && s.players[p].cash >= house(T, pos);
export const canSell = (T, s, p, pos) => isPlot(T, pos) && s.land[pos].o === p && s.land[pos].h > 0 && s.land[pos].h === Math.max(...levels(T, s, pos));
export const canMortgage = (T, s, p, pos) => !!s.land[pos] && s.land[pos].o === p && !s.land[pos].m && !(isPlot(T, pos) && built(T, s, T.spaces[pos].city));
export const canLift = (T, s, p, pos) => !!s.land[pos] && s.land[pos].o === p && s.land[pos].m && s.players[p].cash >= liftCost(T, pos);
export const canTrade = (T, s, pos) => !!s.land[pos] && s.land[pos].o >= 0 && !(isPlot(T, pos) && built(T, s, T.spaces[pos].city));
// Why a player can't be robbed at all, or null
export const shielded = (T, s, by, v) => { const q = s.players[v]; return v === by || !q.alive ? 'no' : !q.lap ? 'lap' : T.spaces[q.pos].type === 'safe' ? 'safe' : null };
// the house a crime takes from a city: from the plot with the most, so building stays even
export const pickHouse = (T, s, c) => cityPlots(T, c).reduce((a, i) => s.land[i].h && (a < 0 || s.land[i].h >= s.land[a].h) ? i : a, -1);
// Everyone a crime can hit: [{who, cities, wait, pos}]
export function targets(T, s, by, k) {
  const out = [];
  for (const q of s.players) {
    if (shielded(T, s, by, q.id)) continue; const v = q.id, t = { who: v };
    if (k === 'pickpocket' || k === 'hack') { if (!q.cash) continue }
    else if (k === 'heist' || k === 'arson') { t.cities = T.cities.map((_, c) => c).filter(c => cityPlots(T, c).some(i => s.land[i].o === v && s.land[i].h)); t.wait = [...new Set(q.wait)]; if (!t.cities.length && !t.wait.length) continue }
    else if (k === 'grab') { t.pos = lands(s, v).filter(i => !isPlot(T, i) || !isFull(T, s, v, T.spaces[i].city)); if (!t.pos.length) continue }
    else if (k === 'scam') { if (q.scam || !lands(s, v).length) continue }
    else if (k === 'thief') { if (!(q.cards.length)) continue }
    else if (k === 'frame') { if (q.jail) continue }
    out.push(t);
  }
  return out;
}
export const mayCrime = (s, p) => s.ask?.t === 'turn' && s.ask.who === p && !s.turn.crime && !s.players[p].jail;
export const canRoll = s => !s.turn.rolled || s.turn.again;

// ---------- a new game ----------
// cfg: {end:'time'|'last', minutes, quit:'cpu'|'bank', auctions, timer (seconds, 0 = off), quick, double (stopping on Start pays twice; games from before 0.3.5 don't have it, so it is off)}
export function newGame(T, cfg, seats, seed) {
  const s = { v: VERSION, theme: T.id, cfg: { ...cfg }, seed: seed | 0, n: 0, ms: 0, last: false, round: 1, paused: false,
    players: seats.map((p, i) => ({ id: i, name: p.name, piece: p.piece, kind: p.kind, cash: T.start + i * T.later, pos: 0, jail: 0, lap: false, cards: [], law: 0, wait: [], full: [], scam: null, alive: true, out: null, stat: { crimes: 0, caught: 0, gain: 0, loss: 0 } })),
    land: T.spaces.map(x => x.price ? { o: BANK, m: false, h: 0 } : null), deck: [], pile: [], turn: { p: 0, n: 1, dbl: 0, rolled: false, again: false, crime: false, did: 0, cpu: false }, dice: [1, 1], crime: null, todo: [], ask: null, over: null, outs: 0 };
  s.humans = s.players.filter(p => p.kind === 'human').length;
  for (const c of T.cards) for (let i = 0; i < c.copies; i++) s.deck.push(c.id); shuffle(s, s.deck);
  const ev = [];
  if (cfg.quick) { // two free properties each, dealt again if someone would start with a whole city
    const all = s.land.map((l, i) => l ? i : -1).filter(i => i >= 0); let d;
    do { d = shuffle(s, all.slice()) } while (s.players.some((_, i) => { const [a, b] = [T.spaces[d[i * 2]], T.spaces[d[i * 2 + 1]]]; return a.city !== undefined && a.city === b.city && cityPlots(T, a.city).length === 2 }));
    s.players.forEach((p, i) => { for (const pos of [d[i * 2], d[i * 2 + 1]]) { s.land[pos].o = i; ev.push({ e: 'own', pos, o: i, why: 'quick' }) } });
  }
  ev.push({ e: 'turn', who: 0, round: 1 });
  const G = { T, s, ev }; run(G); return { s, ev };
}

// ---------- the engine room ----------
const say = (G, e, x) => { G.ev.push({ e, ...x }) };
const later = (G, ...ops) => { for (const o of ops.reverse()) G.s.todo.push(o) }; // first one given runs first
function money(G, from, to, n, why, x) { if (!n) return; const P = G.s.players; if (from >= 0) P[from].cash -= n; if (to >= 0) P[to].cash += n; say(G, 'cash', { from, to, n, why, ...x }) }
function own(G, pos, o, why, x) { G.s.land[pos].o = o; if (o < 0) { G.s.land[pos].m = false; G.s.land[pos].h = 0 } say(G, 'own', { pos, o, why, ...x }); cities(G) }
function cities(G) { const { T, s } = G; for (const p of s.players) { const f = T.cities.map((_, c) => c).filter(c => p.alive && isFull(T, s, p.id, c)), nw = f.filter(c => !p.full.includes(c)); p.full = [...p.full.filter(c => f.includes(c)), ...nw]; for (const c of nw) say(G, 'city', { who: p.id, c }) } }
// stolen houses that wait go to their owner's first full city with room, on the plot with the fewest houses
function settle(G) {
  const { T, s } = G; for (const p of s.players) while (p.alive && p.wait.length) {
    const c = p.full.find(c => { const L = cityPlots(T, c); return !L.some(i => s.land[i].m) && L.some(i => s.land[i].h < 5) }); if (c === undefined) break;
    const pos = cityPlots(T, c).reduce((a, i) => s.land[i].h < s.land[a].h ? i : a); p.wait.shift(); s.land[pos].h++; say(G, 'house', { pos, h: s.land[pos].h, who: p.id, why: 'moved' });
  }
}
const dice = G => { const d = [1 + ri(G.s, 6), 1 + ri(G.s, 6)]; return d };
function toJail(G, p, why) { const { s } = G, q = s.players[p]; say(G, 'jail', { who: p, from: q.pos, why }); q.pos = jailOf(G.T); q.jail = 1; if (p === s.turn.p) { s.turn.done = true; s.todo = s.todo.filter(o => o[0] === 'cover') } }
function move(G, p, n, why) { // n spaces, backwards when below 0
  const { T, s } = G, q = s.players[p], N = T.spaces.length, path = [], from = q.pos; let start = false;
  for (let i = 0; i < Math.abs(n); i++) { q.pos = (q.pos + Math.sign(n) + N) % N; path.push(q.pos); if (n > 0 && !q.pos) start = true }
  say(G, 'move', { who: p, from, path, why }); if (start) { const two = !!s.cfg.double && !q.pos; money(G, BANK, p, T.bonus * (two ? 2 : 1), 'start', two ? { two } : {}); if (!q.lap) { q.lap = true; say(G, 'lap', { who: p }) } }
  later(G, ['land', p]);
}
const drop = (G, p, k) => { const c = G.s.players[p].cards, i = c.indexOf(k); if (i >= 0) { c.splice(i, 1); G.s.pile.push(k) } return i >= 0 };

const OP = {
  land(G, p) {
    const { T, s } = G, q = s.players[p], x = T.spaces[q.pos], l = s.land[q.pos]; if (!q.alive) return;
    if (l) {
      if (l.o < 0) { s.ask = { t: 'buy', who: p, pos: q.pos, price: x.price }; return }
      if (l.o === p) return say(G, 'home', { who: p, pos: q.pos }); if (l.m) return say(G, 'norent', { who: p, pos: q.pos });
      const o = s.players[l.o], r = rentOf(T, s, q.pos, s.dice[0] + s.dice[1]);
      if (o.scam) {
        const { by, ins } = o.scam; o.scam = null; say(G, 'scamhit', { by, victim: o.id, who: p, n: r, pos: q.pos });
        if (by === p) { s.players[by].stat.gain += r; o.stat.loss += r; if (ins) { money(G, BANK, o.id, r, 'insurance') } return }
        return later(G, ['pay', p, r, by, 'scam', { owner: o.id, ins, pos: q.pos }]);
      }
      return later(G, ['pay', p, r, o.id, 'rent', { pos: q.pos }]);
    }
    if (x.type === 'card') return later(G, ['draw', p]);
    if (x.type === 'busted') return toJail(G, p, 'busted');
    say(G, 'rest', { who: p, pos: q.pos });
  },
  draw(G, p, forced) {
    const { T, s } = G; if (!forced && !s.deck.length) { s.deck = shuffle(s, s.pile); s.pile = []; if (s.deck.length) say(G, 'shuffle', {}) }
    const k = forced || s.deck.pop(); if (!k) return say(G, 'nocard', { who: p });
    const c = card(T, k), q = s.players[p];
    if (secret(T, k)) { q.cards.push(k); return say(G, 'secret', { who: p, k }) }
    say(G, 'card', { who: p, k }); if (c.type === 'keep') { q.law++; return } s.pile.push(k);
    const [d, a] = c.do, L = T.spaces.length;
    if (d === 'bank') return a > 0 ? money(G, BANK, p, a, k) : later(G, ['pay', p, -a, BANK, k, {}]);
    if (d === 'go') return move(G, p, (a - q.pos + L) % L || L, k);
    if (d === 'next') { let n = 1; while (T.spaces[(q.pos + n) % L].type !== a) n++; return move(G, p, n, k) }
    if (d === 'back') return move(G, p, -a, k);
    if (d === 'each') { const o = alive(s).filter(x => x.id !== p); if (a > 0) for (const x of o) money(G, x.id, p, Math.min(a, x.cash), k); else later(G, ...o.map(x => ['pay', p, -a, x.id, k, {}])); return }
    if (d === 'perhouse') return later(G, ['pay', p, a * lands(s, p).reduce((n, i) => n + s.land[i].h, 0), BANK, k, {}]);
    if (d === 'arrest') return toJail(G, p, k);
    if (d === 'share') return money(G, p, BANK, Math.floor(q.cash * a / 10) * 10, k);
  },
  pay(G, p, n, to, why, x) {
    const { T, s } = G, q = s.players[p]; if (!q.alive || !n || (to >= 0 && !s.players[to].alive)) return;
    if (q.cash >= n) return paid(G, p, n, to, why, x);
    if (canRaise(T, s, p) >= n) { s.ask = { t: 'debt', who: p, n, to, why, x }; return }
    broke(G, p, n, to, why, x);
  },
  sale(G, pos, order) { const { s } = G, i = order.filter(p => s.players[p].alive); if (s.land[pos].o >= 0 || !i.length) return; say(G, 'auction', { pos }); later(G, ['bid', { t: 'bid', pos, high: 0, by: BANK, in: i, who: i[0] }]) },
  bid(G, a) { // whose turn it is to bid; those who can't afford the next bid drop out by themselves
    const { s } = G; while (a.in.length) {
      if (a.in.length === 1 && a.in[0] === a.by) break;
      if (a.who === a.by) { a.who = a.in[(a.in.indexOf(a.who) + 1) % a.in.length]; continue }
      if (s.players[a.who].cash >= a.high + 10) { s.ask = a; return }
      const i = a.in.indexOf(a.who); say(G, 'pass', { who: a.who, auto: true }); a.in.splice(i, 1); if (a.in.length) a.who = a.in[i % a.in.length];
    }
    if (a.by < 0) return say(G, 'unsold', { pos: a.pos }); money(G, a.by, BANK, a.high, 'won', { pos: a.pos }); own(G, a.pos, a.by, 'auction', { n: a.high });
  },
  guard(G) { // each victim in turn: a Guard dog, or the dice
    const { s } = G, c = s.crime; if (c.i < c.vs.length) { s.ask = { t: 'guard', who: c.vs[c.i], k: c.k, by: c.by }; return }
    if (!c.hit.length) { say(G, 'foiled', { by: c.by, k: c.k }); return void (s.crime = null) }
    say(G, 'success', { by: c.by, k: c.k, hit: c.hit }); s.players[c.by].stat.done = (s.players[c.by].stat.done || 0) + 1; c.i = 0; later(G, ['hit']);
  },
  hit(G) { // the crime works on one victim, who may then answer with Insurance or a Detective
    const { T, s } = G, c = s.crime, by = s.players[c.by];
    if (c.i >= c.hit.length) { s.crime = null; if (c.busted) toJail(G, c.by, 'detective'); return }
    const v = s.players[c.hit[c.i]], [d, a] = card(T, c.k).do, L = { val: 0, pay: 0 };
    if (d === 'cash' || d === 'cashall') { L.val = L.pay = Math.min(v.cash, a); money(G, v.id, by.id, L.val, c.k) }
    if (d === 'house' || d === 'burn') {
      let ct; if (c.wait !== undefined) { ct = c.wait; v.wait.splice(v.wait.indexOf(ct), 1); L.wait = true; say(G, d === 'burn' ? 'burnt' : 'stolen', { who: v.id, by: by.id, c: ct, wait: true }) }
      else { const pos = pickHouse(T, s, c.city); ct = c.city; s.land[pos].h--; L.pos = pos; say(G, d === 'burn' ? 'burnt' : 'stolen', { who: v.id, by: by.id, pos, h: s.land[pos].h, c: ct }) }
      if (d === 'house') by.wait.push(ct); L.c = ct; L.val = L.pay = T.cities[ct].house;
    }
    if (d === 'land') { L.pos = c.pos; const m = s.land[c.pos].m; L.val = L.pay = m ? half(T.spaces[c.pos].price) : T.spaces[c.pos].price; own(G, c.pos, by.id, 'grab', { from: v.id }) }
    if (d === 'rent') { v.scam = { by: by.id, ins: false }; say(G, 'scam', { who: v.id, by: by.id }) }
    if (d === 'card') { const i = ri(s, v.cards.length), k = v.cards.splice(i, 1)[0]; by.cards.push(k); L.card = k; L.pay = T.cover.thief; say(G, 'took', { who: v.id, by: by.id, k }) }
    if (d === 'jail') { L.from = v.pos; L.pay = T.cover.frame; toJail(G, v.id, 'frame') }
    c.loss = L; s.ask = { t: 'cover', who: v.id, k: c.k, by: by.id, pay: L.pay, pos: L.pos, c: L.c };
  },
};
function paid(G, p, n, to, why, x) {
  money(G, p, to, n, why, x); if (why !== 'scam') return; const P = G.s.players; P[to].stat.gain += n; P[x.owner].stat.loss += n; if (x.ins) money(G, BANK, x.owner, n, 'insurance');
}
function broke(G, p, n, to, why, x) { // can't pay even after selling everything
  const { T, s } = G, q = s.players[p]; let c = 0; for (const i of lands(s, p)) if (s.land[i].h) { c += s.land[i].h * half(house(T, i)); s.land[i].h = 0 } q.cash += c;
  const heir = why === 'scam' ? x.owner : to; say(G, 'broke', { who: p, to: heir, n });
  if (why === 'scam') paid(G, p, Math.min(n, q.cash), to, why, x); if (q.cash) money(G, p, heir, q.cash, 'broke');
  const L = lands(s, p); if (heir >= 0) { for (const i of L) own(G, i, heir, 'broke', { from: p }); s.players[heir].wait.push(...q.wait) } else for (const i of L) own(G, i, BANK, 'broke', { from: p });
  leave(G, p, 'broke'); if (heir < 0 && s.cfg.auctions && !s.over) { const o = order(s, p); later(G, ...L.map(i => ['sale', i, o])) }
}
const order = (s, p) => { const N = s.players.length, o = []; for (let i = 1; i <= N; i++) { const q = (p + i) % N; if (s.players[q].alive) o.push(q) } return o };
function leave(G, p, why) {
  const { s } = G, q = s.players[p]; s.pile.push(...q.cards, ...Array(q.law).fill('lawyer')); Object.assign(q, { cash: 0, cards: [], law: 0, wait: [], scam: null, alive: false, out: why, outAt: ++s.outs, full: [], jail: 0, quit: false });
  for (const o of s.players) if (o.scam?.by === p) o.scam = null; if (alive(s).length < 2) finish(G, 'last');
}
export function ranking(T, s) { return s.players.map(p => ({ id: p.id, w: p.alive ? worth(T, s, p.id) : 0, a: p.alive, o: p.outAt || 0 })).sort((a, b) => b.a - a.a || b.w - a.w || b.o - a.o) }
function finish(G, why) { const { T, s } = G, r = ranking(T, s); s.over = { why, rank: r.map(x => ({ id: x.id, w: x.w, alive: x.a })), win: r.filter(x => x.a && x.w === r[0].w).map(x => x.id) }; s.ask = null; s.todo = []; s.crime = null; say(G, 'over', { why, win: s.over.win }) }
function next(G) {
  const { s } = G, c = s.turn.p, o = order(s, c)[0]; if (o <= c) { s.round++; if (s.last) return finish(G, 'time') }
  s.turn = { p: o, n: s.turn.n + 1, dbl: 0, rolled: false, again: false, crime: false, did: 0, cpu: false }; say(G, 'turn', { who: o, round: s.round });
}
function home(G) { // nothing left to do: back to the player whose turn it is
  const { s } = G; for (const q of s.players) if (q.quit && q.alive) { for (const i of lands(s, q.id)) own(G, i, BANK, 'quit', { from: q.id }); leave(G, q.id, 'quit'); if (s.over) return }
  const h = alive(s).filter(p => p.kind === 'human'); if (s.humans && !h.length && !s.watch) { s.ask = { t: 'watch', who: BANK }; return } if (s.humans > 1 && h.length === 1 && !s.solo) { s.ask = { t: 'solo', who: h[0].id }; return }
  settle(G); if (s.turn.done || !s.players[s.turn.p].alive) return next(G); s.ask = { t: 'turn', who: s.turn.p };
}
function run(G) { const { s } = G; for (let i = 0; !s.ask && !s.over; i++) { if (i > 500) throw Error('stuck'); const o = s.todo.pop(); if (o) OP[o[0]](G, ...o.slice(1)); else home(G) } }

// sells and mortgages for a player until they have n: waiting houses, spare land, houses, then the rest
export function raise(G, p, n) {
  const { T, s } = G, q = s.players[p]; while (q.cash < n) {
    if (q.wait.length) { DO.sellwait(G, p, { c: q.wait[0] }); continue }
    const L = lands(s, p), spare = L.filter(i => canMortgage(T, s, p, i)).sort((a, b) => T.spaces[a].price - T.spaces[b].price), a = spare.find(i => !isPlot(T, i) || !isFull(T, s, p, T.spaces[i].city));
    if (a !== undefined) { DO.mortgage(G, p, { pos: a }); continue }
    const h = L.filter(i => canSell(T, s, p, i)).sort((a, b) => s.land[b].h - s.land[a].h || a - b)[0]; if (h !== undefined) { DO.sell(G, p, { pos: h }); continue }
    if (spare[0] === undefined) return false; DO.mortgage(G, p, { pos: spare[0] });
  } return true;
}

// ---------- moves ----------
const DO = {
  roll(G, p) {
    const { T, s } = G, q = s.players[p], t = s.turn; if (!canRoll(s)) return 'You have rolled already'; const d = dice(G), same = d[0] === d[1]; s.dice = d; s.ask = null; t.rolled = true; t.again = false;
    say(G, 'dice', { who: p, d, jail: q.jail || undefined });
    if (q.jail) { if (same) { q.jail = 0; say(G, 'free', { who: p, why: 'double' }); return move(G, p, d[0] + d[1], 'dice') } if (++q.jail > 3) { q.jail = 0; say(G, 'free', { who: p, why: 'third' }); return later(G, ['pay', p, T.bail, BANK, 'bail', {}], ['step', p, d[0] + d[1]]) } return say(G, 'stay', { who: p, left: 4 - q.jail }) }
    if (same && ++t.dbl === 3) return toJail(G, p, 'doubles'); t.again = same; move(G, p, d[0] + d[1], 'dice');
  },
  bail(G, p) { const { T, s } = G, q = s.players[p]; if (!q.jail || s.turn.rolled) return 'Not now'; if (q.cash < T.bail) return 'Not enough cash'; money(G, p, BANK, T.bail, 'bail'); q.jail = 0; say(G, 'free', { who: p, why: 'paid' }) },
  lawyer(G, p) { const { s } = G, q = s.players[p]; if (!q.jail || !q.law || s.turn.rolled) return 'Not now'; q.law--; s.pile.push('lawyer'); q.jail = 0; say(G, 'free', { who: p, why: 'lawyer' }) },
  build(G, p, a) { const { T, s } = G; if (!canBuild(T, s, p, a.pos)) return 'You can’t build there now'; money(G, p, BANK, house(T, a.pos), 'build', { pos: a.pos }); s.land[a.pos].h++; say(G, 'house', { pos: a.pos, h: s.land[a.pos].h, who: p, why: 'built' }) },
  sell(G, p, a) { const { T, s } = G; if (!canSell(T, s, p, a.pos)) return 'You can’t sell that one now'; s.land[a.pos].h--; say(G, 'house', { pos: a.pos, h: s.land[a.pos].h, who: p, why: 'sold' }); money(G, BANK, p, half(house(T, a.pos)), 'sold', { pos: a.pos }) },
  mortgage(G, p, a) { const { T, s } = G; if (!canMortgage(T, s, p, a.pos)) return 'You can’t mortgage that now'; s.land[a.pos].m = true; say(G, 'mortgage', { pos: a.pos, m: true, who: p }); money(G, BANK, p, half(T.spaces[a.pos].price), 'mortgage', { pos: a.pos }) },
  lift(G, p, a) { const { T, s } = G; if (!canLift(T, s, p, a.pos)) return 'Not enough cash'; money(G, p, BANK, liftCost(T, a.pos), 'lift', { pos: a.pos }); s.land[a.pos].m = false; say(G, 'mortgage', { pos: a.pos, m: false, who: p }) },
  sellwait(G, p, a) { const { T, s } = G, w = s.players[p].wait, i = w.indexOf(a.c); if (i < 0) return 'No such house'; w.splice(i, 1); say(G, 'waitsold', { who: p, c: a.c }); money(G, BANK, p, half(T.cities[a.c].house), 'sold') },
  end(G) { const { s } = G; if (canRoll(s)) return 'Roll the dice first'; s.turn.done = true; s.ask = null },
  buy(G, p) { const { s } = G, a = s.ask; if (s.players[p].cash < a.price) return 'Not enough cash'; s.ask = null; money(G, p, BANK, a.price, 'buy', { pos: a.pos }); own(G, a.pos, p, 'buy') },
  decline(G, p) { const { s } = G, a = s.ask; s.ask = null; say(G, 'decline', { who: p, pos: a.pos }); if (s.cfg.auctions) later(G, ['sale', a.pos, order(s, p)]) },
  bid(G, p, m) { const { s } = G, a = s.ask; if (!(m.n >= a.high + 10) || m.n % 10) return 'Bid at least ' + (a.high + 10); if (m.n > s.players[p].cash) return 'Not enough cash'; s.ask = null; a.high = m.n; a.by = p; say(G, 'bid', { who: p, n: m.n, pos: a.pos }); later(G, ['bid', a]) },
  pass(G, p) { const { s } = G, a = s.ask, i = a.in.indexOf(p); s.ask = null; say(G, 'pass', { who: p }); a.in.splice(i, 1); if (a.in.length) a.who = a.in[i % a.in.length]; later(G, ['bid', a]) },
  settle(G, p) { const { s } = G, a = s.ask; if (s.players[p].cash < a.n) return 'Not enough cash yet'; s.ask = null; paid(G, p, a.n, a.to, a.why, a.x) },
  auto(G, p) { raise(G, p, G.s.ask.n) },
  crime(G, p, m) {
    const { T, s } = G, q = s.players[p]; if (!mayCrime(s, p) || !q.cards.includes(m.k) || card(T, m.k).type !== 'crime') return 'That card can’t be played now';
    const t = targets(T, s, p, m.k), c = { k: m.k, by: p, i: 0, hit: [] };
    if (m.k === 'hack') { if (!t.length) return 'Nobody can be robbed now'; c.vs = order(s, p).filter(v => t.some(x => x.who === v)) }
    else {
      const x = t.find(x => x.who === m.on); if (!x) return 'You can’t pick that player'; c.vs = [m.on];
      if (x.cities) { if (m.wait !== undefined ? !x.wait.includes(m.wait) : !x.cities.includes(m.city)) return 'Pick a house'; if (m.wait !== undefined) c.wait = m.wait; else c.city = m.city } if (x.pos) { if (!x.pos.includes(m.pos)) return 'Pick a property'; c.pos = m.pos }
    }
    drop(G, p, m.k); q.stat.crimes++; s.turn.crime = true; s.crime = c; s.ask = null; say(G, 'crime', { by: p, k: m.k, vs: c.vs, pos: c.pos, c: c.city ?? c.wait }); later(G, ['guard']);
  },
  guard(G, p, m) {
    const { s } = G, c = s.crime; if (m.use === 'dog') { if (!drop(G, p, 'dog')) return 'You don’t hold a Guard dog'; s.ask = null; c.i++; say(G, 'blocked', { who: p, by: c.by }); return later(G, ['guard']) }
    s.ask = null; const d = dice(G), ok = d[0] !== d[1]; say(G, 'stop', { who: p, d, by: c.by, ok, k: c.k });
    if (!ok) { s.crime = null; s.players[c.by].stat.caught++; return toJail(G, c.by, 'caught') } c.hit.push(p); c.i++; later(G, ['guard']);
  },
  cover(G, p, m) {
    const { s } = G, c = s.crime, L = c.loss, v = s.players[p], by = s.players[c.by]; let keep = true;
    if (m.use && !drop(G, p, m.use)) return 'You don’t hold that card'; s.ask = null; c.i++;
    if (m.use === 'insurance') { say(G, 'insured', { who: p, k: c.k }); if (c.k === 'scam') v.scam.ins = true; else money(G, BANK, p, L.pay, 'insurance') }
    if (m.use === 'detective') {
      keep = false; c.busted = true; say(G, 'solved', { who: p, by: c.by, k: c.k });
      if (c.k === 'pickpocket' || c.k === 'hack') money(G, c.by, p, L.val, 'back');
      if (c.k === 'heist' || c.k === 'arson') { if (c.k === 'heist') by.wait.splice(by.wait.lastIndexOf(L.c), 1); if (L.wait) { v.wait.push(L.c); say(G, 'waitback', { who: p, c: L.c }) } else { s.land[L.pos].h++; say(G, 'house', { pos: L.pos, h: s.land[L.pos].h, who: p, why: 'back' }) } }
      if (c.k === 'grab') own(G, L.pos, p, 'back', { from: c.by }); if (c.k === 'scam') { v.scam = null; say(G, 'scamoff', { who: p }) }
      if (c.k === 'thief') { by.cards.splice(by.cards.lastIndexOf(L.card), 1); v.cards.push(L.card); say(G, 'cardback', { who: p, by: c.by, k: L.card }) }
      if (c.k === 'frame') { v.jail = 0; v.pos = L.from; say(G, 'free', { who: p, why: 'detective', pos: L.from }) }
    }
    if (keep) { by.stat.gain += L.val; v.stat.loss += L.val } later(G, ['hit']);
  },
  offer(G, p, m) { const { T, s } = G, e = badDeal(T, s, p, m); if (e) return e; s.ask = { t: 'trade', who: m.to, by: p, give: [...m.give], get: [...m.get], cash: m.cash | 0 }; say(G, 'offer', { by: p, to: m.to, give: m.give, get: m.get, cash: m.cash | 0 }) },
  accept(G, p) { const { s } = G, a = s.ask; s.ask = null; say(G, 'deal', { by: a.by, to: p, give: a.give, get: a.get, cash: a.cash }); if (a.cash > 0) money(G, a.by, p, a.cash, 'trade'); if (a.cash < 0) money(G, p, a.by, -a.cash, 'trade');
    for (const i of a.give) { s.land[i].o = p; say(G, 'own', { pos: i, o: p, why: 'trade', from: a.by }) } for (const i of a.get) { s.land[i].o = a.by; say(G, 'own', { pos: i, o: a.by, why: 'trade', from: p }) } cities(G) },
  refuse(G, p) { const { s } = G, a = s.ask; s.ask = null; (s.no ||= {})[key(a)] = s.round; say(G, 'nodeal', { by: a.by, to: p }) },
  on(G) { const { s } = G; if (s.ask.t === 'watch') s.watch = true; else s.solo = true; s.ask = null },
  stop(G) { finish(G, 'stop') },
};
OP.step = (G, p, n) => { if (G.s.players[p].alive) move(G, p, n, 'dice') };
export const key = a => [a.by, a.who ?? a.to, a.give, a.get].join('/');
export function badDeal(T, s, p, m) {
  const q = s.players[m.to]; if (!q || !q.alive || m.to === p) return 'Pick a player'; if (!m.give.length && !m.get.length) return 'Add at least one property';
  if (m.give.some(i => s.land[i]?.o !== p || !canTrade(T, s, i)) || m.get.some(i => s.land[i]?.o !== m.to || !canTrade(T, s, i))) return 'A city with houses can’t be traded';
  const c = m.cash | 0; if (c > s.players[p].cash || -c > q.cash) return 'Not enough cash for that'; return null;
}
const MAY = { turn: ['roll', 'bail', 'lawyer', 'build', 'sell', 'mortgage', 'lift', 'crime', 'offer', 'end'], buy: ['buy', 'decline', 'sell', 'mortgage'], debt: ['sell', 'mortgage', 'sellwait', 'auto', 'settle'], bid: ['bid', 'pass'], guard: ['guard'], cover: ['cover'], trade: ['accept', 'refuse'], watch: ['on', 'stop'], solo: ['on', 'stop'] };

// One move. a: {t, who, ...}, dt: thinking time in ms since the last move. Gives {s, ev} or {err}; the old game is never changed.
export function act(T, old, a, dt = 0) {
  if (old.over) return { err: 'The game is over' }; const s = structuredClone(old), G = { T, s, ev: [] }; let err;
  s.ms += Math.max(0, dt); if (s.cfg.end === 'time' && !s.last && s.ms >= s.cfg.minutes * 6e4) { s.last = true; say(G, 'lastround', {}) }
  if (a.t === 'quit') { // the computer plays on, or everything goes back to the bank as soon as the table is free
    const q = s.players[a.who]; if (!q?.alive || q.kind !== 'human') return { err: 'Not a player' }; q.kind = 'normal'; q.left = true; if (s.cfg.quit === 'bank') q.quit = true; s.paused = false; say(G, 'quit', { who: a.who, how: s.cfg.quit }); if (s.ask.t === 'turn' || (s.ask.t === 'solo' && s.ask.who === a.who)) s.ask = null;
  } else if (a.t === 'timeup') { // the turn timer ran out and the host chose
    say(G, 'timeup', { who: s.turn.p, by: a.by, how: a.how }); if (a.how === 'pause') s.paused = true; else if (a.how === 'cpu') s.turn.cpu = true;
    else { if (s.ask.who !== s.turn.p || !['turn', 'buy', 'debt'].includes(s.ask.t)) return { err: 'Not now' }; if (s.ask.t === 'debt') { raise(G, s.turn.p, s.ask.n); DO.settle(G, s.turn.p) } s.ask = null; s.todo = []; s.turn.done = true }
  } else if (a.t === 'resume') { s.paused = false; say(G, 'resume', { who: s.turn.p }) }
  else {
    if (!s.ask || !MAY[s.ask.t]?.includes(a.t) || (s.ask.who >= 0 && a.who !== s.ask.who)) return { err: 'Not now' }; s.turn.did++; err = DO[a.t](G, a.who, a); if (typeof err === 'string') return { err };
  }
  if (s.ask?.t === 'turn') settle(G); run(G); s.n++; return { s, ev: G.ev };
}

// ---------- what one player may see: other people's secret cards, the deck and the dice to come stay hidden ----------
// seat: one seat, or a list when several people share a phone
const mine = (seat, i) => Array.isArray(seat) ? seat.includes(i) : seat === i;
export function forSeat(s, seat) { const v = structuredClone(s); v.seed = 0; v.deck = v.deck.map(() => null); for (const p of v.players) if (!mine(seat, p.id)) p.cards = p.cards.map(() => null); if (v.crime?.loss?.card && !mine(seat, v.crime.by) && !mine(seat, v.crime.vs[0])) v.crime.loss.card = null; return v }
export const eventFor = (e, seat) => (e.e === 'secret' && !mine(seat, e.who)) || (['took', 'cardback'].includes(e.e) && !mine(seat, e.who) && !mine(seat, e.by)) ? { ...e, k: null } : e;
// everything that forSeat leaves out, and a player's view put back together with it
export const hiddenOf = s => ({ n: s.n, seed: s.seed, deck: s.deck, cards: s.players.map(p => p.cards), loss: s.crime?.loss?.card ?? null });
export function reveal(view, h) { const s = structuredClone(view); s.seed = h.seed; s.deck = h.deck.slice(); s.players.forEach((p, i) => p.cards = h.cards[i].slice()); if (s.crime?.loss && 'card' in s.crime.loss) s.crime.loss.card = h.loss; return s }
