// May this browser reach other phones on the network? From Android 17 a browser needs the "Nearby devices" permission for that.
// It knocks on three unused addresses of this network and times how fast they fail. About three seconds = the browser reached the network and nobody was
// there, as it should be. At once, or no answer at all = something keeps it off the network, most likely Android. A hint, not proof.
import { cameraState } from './qr.js';
const ua = navigator.userAgent, wait = ms => new Promise(r => setTimeout(r, ms)); let ver = 0, sure = false, all = false, busy = null, door = null;
// Chrome writes "Android 10" in its name on every phone; the real number has to be asked for
const known = Promise.resolve(navigator.userAgentData?.getHighEntropyValues?.(['platformVersion'])).then(x => { if (navigator.userAgentData?.platform === 'Android') ver = parseInt(x?.platformVersion) || 0 }).catch(() => { });
const isAndroid = /Android/.test(ua) || navigator.userAgentData?.platform === 'Android';
export const android = () => ver || +(ua.match(/Android (\d+)/) || [])[1] || 0;
// iPhones and iPads (an iPad calls itself a Mac). Safari needs no permission there to reach other devices (Apple, TN3179); other browsers may. A game on the home screen has no "Safari" in its name
export const apple = /iPhone|iPad|iPod/.test(ua) || /^Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1;
export const safari = apple && (navigator.standalone === true || /Version\/[\d.]+.*Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|Ddg\//.test(ua));
// can this phone be one that has to ask? Not before Android 17; when the number isn't known, yes
export const mayAsk = async () => { if (!isAndroid) return false; await known; return ver ? ver >= 17 : android() >= 17 || /Android 10; K/.test(ua) };

// 'free', 'blocked' or 'none' (no network yet). Once free with all addresses known (the camera is allowed), it stays free: taking the permission away closes the browser
export const nearby = () => sure ? Promise.resolve('free') : busy ??= look().finally(() => busy = null);
// before the camera is allowed a page may not know all of the phone's addresses, so then it looks once more
export async function surely() { const r = await nearby(); return r !== 'free' && !all && await cameraState() === 'granted' ? nearby() : r }
async function look() {
  if (apple) return 'none'; all = await cameraState() === 'granted'; const got = []; let pc, ip = null;
  try {
    pc = new RTCPeerConnection({ iceServers: [] }); pc.createDataChannel('x'); pc.onicecandidate = e => { const p = e.candidate?.candidate.split(' '); if (p?.[7] === 'host' && /^\d+\.\d+\.\d+\.\d+$/.test(p[4]) && !p[4].startsWith('127.')) ip = !ip || p[4].startsWith('192.168.') ? p[4] : ip }; await pc.setLocalDescription(await pc.createOffer()); for (let i = 0; i < 12 && !(ip && i > 2); i++) await wait(150); pc.close(); if (!ip) return 'none';
    const own = +ip.split('.')[3], list = [251, 252, 253, 250].filter(n => n !== own).slice(0, 3).map(n => ip.replace(/\d+$/, n)), t0 = Date.now(); door = list[0];
    pc = new RTCPeerConnection({ iceServers: list.map(h => ({ urls: `turn:${h}:3478?transport=tcp`, username: 'x', credential: 'x' })) }); pc.createDataChannel('x'); pc.onicecandidateerror = () => got.push(Date.now() - t0); await pc.setLocalDescription(await pc.createOffer());
    for (let t; (t = Date.now() - t0) < (got.length ? 4500 : 8000) && !got.some(g => g > 1000);) await wait(200); // on a real phone: refused after about 0.1 s, free after about 2.4 s
  } catch { got.push(-1) } try { pc?.close() } catch { } const free = got.some(g => g > 1000); sure = all && free; return free ? 'free' : 'blocked';
}

// Makes the browser bring up its own question. Linking never does that, but a page that fetches from an address on its own network does: Chrome asks for this website,
// then for the phone's Nearby devices permission. The address is one that nobody uses, so nothing is sent to anyone. It must come from the page: from sw.js there is no question.
export function ask() { if (door) fetch(`http://${door}:3478/`, { mode: 'no-cors', cache: 'no-store', credentials: 'omit', targetAddressSpace: 'local' }).catch(() => { }) }
// what the browser has noted for this website: 'granted', 'denied', 'prompt', or '' when it doesn't say
export async function answer() { for (const name of ['local-network', 'local-network-access']) try { return (await navigator.permissions.query({ name })).state } catch { } return '' }
