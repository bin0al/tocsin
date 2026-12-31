// The view from further up, once the first shaft has been to the bottom: seven frames, and which of them can be rung.
import { DIRS, cells, key, unkey, pitchClass } from './hex.js';
import { bell, cellSprite, hexPath, px, CW, CH } from './art.js';
import { css, UI } from './color.js';
import { text } from './font.js';

const PLACES = [[0, 0], ...DIRS], R = 3, PITCH = R * 2 + 3, FAR = 0.33, SPAN = 0.7;
const offset = (n) => { const [a, b] = PLACES[n]; return [(a + b / 2) * PITCH * CW * 0.92, b * PITCH * CH * 0.96]; };
// Which frame rings when, as the last find of a shaft is answered from the next one over.
export const PEAL = [[0, [1]], [1.1, [0]], [2.2, [1]], [2.9, [0]], [3.6, [0, 1]]];

export class Valley {
  // games: one for each frame that can be rung. from: the one the player is in.
  constructor(games, from, { mid, size, peal = false }) {
    Object.assign(this, { games, from, mid, size, pick: from, e: 0, to: null, t: 0, peal, rung: 0 });
  }
  update(dt) {
    this.t += dt;
    this.e = Math.max(0, Math.min(1, this.e + (this.to === null ? dt : -dt) / SPAN));
    return this.to !== null && this.e === 0; // arrived
  }
  go(n) { if (n >= this.games.length || this.to !== null) return false; this.to = n; return true; }
  // The next strokes of the peal that are due.
  strokes() { const due = []; while (this.peal && this.rung < PEAL.length && this.e === 1 && this.t > 1.2 + PEAL[this.rung][0]) due.push(...PEAL[this.rung++][1]); return due; }
  at(x, y) {
    const n = PLACES.findIndex((_, i) => { const [ox, oy] = offset(i); return Math.hypot(x - this.size[0] / 2 - ox * FAR, y - this.size[1] / 2 - oy * FAR) < PITCH * CW * FAR * 0.46; });
    return this.e === 1 ? n : -1;
  }
  steer(dx, dy) { // to whichever neighbour lies most nearly that way
    const [x, y] = offset(this.pick); let best = -1, score = 0.3;
    PLACES.forEach((_, i) => { const [a, b] = offset(i), l = Math.hypot(a - x, b - y); if (!l || l > PITCH * CW * 1.1) return; const s = ((a - x) * dx + (b - y) * dy) / l / Math.hypot(dx, dy); if (s > score) { score = s; best = i; } });
    if (best >= 0) this.pick = best;
    return best >= 0;
  }
  draw(ctx, words) {
    const e = this.e * this.e * (3 - 2 * this.e), k = 1 + (FAR - 1) * e, [w, h] = this.size, [fx, fy] = offset(this.to ?? this.from);
    ctx.globalAlpha = Math.min(1, this.e * 4); ctx.fillStyle = UI.void; ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(this.mid[0] + (w / 2 - this.mid[0]) * e, this.mid[1] + (h / 2 - this.mid[1]) * e); ctx.scale(k, k); ctx.translate(-fx * (1 - e), -fy * (1 - e));
    PLACES.forEach((_, n) => {
      const g = this.games[n], [ox, oy] = offset(n), near = Math.min(1, this.e * 4);
      const hit = this.peal && this.e === 1 ? Math.max(0, ...PEAL.filter(([, who]) => who.includes(n)).map(([s]) => { const a = this.t - 1.2 - s; return a < 0 ? 0 : 1 - a / 0.9; })) : 0;
      const bells = g ? g.full(g.board).bells : {};
      ctx.globalAlpha = near * (g ? 1 : 0.3);
      for (const [q, r] of cells(g ? g.have.radius : R, g?.have.gone)) { const [x, y] = px(q, r); this.put(ctx, cellSprite(pitchClass(q, r), hit > 0.3), ox + x, oy + y); }
      for (const c in bells) { const [x, y] = px(...unkey(c)); this.put(ctx, bell(g.parts[bells[c].part], bells[c].rot, { hue: 0, state: bells[c].part === 'dumb' && hit <= 0.3 ? 'silent' : 'bronze' }), ox + x, oy + y); }
      ctx.globalAlpha = near;
      ctx.strokeStyle = hit > 0 ? css(0.6 + hit * 0.35, 0.05, 80) : n === this.pick && this.e === 1 ? UI.bright : g ? UI.dim : UI.line; ctx.lineWidth = 5;
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; ctx.lineTo(ox + Math.cos(a) * (R + 0.85) * CW, oy + Math.sin(a) * (R + 0.85) * CW); } ctx.closePath(); ctx.stroke(); ctx.lineWidth = 1;
    });
    ctx.restore(); ctx.globalAlpha = 1;
    if (this.e < 1 || this.to !== null) return;
    const g = this.games[this.pick];
    text(ctx, g ? `${g.reached} of ${g.strata.length} found${this.pick === this.from ? '    you are here' : ''}` : 'silent, for now', w / 2, 322, g ? UI.bright : UI.dim, { align: 0.5 });
    text(ctx, words, w / 2, 347, UI.faint, { align: 0.5 });
  }
  put(ctx, img, x, y) { ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2)); }
}

// The way there: seven small frames in the corner. New until it has been used once.
export function drawSign(ctx, x, y, { open, here, fresh, over, time, label }) {
  PLACES.forEach(([a, b], n) => {
    const cx = x + (a + b / 2) * 9, cy = y + b * 8, on = n < open;
    ctx.strokeStyle = !on ? UI.line : fresh && n !== here ? css(0.75 + 0.2 * Math.sin(time * 4), 0.05, 80) : over ? UI.bright : UI.dim;
    hexPath(ctx, cx, cy, 0.2); ctx.stroke();
    if (n === here) { ctx.fillStyle = UI.text; ctx.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 3, 3); }
  });
  text(ctx, label, x + 20, y - 4, over || fresh ? UI.bright : UI.dim);
}
