/* How a phone answers a TV that has no camera, with nothing installed, typed or sent over the internet.
   The TV opens 32 "doors" (link ports) and puts their numbers in its QR code. The phone has to tell the TV about 70 bytes: its reply.
   It says them by choosing WHICH doors it knocks on: every knocking link of the phone is one row of 32 yes-or-no marks (5 for the row's number, 27 of the reply).
   A knock is the browser's ordinary link check. The browser repeats it until the TV's browser answers, so lost ones come again by themselves, and the TV's page sees each one in its link statistics.
   A check sum tells the TV when the whole reply is there. */
export const DOORS = 32, IDX = 5, DATA = DOORS - IDX, SIZE = 4 + 24 + 32 + 6, LEN = SIZE + 2, ROWS = Math.ceil(LEN * 8 / DATA);
const wait = ms => new Promise(r => setTimeout(r, ms)), ABC = 'abcdefghijklmnopqrstuvwxyz234567', FAKE = Array(32).fill('AA').join(':');
const sum = b => b.reduce((h, v) => (h * 31 + v) % 65521, 7), field = (s, n) => (s.match(new RegExp('a=' + n + ':(.*)')) || [])[1].trim(), txt = a => String.fromCharCode(...a), codes = s => [...s].map(c => c.charCodeAt(0));
/* the doors' name and password, both made from 4 secret bytes in the QR code */
export function names(seed) { const mk = (n, salt) => { let x = 2166136261, o = ''; for (const c of [...seed, salt, 91, 7]) x = Math.imul(x ^ c, 16777619) >>> 0; x = x || 1; for (let i = 0; i < n + 8; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; if (i >= 8) o += ABC[x & 31] } return o }; return { u: mk(8, 1), p: mk(24, 2) } }
const sdp = (n, to) => ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', 'a=ice-ufrag:' + n.u, 'a=ice-pwd:' + n.p, 'a=fingerprint:sha-256 ' + FAKE, 'a=setup:actpass', 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ...to.map((t, i) => `a=candidate:${i + 1} 1 udp ${2122200000 - i} ${t.ip} ${t.port} typ host generation 0`), ''].join('\r\n');
const portOf = pc => { const l = pc.localDescription.sdp.split(/\r?\n/).filter(x => /^a=candidate/.test(x) && / udp /i.test(x) && /typ host/.test(x)).map(x => x.split(' ')); const four = l.find(p => !/:/.test(p[4])) || l[0]; return four ? +four[5] : 0 };

