// Computer players. They get only what a person in that seat could see (rules.js forSeat), and answer with one move.
import { alive, lands, isFull, cityPlots, rentOf, worth, targets, mayCrime, canRoll, canBuild, canMortgage, canLift, canTrade, liftCost, house, key, card, half } from './rules.js';

// the same "mood" all through one turn, so a computer doesn't change its mind at every step
const mood = (s, p, k = 0) => { let t = (s.turn.n * 7919 + p * 104729 + k * 1299709 + (s.players.length << 5)) | 0; t = Math.imul(t ^ t >>> 15, 0x2c1b3c6d); t = Math.imul(t ^ t >>> 12, 0x297a2d39); return ((t ^ t >>> 15) >>> 0) / 4294967296 };
export const maxRent = (T, s, p) => Math.max(0, ...s.land.map((l, i) => l && l.o >= 0 && l.o !== p ? rentOf(T, s, i) : 0));
// what one property is worth to a player
export function value(T, s, p, pos) {
  const x = T.spaces[pos]; let v = x.price;
  if (x.type === 'plot') {
    const g = cityPlots(T, x.city).filter(i => i !== pos), mine = g.filter(i => s.land[i].o === p).length;
    if (mine === g.length) v *= 2.2; else if (mine) v *= 1.35; else { const o = s.land[g[0]].o; if (o >= 0 && o !== p && g.every(i => s.land[i].o === o)) v *= 1.6 }
  } else if (x.type === 'transport') v *= 1 + .15 * s.land.filter((l, i) => l && i !== pos && l.o === p && T.spaces[i].type === 'transport').length;
  return v;
}
// what all of a player's land is worth, whole cities counting much more
function estate(T, s, p) {
  let v = 0; T.cities.forEach((c, i) => { const g = cityPlots(T, i), m = g.filter(k => s.land[k].o === p); if (!m.length) return; const sum = m.reduce((a, k) => a + T.spaces[k].price * (s.land[k].m ? .5 : 1), 0); v += m.length === g.length ? sum * 1.8 + c.house * 3 : m.length === g.length - 1 && g.length > 1 ? sum * 1.2 : sum });
  let n = 0; for (const i of lands(s, p)) { const x = T.spaces[i]; if (x.type === 'plot') continue; if (x.type === 'transport') n++; v += x.price * (s.land[i].m ? .5 : 1) } return v + n * n * 12;
}
// how much a deal gives each side: [the one who asks, the one who answers]
export function weigh(T, s, by, to, give, get, cash) {
  const a = estate(T, s, by), b = estate(T, s, to), t = { ...s, land: s.land.map(l => l && { ...l }) }; for (const i of give) t.land[i].o = to; for (const i of get) t.land[i].o = by; return [estate(T, t, by) - a - cash, estate(T, t, to) - b + cash];
}
const fair = (mine, theirs, level) => level === 'easy' ? mine >= -20 : mine > 10 && mine >= theirs * .45;

function findDeal(T, s, p) { // the missing plot of a city, for a plot the other side wants, cash, or both
  const me = s.players[p]; let best = null;
  T.cities.forEach((c, ci) => {
    const miss = cityPlots(T, ci).filter(i => s.land[i].o !== p); if (miss.length !== 1) return; const pos = miss[0], q = s.land[pos].o; if (q < 0 || !canTrade(T, s, pos) || Object.entries(s.no || {}).some(([k, r]) => k.startsWith(p + '/' + q + '/') && s.round - r < 3)) return; // a no is respected for a while
    const spare = lands(s, p).filter(i => canTrade(T, s, i) && T.spaces[i].city !== ci && !(T.spaces[i].type === 'plot' && isFull(T, s, p, T.spaces[i].city)));
    const room = me.cash - c.house * cityPlots(T, ci).length * 2;
    for (const y of [null, ...spare]) {
      if (alive(s).length === 2 && y !== null && T.spaces[y].type === 'plot' && cityPlots(T, T.spaces[y].city).every(i => i === y || s.land[i].o === q)) continue;
      let [a, b] = weigh(T, s, p, q, y === null ? [] : [y], [pos], 0); const cash = Math.ceil(Math.max(0, (a * .5 - b) / 1.5) / 10) * 10; a -= cash; b += cash;
      if (cash > room || !fair(b, a, 'normal') || a < 30) continue; const d = { t: 'offer', who: p, to: q, give: y === null ? [] : [y], get: [pos], cash }; const no = s.no?.[key({ by: p, to: q, give: d.give, get: d.get })]; if (no !== undefined && s.round - no < 4) continue;
      if (!best || a > best[0]) best = [a, d];
    }
  }); return best?.[1];
}

