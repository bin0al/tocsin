import { Game } from './game.js';
import { simulate } from './sim.js';
import { DIRS, cells, inside, key, unkey, pitchOf, pitchClass } from './hex.js';
import { UI, css, hueOf } from './color.js';
import { bell, cellSprite, glowSprite, hammerSprite, hexPath, px, hot, UNIT, CW, CH } from './art.js';
import { text, width, wrap } from './font.js';
import { log10, show } from './num.js';
import { Shaft, X as SX, W as SW, TOP } from './shaft.js';
import { listen } from './input.js';
import * as audio from './audio.js';

const VW = 640, VH = 360, BX = 296, BY = 164, SAVE = 'tocsin.save';
const TL = { x: 152, y: 334, w: 288, h: 22 };
const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
const fit = () => {
  const d = devicePixelRatio || 1, raw = Math.min((innerWidth * d) / VW, (innerHeight * d) / VH), s = (raw >= 1 ? Math.floor(raw) : raw) / d;
  canvas.style.width = VW * s + 'px'; canvas.style.height = VH * s + 'px';
};
addEventListener('resize', fit); fit();

const load = (f) => fetch(new URL('../data/' + f, import.meta.url)).then((r) => r.json());
const [partList, script] = await Promise.all([load('parts.json'), load('strata.json')]);
let saved = null;
if (!new URLSearchParams(location.search).has('fresh')) try { saved = JSON.parse(localStorage.getItem(SAVE)); if (saved?.v === 1) localStorage.setItem(SAVE + '.v1', JSON.stringify(saved)); } catch { /* unreadable save: start again */ }
const game = new Game(partList, script, saved);
const shaft = new Shaft(game);
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(game.dump())); } catch { /* storage unavailable */ } };

const ui = {
  time: 0, device: 'mouse', cur: [0, 0], mouse: [0, 0], sel: 0, rot: 0, drag: null, scrub: null, scrubbing: false,
  play: null, reply: null, fold: null, outro: null, shake: [-1, 0], picked: -1, lore: null, muted: false,
  reached: game.reached, best: shaft.depth(log10(game.best)), fall: null, shown: null, idle: 0,
};

// --- what can be held
const items = () => [...game.have.parts.map((id) => ({ id })), ...Array.from({ length: game.have.slots }, (_, slot) => ({ slot, id: game.shelf[slot] }))];
const hand = () => items()[ui.sel] ?? items()[0];
const itemAt = (i) => {
  const n = game.have.parts.length;
  if (i < n) return { x: 12, y: 14 + i * 22, w: 92, h: 21 };
  const s = i - n;
  return { x: 12 + (s % 3) * 38, y: 208 + Math.floor(s / 3) * 40, w: 37, h: 39 };
};
const cellAt = (x, y) => {
  const r = Math.round((y - BY) / CH), q = Math.round((x - BX - r * (CW / 2)) / CW);
  let best = null, bd = 21;
  for (const [a, b] of [[q, r], ...DIRS.map(([i, j]) => [q + i, r + j])]) {
    const [cx, cy] = px(a, b), d = Math.hypot(x - BX - cx, y - BY - cy);
    if (d < bd && inside(a, b, game.board.radius)) { bd = d; best = [a, b]; }
  }
  return best;
};
const hammerXY = () => { const [x, y] = px(...game.board.hammer); return [BX + x, BY + y - 15]; };

