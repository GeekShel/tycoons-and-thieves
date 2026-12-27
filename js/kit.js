// Small helpers for building the screen. Text always goes in as text, never as markup.
export const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag); for (const k in a) { const v = a[k]; if (v === undefined || v === false || v === null) continue; if (k === 'on') e.addEventListener('click', v); else if (k === 'style') { if (typeof v === 'string') e.style.cssText = v; else for (const p in v) e.style.setProperty(p, v[p]) } else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v) } e.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false).map(x => x instanceof Node ? x : String(x))); return e };
export const $ = q => document.querySelector(q);
export const num = n => Number(n).toLocaleString('en-GB');
export const btn = (label, on, cls = '', a = {}) => h('button', { type: 'button', className: 'b ' + cls, on, ...a }, label);
export const store = { get(k) { try { return JSON.parse(localStorage.getItem('tt.' + k)) } catch { return null } }, set(k, v) { try { localStorage.setItem('tt.' + k, JSON.stringify(v)); return true } catch { return false } }, del(k) { try { localStorage.removeItem('tt.' + k) } catch { } } };
// a choice of a few, shown as one row
export const pick = (opts, val, on, label) => { const g = h('div', { className: 'pick', role: 'group', 'aria-label': label }); const draw = v => { g.replaceChildren(...opts.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(k === v), on() { draw(k); on(k) } }, t))) }; draw(val); return g };
export const flip = (text, val, on, note) => { const b = h('button', { type: 'button', className: 'flip', role: 'switch', 'aria-checked': String(!!val), on() { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); on(v) } }, h('span', {}, text, note && h('small', {}, note)), h('i', {})); return b };

// Sheets: one at a time on top of the table. A locked sheet can only be closed by its own buttons.
let open = null; const watchers = [];
export const onSheet = f => watchers.push(f);
export const sheetOpen = () => open;
export function sheet(title, body, { locked = false, kind = '', redraw = null, hold = false, back = null, tag = '' } = {}) {
  const had = open; shut(true); const last = had?.last || document.activeElement;
  const box = h('div', { className: 'sheet ' + kind, role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabIndex: -1 }, h('header', {}, h('h2', {}, title), back ? btn('Back', back, 'soft') : !locked && btn('Close', () => shut(), 'soft')), h('div', { className: 'body' }, body));
  const veil = h('div', { className: 'veil', on(e) { if (e.target === veil && !locked) shut() } }, box); document.body.append(veil); open = { veil, locked, redraw, hold, last, tag }; box.focus({ preventScroll: true }); watchers.forEach(f => f(open)); return box;
}
export function shut(quiet) { if (!open) return; open.veil.remove(); const o = open; open = null; if (!quiet) { try { o.last?.focus?.({ preventScroll: true }) } catch { } watchers.forEach(f => f(null)) } }
export const redraw = () => { if (!open?.redraw) return; const y = open.veil.querySelector('.sheet').scrollTop; open.redraw(); const b = open?.veil.querySelector('.sheet'); if (b) b.scrollTop = y };
addEventListener('keydown', e => { if (e.key === 'Escape' && open && !open.locked) shut() });
