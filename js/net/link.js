/* One direct link between two phones, with a spare ready so that a dropped link can come back without scanning.
   No server is used: the only things exchanged outside a link are the two codes, scanned from the screen or passed on by a third phone.
   This is the way that linked two real phones in the link test, with everything that was only for measuring taken out. */
import { Code } from './code.js';
const wait = ms => new Promise(r => setTimeout(r, ms));
export const BEAT = { every: 1000, lost: 4500, nap: 3000, knock: 5000, late: 14000 };
export class Link {
  constructor(role, tell) { this.role = role; this.tell = tell || (() => {}); this.cur = null; this.spare = null; this.state = 'new'; this.n = 0; this.seq = 0; this.myAddrs = []; this.theirAddrs = []; this.last = 0; this.tick = Date.now() }
  get first() { return this.role === 'first' }

  conn() {
    const pc = new RTCPeerConnection({ iceServers: [] }), c = { pc, n: ++this.n, lines: [], used: false };
    // both ends open the same two channels: game messages always arrive and in order, heartbeats may be dropped
    c.game = pc.createDataChannel('game', { negotiated: true, id: 0, ordered: true }); c.fast = pc.createDataChannel('fast', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    for (const ch of [c.game, c.fast]) ch.onmessage = e => { let m; try { m = JSON.parse(e.data) } catch { return } this.heard(c); this.got(m, c) };
    c.game.onopen = () => this.opened(c); pc.onicecandidate = e => { if (e.candidate && e.candidate.candidate) c.lines.push(e.candidate.candidate) }; return c;
  }
  gathered(c, ms = 2500) { return new Promise(r => { const t = setTimeout(r, ms), chk = () => { if (c.pc.iceGatheringState === 'complete') { clearTimeout(t); r() } }; c.pc.addEventListener('icegatheringstatechange', chk); chk() }).then(async () => { for (let i = 0; i < 8 && !this.addrsOf(c).length; i++) await wait(200) }) }
  addrsOf(c) { return Code.addrs([...(c.pc.localDescription ? c.pc.localDescription.sdp.split(/\r?\n/).filter(l => l.startsWith('a=candidate')) : []), ...c.lines]) }

  /* first phone: makes the code to show */
  async offer() { const c = this.cur = this.conn(); this.id = Math.floor(Math.random() * 65536); await c.pc.setLocalDescription(await c.pc.createOffer()); await this.gathered(c); this.myAddrs = this.addrsOf(c); if (this.state === 'new') this.state = 'code'; return Code.write('O', this.id, c.pc.localDescription.sdp, this.myAddrs) }
  /* second phone: takes that code, makes the reply */
  async reply(text) {
    const r = Code.read(text); if (r.kind !== 'O') throw Error('wrong code'); const c = this.cur = this.conn(); this.id = r.id; this.theirAddrs = r.addrs; await c.pc.setRemoteDescription({ type: 'offer', sdp: Code.sdp(r) });
    await c.pc.setLocalDescription(await c.pc.createAnswer()); await this.gathered(c); this.myAddrs = this.addrsOf(c); this.state = 'waiting'; this.began = Date.now(); this.run(); return Code.write('A', this.id, c.pc.localDescription.sdp, this.myAddrs);
  }
  /* first phone: takes the reply */
  async accept(text) { const r = Code.read(text); if (r.kind !== 'A') throw Error('wrong code'); if (r.id !== this.id) throw Error('old code'); if (this.state !== 'code') return; this.theirAddrs = r.addrs; this.state = 'waiting'; this.began = Date.now(); await this.cur.pc.setRemoteDescription({ type: 'answer', sdp: Code.sdp(r) }); this.run() }

  run() { clearInterval(this.timer); this.tick = Date.now(); this.timer = setInterval(() => this.beat(), BEAT.every) }
  stop() { clearInterval(this.timer); this.state = 'ended'; for (const c of [this.cur, this.spare]) if (c) { c.game.onopen = c.game.onmessage = c.fast.onmessage = null; c.pc.close() } }
  send(m, how = 'game', c = this.cur) { const ch = c && c[how]; if (!ch || ch.readyState !== 'open') return false; try { ch.send(JSON.stringify(m)); return true } catch { return false } }

  opened(c) {
    if (this.state === 'ended' || this.cur && c.n < this.cur.n) return; const old = this.cur; this.cur = c; if (this.spare === c) this.spare = null; if (old && old !== c) setTimeout(() => old.pc.close(), 1500);
    if (this.state !== 'linked') this.up(); if (this.first && !this.spare) this.arm();
  }
  up() { const first = !this.since; this.state = 'linked'; this.last = Date.now(); this.since ??= this.last; this.tell(first ? 'linked' : 'back') }
  heard(c) {
    if (this.cur && c.n < this.cur.n && this.state === 'linked') return; this.last = Date.now();
    if (this.state === 'lost' && c.game.readyState === 'open') { if (c !== this.cur) return this.opened(c); this.up(); if (this.spare && this.spare.used) this.first ? this.arm() : this.send({ k: '~need' }) }
  }
  beat() {
    const now = Date.now(), gap = now - this.tick; this.tick = now;
    if (this.state === 'linked') {
      if (gap > BEAT.nap) this.last = Math.max(this.last, now - 2000); // this phone itself was asleep: give the other one a moment before calling the link lost
      this.send({ k: '~b', s: ++this.seq, t: now }, 'fast'); if (now - this.last > BEAT.lost) { this.lostAt = this.last; this.state = 'lost'; this.tell('lost'); this.useSpare() }
    } else if (this.state === 'lost' || this.state === 'waiting') {
      this.send({ k: '~b', s: ++this.seq, t: now }, 'fast');
      // browsers give up after about 15 seconds without an answer, so the phones knock again every 5 seconds
      const c = this.state === 'lost' ? this.spare : this.cur; if (c && (this.state === 'waiting' || c.used && !this.first) && now - (this.knock || 0) > BEAT.knock) { this.knock = now; if (/failed|disconnected/.test(c.pc.iceConnectionState) || now - (this.state === 'lost' ? this.lostAt : this.began) > BEAT.late) this.addAddrs(this.theirAddrs, c) }
    }
  }
  // each knock is numbered: a browser ignores an address that it was already given
  addAddrs(list, c) { this.knocks = (this.knocks || 0) + 1; for (const a of list) c.pc.addIceCandidate({ candidate: Code.line(a, this.knocks), sdpMid: '0', sdpMLineIndex: 0 }).catch(() => {}) }

  /* the spare: agreed while linked, started by both only when the link drops */
  async arm() { if (this.spare) this.spare.pc.close(); const c = this.spare = this.conn(); try { await c.pc.setLocalDescription(await c.pc.createOffer()); await this.gathered(c) } catch { return } if (this.spare === c && this.state !== 'ended') this.send({ k: '~spare', n: c.n, sdp: c.pc.localDescription.sdp }) }
  async takeSpare(m) { if (this.spare && this.spare !== this.cur) this.spare.pc.close(); this.n = m.n - 1; const c = this.spare = this.conn(); // same number on both phones
    await c.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); c.answer = await c.pc.createAnswer(); const l = Code.addrs(m.sdp.split(/\r?\n/)); if (l.length) this.theirAddrs = l; if (this.spare === c) this.send({ k: '~spareOk', n: c.n, sdp: c.answer.sdp }) }
  async useSpare() { const c = this.spare; if (!c || c.used || !c.answer) return; c.used = true; this.knock = Date.now(); try { await (this.first ? c.pc.setRemoteDescription({ type: 'answer', sdp: c.answer.sdp }) : c.pc.setLocalDescription(c.answer)) } catch {} }

