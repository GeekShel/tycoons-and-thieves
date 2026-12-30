// Joins knock.js to the game's own links: a TV has no camera, so it shows one code, and a phone that scans it answers by knocking. After that it is a direct link like all others.
import { Link } from './link.js'; import { Code } from './code.js'; import { Doors, knock, find, pack, unpack, DOORS } from './knock.js';
const A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
const out = b => { let s = ''; for (let i = 0; i < b.length; i += 2) { let n = i + 1 < b.length ? b[i] * 256 + b[i + 1] : b[i]; for (let k = i + 1 < b.length ? 3 : 2; k--; n = Math.floor(n / 45)) s += A[n % 45] } return s };
const inn = s => { const o = []; for (let i = 0; i < s.length; i += 3) { const p = [...s.slice(i, i + 3)].map(c => A.indexOf(c)), n = p.reduce((t, v, k) => t + v * 45 ** k, 0); p.length === 3 ? o.push(n >> 8, n & 255) : o.push(n) } return o };
const sdpOf = r => `a=ice-ufrag:${r.ufrag}\na=ice-pwd:${r.pwd}\na=fingerprint:sha-256 ${r.fp}\n`;
export const isTvCode = t => /^TV1/.test(t);
// the TV: l is a new 'first' link. {text for the code, wait(tell): true once a phone's reply is in, close()}
export async function show(l) {
  const o = await l.offer(), d = await new Doors().open(), r = Code.read(o); let done = false;
  return { link: l, text: 'TV1' + out([...d.seed, ...d.ports.flatMap(p => [p >> 8, p & 255])]) + Code.write('O', l.id, sdpOf(r), r.addrs.slice(0, 1)), close() { if (!done) { done = true; d.close() } }, async wait(say) { const h = await d.listen(say); if (!h) return false; const a = unpack(h.bytes); await l.accept(Code.write('A', l.id, sdpOf(a), a.addrs)); return true } };
}
// this phone's own address on the home network, or null
export async function mine() { const l = new Link('first'); try { await l.offer(); const a = l.myAddrs.filter(x => x.kind === 4).map(x => x.ip); return a.find(x => /^192\.168\./.test(x)) || a.find(x => /^(10|172)\./.test(x)) || null } catch { return null } finally { l.stop() } }
// the phone: text is what it scanned, l a new 'second' link. Gives the knocks: got() tells how many the TV answered
export async function answer(text, l) {
  if (!isTvCode(text)) throw Error('not a link code'); const at = text.indexOf('TAT1O'); if (at < 0) throw Error('damaged code'); const b = inn(text.slice(3, at)), seed = b.slice(0, 4), ports = []; for (let i = 4; i < b.length; i += 2) ports.push(b[i] * 256 + b[i + 1]); const o = Code.read(text.slice(at)); let a = o.addrs.find(x => x.kind === 4);
  if (!a) { const me = await mine(), ip = me && await find(seed, ports[DOORS], me); if (!ip) throw Error('TV not found'); a = { kind: 4, ip, port: o.addrs[0].port } } // some browsers hide their address
  o.addrs = [a]; const code = await l.reply(Code.write('O', o.id, sdpOf(o), o.addrs)), k = await knock(seed, a.ip, ports, pack(Code.read(code))), t0 = Date.now(), end = setInterval(() => { if (l.state === 'linked' || l.state === 'ended' || Date.now() - t0 > 60000) { clearInterval(end); k.stop() } }, 200); return k;
}
