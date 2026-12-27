// May this browser reach other phones on the network? From Android 17 a browser needs the "Nearby devices" permission for that.
// It knocks on three unused addresses of this network and times how fast they fail. About three seconds = the browser reached the network and nobody was
// there, as it should be. At once, or no answer at all = something keeps it off the network, most likely Android. A hint, not proof.
let last = null, when = 0;
export const android = () => +(navigator.userAgent.match(/Android (\d+)/) || [])[1] || (navigator.userAgentData?.platform === 'Android' ? ver : 0); let ver = 0;
navigator.userAgentData?.getHighEntropyValues?.(['platformVersion']).then(x => ver = parseInt(x.platformVersion) || 0).catch(() => { });
export async function nearby() { // 'free', 'blocked' or 'none' (no network yet)
  if (last === 'free' && Date.now() - when < 60000) return last; const got = []; let pc, ip = null;
  try {
    pc = new RTCPeerConnection({ iceServers: [] }); pc.createDataChannel('x'); pc.onicecandidate = e => { const p = e.candidate?.candidate.split(' '); if (p?.[7] === 'host' && /^\d+\.\d+\.\d+\.\d+$/.test(p[4]) && !p[4].startsWith('127.')) ip = !ip || p[4].startsWith('192.168.') ? p[4] : ip }; await pc.setLocalDescription(await pc.createOffer()); for (let i = 0; i < 12 && !(ip && i > 2); i++) await new Promise(r => setTimeout(r, 150)); pc.close(); if (!ip) return 'none';
    const own = +ip.split('.')[3], list = [251, 252, 253, 250].filter(n => n !== own).slice(0, 3).map(n => ip.replace(/\d+$/, n)), t0 = Date.now();
    pc = new RTCPeerConnection({ iceServers: list.map(h => ({ urls: `turn:${h}:3478?transport=tcp`, username: 'x', credential: 'x' })) }); pc.createDataChannel('x'); pc.onicecandidateerror = () => got.push(Date.now() - t0); await pc.setLocalDescription(await pc.createOffer()); for (let i = 0; i < 40 && !got.some(g => g > 1000); i++) await new Promise(r => setTimeout(r, 200));
  } catch { got.push(-1) } try { pc?.close() } catch { } last = got.some(g => g > 1000) ? 'free' : 'blocked'; when = Date.now(); return last;
}