// --- playback. Ticks are exact; seconds are theatre.
function schedule(sim) {
  const live = sim.rings.filter((r) => !r.dead), seen = new Set([0]);
  for (const r of live) seen.add(r.tick);
  const lastRing = live.length ? live[live.length - 1].tick : 0;
  for (const f of sim.flights) if (f.out && f.end > lastRing) { seen.add(Math.min(f.end, lastRing + 3)); }
  const ticks = [...seen].sort((a, b) => a - b), times = [0];
  for (let i = 1; i < ticks.length; i++) { const g = ticks[i] - ticks[i - 1]; times.push(times[i - 1] + 0.17 * (g < 3 ? g : 2 + Math.log2(g - 1))); }
  const k = Math.min(1, 8 / (times[times.length - 1] || 1));
  return { live, ticks, times: times.map((t) => t * k), when: new Map(ticks.map((t, i) => [t, times[i] * k])), max: live.reduce((m, r) => (r.gain > m ? r.gain : m), 1n) };
}
const tickAt = ({ ticks, times }, s) => {
  if (s >= times[times.length - 1]) return ticks[ticks.length - 1];
  let i = 1; while (times[i] <= s) i++;
  return ticks[i - 1] + ((s - times[i - 1]) / (times[i] - times[i - 1])) * (ticks[i] - ticks[i - 1]);
};
// How long ago a ring was, in ordinary-speed ticks, however compressed the playback is.
const ageIn = (plan, r) => (plan.s - (plan.when.get(r.tick) ?? 1e9)) / 0.17;
const fold12 = (p) => { while (p > 26) p -= 12; while (p < -26) p += 12; return p; };
const inner = new Map(); // cast id -> [[pitch, share]...] for its first few rings
function voice(id) {
  if (!inner.has(id)) {
    const s = simulate(game.pool[id], game.parts), live = s.rings.filter((r) => !r.dead).slice(0, 12);
    inner.set(id, live.map((r) => pitchOf(...unkey(r.cell))));
  }
  return inner.get(id);
}
function sound(rings, max) {
  const top = [...rings].sort((a, b) => (a.gain < b.gain ? 1 : -1)).slice(0, 6), lm = Math.max(1, log10(max));
  for (const r of top) {
    const [q, s] = unkey(r.cell), p = pitchOf(q, s), v = (0.22 + 0.5 * (log10(r.gain) / lm)) / Math.sqrt(top.length), pan = px(q, s)[0] / 150;
    audio.ring(fold12(p), v, pan, 0);
    const part = game.board.bells[r.cell]?.part;
    if (game.pool[part]) voice(part).slice(1).forEach((o, i) => audio.ring(fold12(p + o), v * 0.55, pan, (i + 1) * 0.055));
  }
}

function strike() {
  if (ui.outro) return;
  if (ui.play) settle();
  ui.reply = null; ui.scrub = null; ui.idle = 0;
  if (!game.sim.total) { audio.thud(); ui.shake = [-2, 0.25]; return; }
  const res = game.strike(), plan = schedule(res.sim);
  ui.play = { ...res, ...plan, s: 0, i: 0, sum: 0n, floor: ui.reached };
  ui.fall = 0; ui.shown = 0n;
  save();
}
// The strike is over (or was cut short): hand over whatever it earned.
function settle() {
  const p = ui.play; ui.play = null;
  ui.shown = p.sim.total;
  ui.best = Math.max(ui.best, shaft.depth(log10(p.sim.total)));
  ui.reached = game.reached;
  // One strike can break several strata. Every one of them gets read out, in order.
  const said = [...(ui.lore?.next ?? [])];
  for (let i = p.before; i < p.after; i++) said.push(i);
  if (p.unison) said.push('secret');
  if (p.after > p.before || p.unison) ui.lore = { i: said[0], t: ui.time, next: said.slice(1) };
  game.refresh(); save();
  if (p.before < game.strata.length && p.after === game.strata.length) ui.outro = { t: 0 };
}

