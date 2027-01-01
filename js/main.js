import { $, h, btn, store, shut, sheet } from './kit.js'; import * as Table from './table.js'; import { title, setup, over, help, BOTS } from './setup.js'; import { set, keep, picture, sound } from './settings.js'; import { snd } from './sound.js'; import { logos } from './pics.js'; import * as Play from './net/play.js'; import { app, onSite, strip, watchStrip, setup as setupApp } from './app.js'; import { ahead } from './three/list.js'; import * as Tv from './net/tv.js'; import { look, useLook, onLook } from './look.js';
{
  // the intro runs over all this on its own (js/intro/open.js). A fault in it, or a file that didn't come, only means no intro
  const intro = import('./intro/open.js').catch(e => { console.warn('Intro: ' + e.message); document.documentElement.classList.remove('opening'); $('#intro')?.remove(); return { still: 0, done: 0, ready() { } } });
  const after = k => intro.then(i => i[k]), again = () => intro.then(i => i.again?.({ audio: snd.on ? snd.c : null })).finally(() => { snd.apply(); strip() }); watchStrip(); after('done').then(strip);
  const [city, sarawak, first] = await Promise.all(['made-up-cities-40', 'sarawak', 'made-up-cities'].map(async f => (await fetch(`theme/${f}.json`)).json())), boards = { [city.id]: city, [sarawak.id]: sarawak, [first.id]: first }, pickable = [city, sarawak]; // games from before 0.4.0 go on on the first board, of 36 spaces
  let T = pickable.find(b => b.id === store.get('board')) || city; const choose = id => { store.set('board', id); T = boards[id]; useLook(T) }; // T: the board of the title and of new games, as chosen last
  await Promise.all(['400 20px "Abril Fatface"', '500 20px "Barlow Condensed"', '600 20px "Barlow Condensed"', '700 20px "Barlow Condensed"', '500 16px Barlow'].map(f => document.fonts.load(f).catch(() => { })));
  const front = $('#front'), table = $('#table'), hot = null; logos(city.pieces); useLook(T); sound();
  const good = x => x?.s && x.s.v === 1 && boards[x.s.theme] && !x.s.over ? x : null, kept = () => good(store.get('game')) || good(memory); let memory = good(hot), where = 'title';
  const show = w => { where = w; front.hidden = w === 'game'; table.hidden = w !== 'game'; document.body.classList.toggle('playing', w === 'game'); document.body.classList.toggle('front3', w === 'title') };
  const UI = { bots: BOTS, title() { memory = Table.snapshot() || memory; Table.leaveTable(); shut(); useLook(T); show('title'); const g = kept(); title(T, front, { saved: g, resume: () => play(g.s, g), linked: Play.saved(), carry: Play.carryOn, setup: UI.setup, join: Play.join, help: () => help(T), again: () => { if (snd.on) snd.mg.gain.setTargetAtTime(0, snd.c.currentTime, .05); again() } }); if (D) front3() }, setup() { shut(); show('setup'); setup(T, front, { begin: s => play(s), back: UI.title, saved: kept(), linked: Play.saved(), host: Play.host, boards: pickable, choose }) }, help: b => help(look(), b), phones: Play.phones, leave: Play.leave, quit: Play.quit, addPhone: Play.addPhone, tvMenu: Tv.menu, over: (T, s) => Tv.isTv ? over(T, s, { wait: 'The host can start another game with everyone.', tv: true }) : Play.on() ? over(T, s, Play.inside().room.host ? { again: Play.again, home: () => Play.leave() } : { wait: 'The host can start another game with everyone.', home: () => Play.leave() }) : over(T, s, { again() { Table.leaveTable(); memory = null; shut(); UI.setup() }, home() { memory = null; UI.title() } }) };
  const play = async (s, saved) => { show('game'); await wait3(boards[s.theme]); if (where !== 'game') return; Table.start(boards[s.theme], s, UI, saved) };

  // ---------- the 3D board: fetched while the title is up. Without it the flat board plays the same game ----------
  let D = null, part = 0, lost = []; const wait = $('#wait'), bar = $('#bar'); let go3; const settled = new Promise(r => go3 = r);
  const flatNow = why => { picture.state = 'flat'; picture.why = why; document.body.classList.remove('lit'); D = null; Table.use3D(null); go3() };
  const on = m => { D = m; picture.state = 'ready'; if (where !== 'game') front3(); else document.body.classList.add('lit'); Table.use3D(m); go3() };
  // the title over the 3D board of the theme that is chosen; until that is fetched, the plain title
  const front3 = () => { const t = T, ok = D.has(t); document.body.classList.toggle('lit', ok); if (ok) return D.titleView(t); D.prepare(t).then(() => { if (D && T === t && where === 'title') front3() }).catch(e => console.warn('3D: ' + e.message)) }; onLook(t => D?.prepare(t).catch(() => { }));
  let mod = null; const start3 = async () => { try { mod = await import('./three/view.js'); mod.whenLost(onLost); await mod.load(T, Tv.isTv ? set.tvq === 'best' ? 'tvbest' : 'tv' : set.q, k => { part = k; bar.style.width = k * 100 + '%' }); if (Tv.isTv && picture.state === 'loading') await tvLevel(); if (picture.state === 'loading') on(mod); else mod.G.off = true } catch (e) { console.warn('3D: ' + e.message); flatNow('It couldn’t start on this phone, so you have the flat board.') } };
  // ---------- the picture on a TV: the most that its chip can draw. set.tvq: what the person chose, or auto ----------
  let slow = 0; const NAME = { tvbest: 'best', tv: 'light', tvlow: 'lighter' }, noFlat = 'This TV is too slow for the 3D board, so it shows the flat one.';
  async function tvLevel() {
    if (set.tvq === 'lighter') mod.quality('tvlow'); let ms = await mod.timeIt(); if (set.tvq === 'auto' && ms > 48) { mod.quality('tvlow'); ms = await mod.timeIt() } picture.ms = ms; if (set.tvq === 'auto' && ms > 140) flatNow(noFlat);
    mod.G.onRate = f => { if (set.tvq !== 'auto' || !D) return; slow = f < (mod.G.q === 'tv' ? 15 : 6) ? slow + 1 : 0; if (slow < 4) return; slow = 0; if (mod.G.q === 'tv') mod.quality('tvlow'); else flatNow(noFlat) };
  }
  if (Tv.isTv) {
    picture.speed = () => { if (!D) return null; const f = mod.G.fps; return { text: `3D, ${NAME[mod.G.q]} picture: ${f.now ? `${Math.round(f.now)} a second, slowest ${Math.round(f.low)}` : `about ${Math.round(1000 / picture.ms)} a second`}` } };
    picture.level = v => { if (v === 'best' || mod?.G.q === 'tvbest') return void location.reload(); if (v === 'flat') return flatNow('You chose the flat board.'); if (!mod?.G.R) return void location.reload(); if (!D) { picture.state = 'loading'; on(mod) } mod.G.fps.low = mod.G.fps.now = 0; mod.quality(v === 'lighter' ? 'tvlow' : 'tv') };
    if (set.tvq === 'flat') flatNow('You chose the flat board.');
  }
  function onLost() { // Android can take the picture away, for example after a while in the background
    const n = performance.now(); lost = lost.filter(t => n - t < 9e4).concat(n); if (!D && where === 'game') return; D = null; Table.use3D(null); picture.state = 'flat'; picture.why = 'The phone stopped the 3D picture, so you have the flat board.'; document.body.classList.remove('lit'); if (lost.length > 2) return; if (lost.length > 1 && set.q !== 'low') keep('q', set.q === 'high' ? 'medium' : 'low');
    const again = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', again); setTimeout(() => { try { mod.revive(Tv.isTv ? 'tv' : set.q); on(mod) } catch { } }, 700) }; document.addEventListener('visibilitychange', again); again();
  }
  picture.retry = () => { shut(); if (!mod?.G.R) return void location.reload(); lost = []; try { mod.revive(set.q); on(mod) } catch { location.reload() } }; picture.quality = q => { if (D) D.quality(q) };
  async function wait3(t) { if (picture.state !== 'loading' && (!D || D.has(t))) return; wait.hidden = false; const f = $('#useflat'); f.hidden = true; const slow3 = setTimeout(() => f.hidden = false, 6000); let skip; const flat = new Promise(r => skip = r); f.onclick = () => { flatNow('You chose the flat board while the 3D one was loading.'); skip() }; await Promise.race([settled, flat]); if (D && !D.has(t)) { bar.style.width = 0; await Promise.race([D.prepare(t, k => bar.style.width = k * 100 + '%').catch(e => { console.warn('3D: ' + e.message); flatNow('The 3D board of this theme couldn’t be fetched. Open the game once with internet.') }), flat]) } clearTimeout(slow3); wait.hidden = true }

  Play.init({ T: city, boards, front, UI, show(w) { if (w !== 'game' && where === 'game') Table.leaveTable(); show(w) }, async wait3(t) { show('game'); await wait3(t) } });
  app.change = () => { if (Tv.isTv) return Tv.draw(); if (where === 'title' && !document.querySelector('.veil')) UI.title() }; setupApp(() => where === 'title' || Tv.isTv && !Play.busy(), after('done'));
  $('#menu').onclick = Table.menu; $('#zoom').onclick = Table.zoom; $('#fit').onclick = Table.wholeBoard; $('#skip').onclick = Table.skipNow;
  document.addEventListener('click', e => { snd.start(); if (e.target.closest?.('button')) snd.fx('tap', { v: .4 }) }, true);
  if (Tv.isTv) Play.tv(); else UI.title(); $('#load')?.remove(); intro.then(i => i.ready(settled));
  // while the intro moves, only the 3D files are fetched. The 3D board itself is built once the logo stands still
  let moving = true; if (!navigator.serviceWorker?.controller) ahead(T.look, () => moving); Promise.race([after('still'), new Promise(r => setTimeout(r, 15000))]).catch(() => { }).then(() => { moving = false; if (picture.state === 'loading') start3() });
}
