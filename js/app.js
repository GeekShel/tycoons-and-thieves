// The installed game: keeps every file on the phone so that it opens with no internet, installs from the title, and takes new versions quietly.
export const VERSION = '2.0.1';
// only on its own website: a copy somewhere else can't be installed, and can't link phones
export const onSite = /\.github\.io$/.test(location.hostname) || location.search.includes('app=1');
const mode = m => !!globalThis.matchMedia?.(`(display-mode: ${m})`).matches;
export const installed = mode('fullscreen') && !document.fullscreenElement || mode('standalone') || navigator.standalone === true;
// The phone's own strip at the top (time, battery) stays, in the page's theme colour, so it is given the colour that the screen under it has at its top edge.
// The game never asks for full screen: Chrome then shows its own message over the game each time, and a page can't hide that. The intro colours the strip itself (js/intro/open.js).
const TOPS = { '': { title: [12, 23, 20], page: [8, 32, 25], table: [18, 6, 5], veil: [3, 16, 12] }, sarawak: { title: [22, 14, 11], page: [28, 15, 11], table: [18, 8, 5], veil: [14, 7, 5] } }, bar = document.querySelector('meta[name=theme-color]'), on = c => document.body.classList.contains(c); // the title over the 3D board; the plain dark green; the dark wood (see .d3 #view in game.css); a sheet's shade, .veil: 80%
export function strip() {
  if (!bar || document.documentElement.classList.contains('opening')) return; const TOP = TOPS[document.documentElement.dataset.theme || ''] || TOPS['']; let c = TOP.page;
  if (on('playing')) { if (on('d3') && document.getElementById('wait').hidden) c = TOP.table } else if (on('front3') && on('lit')) c = TOP.title;
  if (document.querySelector('.veil')) c = c.map((v, i) => v * .2 + TOP.veil[i] * .8); const x = '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); if (bar.content !== x) bar.content = x;
}
export function watchStrip() { const o = new MutationObserver(strip); o.observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'] }); o.observe(document.getElementById('wait'), { attributes: true, attributeFilter: ['hidden'] }); strip() }
export const app = { saved: 'no', ask: null, change: null, async install() { const a = app.ask; app.ask = null; app.change?.(); try { await a?.prompt() } catch {} } }; // saved: no, saving, yes
const set = v => { if (app.saved !== v) { app.saved = v; app.change?.() } };
// idle: may a new version go in now? after: the intro has gone
export function setup(idle, after) {
  // the browser's own install bar stays away: the button on the title does it
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); app.ask = e; app.change?.() }); addEventListener('appinstalled', () => { app.ask = null; app.change?.() });
  if (!onSite || !navigator.serviceWorker) return; const sw = navigator.serviceWorker; let swap = false; sw.addEventListener('controllerchange', () => { if (swap) location.reload() });
  sw.addEventListener('message', e => { if (e.data?.tat === 'saved') set(e.data.ok ? 'yes' : 'no') });
  // a new version that is ready goes in right away while the title is up, and never in the middle of a game
  const ready = async r => { await after; if (r.waiting && sw.controller && idle()) { swap = true; r.waiting.postMessage('go') } };
  // the first time, the game itself loads before the rest is fetched for later
  setTimeout(() => { set('saving'); sw.register('sw.js', { updateViaCache: 'none' }).then(r => { ready(r); r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') ready(r); if (w.state === 'redundant' && !r.active) set('no') }) }); sw.ready.then(q => q.active?.postMessage('mend')) }).catch(() => set('no')) }, sw.controller ? 0 : 4000);
}