const touch = () => { ui.idle = 0; ui.shown = null; ui.fall = null; ui.scrub = null; if (ui.play) settle(); ui.shown = null; ui.reply = null; save(); };
const verbs = {
  any(device) { audio.wake(); if (device) ui.device = device; if (ui.outro && ui.outro.t > 2) ui.outro.t = Math.max(ui.outro.t, 11); },
  strike,
  act() {
    const h = hand(), [q, r] = ui.cur;
    if (h.slot !== undefined && !h.id) return verbs.cast(h.slot);
    if (game.at(q, r)) game.turn(q, r, 1);
    else if (!game.place(q, r, h.id, ui.rot)) { ui.shake = [ui.sel, 0.3]; audio.thud(); return; }
    audio.tick(game.at(q, r).rot); touch();
  },
  turn(by) {
    const b = game.at(...ui.cur);
    if (b) { game.turn(...ui.cur, by); audio.tick(b.rot + by); touch(); } else { ui.rot = (ui.rot + by + 6) % 6; audio.tick(ui.rot); }
  },
  lift() {
    const b = game.lift(...ui.cur);
    if (!b) return;
    const i = items().findIndex((x) => x.id === b.part);
    if (i >= 0) { ui.sel = i; ui.rot = b.rot; }
    audio.tick(-5); touch();
  },
  hammer() { game.hammer(...ui.cur); audio.tick(-3); touch(); },
  select(i) { if (i < items().length) { ui.sel = i; audio.tick(2); } },
  cycle(by) { const n = items().length; ui.sel = (ui.sel + by + n) % n; audio.tick(2); },
  cast(slot = game.shelf.findIndex((x) => !x)) {
    const before = game.board;
    if (slot < 0 || slot >= game.have.slots) return;
    if (!game.cast(slot)) { ui.shake = [game.have.parts.length + slot, 0.3]; audio.thud(); return; }
    ui.sel = game.have.parts.length + slot; ui.rot = 0; ui.fold = { board: before, slot, t: 0 };
    voice(game.shelf[slot]).forEach((p, i) => audio.ring(fold12(p), 0.12, 0, i * 0.04));
    touch();
  },
  unfold(slot = hand().slot) { if (slot !== undefined && game.unfold(slot)) { audio.tick(5); touch(); } },
  clear() { game.clear(); audio.tick(-7); touch(); },
  undo() { if (game.undo()) { audio.tick(-2); touch(); } },
  redo() { if (game.redo()) { audio.tick(0); touch(); } },
  mute() { ui.muted = !ui.muted; audio.mute(ui.muted); },
  scrub(by) { if (ui.play) settle(); ui.scrub = Math.max(0, Math.min(game.sim.ticks, (ui.scrub ?? (by > 0 ? 0 : game.sim.ticks)) + by)); ui.reply = null; },
  strata(by) { if (game.reached) ui.picked = Math.max(-1, Math.min(game.reached - 1, ui.picked + by)); },
  nudge(dx, dy) {
    const [q, r] = ui.cur, R = game.board.radius;
    if (dx) { if (inside(q + dx, r, R)) ui.cur = [q + dx, r]; return; }
    const x = px(q, r)[0], row = cells(R).filter(([, b]) => b === r + dy);
    if (row.length) ui.cur = row.reduce((a, c) => (Math.abs(px(...c)[0] - x + 0.1) < Math.abs(px(...a)[0] - x + 0.1) ? c : a));
  },
  steer(x, y) {
    let best = 0;
    UNIT.forEach(([a, b], i) => { if (a * x + b * y > UNIT[best][0] * x + UNIT[best][1] * y) best = i; });
    const [q, r] = [ui.cur[0] + DIRS[best][0], ui.cur[1] + DIRS[best][1]];
    if (inside(q, r, game.board.radius)) ui.cur = [q, r];
  },
  pointer(kind, x, y) {
    ui.mouse = [x, y];
    const c = cellAt(x, y), [hx, hy] = hammerXY();
    const onHammer = Math.hypot(x - hx, y - hy) < 8;
    if (kind === 'move') {
      ui.device = 'mouse';
      if (c) ui.cur = c;
      ui.over = { cell: c, hammer: onHammer };
      ui.picked = shaft.stratumAt(x, y); if (ui.picked >= ui.reached) ui.picked = -1;
      if (ui.scrubbing) scrubTo(x);
      canvas.style.cursor = onHammer || itemUnder(x, y) >= 0 ? 'pointer' : 'default';
      return;
    }
    if (ui.outro) return;
    const it = itemUnder(x, y), item = items()[it];
    if (kind === 'alt') {
      if (item?.slot !== undefined) verbs.unfold(item.slot);
      else if (c) { ui.cur = c; verbs.lift(); }
      return;
    }
    if (kind === 'down') {
      if (y > TL.y - TL.h - 4 && y < TL.y + 8 && x > TL.x - 8 && x < TL.x + TL.w + 8) { ui.scrubbing = true; if (ui.play) settle(); scrubTo(x); return; }
      if (item) { if (item.slot !== undefined && !item.id) verbs.cast(item.slot); else verbs.select(it); return; }
      if (onHammer) ui.drag = { hammer: true, x, y };
      else if (c) { ui.cur = c; ui.drag = { from: c, bell: game.at(...c), x, y }; }
      return;
    }
    // up
    if (ui.scrubbing) { ui.scrubbing = false; return; }
    const d = ui.drag; ui.drag = null;
    if (!d) return;
    const moved = Math.hypot(x - d.x, y - d.y) > 8;
    if (d.hammer) { if (!moved) strike(); else if (c) { ui.cur = c; verbs.hammer(); } }
    else if (d.bell && moved) {
      if (c) game.move(d.from, c); else { ui.cur = d.from; verbs.lift(); return; }
      audio.tick(1); touch();
    } else if (c) { ui.cur = c; verbs.act(); }
  },
};
const itemUnder = (x, y) => items().findIndex((_, i) => { const b = itemAt(i); return x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h; });
const scrubTo = (x) => { ui.scrub = Math.max(0, Math.min(1, (x - TL.x) / TL.w)) * game.sim.ticks; ui.reply = null; };
const poll = listen(canvas, (fx, fy) => [fx * VW, fy * VH], verbs);