/* ---------- the TV ---------- */
export class Doors {
  async open() {
    this.seed = [...crypto.getRandomValues(new Uint8Array(4))]; const n = names(this.seed); this.pcs = [];
    for (let i = 0; i <= DOORS; i++) this.pcs.push(new RTCPeerConnection({ iceServers: [] })); // the last one is the bell: a phone looking for the TV's address rings it
    await Promise.all(this.pcs.map(async pc => { pc.createDataChannel('x'); const o = await pc.createOffer(); await pc.setLocalDescription({ type: 'offer', sdp: o.sdp.replace(/a=ice-ufrag:.*/g, 'a=ice-ufrag:' + n.u).replace(/a=ice-pwd:.*/g, 'a=ice-pwd:' + n.p) }); for (let i = 0; i < 60 && pc.iceGatheringState !== 'complete'; i++) await wait(50) }));
    this.ports = this.pcs.map(portOf); if (this.ports.some(p => !p)) throw Error('no network'); return this;
  }
  async heard() { // {address: {port: Set of doors}}
    const by = {}; await Promise.all(this.pcs.slice(0, DOORS).map(async (d, i) => { (await d.getStats()).forEach(v => { if (v.type === 'remote-candidate' && v.candidateType === 'prflx') { const a = by[v.address || v.ip || '?'] = by[v.address || v.ip || '?'] || {}; (a[v.port] = a[v.port] || new Set()).add(i) } }) })); return by;
  }
  /* gives {bytes, from} as soon as one phone's reply is complete. tell(n) says how many rows have come */
  async listen(tell) { this.live = true; while (this.live) { const by = await this.heard(); let best = 0; for (const [from, a] of Object.entries(by)) { const r = read(Object.values(a)); best = Math.max(best, r.n); if (r.bytes) return { bytes: r.bytes, from } } if (tell) tell(best); await wait(150) } return null }
  close() { this.live = false; for (const p of this.pcs || []) p.close() }
}
function read(sets) {
  const rows = {}; for (const s of sets) { let x = 0; for (let i = 0; i < IDX; i++) if (s.has(i)) x |= 1 << i; (rows[x] = rows[x] || []).push(s) } const n = Object.keys(rows).filter(x => +x >= 1 && +x <= ROWS).length; if (n < ROWS) return { n };
  const bits = []; for (let x = 1; x <= ROWS; x++) { const s = rows[x].sort((a, b) => b.size - a.size)[0]; for (let i = 0; i < DATA; i++) bits.push(s.has(IDX + i) ? 1 : 0) }
  const b = []; for (let i = 0; i < LEN; i++) b.push(parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2)); const c = b.splice(-2); return sum(b) === c[0] * 256 + c[1] ? { n, bytes: b } : { n };
}
/* ---------- the phone ---------- */
/* finds the TV when its browser hides its address: rings the bell's port at every address of this home network at once */
export async function find(seed, bell, mine, tell) {
  const n = names(seed), base = mine.replace(/\d+$/, ''), own = +mine.split('.')[3], all = []; for (let i = 1; i < 255; i++) if (i !== own) all.push(base + i); const pcs = []; let hit = null;
  await Promise.all([0, 1, 2, 3, 4, 5].map(async k => { const pc = new RTCPeerConnection({ iceServers: [] }); pcs.push(pc); pc.createDataChannel('x'); await pc.setRemoteDescription({ type: 'offer', sdp: sdp(n, all.filter((_, i) => i % 6 === k).map(ip => ({ ip, port: bell }))) }); await pc.setLocalDescription(await pc.createAnswer()) }));
  for (let t = 0; t < 60 && !hit; t++) { await wait(200); for (const pc of pcs) { const s = await pc.getStats(); s.forEach(v => { if (v.type === 'candidate-pair' && v.responsesReceived > 0) { const r = s.get(v.remoteCandidateId); if (r) hit = r.address || r.ip } }) } if (tell) tell(t) } for (const p of pcs) p.close(); return hit;
}
/* knocks until stop() is called */
export async function knock(seed, ip, ports, bytes) {
  const n = names(seed), b = [...bytes], c = sum(b); b.push(c >> 8, c & 255); const bits = b.map(v => v.toString(2).padStart(8, '0')).join(''), pcs = [];
  await Promise.all(Array.from({ length: ROWS }, async (_, r) => { const to = []; for (let i = 0; i < IDX; i++) if ((r + 1) >> i & 1) to.push(i); for (let i = 0; i < DATA; i++) if (bits[r * DATA + i] === '1') to.push(IDX + i); const pc = new RTCPeerConnection({ iceServers: [] }); pcs.push(pc); pc.createDataChannel('x'); await pc.setRemoteDescription({ type: 'offer', sdp: sdp(n, to.map(i => ({ ip, port: ports[i] }))) }); await pc.setLocalDescription(await pc.createAnswer()) }));
  return { stop() { for (const p of pcs) p.close() }, async got() { let ok = 0, all = 0; for (const pc of pcs) (await pc.getStats()).forEach(v => { if (v.type === 'candidate-pair') { all++; if (v.responsesReceived > 0) ok++ } }); return { ok, all } } };
}
/* the reply as plain bytes and back */
export const pack = r => { const a = r.addrs.find(x => x.kind === 4); if (r.ufrag.length !== 4 || r.pwd.length !== 24) throw Error('this browser names its links in another way'); return [...codes(r.ufrag), ...codes(r.pwd), ...r.fp.split(':').map(h => parseInt(h, 16)), ...(a ? a.ip.split('.').map(Number) : [0, 0, 0, 0]), ...(a ? [a.port >> 8, a.port & 255] : [0, 0])] };
export const unpack = b => ({ ufrag: txt(b.slice(0, 4)), pwd: txt(b.slice(4, 28)), fp: b.slice(28, 60).map(v => v.toString(16).padStart(2, '0').toUpperCase()).join(':'), addrs: b[60] ? [{ kind: 4, ip: b.slice(60, 64).join('.'), port: b[64] * 256 + b[65] }] : [] });
