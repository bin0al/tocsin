// Buttons for screens with no keyboard or right button. Styled in index.html, which shows them only where touch comes first.
import { text, width } from './font.js';
import { UI } from './color.js';

export const coarse = matchMedia('(pointer: coarse)');
export const BAR = 68; // width the buttons take from the game, in CSS pixels

const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().then(() => screen.orientation?.lock?.('landscape'))).catch(() => {});

export function buttons(nav, on) {
  const list = [['undo', on.undo], ['redo', on.redo], ['clear', on.clear], ['strike', on.strike]];
  if (document.fullscreenEnabled) list.unshift(['full', full]);
  for (const [name, act] of list) {
    const b = document.createElement('button'), c = document.createElement('canvas');
    b.className = name; b.setAttribute('aria-label', name);
    c.width = width(name); c.height = 9; c.style.width = c.width * 2 + 'px';
    text(c.getContext('2d'), name, 0, 0, name === 'strike' ? UI.bright : UI.text);
    b.append(c); nav.append(b);
    b.addEventListener('click', () => { on.any('touch'); act(); });
  }
}