// --- update
const lines = (i) => (i === 'secret' ? script.secret : game.strata[i]);
const readTime = (i) => 3.8 + (lines(i).ringers.length + lines(i).survey.length) / 30;
function update(dt) {
  ui.time += dt; ui.idle += dt;
  if (ui.lore) {
    if (ui.play || ui.outro) ui.lore.t += dt; // wait to be read
    else if (ui.lore.next.length && ui.time - ui.lore.t > readTime(ui.lore.i)) ui.lore = { i: ui.lore.next[0], t: ui.time, next: ui.lore.next.slice(1) };
  }
  ui.shake[1] = Math.max(0, ui.shake[1] - dt);
  if (ui.fold && (ui.fold.t += dt * 2.6) >= 1) ui.fold = null;
  const p = ui.play;
  if (p) {
    p.s += dt;
    const t = tickAt(p, p.s);
    while (p.i < p.live.length && p.live[p.i].tick <= t + 1e-6) {
      const now = p.live[p.i].tick, group = [];
      while (p.i < p.live.length && p.live[p.i].tick === now) { group.push(p.live[p.i]); p.sum += p.live[p.i].gain; p.i++; }
      sound(group, p.max);
      ui.shown = p.sum;
    }
    const goal = shaft.depth(log10(ui.shown));
    ui.fall += (goal - ui.fall) * Math.min(1, dt * 9);
    while (ui.reached < game.reached && log10(ui.shown) >= shaft.logs[ui.reached]) ui.reached++;
    if (p.s > p.times[p.times.length - 1] + 0.7) {
      settle();
      if (p.before >= script.answerFrom && !ui.outro) ui.reply = { ...p, s: -0.5, i: 0, k: Math.max(1, Math.min(2, 5 / p.times[p.times.length - 1])) };
    }
  } else if (ui.fall !== null && ui.idle > 1) { ui.fall += -ui.fall * dt * 0.6; if (ui.fall < 2) ui.fall = null; }
  const a = ui.reply;
  if (a) {
    a.s += dt / a.k;
    const t = a.s < 0 ? -1 : tickAt(a, a.s);
    while (a.i < a.live.length && a.live[a.i].tick <= t + 1e-6) {
      const r = a.live[a.i++], [q, s] = unkey(r.cell);
      if (a.i <= 60) audio.answer(fold12(pitchOf(-q, -s)), 0.2, -px(q, s)[0] / 150);
    }
    if (a.s > a.times[a.times.length - 1] + 1.2) ui.reply = null;
  }
  if (ui.outro && (ui.outro.t += dt) > 13) ui.outro = null;
}

// --- drawing
const at = (q, r) => { const [x, y] = px(q, r); return [BX + x, BY + y]; };
const along = (f, t) => {
  const u = Math.max(0, Math.min(1, (t - f.start) / Math.max(1e-6, f.end - f.start))) * (f.path.length - 1), i = Math.min(f.path.length - 2, Math.floor(u));
  const [a, b] = [at(...f.path[i]), at(...f.path[i + 1])], k = u - i;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
};
const sprite = (img, x, y) => ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2));

