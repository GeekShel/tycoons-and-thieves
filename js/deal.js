// What a trade means for both sides, worked out before anybody says yes. No drawing in here, and nothing secret: only land and cash, which everybody sees.
// d: { by, to, give: [spaces], get: [spaces], cash } as in rules.js: "by" gives and pays, or is paid when cash is below 0
import * as R from './rules.js'; const num = n => Number(n).toLocaleString('en-GB');
export const after = (s, d) => { const t = { ...s, players: s.players.map(p => ({ ...p })), land: s.land.map(l => l && { ...l }) }; for (const i of d.give) t.land[i].o = d.to; for (const i of d.get) t.land[i].o = d.by; t.players[d.by].cash -= d.cash; t.players[d.to].cash += d.cash; return t };
// what it counts for in the final score: its price, or half of that while it is mortgaged
export const value = (T, s, i) => s.land[i].m ? R.half(T.spaces[i].price) : T.spaces[i].price;
export const rent = (T, s, i) => T.spaces[i].type === 'utility' ? `dice × ${T.utility[s.land.filter((l, k) => l && l.o === s.land[i].o && T.spaces[k].type === 'utility').length - 1]}` : num(R.rentOf(T, s, i));
// who has how much of the city (or of the transport, or the utilities) that a space belongs to
export function group(T, s, i) {
  const x = T.spaces[i], L = x.type === 'plot' ? R.cityPlots(T, x.city) : T.spaces.map((y, k) => y.type === x.type ? k : -1).filter(k => k >= 0), c = s.players.map(p => [p.name + ' has', L.filter(k => s.land[k].o === p.id).length]).filter(a => a[1]), free = L.filter(k => s.land[k].o < 0).length;
  return `${x.type === 'plot' ? T.cities[x.city].name : x.type === 'transport' ? 'Transport' : 'Utilities'} (${L.length} places): ${[...c.map(a => a.join(' ')), ...(free ? [`${free} free`] : [])].join(', ')}`;
}
export const signed = n => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${num(Math.abs(n))}`;
// both sides next to each other: [{ id, gives, gets, cash, worth, more, full }]
export function sums(T, s, d) {
  const t = after(s, d), v = L => L.reduce((a, i) => a + value(T, s, i), 0), a = v(d.give) + Math.max(0, d.cash), b = v(d.get) + Math.max(0, -d.cash), full = (s, p) => T.cities.filter((_, c) => R.isFull(T, s, p, c)).length;
  return [[d.by, a, b], [d.to, b, a]].map(([id, gives, gets]) => ({ id, gives, gets, cash: t.players[id].cash, worth: R.worth(T, t, id), more: R.worth(T, t, id) - R.worth(T, s, id), full: full(t, id) }));
}
// what else it changes, in plain sentences
export function effects(T, s, d) {
  const t = after(s, d), out = [], N = i => s.players[i].name; for (const p of [d.by, d.to]) T.cities.forEach((c, k) => {
    const a = R.isFull(T, s, p, k), b = R.isFull(T, t, p, k); if (b && !a) out.push(`${N(p)} gets all of ${c.name}, so its rent doubles and ${R.cityPlots(T, k).some(i => t.land[i].m) ? 'houses can go up once no mortgage is left there' : 'houses can go up'}.`); if (a && !b) out.push(`${N(p)} gives up the full city of ${c.name}.`);
  });
  for (const i of [...d.give, ...d.get]) if (s.land[i].m) out.push(`${T.spaces[i].name} stays mortgaged: no rent until ${N(t.land[i].o)} pays ${num(R.liftCost(T, i))}.`); return out;
}
