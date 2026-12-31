// The shaft: a cross-section that a strike's loudness falls down. Depth is logarithmic, then some.
import { rgb, css, UI } from './color.js';
import { paint, bell, layers, px, CW } from './art.js';
import { cells } from './hex.js';
import { text, width } from './font.js';
import { log10 } from './num.js';

export const X = 492, W = 136, TOP = 14;
export const bandOf = (n) => Math.floor(322 / n); // every shaft is as deep on screen, however many finds share it
const noise = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (noise(i, j) * (1 - u) + noise(i + 1, j) * u) * (1 - v) + (noise(i, j + 1) * (1 - u) + noise(i + 1, j + 1) * u) * v;
};
// [hue, chroma, lightness, texture]
const ROCK = {
  soil: [55, 0.035, 0.34, (x, y) => smooth(x / 3, y / 2) * 0.16],
  clay: [40, 0.055, 0.42, (x, y) => (smooth(x / 14, y / 2) > 0.5 ? 0.05 : 0) + smooth(x / 5, y / 5) * 0.07],
  chalk: [95, 0.02, 0.6, (x, y) => (noise(x >> 1, y >> 1) > 0.94 ? -0.2 : 0) + smooth(x / 9, y / 3) * 0.06],
  floor: [30, 0.04, 0.4, (x, y) => ((y % 6 === 0) || ((x + (((y / 6) | 0) % 2) * 6) % 12 === 0) ? -0.14 : smooth(x / 6, y / 6) * 0.05)],
  bronze: [75, 0.075, 0.42, (x, y) => Math.pow(smooth(x / 8 + y / 11, y / 4), 3) * 0.42],
  salt: [215, 0.03, 0.55, (x, y) => (((x + y * 2) % 13 < 1 || (x * 2 - y + 400) % 17 < 1) ? 0.16 : smooth(x / 4, y / 4) * 0.05)],
  hex: [300, 0.05, 0.36, (x, y) => { const r = Math.floor(y / 6), c = ((x + (r % 2) * 5) % 10); return c === 0 || (y % 6 === 0 && c % 5 < 3) ? 0.18 : 0; }],
  ribs: [20, 0.045, 0.3, (x, y) => { const d = Math.abs(x - W / 2); return Math.sin((y + d * d * 0.006) * 0.55) > 0.55 ? 0.24 - d * 0.001 : 0; }],
  slate: [250, 0.02, 0.36, (x, y) => (smooth(x / 22, y / 1.4) > 0.62 ? 0.09 : 0) + smooth(x / 7, y / 3) * 0.05],
  felt: [345, 0.022, 0.34, (x, y) => noise(x, y) * 0.09 + smooth(x / 10, y / 10) * 0.06],
  verdigris: [172, 0.045, 0.42, (x, y) => Math.pow(smooth(x / 6, y / 9), 2) * 0.3 - (smooth(x / 3, y / 14 + 9) > 0.66 ? 0.1 : 0)],
  lip: [80, 0.08, 0.5, (x, y) => { const d = Math.abs(x - W / 2); return Math.sin((y - d * d * 0.004) * 0.4) * 0.12 - d * 0.002; }],
};
export class Shaft {
  constructor(game) {
    this.game = game;
    const n = game.strata.length, BAND = this.band = bandOf(n);
    this.h = n * BAND + 8;
    const wall = (y) => 12 + Math.round(smooth(7, y / 9) * 7 + smooth(3, y / 3) * 2 + y * 0.03);
    const at = (i, j, d, k) => {
      const s = game.strata[Math.min(n - 1, Math.floor((j + Math.round(smooth(i / 16, 9) * 5) - 2) / BAND))] || game.strata[0];
      const [h, c, l, tex] = ROCK[s.rock], off = Math.abs(i - W / 2), w = wall(j);
      if (off < w) return off > w - 2 ? rgb(0.12 * k, 0.02, 295) : rgb(0.075, 0.02, 295);
      const near = Math.max(0, 1 - (off - w) / 50), L = (l + tex(i, j)) * (0.42 + 0.58 * near) * k;
      return rgb(Math.round((L + d * 0.035) * 28) / 28, c * k, h);
    };
    this.lit = paint(W, this.h, (i, j, d) => at(i, j, d, 1));
    this.dark = paint(W, this.h, (i, j, d) => at(i, j, d, 0.34));
    this.beam = paint(W, 60, (i, j, d) => {
      const x = Math.abs(i - W / 2) / 60, y = Math.abs(j - 30) / 30, a = Math.max(0, 1 - Math.hypot(x, y)) ** 1.6 + d * 0.1;
      return a > 0.05 ? [...rgb(0.9, 0.06, 90), Math.round(a * 5) * 34] : null;
    });
    this.logs = game.strata.map((s) => log10(s.need));
  }
  // Pixels below the surface for a given log-loudness.
  depth(lg) {
    if (lg < 0) return 0;
    let prev = 0;
    for (let i = 0; i < this.logs.length; i++) {
      if (lg < this.logs[i]) return (i + (lg - prev) / (this.logs[i] - prev)) * this.band;
      prev = this.logs[i];
    }
    return this.h;
  }
  stratumAt(x, y) {
    // Whichever line is nearest, so that pointing at a line or its picture never reads the one below.
    const i = Math.max(0, Math.round((y - TOP) / bandOf(this.game.strata.length)) - 1);
    return x >= X && x < X + W && y >= TOP && i < this.game.strata.length ? i : -1;
  }
  draw(ctx, { falling, best, picked, reached, t }) {
    const lit = Math.max(1, Math.round(best));
    // Unlit rock shows only as far as the next thing down, then gives out.
    const seen = Math.min(this.h, (reached + 1) * this.band + 6);
    ctx.fillStyle = css(0.075, 0.02, 295); ctx.fillRect(X, TOP, W, this.h);
    ctx.drawImage(this.dark, 0, 0, W, seen, X, TOP, W, seen);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = css(0.075, 0.02, 295, 0.25 + i * 0.22); ctx.fillRect(X, TOP + seen - 24 + i * 6, W, 6); }
    if (best > 0) ctx.drawImage(this.lit, 0, 0, W, lit, X, TOP, W, lit);
    if (falling !== null) {
      const y = Math.round(falling);
      ctx.save();
      ctx.beginPath(); ctx.rect(X, TOP, W, this.h); ctx.clip();
      if (y > best) ctx.drawImage(this.lit, 0, 0, W, Math.max(1, y), X, TOP, W, Math.max(1, y));
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(this.beam, X, TOP + y - 30);
      ctx.restore();
    }
    const cx = X + W / 2;
    // The line, down to the best the frame has done.
    ctx.fillStyle = UI.faint;
    for (let y = 0; y < best; y += 3) ctx.fillRect(cx, TOP + y, 1, 2);
    this.game.strata.forEach((s, i) => {
      const y = TOP + (i + 1) * this.band, got = i < reached;
      if (i > reached) return; // only the next thing down is visible
      ctx.fillStyle = got ? css(0.6, 0.05, 80, 0.55) : UI.faint;
      for (let x = X + 6; x < X + W - 6; x += got ? 2 : 4) if (Math.abs(x - cx) > 26) ctx.fillRect(x, y, 1, 1);
      this.gift(ctx, s.gift, cx, y - 1, got, t);
      if (i === picked) { ctx.fillStyle = UI.bright; ctx.fillRect(X - 4, y - 1, 3, 3); }
    });
    ctx.fillStyle = UI.line; ctx.fillRect(X, TOP - 1, W, 1);
  }
  gift(ctx, g, x, y, got, t) {
    ctx.save();
    ctx.globalAlpha = got ? 1 : 0.45 + 0.15 * Math.sin(t * 2);
    if (g.part) { const s = bell(this.game.base[g.part], 0, { size: 0.55, state: got ? 'bronze' : 'silent', hue: 200 }); ctx.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height / 2)); }
    else {
      ctx.strokeStyle = got ? UI.warm : UI.dim;
      const hex = (cx, cy, r) => { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + Math.PI / 6; ctx.lineTo(Math.round(cx + Math.cos(a) * r) + 0.5, Math.round(cy + Math.sin(a) * r) + 0.5); } ctx.closePath(); ctx.stroke(); };
      // A wider frame is drawn as its cells, deeper casting as bells within a bell. They must not look alike.
      if (g.radius || g.dumb) { ctx.fillStyle = ctx.strokeStyle; for (const c of cells(g.radius ?? this.game.have.radius, g.gone)) { const [a, b] = px(...c); ctx.fillRect(Math.round(x + (a / CW) * 4) - 1, Math.round(y + (b / CW) * 4) - 1, 2, 2); } }
      else if (g.hang && !g.nest) for (let i = 0; i < g.hang; i++) hex(x + (i - (g.hang - 1) / 2) * 9, y, 3.6);
      else if (g.slots && !g.nest) for (let i = 0; i < g.slots; i++) ctx.strokeRect(Math.round(x - g.slots * 2.5 + i * 5) + 0.5, Math.round(y - 2) + 0.5, 3, 3);
      else { if (g.slots) hex(x, y, 8); layers(ctx, x, y, g.nest, 3, g.nest, ctx.strokeStyle); ctx.fillStyle = ctx.strokeStyle; ctx.fillRect(x, y, 1, 1); }
    }
    ctx.restore();
  }
}