function crimeMove(T, s, p, level, R) {
  const me = s.players[p], opt = [], W = q => worth(T, s, q), rich = L => L.sort((a, b) => W(b.who) - W(a.who)), easy = level === 'easy';
  for (const k of new Set(me.cards)) {
    if (card(T, k).type !== 'crime') continue; const t = rich(targets(T, s, p, k)); if (!t.length) continue; const m = { t: 'crime', who: p, k }, a = card(T, k).do[1];
    if (k === 'pickpocket') { const x = t.find(x => s.players[x.who].cash >= (easy ? 20 : 100)); if (x) opt.push([Math.min(s.players[x.who].cash, a), { ...m, target: x.who }]) }
    if (k === 'hack') opt.push([t.reduce((n, x) => n + Math.min(s.players[x.who].cash, a), 0) * Math.pow(5 / 6, t.length), m]);
    if (k === 'heist' || k === 'arson') { let b = null; for (const x of t) for (const [f, L] of [['city', x.cities], ['wait', x.wait]]) for (const c of L) if (!b || T.cities[c].house > b[0]) b = [T.cities[c].house, { ...m, target: x.who, [f]: c }]; opt.push([b[0] * (k === 'heist' ? 1.6 : .9), b[1]]) }
    if (k === 'grab') { let b = null; for (const x of t) for (const i of x.pos) { const v = value(T, s, p, i) * (s.land[i].m ? .5 : 1); if (!b || v > b[0]) b = [v, { ...m, target: x.who, pos: i }] } if (easy || b[0] > 250) opt.push(b) }
    if (k === 'scam') { const L = lands(s, t[0].who); opt.push([L.reduce((n, i) => n + rentOf(T, s, i), 0) / L.length, { ...m, target: t[0].who }]) }
    if (k === 'thief') { const x = t.sort((a, b) => s.players[b.who].cards.length - s.players[a.who].cards.length)[0]; opt.push([45, { ...m, target: x.who }]) }
    if (k === 'frame') opt.push([maxRent(T, s, t[0].who) > 300 ? 10 : 60, { ...m, target: t[0].who }]);
  }
  if (!opt.length) return; let x; if (easy) { if (mood(s, p, 1) < .35) return; x = opt[Math.floor(R() * opt.length)] } else { x = opt.sort((a, b) => b[0] - a[0])[0]; if (x[0] * 5 / 6 < (maxRent(T, s, p) > 250 ? 0 : 45) / 3) return }
  const m = { ...x[1] }; if (m.target !== undefined) { m.on = m.target; delete m.target } return m;
}

function turn(T, s, p, level, R) {
  const me = s.players[p], easy = level === 'easy', risk = maxRent(T, s, p);
  if (!easy && !s.turn.did && mood(s, p, 2) < .5) { const d = findDeal(T, s, p); if (d) return d }
  const keep = easy ? 60 : Math.min(200, 60 + risk * .1);
  for (const i of lands(s, p)) if (canLift(T, s, p, i) && me.cash - liftCost(T, i) >= keep + 100) return { t: 'lift', who: p, pos: i };
  if (!easy || mood(s, p, 3) >= .4) { let b = null; for (const i of lands(s, p)) if (canBuild(T, s, p, i) && me.cash - house(T, i) >= keep) { const h = s.land[i].h, r = T.spaces[i].rent, v = (h < 3 ? 2000 : 1000) + (r[h + 1] - r[h]) / house(T, i) * 100; if (!b || v > b[0]) b = [v, i] } if (b) return { t: 'build', who: p, pos: b[1] } }
  if (canRoll(s)) { if (me.jail && !s.turn.rolled && risk <= 250) { if (me.law) return { t: 'lawyer', who: p }; if (me.cash > 150) return { t: 'bail', who: p } } return { t: 'roll', who: p } }
  if (mayCrime(s, p)) { const c = crimeMove(T, s, p, level, R); if (c) return c } return { t: 'end', who: p };
}

// s is already cut down to what this seat may see. R is a random number maker.
export function decide(T, s, level, R = Math.random) {
  const a = s.ask, p = a.who, me = s.players[p], easy = level === 'easy';
  switch (a.t) {
    case 'turn': return turn(T, s, p, level, R);
    case 'buy': {
      const v = value(T, s, p, a.pos), can = me.cash >= a.price; let want = easy ? can && R() < .75 : me.cash - a.price >= (v > a.price * 1.3 ? 0 : 80);
      if (want && !easy && s.cfg.auctions && v < a.price * 1.3 && alive(s).every(q => q.id === p || Math.min(q.cash, value(T, s, q.id, a.pos) * (q.kind === 'easy' ? .75 : 1.1)) < a.price * .8)) want = false; // nobody else can pay: get it cheaper in the auction
      return { t: want ? 'buy' : 'decline', who: p };
    }
    case 'bid': {
      const v = value(T, s, p, a.pos), r = mood(s, p, a.pos + 9), max = Math.floor(Math.min(me.cash - (easy ? 0 : 40), v * (easy ? .3 + r * .8 : .8 + r * .35)) / 10) * 10, gap = max - a.high;
      if (gap < 10) return { t: 'pass', who: p }; return { t: 'bid', who: p, n: a.high ? a.high + (gap > 120 ? 50 : gap > 50 ? 20 : 10) : Math.max(10, Math.floor(max * .4 / 10) * 10) };
    }
    case 'debt': return { t: me.cash >= a.n ? 'settle' : 'auto', who: p };
    case 'guard': { const b = s.crime, k = a.k, big = k === 'pickpocket' ? Math.min(me.cash, 150) : k === 'hack' ? Math.min(me.cash, 100) : b.pos !== undefined ? T.spaces[b.pos].price : k === 'heist' || k === 'arson' ? T.cities[b.city ?? b.wait].house : k === 'frame' ? (maxRent(T, s, p) > 300 ? 10 : 60) : 45; return { t: 'guard', who: p, use: me.cards.includes('dog') && (easy || big > 40) ? 'dog' : null } }
    case 'cover': {
      let pay = a.pay; if (a.k === 'scam') { const L = lands(s, p); pay = L.reduce((n, i) => n + rentOf(T, s, i), 0) / L.length }
      if (me.cards.includes('detective') && (easy || pay >= 100 || a.k === 'frame')) return { t: 'cover', who: p, use: 'detective' }; return { t: 'cover', who: p, use: me.cards.includes('insurance') && pay >= (easy ? 50 : 80) ? 'insurance' : null };
    }
    case 'trade': { const [x, y] = weigh(T, s, a.by, p, a.give, a.get, a.cash); return { t: fair(y, x, level) ? 'accept' : 'refuse', who: p } }
  }
}
