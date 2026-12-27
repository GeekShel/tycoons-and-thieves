// Every phone keeps a copy of the save, so any of them can take over the game. What must stay secret in it (other hands,
// the deck, the dice to come) is split into parts: one phone's part alone says nothing, two parts from two phones open it.
// With only one other phone in the game its part must be enough by itself, so then it is only scrambled, not locked.
const EXP = new Uint8Array(512), LOG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x ^= x << 1; if (x & 256) x ^= 0x11b }
const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0, div = (a, b) => a ? EXP[LOG[a] + 255 - LOG[b]] : 0;
const sum = b => { let h = 0x811c9dc5; for (const v of b) h = Math.imul(h ^ v, 16777619) >>> 0; return [h >>> 24, h >>> 16 & 255, h >>> 8 & 255, h & 255] };
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode(...u.subarray(i, i + 4096)); return btoa(s) }, un64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const veil = u => u.map((v, i) => v ^ (i * 73 + 41 & 255));
// parts for these numbers (1 to 255, one per phone); need: how many parts open it, 1 or 2
export function split(obj, xs, need) {
  const t = new TextEncoder().encode(JSON.stringify(obj)), d = new Uint8Array(t.length + 4); d.set(sum(t)); d.set(t, 4);
  if (need < 2) { const one = b64(veil(d)); return xs.map(() => ({ x: 0, need: 1, d: one })) }
  const r = new Uint8Array(d.length); for (let i = 0; i < r.length; i += 65536) crypto.getRandomValues(r.subarray(i, i + 65536));
  return xs.map(x => ({ x, need: 2, d: b64(d.map((v, i) => v ^ mul(r[i], x))) }));
}
export function combine(parts) { // the secret, or null when these parts can't open it
  try {
    const one = parts.find(p => p && p.x === 0); let d;
    if (one) d = veil(un64(one.d)); else { const a = parts[0], b = parts.find(p => p.x !== a.x); if (!a || !b) return null; const A = un64(a.d), B = un64(b.d), q = a.x ^ b.x, la = div(b.x, q), lb = div(a.x, q); if (A.length !== B.length) return null; d = A.map((v, i) => mul(v, la) ^ mul(B[i], lb)) }
    const t = d.subarray(4); return sum(t).every((v, i) => v === d[i]) ? JSON.parse(new TextDecoder().decode(t)) : null;
  } catch { return null }
}
