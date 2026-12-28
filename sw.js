/* Tycoons & Thieves: keeps the whole game on the phone, so it opens with no internet and never mixes two versions.
   The list of files is written by tools/release.mjs. Only files that changed are downloaded again. */
const VERSION = "0.4.1", FILES = {
  "audio/build.mp3": "1e0f6d8e4ff3",
  "audio/card.mp3": "14c7494e1384",
  "audio/cash.mp3": "c8ffa475768a",
  "audio/caught.mp3": "09d7684dbd26",
  "audio/cell.mp3": "fe6de8b4ab80",
  "audio/chime.mp3": "7d45c3a68cef",
  "audio/cloth.mp3": "f654a8174d1d",
  "audio/coin.mp3": "5482f0e4b2b2",
  "audio/crunch.mp3": "84bd4405ba7b",
  "audio/dice1.mp3": "363c3a19f87d",
  "audio/dice2.mp3": "fedb8005c9e5",
  "audio/dice3.mp3": "d23a7d4f6319",
  "audio/fire.mp3": "5d66994bb915",
  "audio/firework.mp3": "9d646c91087b",
  "audio/grind.mp3": "342b4aa626f7",
  "audio/hack.mp3": "1bcbe053bace",
  "audio/jet.mp3": "ce1d412e631b",
  "audio/m-heist.mp3": "f00812e8f41e",
  "audio/m-table.mp3": "55bef04656a9",
  "audio/m-win.mp3": "69eb82a3d7cd",
  "audio/match.mp3": "0affe6ee7cab",
  "audio/pin.mp3": "c142bbae5305",
  "audio/poof.mp3": "50b2216e7ba6",
  "audio/rise.mp3": "1ea5818ef82c",
  "audio/shelgeek-tall.mp3": "619ca934dbcd",
  "audio/shelgeek.mp3": "a22af3f7c000",
  "audio/siren.mp3": "d23813c482b8",
  "audio/skid.mp3": "439fab4435ea",
  "audio/slam.mp3": "78f60346a65c",
  "audio/snap.mp3": "a2a346cf5cca",
  "audio/sneak.mp3": "276a8e41c6a9",
  "audio/steps.mp3": "0ae5371263c6",
  "audio/tap.mp3": "626a659a1d0c",
  "audio/teleport.mp3": "3c35734b1531",
  "audio/thud.mp3": "10349ba941c1",
  "audio/tick.mp3": "a9e6818271ac",
  "audio/typing.mp3": "85d84f50030d",
  "audio/van.mp3": "640faa9227fe",
  "audio/whoosh.mp3": "e13a630fe120",
  "audio/yacht.mp3": "0f42cd4713f0",
  "css/game.css": "ff75e87a18cb",
  "fonts/abril.woff2": "f689b22f0b97",
  "fonts/barlow500.woff2": "2bb52fb4fc06",
  "fonts/barlow600.woff2": "87bea23eaaae",
  "fonts/barlow700.woff2": "988f33884418",
  "fonts/barlowc500.woff2": "e8cdddcef568",
  "fonts/barlowc600.woff2": "1db1bfc7c7e6",
  "fonts/barlowc700.woff2": "7b0a1a64379e",
  "icons/apple-touch-icon.png": "9ac117d64b43",
  "icons/icon-192.png": "71bf644aa2e2",
  "icons/icon-512.png": "dfad3f2c919c",
  "icons/icon-maskable-192.png": "50539c6437eb",
  "icons/icon-maskable-512.png": "80fa8a55c172",
  "img/jet.webp": "4e59181e12d3",
  "img/mask.webp": "3140ded1b139",
  "img/safe.webp": "de1ceb48e8d1",
  "img/skyscraper.webp": "095b65a920e7",
  "img/van.webp": "01baf9ec8937",
  "img/yacht.webp": "3e0f85d73c73",
  "js/app.js": "fe6e7af8e489",
  "js/board.js": "b8e101d33b33",
  "js/computer.js": "a8c2639cbd64",
  "js/intro/draw.js": "837129c4d27e",
  "js/intro/open.js": "e69d80b00466",
  "js/intro/play.js": "b307a7e8ed9e",
  "js/intro/shape.js": "7f57b7a2f2c8",
  "js/kit.js": "db18fa30fbcc",
  "js/main.js": "212cd1bd793b",
  "js/net/code.js": "098b2f938a06",
  "js/net/link.js": "b141a08b5af5",
  "js/net/mesh.js": "0108aa2cb983",
  "js/net/near.js": "8c1a3836d359",
  "js/net/play.js": "8a258d25f1f7",
  "js/net/qr.js": "5f7e3c951660",
  "js/net/room.js": "41fd50228e09",
  "js/net/vault.js": "37a912b7db8c",
  "js/pics.js": "f5476fec2f65",
  "js/rules.js": "100ba6f2adc6",
  "js/settings.js": "4257089e5696",
  "js/setup.js": "c2e0ff834a56",
  "js/sound.js": "1c1b6729c8de",
  "js/table.js": "033f21e2deb7",
  "js/three/board.js": "049af6213079",
  "js/three/fx.js": "65d0b125d8af",
  "js/three/gfx.js": "f84399904252",
  "js/three/list.js": "667fe89e284e",
  "js/three/pieces.js": "1e81b942a8c4",
  "js/three/scenes.js": "5040b3a615d9",
  "js/three/time.js": "77eb73bea1a5",
  "js/three/view.js": "7a68af59e59e",
  "js/three/world.js": "13fc8f2aee76",
  "js/words.js": "890e762102ac",
  "lib/jsqr.js": "bc40c8a15196",
  "lib/qrcode.js": "d4f640c9c833",
  "lib/three.js": "f979bb0e0d68",
  "models/bag.glb": "1238505cf9fc",
  "models/bank.glb": "ed6ff0dc0e37",
  "models/briefcase.glb": "e267aef55757",
  "models/coin.glb": "7c438997473c",
  "models/cup.glb": "7963e8dd07a3",
  "models/dice.glb": "cbb00afaba62",
  "models/glove.glb": "aeb824abd334",
  "models/hotel.glb": "414a97f35246",
  "models/house.glb": "c5b4e71f76fe",
  "models/jail.glb": "23fb4cb09e19",
  "models/jet.glb": "7da3c8e4591a",
  "models/laptop.glb": "a93f7d07d093",
  "models/mask.glb": "84f33b843e31",
  "models/police.glb": "f5647bdf89b9",
  "models/safe.glb": "75ade0f9141b",
  "models/sign.glb": "81297f754cb7",
  "models/skyscraper.glb": "b33b80165c02",
  "models/van.glb": "2f49bf65ab5f",
  "models/wallet.glb": "82fe6be17d19",
  "models/yacht.glb": "06a3bfdcc604",
  "tex/bag_ao.webp": "bb45be7263b0",
  "tex/bank_ao.webp": "3bc0ad29a84e",
  "tex/block.webp": "ef6670babf8b",
  "tex/block_n.webp": "832e9e28f863",
  "tex/brick.webp": "cbdf1ddbd368",
  "tex/brick_n.webp": "78245fd648a7",
  "tex/briefcase_ao.webp": "f9deca7fc542",
  "tex/cup_ao.webp": "bbb3079af67c",
  "tex/facade.webp": "bf300dfec6eb",
  "tex/facade_e.webp": "0b6783de239f",
  "tex/hotel_ao.webp": "6d63b2f06a5c",
  "tex/house_ao.webp": "a64ebf9de890",
  "tex/jail_ao.webp": "04e60f8eb52c",
  "tex/jet_ao.webp": "d0b303d2d37d",
  "tex/leather_n.webp": "77b5b212f7d7",
  "tex/marble.webp": "7c83b3956692",
  "tex/marbleblack.webp": "029c0c0cbe2c",
  "tex/mask_ao.webp": "ac5e85258eb5",
  "tex/police_ao.webp": "355f9fa00814",
  "tex/roof.webp": "1c0bb7fb3820",
  "tex/roof_n.webp": "f9e4dbe4ff06",
  "tex/room.webp": "e76a603066c8",
  "tex/rough.webp": "6046544811ae",
  "tex/safe_ao.webp": "aebd478ba13f",
  "tex/skyscraper_ao.webp": "1fc4cffe6ca6",
  "tex/smoke.webp": "519e057f33ff",
  "tex/van_ao.webp": "1c445f710ab8",
  "tex/wallet_ao.webp": "f801108fc49b",
  "tex/walnut.webp": "cb182774c442",
  "tex/walnut_n.webp": "cd0caea0e526",
  "tex/weave.webp": "9766aaea57c5",
  "tex/weave_n.webp": "f0c958ccfdff",
  "tex/yacht_ao.webp": "8abbcb366a02",
  "theme/made-up-cities-40.json": "96acb8ae96f4",
  "theme/made-up-cities.json": "5d566366432c",
  "index.html": "cf6c16295135",
  "manifest.webmanifest": "44ad3c9498cc"
};
const CACHE = "tat-" + VERSION, LIST = "tat-files.json";
const at = p => new URL(p, self.registration.scope).href;
const listOf = async c => { try { return await (await c.match(at(LIST))).json(); } catch { return {}; } };

