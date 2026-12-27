/* Turns a link description into a short text for a QR code, and back.
   Only what the other phone needs goes in: two passwords, a fingerprint and the network addresses. */
export const Code = (() => {
  const A = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:"; // the letters a QR code packs best (base45)
  const pack45 = b => { let s = ""; for (let i = 0; i < b.length; i += 2) { let n = i + 1 < b.length ? b[i] * 256 + b[i + 1] : b[i]; for (let k = i + 1 < b.length ? 3 : 2; k--; n = Math.floor(n / 45)) s += A[n % 45]; } return s; };
  const open45 = s => { const o = []; for (let i = 0; i < s.length; i += 3) { const p = [...s.slice(i, i + 3)].map(c => A.indexOf(c)); if (p.includes(-1) || p.length < 2) throw Error("not a link code"); const n = p.reduce((t, v, k) => t + v * 45 ** k, 0); if (p.length === 3) { if (n > 65535) throw Error("damaged code"); o.push(n >> 8, n & 255); } else { if (n > 255) throw Error("damaged code"); o.push(n); } } return o; };
  const sum = b => b.reduce((h, v) => (h * 31 + v) % 65521, 7);
  const txt = s => [s.length, ...[...s].map(c => c.charCodeAt(0))];

  function v6(a) { const [l, r] = a.split("::"), f = x => x ? x.split(":") : [], L = f(l), R = r === undefined ? [] : f(r); const all = r === undefined ? L : [...L, ...Array(8 - L.length - R.length).fill("0"), ...R]; return all.flatMap(h => { const n = parseInt(h, 16); return [n >> 8, n & 255]; }); }
  /* reads the addresses a browser offers: direct (UDP) ones only, no loopback */
  function addrs(lines) {
    const seen = new Set(), out = [];
    for (const l of lines) {
      const p = l.replace(/^a=/, "").split(" "); if (p.length < 8 || p[2].toLowerCase() !== "udp" || p[7] !== "host") continue;
      const ip = p[4], port = +p[5]; if (/^127\.|^::1$|^fe80/i.test(ip) || seen.has(ip + port)) continue; seen.add(ip + port);
      out.push({ ip, port, kind: ip.endsWith(".local") ? 2 : ip.includes(":") ? 6 : 4 });
    }
    // home and hotspot addresses first, the long mobile ones last; six are plenty
    const rank = a => a.kind === 4 ? (/^192\.168\./.test(a.ip) ? 0 : /^(10|172)\./.test(a.ip) ? 1 : 2) : a.kind === 2 ? 3 : 4;
    return out.sort((a, b) => rank(a) - rank(b)).slice(0, 6);
  }
  const line = (a, again = 0) => `candidate:${a.kind}${a.port}${again || ""} 1 udp ${(a.kind === 6 ? 2122000000 : 2122200000) - again} ${a.ip} ${a.port} typ host generation 0`;

  /* kind: O offer (first phone), A answer (second phone), N new addresses only (rejoin) */
  function write(kind, id, sdp, list) {
    const b = [id >> 8, id & 255];
    if (kind !== "N") { const g = n => (sdp.match(new RegExp("a=" + n + ":(.*)")) || [])[1].trim(); b.push(...txt(g("ice-ufrag")), ...txt(g("ice-pwd")), ...g("fingerprint").split(" ")[1].split(":").map(h => parseInt(h, 16))); }
    b.push(list.length);
    for (const a of list) b.push(a.kind, ...(a.kind === 4 ? a.ip.split(".").map(Number) : a.kind === 6 ? v6(a.ip) : a.ip.slice(0, 36).replace(/-/g, "").match(/../g).map(h => parseInt(h, 16))), a.port >> 8, a.port & 255);
    const c = sum(b); b.push(c >> 8, c & 255);
    return "TAT1" + kind + pack45(b);
  }
  function read(s) {
    s = String(s).trim(); if (!/^TAT1[OAN]/.test(s)) throw Error("not a link code");
    const kind = s[4], b = open45(s.slice(5)), c = b.splice(-2); if (sum(b) !== c[0] * 256 + c[1]) throw Error("damaged code");
    let i = 0; const take = n => b.slice(i, i += n), str = () => String.fromCharCode(...take(take(1)[0]));
    const id = take(1)[0] * 256 + take(1)[0], r = { kind, id, addrs: [] };
    if (kind !== "N") { r.ufrag = str(); r.pwd = str(); r.fp = take(32).map(v => v.toString(16).padStart(2, "0").toUpperCase()).join(":"); }
    for (let n = take(1)[0]; n--;) {
      const k = take(1)[0], v = take(k === 4 ? 4 : 16), h = v.map(x => x.toString(16).padStart(2, "0")).join("");
      const ip = k === 4 ? v.join(".") : k === 6 ? h.match(/.{4}/g).map(x => parseInt(x, 16).toString(16)).join(":") : h.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-") + ".local";
      const [p, q] = take(2); r.addrs.push({ kind: k, ip, port: p * 256 + q });
    }
    return r;
  }
  /* the full description a browser wants, rebuilt from a code */
  const sdp = r => ["v=0", "o=- 1 2 IN IP4 127.0.0.1", "s=-", "t=0 0", "a=group:BUNDLE 0", "a=msid-semantic: WMS", "m=application 9 UDP/DTLS/SCTP webrtc-datachannel", "c=IN IP4 0.0.0.0", "a=ice-ufrag:" + r.ufrag, "a=ice-pwd:" + r.pwd, "a=ice-options:trickle", "a=fingerprint:sha-256 " + r.fp, "a=setup:" + (r.kind === "O" ? "actpass" : "active"), "a=mid:0", "a=sctp-port:5000", "a=max-message-size:262144", ...r.addrs.map(a => "a=" + line(a)), ""].join("\r\n");
  return { write, read, sdp, addrs, line };
})();