function drawFrame() {
  const { board, sim } = game, busy = ui.play || ui.scrub !== null;
  const t = ui.play ? tickAt(ui.play, ui.play.s) : ui.scrub;
  const age = (r) => (ui.play ? ageIn(ui.play, r) : (t - r.tick) * Math.min(1, 40 / Math.max(1, sim.ticks)));
  // Once kin is in hand, the cell under the cursor shows which others share its colour.
  const pointed = !ui.play && (ui.device !== 'mouse' || (ui.over?.cell && !ui.over.hammer));
  const like = pointed && game.have.parts.includes('kin') ? pitchClass(...ui.cur) : -1;
  for (const [q, r] of cells(board.radius)) sprite(cellSprite(pitchClass(q, r), ui.cur[0] === q && ui.cur[1] === r && !ui.play, pitchClass(q, r) === like), ...at(q, r));

  const ringAt = new Map();
  for (const r of sim.rings) if (!r.dead) { if (!ringAt.has(r.cell)) ringAt.set(r.cell, []); ringAt.get(r.cell).push(r); }
  const lateBlow = new Set(sim.rings.filter((r) => r.dead).map((r) => r.cell + '@' + r.tick));

  // Ghost: where sound will go, always visible, with motes that keep real time.
  const few = sim.flights.slice(0, 260), loop = !busy && !ui.reply && sim.ticks > 0 && sim.ticks < 90 ? ((ui.time * 4.5) % (sim.ticks + 5)) : -1;
  for (const f of few) {
    if (f.link) {
      const [a, b] = [at(...f.path[0]), at(...f.path[1])], n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5);
      ctx.fillStyle = hot(pitchClass(...f.path[0]), 0.6, 0.5);
      for (let i = 2; i < n - 1; i++) ctx.fillRect(Math.round(a[0] + ((b[0] - a[0]) * i) / n), Math.round(a[1] + ((b[1] - a[1]) * i) / n), 1, 1);
      continue;
    }
    const [x0, y0] = at(...f.path[0]), [x1, y1] = at(...f.path[f.path.length - 1]), [ux, uy] = UNIT[f.dir];
    const len = Math.hypot(x1 - x0, y1 - y0) - (f.out ? 20 : 11), dead = lateBlow.has(key(...f.path[f.path.length - 1]) + '@' + f.end);
    ctx.fillStyle = dead ? UI.line : busy ? UI.line : UI.dim;
    for (let d = 16; d < len; d += 4) ctx.fillRect(Math.round(x0 + ux * d), Math.round(y0 + uy * d), 1, 1);
    if (dead) { const x = Math.round(x0 + ux * (len - 2)), y = Math.round(y0 + uy * (len - 2)); ctx.fillStyle = UI.faint; for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]]) ctx.fillRect(x + a, y + b, 1, 1); }
    if (loop >= f.start && loop <= f.end) { const [x, y] = along(f, loop); ctx.fillStyle = dead ? UI.dim : UI.warm; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); }
  }

  for (const k in board.bells) {
    const b = board.bells[k], [q, r] = unkey(k), rs = ringAt.get(k);
    if (ui.drag?.bell && key(...ui.drag.from) === k && Math.hypot(ui.mouse[0] - ui.drag.x, ui.mouse[1] - ui.drag.y) > 8) continue;
    // Grey means it cannot ring again this strike, so a bell with a ring left in it stays bronze.
    const part = game.parts[b.part], used = busy && rs ? rs.filter((x) => age(x) > 1.2).length : 0;
    const spent = used >= (part.twice ? 2 : 1);
    sprite(bell(part, b.rot, { state: !rs || spent ? 'silent' : 'bronze', hue: hueOf(pitchClass(q, r)), used }), ...at(q, r));
  }
  if (like >= 0) for (const [q, r] of cells(board.radius)) {
    if (pitchClass(q, r) !== like || (q === ui.cur[0] && r === ui.cur[1])) continue;
    ctx.strokeStyle = hot(like, 0.8); hexPath(ctx, ...at(q, r), 0.92); ctx.stroke();
  }
  if (busy) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [k, rs] of ringAt) for (const r of rs) {
      const a = age(r); if (a < -0.02 || a > 2.4) continue;
      const [q, s] = unkey(k); ctx.globalAlpha = Math.exp(-Math.max(0, a) * 1.5);
      sprite(glowSprite(hueOf(pitchClass(q, s))), ...at(q, s));
    }
    ctx.restore();
    const lm = Math.max(1, log10(sim.rings.reduce((m, r) => (!r.dead && r.loud > m ? r.loud : m), 1n)));
    for (const f of few) {
      if (t < f.start || t > f.end) continue;
      const [x, y] = along(f, t), pc = pitchClass(...f.path[0]), s = 1 + Math.round(2 * (log10(f.sum) / lm));
      ctx.fillStyle = hot(pc, 0.85);
      ctx.fillRect(Math.round(x) - s, Math.round(y), s * 2 + 1, 1); ctx.fillRect(Math.round(x), Math.round(y) - s, 1, s * 2 + 1);
      if (s > 1) ctx.fillRect(Math.round(x) - s + 1, Math.round(y) - s + 1, s * 2 - 1, s * 2 - 1);
    }
  }
  if (ui.reply) {
    ctx.save();
    for (const r of ui.reply.live) {
      const a = ageIn(ui.reply, r); if (a < 0 || a > 3.5) continue;
      const [q, s] = unkey(r.cell); ctx.globalAlpha = 0.8 * Math.exp(-a * 0.9);
      const [x, y] = at(-q, -s);
      ctx.strokeStyle = css(0.88, 0.02, 220); hexPath(ctx, x, y, 0.78 - a * 0.05); ctx.stroke();
      ctx.globalAlpha *= 0.35; ctx.fillStyle = css(0.88, 0.02, 220); ctx.fill();
    }
    ctx.restore();
  }
  drawHand();
  const [hx, hy] = ui.drag?.hammer ? ui.mouse : hammerXY();
  const hit = ui.play ? Math.max(0, 1 - ui.play.s * 6) * 4 : ui.over?.hammer && ui.device === 'mouse' ? -1 : Math.round(Math.sin(ui.time * 2.2) * 0.8);
  const sx = ui.shake[0] === -2 && ui.shake[1] ? Math.round(Math.sin(ui.time * 70) * 2) : 0;
  sprite(hammerSprite(), hx + sx, hy + hit);
}

