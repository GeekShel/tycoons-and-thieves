// Can this phone reach other phones? Three things can be in the way, and each needs another answer:
// 'none' = no network at all; 'mobile' = mobile data only, no Wi-Fi and no hotspot; 'blocked' = on a network, but Android keeps the browser off it.
// 'open' = everything else, also when it can't tell. A player is only stopped when it is clear: real proof is the link itself.
// From Android 17 a browser needs the "Nearby devices" permission. Seen on real phones: without it, tries on three unused addresses are all refused after 0.12 s; with it
// they fail after 2.4 s, because nobody is there. Silence says nothing: mobile data and some Wi-Fi never answer (1.0.1 took that for blocked).
import { cameraState } from './qr.js';
const ua = navigator.userAgent, wait = ms => new Promise(r => setTimeout(r, ms)); let ver = 0, sure = false, all = false, busy = null, door = null;
// Chrome writes "Android 10" in its name on every phone; the real number has to be asked for
const known = Promise.resolve(navigator.userAgentData?.getHighEntropyValues?.(['platformVersion'])).then(x => { if (navigator.userAgentData?.platform === 'Android') ver = parseInt(x?.platformVersion) || 0 }).catch(() => { });
const isAndroid = /Android/.test(ua) || navigator.userAgentData?.platform === 'Android';
const android = () => ver || +(ua.match(/Android (\d+)/) || [])[1] || 0;
// iPhones and iPads (an iPad calls itself a Mac). Safari needs no permission there to reach other devices (Apple, TN3179); other browsers may. A game on the home screen has no "Safari" in its name
export const apple = /iPhone|iPad|iPod/.test(ua) || /^Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1;
export const safari = apple && (navigator.standalone === true || /Version\/[\d.]+.*Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|Ddg\//.test(ua));
// can this phone be one that has to ask? Not before Android 17; when the number isn't known, yes
export const mayAsk = async () => { if (!isAndroid) return false; await known; return ver ? ver >= 17 : android() >= 17 || /Android 10; K/.test(ua) };

// one look at a time. Before the camera is allowed a page may not know all of the phone's addresses (a hotspot's is missing), so then it looks once more
export const nearby = () => busy ??= look().finally(() => busy = null);
export async function surely() { const r = await nearby(); return !all && await cameraState() === 'granted' ? nearby() : r }
const ours = ip => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip), cell = cost => cost >= 240 && cost < 999; // WebRTC's cost of a network: Wi-Fi 10, unknown 50, mobile 248 to 980, 999 = not told
async function look() {
  if (!isAndroid) return 'open'; all = await cameraState() === 'granted'; const A = new Map(), got = []; let pc;
  try {
    pc = new RTCPeerConnection({ iceServers: [] }); pc.createDataChannel('x'); pc.onicecandidate = e => { const c = e.candidate?.candidate || '', p = c.split(' '); if (p[7] === 'host' && /^\d+\.\d+\.\d+\.\d+$/.test(p[4]) && !p[4].startsWith('127.')) A.set(p[4], +(c.match(/network-cost (\d+)/) || [])[1] || 0) };
    await pc.setLocalDescription(await pc.createOffer()); for (let i = 0; i < 18 && !(pc.iceGatheringState === 'complete' && (A.size || i > 5)); i++) await wait(100); await wait(50); pc.close(); const addrs = [...A]; if (!A.size) return 'none';
    if (all && addrs.every(([, c]) => cell(c))) return 'mobile'; const home = addrs.filter(([ip, c]) => ours(ip) && !cell(c)).map(a => a[0]).sort((a, b) => b.startsWith('192.168.') - a.startsWith('192.168.')); if (!home.length || sure) return 'open';
    // the phone itself says it is on mobile data, and there is one address of an unknown kind: a hotspot's, or the mobile network's
    const mobile = navigator.connection?.type === 'cellular'; if (mobile && !all) return 'open'; const doubt = mobile && A.size === 1;
    const ip = home[0], own = +ip.split('.')[3], list = [251, 252, 253, 250].filter(n => n !== own).slice(0, 3).map(n => ip.replace(/\d+$/, n)), t0 = Date.now(), urls = new Set(); door = list[0];
    pc = new RTCPeerConnection({ iceServers: list.map(h => ({ urls: `turn:${h}:3478?transport=tcp`, username: 'x', credential: 'x' })) }); pc.createDataChannel('x'); pc.onicecandidateerror = e => { const t = Date.now() - t0; got.push(t); if (t < 1500) urls.add(e.url || got.length) }; await pc.setLocalDescription(await pc.createOffer());
    const refused = () => urls.size >= list.length, slow = () => got.some(t => t >= 1500); // refused on one network, but maybe not on the other: so wait for a slow one
    for (let t; (t = Date.now() - t0) < (refused() || doubt ? 4000 : 1500) && !slow();) await wait(100);
    if (slow()) { sure = all; return 'open' } if (doubt) return 'mobile'; if (refused()) return 'blocked'; sure = all; return 'open';
  } catch { return 'open' } finally { try { pc?.close() } catch { } }
}

// Makes the browser bring up its own question. Linking never does that, but a page that fetches from an address on its own network does: Chrome asks for this website,
// then for the phone's Nearby devices permission. The address is one that nobody uses, so nothing is sent to anyone. It must come from the page: from sw.js there is no question.
export function ask() { if (door) fetch(`http://${door}:3478/`, { mode: 'no-cors', cache: 'no-store', credentials: 'omit', targetAddressSpace: 'local' }).catch(() => { }) }
// what the browser has noted for this website: 'granted', 'denied', 'prompt', or '' when it doesn't say
export async function answer() { for (const name of ['local-network', 'local-network-access']) try { return (await navigator.permissions.query({ name })).state } catch { } return '' }
