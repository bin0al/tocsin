// Every sprite is drawn from distance fields at 1:1 pixels, then cached.
import { rgb, css, hueOf, UI } from './color.js';
import { DIRS, cells } from './hex.js';
import { log10 } from './num.js';

export const CW = 36, CH = 31; // cell pitch in pixels
export const px = (q, r) => [q * CW + r * (CW / 2), r * CH];
export const UNIT = DIRS.map(([q, r]) => { const [x, y] = px(q, r), l = Math.hypot(x, y); return [x / l, y / l]; });
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function paint(w, h, fn) {
  const c = canvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = fn(i, j, BAYER[(i & 3) + (j & 3) * 4]);
    if (v) { const o = (i + j * w) * 4; im.data[o] = v[0]; im.data[o + 1] = v[1]; im.data[o + 2] = v[2]; im.data[o + 3] = v[3] ?? 255; }
  }
  x.putImageData(im, 0, 0);
  return c;
}
const ramp = (n, f) => Array.from({ length: n }, (_, i) => rgb(...f(i / (n - 1))));
const METAL = {
  bronze: ramp(7, (t) => [0.2 + t * 0.6, 0.03 + 0.07 * Math.sin(t * 2.6), 50 + t * 32]),
  iron: ramp(7, (t) => [0.19 + t * 0.5, 0.03, 290 - t * 50]),
  dumb: ramp(7, (t) => [0.19 + t * 0.34, 0.03, 165 + t * 10]),
  silent: ramp(7, (t) => [0.17 + t * 0.2, 0.022, 320 - t * 40]),
};

const memo = new Map();
const cached = (k, make) => { if (!memo.has(k)) memo.set(k, make()); return memo.get(k); };

// A bell seen from above: a dome with a flared mouth for each direction it speaks in.
export function bell(part, rot, { size = 1, state = 'bronze', hue = null, used = 0 } = {}) {
  const k = [part.id, rot, size, state, part.link === 'kin' ? hue : '', used].join('|');
  return cached(k, () => {
    const N = Math.ceil(37 * size) | 1, c = (N - 1) / 2, R = 8.6;
    const metal = METAL[state === 'silent' ? 'silent' : part.cast ? 'iron' : part.id === 'dumb' ? 'dumb' : 'bronze'];
    // A twin has two mouths and only ever one open. The shut one is a short plain stub until its turn comes.
    const turned = part.then && used > 0, open = turned ? part.then : part.mouths, shut = part.then ? (turned ? part.mouths : part.then) : [];
    const mouths = [...open.map((m) => [...UNIT[(m + rot) % 6], true]), ...shut.map((m) => [...UNIT[(m + rot) % 6], false])];
    const field = (x, y) => {
      const r = Math.hypot(x, y);
      let h = r < R ? Math.sqrt(1 - (r / R) ** 2) * 0.75 + 0.3 : 0;
      for (const [ux, uy, isOpen] of mouths) {
        const a = x * ux + y * uy, s = Math.abs(x * -uy + y * ux);
        if (!isOpen) { if (a > 3 && a < 12.4 && s < 2.8) h = Math.max(h, a > 10.8 ? 0.72 : 0.36 + 0.22 * Math.sqrt(1 - (s / 2.8) ** 2)); continue; }
        const w = 2 + Math.max(0, a - 6) * 0.42;
        if (a > 3 && a < 14.2 && s < w) h = Math.max(h, 0.42 + 0.35 * Math.sqrt(1 - (s / w) ** 2) - (a > 12.6 ? 0.36 : 0));
      }
      return h;
    };
    const pip = part.cast ? castPips(part.board, rot) : null;
    const kin = hue === null ? null : rgb(0.72, 0.13, hue);
    return paint(N, N, (i, j, d) => {
      const x = (i - c) / size, y = (j - c) / size, h = field(x, y), e = 1 / size, r = Math.hypot(x, y);
      if (h <= 0) {
        const edge = field(x + e, y) > 0 || field(x - e, y) > 0 || field(x, y + e) > 0 || field(x, y - e) > 0;
        return edge ? [12, 8, 16] : null;
      }
      if (pip) { const p = pip(x, y); if (p) return state === 'silent' ? metal[3] : p; }
      if (part.link === 'kin' && r < 3.4) return r < 2.4 ? (state === 'silent' ? metal[4] : kin) : metal[0];
      if (part.link === 'other' && r < 5) return (x * 0.5 + y * 0.87 > 0) ? metal[6] : metal[0];
      if (part.id === 'dumb' && Math.abs(y) < 1.4 && Math.abs(x) < 5.6) return metal[Math.abs(y) < 0.6 ? 0 : 2]; // stopped: a bar across it
      if (part.lag && r < 5.2 && r > 3.2) return metal[0];
      if (part.lag && r <= 1.6) return metal[1];
      if (part.twice && ((r < 6.6 && r > 5.4) || (!used && r < 3 && r > 1.6))) return metal[1];
      const lit = (h - field(x + 1, y + 1)) * 1.6 + h * 0.62 + 0.02;
      return metal[Math.max(1, Math.min(6, Math.round(lit * 6 + d * 0.9)))];
    });
  });
}