function drawHand() {
  if (ui.play) return;
  const h = hand(), [x, y] = at(...ui.cur);
  if (ui.drag?.bell) { const b = ui.drag.bell; if (Math.hypot(ui.mouse[0] - ui.drag.x, ui.mouse[1] - ui.drag.y) > 8) sprite(bell(game.parts[b.part], b.rot, { hue: 0 }), ...ui.mouse); return; }
  const near = ui.device !== 'mouse' || (ui.over?.cell && !ui.over.hammer);
  if (!near || ui.drag?.hammer) return;
  if (!game.at(...ui.cur) && h.id) { ctx.globalAlpha = 0.45; sprite(bell(game.parts[h.id], ui.rot, { state: game.canHang(...ui.cur, h.id) ? 'bronze' : 'silent', hue: hueOf(pitchClass(...ui.cur)) }), x, y); ctx.globalAlpha = 1; }
  ctx.strokeStyle = ui.device === 'mouse' ? UI.dim : UI.bright; hexPath(ctx, x, y, 0.98); ctx.stroke();
}

function drawTray() {
  items().forEach((it, i) => {
    const b = itemAt(i), on = i === ui.sel, over = ui.device === 'mouse' && itemUnder(...ui.mouse) === i;
    const dx = ui.shake[0] === i && ui.shake[1] ? Math.round(Math.sin(ui.time * 60) * 2) : 0;
    if (it.slot === undefined) {
      if (on) { ctx.fillStyle = UI.cellHi; ctx.fillRect(b.x - 4, b.y, b.w, b.h); ctx.fillStyle = UI.bright; ctx.fillRect(b.x - 4, b.y, 1, b.h); }
      sprite(bell(game.parts[it.id], on ? ui.rot : 0, { size: 0.62, hue: 200 }), b.x + 12, b.y + 10);
      text(ctx, it.id, b.x + 32, b.y + 7, on ? UI.bright : over ? UI.text : UI.dim);
    } else {
      const cx = b.x + 18 + dx, cy = b.y + 19;
      ctx.strokeStyle = on ? UI.bright : over ? UI.dim : UI.line; hexPath(ctx, cx, cy, 0.86); ctx.stroke();
      if (it.id && !(ui.fold && ui.fold.slot === it.slot)) sprite(bell(game.parts[it.id], on ? ui.rot : 0, { size: 0.9 }), cx, cy);
      else if (game.canCast()) { ctx.fillStyle = UI.faint; ctx.fillRect(cx - 1, cy - 1, 3, 3); }
    }
  });
  // One mark for every cast bell the frame will bear, filled as they are hung.
  for (let i = 0; i < game.have.hang; i++) {
    const x = 19 + i * 11, full = i < game.hung(); hexPath(ctx, x, 200, 0.2);
    ctx.strokeStyle = full ? UI.bright : UI.dim; ctx.stroke(); if (full) { ctx.fillStyle = UI.text; ctx.fill(); }
  }
  if (ui.fold) {
    const { board, slot, t } = ui.fold, b = itemAt(game.have.parts.length + slot), e = t * t * (3 - 2 * t);
    for (const k in board.bells) {
      const [x, y] = at(...unkey(k)), bb = board.bells[k];
      sprite(bell(game.parts[bb.part], bb.rot, { size: Math.max(0.25, Math.round((1 - e * 0.75) * 8) / 8), hue: 0 }), x + (b.x + 18 - x) * e, y + (b.y + 19 - y) * e);
    }
  }
}