async function fill() {
  const c = await caches.open(CACHE), old = [];
  for (const k of await caches.keys()) if (k.startsWith("tat-") && k !== CACHE) { const q = await caches.open(k); old.push([q, await listOf(q)]); }
  const todo = Object.keys(FILES); let failed = 0;
  const one = async p => {
    const u = at(p); if (await c.match(u)) return;
    for (const [q, l] of old) if (l[p] === FILES[p]) { const r = await q.match(u); if (r) return c.put(u, r); }
    const r = await fetch(u, { cache: "no-cache" }); if (!r.ok) throw Error(p + " " + r.status); await c.put(u, r);
  };
  await Promise.all(Array.from({ length: 6 }, async () => { for (let p; (p = todo.shift());) try { await one(p); } catch { failed++; } }));
  if (failed) throw Error(failed + " files missing");
  await c.put(at(LIST), new Response(JSON.stringify(FILES), { headers: { "content-type": "application/json" } }));
}
self.addEventListener("install", e => e.waitUntil(fill()));
// other games on the same address keep their own files: only this game's old versions go
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("tat-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("message", e => {
  if (e.data === "go") self.skipWaiting();
  // puts back files that something else on this address cleared away, and tells the page when everything is here
  if (e.data === "mend") e.waitUntil((async () => { let ok = true; try { if (!(await caches.has(CACHE)) || !(await (await caches.open(CACHE)).match(at(LIST)))) await fill(); } catch { ok = false; } e.source && e.source.postMessage({ tat: "saved", ok }); })());
});
self.addEventListener("fetch", e => {
  const q = e.request, u = new URL(q.url), s = self.registration.scope;
  if (q.method !== "GET" || !u.href.startsWith(s)) return;
  let p = u.pathname.slice(new URL(s).pathname.length); if (p === "" || p === "index.html") p = "index.html";
  if (!(p in FILES)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(at(p))).then(r => r || fetch(q)));
});