  got(m, c) {
    if (m.k === '~b') this.send({ k: '~a', s: m.s, t: m.t }, 'fast', c); else if (m.k === '~a') this.delay = Date.now() - m.t; else if (m.k === '~spare') this.takeSpare(m).catch(() => {}); else if (m.k === '~spareOk') { if (this.spare && this.spare.n === m.n) this.spare.answer = { sdp: m.sdp } } else if (m.k === '~need') { if (this.first) this.arm() } else this.tell('message', m);
  }
  /* what really happened on the way: knocks sent, answered and heard, so the screen can say where it hangs */
  async wire() {
    const o = { sent: 0, back: 0, heard: 0, secure: '' }, c = this.state === 'lost' && this.spare?.used ? this.spare : this.cur, seen = c.seen ??= {};
    try { (await c.pc.getStats()).forEach(v => { if (v.type === 'transport') o.secure = v.dtlsState || ''; if (v.type === 'candidate-pair') { const p = seen[v.id] ??= [0, 0, 0]; p[0] = Math.max(p[0], v.requestsSent || 0); p[1] = Math.max(p[1], v.responsesReceived || 0); p[2] = Math.max(p[2], v.requestsReceived || 0) } }) } catch {} for (const p of Object.values(seen)) { o.sent += p[0]; o.back += p[1]; o.heard += p[2] } return o;
  }
}