function drawReadout() {
  const { sim } = game;
  if (ui.shown !== null && ui.shown > 0n) text(ctx, show(ui.shown), BX, 282, ui.play ? UI.bright : UI.text, { k: 2, align: 0.5 });

  // Timeline: loudness of every tick, log scale. Marks below the line are sound that came too late.
  const span = Math.max(sim.ticks, 1), xOf = (t) => TL.x + (t / span) * TL.w, by = new Map();
  let top = 1;
  for (const r of sim.rings) {
    const e = by.get(r.tick) || { l: 0, pc: 0, dead: false };
    if (r.dead) e.dead = true; else { const l = log10(r.gain) + 0.4; if (l > e.l) { e.l = l; e.pc = pitchClass(...unkey(r.cell)); } top = Math.max(top, l); }
    by.set(r.tick, e);
  }
  const now = ui.play ? tickAt(ui.play, ui.play.s) : ui.scrub;
  ctx.fillStyle = UI.line; ctx.fillRect(TL.x, TL.y, TL.w + 1, 1);
  if (sim.ticks > 0) {
    if (sim.ticks <= 60) { ctx.fillStyle = UI.faint; for (let t = 0; t <= sim.ticks; t++) ctx.fillRect(Math.round(xOf(t)), TL.y, 1, 2); }
    for (const [t, e] of by) {
      const x = Math.round(xOf(t)), h = Math.max(1, Math.round((e.l / top) * (TL.h - 4)));
      const past = now !== null && now >= t;
      if (e.l) { ctx.fillStyle = past ? hot(e.pc, 0.75) : UI.faint; ctx.fillRect(x - 1, TL.y - h, 3, h); }
      if (e.dead) { ctx.fillStyle = UI.dim; ctx.fillRect(x, TL.y + 3, 1, 2); }
    }
    if (now !== null) { ctx.fillStyle = UI.bright; ctx.fillRect(Math.round(xOf(Math.min(now, sim.ticks))), TL.y - TL.h, 1, TL.h + 4); }
  }

  // The bell under the cursor, as arithmetic.
  const over = ui.device !== 'mouse' || ui.over?.cell;
  const rs = over ? sim.rings.filter((r) => r.cell === key(...ui.cur) && !r.dead) : [];
  if (rs.length && !ui.play) {
    const s = rs.slice(0, 2).map((r) => {
      const each = r.blows.length <= 4 ? r.blows.map((b) => show(b.sum)).join(' + ') : show(r.sum);
      const blow = r.n > 1 ? (r.n <= 4 ? `(${each})` : each) + ` \u00d7 ${r.n}` : each, cast = game.parts[game.board.bells[r.cell].part].response;
      if (cast) return `${blow} \u00d7 ${show(cast.total)}${r.n > 1 ? '^' + r.n : ''} = ${show(r.gain)}`;
      return r.n > 1 ? `${blow} = ${show(r.loud)}` : blow;
    }).join('    ');
    text(ctx, s, BX, 301, UI.text, { align: 0.5 });
  }
}

function drawLore() {
  const pick = ui.picked >= 0 ? ui.picked : ui.lore?.i;
  if (pick === undefined || (ui.play && ui.picked < 0)) return;
  const e = lines(pick);
  let n = ui.picked >= 0 ? 1e9 : Math.floor((ui.time - ui.lore.t - 0.3) * 42), y = 8;
  for (const [s, c] of [[e.ringers, UI.warm], [e.survey, UI.cool]]) {
    for (const line of wrap(s, 340)) { if (n > 0) text(ctx, line.slice(0, n), 126, y, c); n -= line.length; y += 11; }
    n -= 14; y += 2;
  }
  const r = game.records[pick];
  if (r && ui.picked >= 0) text(ctx, `bells ${r.metal}   ticks ${r.ticks}`, SX, 349, UI.text);
}

