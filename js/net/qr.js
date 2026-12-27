// Codes on the screen, and reading them with the camera or from a photo. The reader is loaded only when it is needed.
import { h, btn } from '../kit.js';
let make = null, read = null, det;
const maker = async () => make ??= (await import('../../lib/qrcode.js')).default, reader = async () => { if (!read) { await import('../../lib/jsqr.js'); read = self.jsQR } return read };
export async function code(text) {
  const q = (await maker())(0, 'M'); q.addData(text, 'Alphanumeric'); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 3} ${y + 3}h1v1h-1z`;
  const b = h('div', { className: 'qr', role: 'img', 'aria-label': 'Code to scan' }); b.dataset.code = text; b.innerHTML = `<svg viewBox="0 0 ${n + 6} ${n + 6}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 6}v${n + 6}H0z"/><path d="${d}"/></svg>`; return b;
}
export async function cameraState() { try { return (await navigator.permissions.query({ name: 'camera' })).state } catch { return 'prompt' } }
const open = () => navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } } });
// asks for the camera once. With it allowed, the browser also gives a page all of the phone's own network addresses
export async function askCamera() { try { (await open()).getTracks().forEach(t => t.stop()); return true } catch { return false } }
const pixels = (jsQR, src, w, hh, max) => { const k = Math.min(1, max / Math.max(w, hh)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(hh * k); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, c.width, c.height); return jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' })?.data };
// a camera window. on(text) may throw to say why a code won't do
export function scanner(on) {
  const video = h('video', { muted: true }), cam = h('div', { className: 'cam' }, video), note = h('p', { className: 'warn', role: 'status' }), file = h('input', { type: 'file', accept: 'image/*', className: 'hidefile' }); file.setAttribute('capture', 'environment'); video.setAttribute('playsinline', ''); let live = true, stream = null, last = '', busy = false;
  const photo = btn('Take a photo of the code instead', () => file.click(), 'soft wide'), say = t => note.textContent = t;
  const seen = async t => { if (!live || busy || !t || t === last) return; busy = true; last = t; try { say(''); await on(t) } catch (e) { say({ 'wrong code': 'That is the other kind of code. Check which phone should show it.', 'old code': 'That code is from an earlier try. Start again on both phones.', 'not a link code': 'That isn’t a code from this game.' }[e.message] || 'That code didn’t work. Start again on both phones.'); setTimeout(() => last = '', 2500) } busy = false };
  file.addEventListener('change', async () => { const f = file.files[0]; file.value = ''; if (!f) return; say('Reading the photo'); let t = null; try { const jsQR = await reader(), b = await createImageBitmap(f); for (const m of [900, 600, 1400]) t = t || pixels(jsQR, b, b.width, b.height, m) } catch {} last = ''; t ? seen(t) : say('No code found in that photo. Fill the picture with the code and try again.') });
  (async () => {
    try {
      const s = await open(); if (!live) return s.getTracks().forEach(t => t.stop()); stream = s; video.srcObject = s; await video.play(); try { det ??= 'BarcodeDetector' in window ? new BarcodeDetector({ formats: ['qr_code'] }) : null } catch { det = null } const jsQR = await reader(); let turn = 0;
      while (live) { let t = null; if (video.videoWidth) { if (det && turn++ % 2 === 0) try { t = (await det.detect(video))[0]?.rawValue } catch { det = null } else t = pixels(jsQR, video, video.videoWidth, video.videoHeight, 720) } if (t) await seen(t); await new Promise(r => setTimeout(r, 90)) }
    } catch (e) { if (!live) return; cam.hidden = true; say(e.name === 'NotAllowedError' ? 'The camera isn’t allowed. Allow it for this page in the browser’s settings, or use the photo button.' : 'No live camera here. Use the photo button.') }
  })();
  return { box: [cam, note, file, photo], stop() { live = false; stream?.getTracks().forEach(t => t.stop()); stream = null }, seen };
}
