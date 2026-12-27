// All the direct links of this phone. The first link with a phone is scanned; the others are introduced by a phone that both
// already know, so that every phone can reach every other one and the game can go on when the host's phone is gone.
import { Link } from './link.js';
export class Mesh {
  // on: {up(pid), down(pid), message(pid, m), near(link, state)}
  constructor(me, on) { this.me = me; this.on = on; this.links = new Map(); this.loose = new Set(); this.asked = new Map(); this.wanted = []; this.timer = setInterval(() => this.heal(), 2000) }
  linked(pid) { return this.links.get(pid)?.state === 'linked' }
  send(pid, m) { const l = this.links.get(pid); return l?.state === 'linked' ? l.send(m) : false }
  // a link that is not known by name yet
  make(role, sig) { const l = new Link(role, (e, m) => this.tell(l, e, m)); l.sig = sig; this.loose.add(l); return l }
  tell(l, e, m) {
    if (e === 'linked') { l.send({ k: '~id', pid: this.me }); this.on.near?.(l, e) }
    else if (e === 'back') { if (l.pid && this.links.get(l.pid) === l) this.on.up(l.pid) }
    else if (e === 'lost') { if (l.pid && this.links.get(l.pid) === l) this.on.down(l.pid) }
    else if (e === 'message') {
      if (m.k === '~id') { if (m.pid === this.me) return l.stop(); const old = this.links.get(m.pid); l.pid = m.pid; this.loose.delete(l); this.links.set(m.pid, l); if (old && old !== l) { const was = old.state === 'linked'; old.stop(); if (was) this.on.down(m.pid) } this.asked.delete(m.pid); this.on.up(m.pid); this.on.near?.(l, 'known') }
      else if (m.k === '~sig') this.signal(m, l); else if (l.pid && this.links.get(l.pid) === l) this.on.message(l.pid, m);
    }
  }
  drop(l) { if (!l) return; this.loose.delete(l); l.stop() }
  want(pids) { const had = this.wanted; this.wanted = pids.filter(p => p !== this.me); if (this.wanted.some(p => !had.includes(p))) setTimeout(() => this.heal(), 150); for (const [p, l] of this.links) if (!this.wanted.includes(p) && l.state !== 'linked') { l.stop(); this.links.delete(p) } }
  // looks for phones of this game that have no working link with this one, and asks the others to pass a code on
  heal() {
    const now = Date.now(); for (const l of this.loose) if (l.sig && now - l.made > 30000) this.drop(l);
    for (const p of this.wanted) { const l = this.links.get(p); if (l?.state === 'linked' || l && now - (l.lostAt || now) < 7000 || this.me > p || now - (this.asked.get(p) || 0) < 6000) continue; if (![...this.links.values()].some(x => x.state === 'linked')) return; this.asked.set(p, now); this.introduce(p).catch(() => {}) }
  }
  async introduce(p) { const l = this.make('first', p); l.made = Date.now(); const d = await l.offer(); this.pass({ k: '~sig', to: p, from: this.me, c: 'O', d }) }
  pass(m) { for (const [p, l] of this.links) if (l.state === 'linked' && p !== m.to) l.send(m); if (this.linked(m.to)) this.links.get(m.to).send(m) }
  async signal(m, via) {
    if (m.to !== this.me) { if (!m.hop && this.linked(m.to)) this.links.get(m.to).send({ ...m, hop: 1 }); return } if (!this.wanted.includes(m.from)) return;
    try {
      if (m.c === 'O') { if (this.had === m.d || this.linked(m.from)) return; this.had = m.d; for (const l of [...this.loose]) if (l.sig === m.from) this.drop(l); const l = this.make('second', m.from); l.made = Date.now(); const d = await l.reply(m.d); via.send({ k: '~sig', to: m.from, from: this.me, c: 'A', d }) }
      else for (const l of this.loose) if (l.sig === m.from && l.first) await l.accept(m.d).catch(() => {});
    } catch {}
  }
  stop() { clearInterval(this.timer); for (const l of [...this.links.values(), ...this.loose]) l.stop(); this.links.clear(); this.loose.clear(); this.wanted = [] }
}
