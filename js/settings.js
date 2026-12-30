// Sound, speed and picture: one sheet, opened from the title and from the menu. Choices stay on this browser.
import { h, btn, pick, flip, sheet, store } from './kit.js'; import { snd } from './sound.js';
export const set = { music: store.get('music') ?? true, fx: store.get('fx') ?? true, fast: !!store.get('fast'), follow: store.get('follow') ?? true, q: ['low', 'medium', 'high'].includes(store.get('q')) ? store.get('q') : 'high', flat: !!store.get('flat'), tvq: ['auto', 'best', 'light', 'lighter', 'flat'].includes(store.get('tvq')) ? store.get('tvq') : 'auto' }; // tvq: the picture on a TV
export const keep = (k, v) => { set[k] = v; store.set(k, v) };
export const picture = { speed: null, level: null, state: 'loading', retry: null, quality: null, follow: null, fast: null }; // filled in by main.js and table.js
export function sound() { snd.music = set.music; snd.fxOn = set.fx; snd.apply(); if (!set.fx) snd.hush() }
export function settings(o = {}) {
  sheet('Settings', [h('div', { className: 'menu' }, flip('Music', set.music, v => { keep('music', v); sound() }), flip('Sound effects', set.fx, v => { keep('fx', v); sound() }), flip('Fast animations', set.fast, v => { keep('fast', v); picture.fast?.(v) }, 'Halves the waiting'),
    picture.state === 'flat' ? h('div', { className: 'row' }, h('span', {}, 'The 3D board is off', h('small', {}, picture.why || 'It couldn’t start on this phone.')), btn('Try the 3D board again', () => picture.retry?.(), 'wide')) : [flip('Camera follows the play', set.follow, v => { keep('follow', v); picture.follow?.(v) }, 'Off: the view stays where you put it'),
      h('div', { className: 'row' }, h('span', {}, 'Picture', h('small', {}, 'High looks best. Lower is easier on the battery, and is lightest after you open the page again')), pick([['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], set.q, q => { keep('q', q); picture.quality?.(q) }, 'Picture'))])], o);
}