const HINTS = {
  mouse: ['click place, turn', 'drag move', 'right click lift', 'space strike', 'z undo', 'c cast'],
  keys: ['wasd move', 'e place, turn', 'x lift', 'h hammer', 'tab choose', 'space strike', 'c cast'],
  pad: ['A place, turn', 'B lift', 'X hammer', 'Y strike', 'LB RB choose', 'LT RT time', 'start cast'],
};
const READ = { mouse: 'point here to read', keys: '[ ] read', pad: 'right stick read' };
function drawHints() {
  const s = HINTS[ui.device].filter((h) => !h.endsWith('cast') || game.have.slots).join('    ');
  text(ctx, s, BX, 347, UI.faint, { align: 0.5 });
  if (ui.reached && ui.picked < 0) text(ctx, READ[ui.device], SX, 349, UI.faint);
}

// The view from further up.
function drawOutro() {
  const u = ui.outro.t, zoom = Math.max(0, Math.min(1, (u - 1.2) / 5)), e = zoom * zoom * (3 - 2 * zoom), k = 1 - e * 0.87, back = Math.max(0, Math.min(1, (u - 11) / 2));
  ctx.fillStyle = UI.void; ctx.globalAlpha = Math.min(1, u / 1.2) * (1 - back); ctx.fillRect(0, 0, VW, VH);
  const R = game.board.radius, pitch = R * 2 + 3;
  ctx.save();
  ctx.translate(BX + (VW / 2 - BX) * e, BY + (VH / 2 - BY) * e); ctx.scale(k, k);
  for (const [a, b] of cells(3)) {
    const d = Math.max(Math.abs(a), Math.abs(b), Math.abs(a + b)), [ox, oy] = [(a + b / 2) * pitch * CW * 0.92, b * pitch * CH * 0.96];
    const pulse = Math.max(0, 1 - Math.abs(u - 5.6 - d * 0.7) * 1.4), seen = d === 0 ? 1 : Math.min(1, Math.max(0, zoom * 3 - d * 0.6));
    ctx.globalAlpha = seen * (1 - back) * Math.min(1, u);
    for (const [q, r] of cells(R)) {
      const [x, y] = px(q, r), bb = game.board.bells[key(q, r)];
      sprite(cellSprite(pitchClass(q, r), pulse > 0.3), ox + x, oy + y);
      if (bb) sprite(bell(game.parts[bb.part], (bb.rot + d * 3) % 6, { state: d === 0 || pulse > 0.1 ? 'bronze' : 'silent', hue: 0 }), ox + x, oy + y);
    }
    ctx.strokeStyle = pulse > 0 ? css(0.6 + pulse * 0.35, 0.05, 80) : UI.faint; ctx.lineWidth = 6;
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const t = (i * Math.PI) / 3; ctx.lineTo(ox + Math.cos(t) * (R + 0.85) * CW, oy + Math.sin(t) * (R + 0.85) * CW); } ctx.closePath(); ctx.stroke(); ctx.lineWidth = 1;
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

let last = performance.now(), tolled = -1;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  poll(now / 1000); update(dt);
  ctx.globalAlpha = 1; ctx.fillStyle = UI.void; ctx.fillRect(0, 0, VW, VH);
  shaft.draw(ctx, { falling: ui.fall, best: ui.best, picked: ui.picked, reached: ui.reached, t: ui.time });
  drawFrame(); drawTray(); drawReadout(); drawLore(); drawHints();
  if (ui.outro) {
    drawOutro();
    const ring = Math.floor((ui.outro.t - 5.6) / 0.7);
    if (ring !== tolled && ring >= 0 && ring <= 3) { tolled = ring; [0, 7, -5, 3].slice(0, ring + 1).forEach((p) => audio.answer(p - 12, 0.4, 0)); }
  } else tolled = -1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// For poking at. tocsin.game is the live state; tocsin.reset() starts over.
window.tocsin = { game, ui, simulate, verbs, reset() { localStorage.removeItem(SAVE); location.reload(); } };