// A cast bell wears a map of the board inside it.
function castPips(board, rot) {
  const step = board.radius === 1 ? 4.2 : board.radius === 2 ? 2.7 : 2.05;
  const list = cells(board.radius).map(([q, r]) => {
    const [x, y] = px(q, r), a = (-rot * Math.PI) / 3, X = (x / CW) * step, Y = (y / CW) * step;
    const b = board.bells[q + ',' + r];
    const tone = !b ? rgb(0.16, 0.02, 290) : b.part[0] === '#' ? rgb(0.86, 0.05, 240) : b.part === 'dumb' ? rgb(0.36, 0.03, 170) : rgb(0.74, 0.1, 78);
    return [X * Math.cos(a) - Y * Math.sin(a), X * Math.sin(a) + Y * Math.cos(a), tone];
  });
  const s = board.radius === 1 ? 1.3 : 0.75;
  return (x, y) => { for (const [a, b, t] of list) if (Math.abs(x - a) < s && Math.abs(y - b) < s) return t; return null; };
}

// What leaves each mouth of a cast bell, as [[dir, [size, ...]], ...] with the first sound out first. Size goes by how much
// of the bell's loudness that sound carries, on a log scale. Three at most: the first two and the loudest.
export function beads({ total, exits }) {
  const by = new Map(), whole = Math.max(1e-9, log10(total));
  for (const e of [...exits].sort((a, b) => a.tick - b.tick)) { if (!by.has(e.dir)) by.set(e.dir, []); by.get(e.dir).push(log10(e.sum) / whole); }
  return [...by].sort((a, b) => a[0] - b[0]).map(([dir, all]) => {
    const top = all.indexOf(Math.max(...all)), keep = [...new Set([0, 1, Math.max(top, 2)])].filter((i) => i < all.length);
    return [dir, keep.map((i) => (all[i] >= 0.6 ? 3 : all[i] >= 0.2 ? 2 : 1))];
  });
}
// Beads on a string outside each mouth, the first to leave furthest out.
export function drawBeads(ctx, part, rot, x, y, from, step, color) {
  for (const [dir, sizes] of (part.beads ??= beads(part.response))) {
    const [ux, uy] = UNIT[(dir + rot) % 6];
    sizes.forEach((size, i) => {
      const s = size + 1, d = from + (sizes.length - 1 - i) * step, X = Math.round(x + ux * d - s / 2), Y = Math.round(y + uy * d - s / 2);
      ctx.fillStyle = UI.void; ctx.fillRect(X - 1, Y - 1, s + 2, s + 2); // set apart from the dotted path it lies on
      ctx.fillStyle = color; ctx.fillRect(X, Y, s, s);
    });
  }
}

const hexIn = (x, y, s = 1) => Math.abs(x) <= 17.5 * s && Math.abs(x) * 0.577 + Math.abs(y) <= 20.4 * s;

