// Plays the ShelGeek intro in a box that covers the screen, then takes the box away. Whatever goes wrong, the box goes.
//   await playIntro({ box, sound: { wide, tall }, until: () => gameReady, onStill, onFade })
// A tap, a click or any key skips it, and so does leaving the page. With "reduce motion" on, the finished logo just fades in, silently.
// Browsers keep a page silent until the first tap: when sound isn't allowed yet, the intro simply plays without it.
import { draw, prepare, times, upright, BG } from './draw.js';
const sleep = ms => new Promise(r => setTimeout(r, ms)), within = (p, ms) => Promise.race([p, sleep(ms)]);
const HOLD = 2.7, FADE = 800; // seconds that the finished logo stands, counted from the first picture that is really still; then the fade into the game, in ms
// the fade is timed by the pictures shown, not by a clock: when the phone is busy, a clock would run out unseen and the game would just jump in
const fade = async (box, ms) => { let a = null; try { a = box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' }) } catch { } if (a?.finished) await within(a.finished.catch(() => { }), ms + 2500); else { box.style.transition = `opacity ${ms}ms`; box.style.opacity = 0; await sleep(ms) } };
export async function playIntro({ box, sound = null, volume = .7, audio = null, until = null, onStill = null, onFade = null, calm = matchMedia('(prefers-reduced-motion: reduce)').matches }) {
  let over = false, ac = null, gain = null, node = null, skip; const skipped = new Promise(r => skip = () => r('skip'));
  const stop = e => { e.preventDefault(); e.stopPropagation(); skip() }, key = e => { if (!e.metaKey && !e.ctrlKey && !e.altKey) stop(e) }, away = () => { if (document.hidden) skip() };
  for (const k of ['pointerup', 'click']) box.addEventListener(k, stop); addEventListener('keydown', key, true); document.addEventListener('visibilitychange', away);
  let how = 'fault';
  try {
    box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'ShelGeek'); const cv = document.createElement('canvas'); box.replaceChildren(cv); const c = cv.getContext('2d', { alpha: false }); let W = 0, H = 0, dpr = 1;
    // the size of what is really seen: when something behind is wider than the screen, Android makes this box wider and taller than the screen too
    const fit = () => { const v = window.visualViewport, w = Math.min(box.clientWidth || innerWidth, v ? Math.round(v.width * v.scale) : 1e5), h = Math.min(box.clientHeight || innerHeight, v ? Math.round(v.height * v.scale) : 1e5); if (w === W && h === H) return false; W = w; H = h; dpr = Math.min(devicePixelRatio || 1, 2.5, Math.sqrt(3.2e6 / (w * h))); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; return true };
    fit(); c.fillStyle = BG; c.fillRect(0, 0, cv.width, cv.height); await new Promise(r => requestAnimationFrame(r)); prepare();
    // sound, only if the browser lets it start right now
    let buf = null; if (sound && !calm) try { ac = audio || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') await within(ac.resume(), 120); if (ac.state === 'running') buf = await within(fetch(upright(W, H) ? sound.tall : sound.wide).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ac.decodeAudioData(b)), 900) } catch { }
    let t0 = performance.now(); if (buf) { gain = ac.createGain(); gain.gain.value = volume; gain.connect(ac.destination); node = ac.createBufferSource(); node.buffer = buf; node.connect(gain); node.start(ac.currentTime + .03); t0 += 30 + 1000 * Math.min(.25, ac.outputLatency || ac.baseLatency || 0) }
    const run = new Promise((done, fail) => { let still = false; const f = n => { if (over) return; try { const turned = fit(), t = (n - t0) / 1000, V = times(W, H); if (!still || turned) draw(c, W, H, calm ? 99 : t, dpr); if (!still && (calm || t >= Math.max(V.settle, V.dur))) { still = true; requestAnimationFrame(() => { onStill?.(); done() }) } } catch (e) { return fail(e) } requestAnimationFrame(f) }; requestAnimationFrame(f) });
    if (calm) cv.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
    how = await Promise.race([skipped, run.then(() => sleep(calm ? 1500 : HOLD * 1000)).then(() => until?.()).then(() => 'end')]);
  } catch (e) { console.warn('Intro: ' + e?.message) }
  try { onStill?.() } catch { }
  removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', away);
  if (gain) try { gain.gain.setTargetAtTime(0, ac.currentTime, how === 'skip' ? .05 : .12); node.stop(ac.currentTime + .8) } catch { }
  if (how !== 'fault') { const ms = how === 'skip' ? 300 : FADE; try { onFade?.(ms) } catch { } await fade(box, ms) } over = true; box.remove(); if (ac && !audio) setTimeout(() => ac.close?.().catch?.(() => { }), 900); return how;
}
