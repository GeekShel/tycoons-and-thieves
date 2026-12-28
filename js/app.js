// The installed game: keeps every file on the phone so that it opens with no internet, installs from the title, and takes new versions quietly.
export const VERSION = '0.4.1';
// only on its own website: a test page inside another app can't be installed, and can't link phones
export const onSite = /\.github\.io$/.test(location.hostname) || location.search.includes('app=1');
const mode = m => !!globalThis.matchMedia?.(`(display-mode: ${m})`).matches;
export const installed = mode('fullscreen') && !document.fullscreenElement || mode('standalone') || navigator.standalone === true;
// An installed game on Android can be kept out of the strip at the top of the screen, where the time and the camera are. The phone gives the whole
// screen only to full screen that a touch asked for, so the first tap asks. Until then the strip has the page's theme colour (js/intro/open.js), which needs
// "display": "standalone" in the manifest: with "fullscreen" the phone paints it grey. Nothing happens where there is no strip, in a browser tab, or on a computer.
let tries = 0; const plain = mode('standalone') && /Android/.test(navigator.userAgent), strip = () => plain || Math.max(screen.height - innerHeight, screen.width - innerWidth) > 4;
export function whole() {
  const d = document.documentElement; if (!installed || document.fullscreenElement || !d.requestFullscreen || tries > 2 || !globalThis.matchMedia?.('(pointer: coarse)').matches || !strip() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  try { d.requestFullscreen({ navigationUI: 'hide' })?.then(() => tries = 0, () => tries++) } catch { tries++ }
}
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