// Twelve hues are too close to tell apart at a glance, so every pitch class also has a shape of its own.
export const MARKS = [
  '..#.. .#.#. #...# .#.#. ..#..', '##### ..... ##### ..... #####', '#...# #...# #...# #...# #####', '..... .###. .###. .###. .....',
  '#...# .#.#. ..#.. .#.#. #...#', '##### #...# #...# #...# #####', '..... ..#.. .###. ##### .....', '##.## ##.## ..... ##.## ##.##',
  '..#.. ..#.. ##### ..#.. ..#..', '#.#.# #.#.# #.#.# #.#.# #.#.#', '##### ..#.. ..#.. ..#.. ..#..', '..... ##### .###. ..#.. .....',
].map((s) => s.split(' '));

export const cellSprite = (pc, hot, lit = false) => cached(`cell|${pc}|${hot}|${lit}`, () => {
  const fill = rgb(hot ? 0.265 : 0.195, 0.03, 295), line = rgb(hot ? 0.42 : 0.285, 0.035, 295), low = rgb(0.165, 0.028, 295);
  const pip = lit ? rgb(0.88, 0.14, hueOf(pc)) : rgb(0.64, 0.11, hueOf(pc));
  return paint(37, 43, (i, j) => {
    const x = i - 18, y = j - 21;
    if (!hexIn(x, y)) return null;
    if (!hexIn(x, y, 0.94)) return line;
    if (MARKS[pc][y - 14]?.[x + 2] === '#') return pip;
    return hexIn(x, y - 2, 0.86) ? fill : low;
  });
});

export const glowSprite = (hue, chroma = 0.16) => cached(`glow|${hue}|${chroma}`, () => paint(61, 61, (i, j, d) => {
  const r = Math.hypot(i - 30, j - 30) / 30, a = Math.max(0, 1 - r) ** 2;
  const s = Math.round((a + d * 0.12) * 8) / 8;
  return s > 0 ? [...rgb(0.5 + 0.35 * a, chroma, hue), 255 * Math.min(1, s)] : null;
}));

export const hammerSprite = () => cached('hammer', () => paint(13, 13, (i, j) => {
  const x = i - 6, y = j - 6, r = Math.hypot(x, y);
  if (r > 5.8) return null;
  return r > 4.4 ? rgb(0.13, 0.02, 295) : x + y < -2 ? rgb(0.95, 0.03, 95) : rgb(0.8, 0.05, 85);
}));

export function hexPath(ctx, x, y, s = 1) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + Math.PI / 6; ctx.lineTo(Math.round(x + Math.cos(a) * 21 * s) + 0.5, Math.round(y + Math.sin(a) * 21 * s) + 0.5); }
  ctx.closePath();
}
// Only the side corners of a cell: never mistaken for a whole ring, so the two can share a cell, and clear of the pitch
// mark at its foot and the hammer at its head.
export function hexCorners(ctx, x, y, s = 1, arm = 0.26) {
  const p = Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3 + Math.PI / 6; return [Math.round(x + Math.cos(a) * 21 * s) + 0.5, Math.round(y + Math.sin(a) * 21 * s) + 0.5]; });
  const toward = (a, b) => [a[0] + (b[0] - a[0]) * arm, a[1] + (b[1] - a[1]) * arm];
  ctx.beginPath();
  p.forEach((c, i) => { if (i % 3 !== 1) { ctx.moveTo(...toward(c, p[(i + 5) % 6])); ctx.lineTo(...c); ctx.lineTo(...toward(c, p[(i + 1) % 6])); } });
}
// How deep casts may sit inside casts: one circle a layer, bright as far in as they are used.
export function layers(ctx, x, y, n, step, used = n, on = UI.warm, off = UI.dim) {
  for (let i = 1; i <= n; i++) { ctx.beginPath(); ctx.arc(x + 0.5, y + 0.5, i * step, 0, Math.PI * 2); ctx.strokeStyle = i <= used ? on : off; ctx.stroke(); }
}
export const hot = (pc, L = 0.8, a = 1) => css(L, 0.15, hueOf(pc), a);
