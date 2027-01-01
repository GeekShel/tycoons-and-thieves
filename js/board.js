// The flat board. It only draws what it is told; the 3D board of step 3 can take its place with the same calls.
import { h, $ } from './kit.js'; import { pic } from './pics.js'; import { lang } from './lang.js';
export const COL = { jet: '#c3202e', yacht: '#1d4fb4', van: '#c9760a', skyscraper: '#0d8a78', safe: '#1c7a3b', mask: '#8146cf', raff: '#c3202e', bird: '#1d4fb4', orang: '#c9760a', boat: '#0d8a78', croc: '#1c7a3b', sape: '#8146cf' };
// n: spaces from corner to corner (9 or 10). Column and row of a space; clockwise from the bottom left
const at = (i, n) => { const k = i % n; return [[1, n + 1 - k], [1 + k, 1], [n + 1, 1 + k], [n + 1 - k, n + 1]][i / n | 0] };
const wait = ms => new Promise(r => setTimeout(r, ms));
export class Board {
  constructor(T, root, onTap) {
    const W = lang(T), own = T.look.placeIcons; this.T = T; this.root = root; this.cells = []; this.tok = [];
    const n = this.n = T.spaces.length / 4; this.bd = h('div', { className: 'bd' + (n > 9 ? ' n9' : ''), style: { '--n': n - 1 } }); T.spaces.forEach((x, i) => {
      const [c, r] = at(i, n), side = i / n | 0, corner = i % n === 0, ct = T.cities[x.city];
      const cell = h('button', { type: 'button', className: `c s${side} ${corner ? 'corner' : x.type}`, style: { 'grid-column': c, 'grid-row': r, ...(ct && { '--city': ct.hex }) }, 'aria-label': x.name + (x.price ? ', ' + W.n(x.price) : ''), on: () => onTap(i) });
      const im = (n, col = '#2a2018') => h('img', { src: pic(n, col), alt: '' });
      if (corner) cell.append(im({ start: 'Start', jail: 'cuffs', safe: own ? 'ruai' : 'safehouse', busted: 'siren' }[x.type], x.type === 'busted' ? '#b91c33' : x.type === 'safe' ? '#0f6d55' : '#2a2018'), h('b', {}, { start: 'Start', jail: W.jail, safe: W.safe, busted: 'Busted!' }[x.type]));
      else if (x.type === 'card') cell.append(im('crown', '#ffd27a'), h('u', {}, T.deck));
      else { cell.append(h('div', { className: 'in' }, im(ct && !own ? ct.name : x.name), h('u', {}, x.name), h('b', {}, W.m(x.price)))); if (ct) cell.append(h('div', { className: 'band' })) }
      this.cells.push(cell); this.bd.append(cell);
    });
    this.mid = h('div', { className: 'mid' }); this.bd.append(this.mid); root.replaceChildren(this.bd);
  }
  setPlayers(P) { this.P = P; this.mk?.forEach(m => m.remove()); this.mk = []; this.tok.forEach(t => t.remove()); this.tok = P.map(p => { const t = h('div', { className: 'tok', style: { '--k': COL[p.piece] } }, h('img', { src: pic(p.piece, '#fff'), alt: p.name })); this.bd.append(t); return t }) }
  center(i) { const n = this.n, [c, r] = at(i, n), u = 100 / (n - 1 + 2 * 1.36), f = k => k === 1 ? u * 1.36 / 2 : k === n + 1 ? 100 - u * 1.36 / 2 : u * 1.36 + (k - 1.5) * u; return [f(c), f(r)] }
  place(V) { // pieces, sharing a space neatly
    const by = {}; this.P.forEach((p, i) => { const t = this.tok[i]; t.hidden = !V.alive[i]; if (V.alive[i]) (by[V.pos[i]] ||= []).push(i); t.classList.toggle('now', V.turn === i); t.classList.toggle('jailed', !!V.jail[i]) });
    for (const k in by) { const [x, y] = this.center(+k), L = by[k], n = L.length; L.forEach((i, j) => { const cols = n > 4 ? 3 : n > 1 ? 2 : 1, rows = Math.ceil(n / cols), dx = (j % cols - (cols - 1) / 2) * (cols === 3 ? 3.5 : 4.4), dy = ((j / cols | 0) - (rows - 1) / 2) * 4.6; this.tok[i].style.left = x + dx + '%'; this.tok[i].style.top = y + dy + '%'; this.tok[i].style.setProperty('--z', n > 2 ? .8 : 1) }) }
  }
  // the owner's badge stands on the green beside the land; those near a corner move over, so two sides don't meet there
  beside(i) { const n = this.n, s = i / n | 0, k = i % n, u = 100 / (n + 1.72), [x, y] = this.center(i), a = u * 1.36 + 3.7, [f, g] = n > 9 ? [.5, .23] : [.42, .13], m = u * (k === 1 ? f : k === 2 ? g : k === n - 1 ? -f : k === n - 2 ? -g : 0); return [[a, y - m], [x + m, a], [100 - a, y + m], [x - m, 100 - a]][s] }
  badge(i, o) { this.mk[i]?.remove(); this.mk[i] = null; if (!o) return; const [x, y] = this.beside(i); this.bd.append(this.mk[i] = h('div', { className: 'mk', style: { '--k': COL[o.piece], left: x + '%', top: y + '%' } }, h('img', { src: pic(o.piece, COL[o.piece]), alt: '' }))); this.mk[i].o = o.id }
  land(i, l) { // owner, houses, mortgage
    const c = this.cells[i]; if (!l) return; const o = l.o >= 0 ? this.P[l.o] : null; c.classList.toggle('owned', !!o); c.classList.toggle('mort', !!l.m); if ((this.mk[i]?.o ?? -1) !== l.o) this.badge(i, o); if (o) c.style.setProperty('--own', COL[o.piece]); else c.style.removeProperty('--own');
    const b = c.querySelector('.band'); if (b) b.replaceChildren(...(l.h === 5 ? [h('i', { className: 'hotel' })] : Array.from({ length: l.h }, () => h('i', {}))));
  }
  // a trade: the land that changes hands in the colour of its owner of now, the rest of the board dimmed. S: [[spaces, player], ...]
  deal(S) { const o = {}; for (const [L, p] of S) for (const i of L) o[i] = COL[this.P[p].piece]; this.bd.classList.toggle('dealing', !!Object.keys(o).length); this.cells.forEach((c, i) => { c.classList.toggle('deal', !!o[i]); this.mk[i]?.classList.toggle('deal', !!o[i]); if (o[i]) c.style.setProperty('--dk', o[i]) }) }
  mark(i) { this.cells.forEach((c, k) => c.classList.toggle('hot', k === i)) }
  // the spaces a move shows: all of them up to 10, else the first five, Start, and the last five
  static stops(path) { return path.length <= 10 ? path : path.filter((p, i) => i < 5 || i >= path.length - 5 || p === 0) }
  async move(V, who, path, step, skip) { const st = Board.stops(path); this.tok[who].classList.add('go'); for (const p of st) { V.pos[who] = p; if (skip()) continue; this.place(V); this.follow(p); await wait(step) } V.pos[who] = path.at(-1); this.place(V); this.tok[who].classList.remove('go') }
  follow(i) { if (!this.big) return; const r = this.root, [x, y] = this.center(i), w = this.bd.offsetWidth; r.scrollTo({ left: x / 100 * w - r.clientWidth / 2, top: y / 100 * w - r.clientHeight / 2, behavior: 'smooth' }) }
  zoom(on, i) { this.big = on; this.root.classList.toggle('big', on); if (on) requestAnimationFrame(() => this.follow(i)) }
}
