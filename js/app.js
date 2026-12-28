// The installed game: keeps every file on the phone so that it opens with no internet, installs from the title, and takes new versions quietly.
export const VERSION = '0.3.2';
// only on its own website: a test page inside another app can't be installed, and can't link phones
export const onSite = /\.github\.io$/.test(location.hostname) || location.search.includes('app=1');
const mode = m => !!globalThis.matchMedia?.(`(display-mode: ${m})`).matches;
export const installed = mode('fullscreen') && !document.fullscreenElement || mode('standalone') || navigator.standalone === true;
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
