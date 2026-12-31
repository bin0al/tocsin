import { Game, RULES } from './game.js';
import { simulate } from './sim.js';
import { DIRS, cells, dist, key, unkey, pitchOf, pitchClass, holds } from './hex.js';
import { UI, css, hueOf } from './color.js';
import { bell, drawBeads, cellSprite, glowSprite, hammerSprite, hexPath, hexCorners, layers, px, hot, UNIT, CW, CH } from './art.js';
import { text, width, wrap } from './font.js';
import { log10, show, forms } from './num.js';
import { Shaft, X as SX, W as SW, TOP } from './shaft.js';
import { Valley, drawSign } from './valley.js';
import { listen } from './input.js';
import { coarse, buttons, BAR } from './touch.js';
import * as audio from './audio.js';

const VW = 640, VH = 360, BX = 296, BY = 164, SAVE = 'tocsin.save';
const TL = { x: 152, y: 334, w: 288, h: 22 };
const stage = document.getElementById('stage'), canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
// A phone held upright gets the game on its side, as large as the screen allows, until it is turned.
let turned = false;
const fit = () => {
  const touch = coarse.matches; turned = touch && innerWidth < 600 && innerHeight > innerWidth; stage.classList.toggle('turned', turned);
  const w = (turned ? innerHeight : innerWidth) - (touch ? BAR : 0), h = turned ? innerWidth : innerHeight;
  const d = devicePixelRatio || 1, raw = Math.min((w * d) / VW, (h * d) / VH), s = (raw >= 1 && !touch ? Math.floor(raw) : raw) / d;
  canvas.style.width = VW * s + 'px'; canvas.style.height = VH * s + 'px';
};
addEventListener('resize', fit); coarse.addEventListener('change', fit); fit();

const load = (f) => fetch(new URL('../data/' + f, import.meta.url)).then((r) => r.json());
const [partList, ...scripts] = await Promise.all(['parts.json', 'strata.json', 'shaft2.json'].map(load));
// Each shaft keeps its own save. The first has the key it always had.
const fresh = new URLSearchParams(location.search).has('fresh'), keyFor = (i) => SAVE + (i ? '.shaft' + (i + 1) : '');
const stored = (k) => { try { return fresh ? null : localStorage.getItem(k); } catch { return null; } };
const store = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };
function dig(i) {
  let saved = null;
  try { saved = JSON.parse(stored(keyFor(i))); } catch { /* unreadable save: start again */ }
  if (saved && saved.rules !== RULES) store(keyFor(i) + '.v' + saved.v + (saved.rules ? 'r' + saved.rules : ''), JSON.stringify(saved));
  return new Game(partList, scripts[i], saved);
}
// The further shafts open once the first has been to the bottom. What was found in secret up there is known down here too.
const carry = () => { const { secret } = scripts[0]; if (games[0].secret && !scripts[1].start.parts.includes(secret.part)) scripts[1].start.parts.push(secret.part); };
const games = [dig(0)];
carry(); games.push(dig(1));
const further = () => games[0].reached === games[0].strata.length;
let been = stored(SAVE + '.at'), here = further() && been === '1' ? 1 : 0;
let game = games[here], shaft = new Shaft(game);
const save = () => store(keyFor(here), JSON.stringify(game.dump()));

const ui = {
  time: 0, device: coarse.matches ? 'touch' : 'mouse', cur: [...game.board.hammer], mouse: [0, 0], sel: 0, rot: 0, drag: null, scrub: null, scrubbing: false,
  play: null, reply: null, fold: null, outro: null, shake: [-1, 0], picked: -1, lore: null, muted: false,
  reached: game.reached, best: Math.max(shaft.depth(log10(game.best)), game.reached * shaft.band), next: false, // what was won stays lit, whatever it asks for now
  fall: null, shown: null, idle: 0,
  balk: [null, 0], say: ['', 0], peek: [-1, 0], valley: null, after: 0,
};
const SIGN = { x: 24, y: 334 }, onSign = (x, y) => further() && x > 8 && x < 100 && y > 318 && y < 350;
function enter(i) {
  save(); here = i; carry(); game = games[i]; game.refresh(); shaft = new Shaft(game); store(SAVE + '.at', been = String(i));
  Object.assign(ui, {
    cur: [...game.board.hammer], sel: 0, rot: 0, drag: null, scrub: null, scrubbing: false, over: null, play: null, reply: null, fold: null, shake: [-1, 0], picked: -1, lore: null,
    reached: game.reached, best: Math.max(shaft.depth(log10(game.best)), game.reached * shaft.band), next: false, fall: null, shown: null, idle: 0, balk: [null, 0], say: ['', 0], peek: [-1, 0], after: 0,
  });
}
// Going up to look before the last find has been answered brings the answer with it, once.
const lookUp = (peal = ui.after > 0) => { ui.after = 0; ui.valley = new Valley(games, here, { mid: [BX, BY], size: [VW, VH], peal }); ui.drag = null; ui.scrubbing = false; };

// --- what can be held
const items = () => [...game.have.parts.map((id) => ({ id })), ...Array.from({ length: game.shelf.length }, (_, slot) => ({ slot, id: game.shelf[slot] }))];
const hand = () => items()[ui.sel] ?? items()[0];
const itemAt = (i) => {
  const n = game.have.parts.length;
  if (i < n) return { x: 12, y: 14 + i * 22, w: 92, h: 21 };
  const s = i - n;
  return { x: 12 + (s % 3) * 38, y: 208 + Math.floor(s / 3) * 50, w: 37, h: 48 };
};
const cellAt = (x, y) => {
  const r = Math.round((y - BY) / CH), q = Math.round((x - BX - r * (CW / 2)) / CW);
  let best = null, bd = 21;
  for (const [a, b] of [[q, r], ...DIRS.map(([i, j]) => [q + i, r + j])]) {
    const [cx, cy] = px(a, b), d = Math.hypot(x - BX - cx, y - BY - cy);
    if (d < bd && holds(a, b, game.have)) { bd = d; best = [a, b]; }
  }
  return best;
};
// The two limits on cast bells: how many the frame bears, and how deep they may sit in each other.
const METER = { y: 200, hang: 19, nest: 112 };
const meterAt = (x, y) => (Math.abs(y - METER.y) > 9 || !game.have.slots ? null : x > 8 && x < 14 + game.have.hang * 11 ? 'hang' : Math.abs(x - METER.nest) < 11 ? 'nest' : null);
// A limit names itself in the same words whether it is pointed at or has just refused something.
const limit = {
  hang: () => `cast bells on the frame: ${game.hung()} of ${game.have.hang}`,
  nest: () => (depth() > game.have.nest ? `it would be ${depth()} layers deep, and the limit is ${game.have.nest}` : `layers if cast now: ${depth()} of ${game.have.nest}`),
  shelf: () => `cast bells on the shelf: ${game.shelf.filter(Boolean).length} of ${game.have.slots}`,
};
const SWAP = { mouse: 'right click one to swap', touch: 'hold one to swap', keys: 'choose one, v swap', pad: 'choose one, press right stick to swap' };
const AGAIN = { mouse: 'right click', touch: 'hold', keys: 'press v', pad: 'press right stick' };
const UNDO = { mouse: 'z undo', touch: 'undo', keys: 'z undo', pad: 'back undo' };
const say = (...parts) => { ui.say = [parts.filter(Boolean).join('    '), 4]; ui.asked = null; };
const refuse = (what, slot, how) => { ui.shake = [slot, 0.3]; ui.balk = [what, 0.6]; say(`${what === 'hang' ? 'cannot hang' : 'cannot cast'}: ${limit[what]()}`, how); ui.say[1] = 6; audio.thud(); };
const depth = () => (Object.keys(game.board.bells).length ? game.nestOf(game.board) : 0);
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
    const part = game.board.bells[r.cell]?.part;
    if (!part) { audio.answer(fold12(p) + 12, v * 0.5, pan); continue; } // one of the frame's own, with no mouth to speak from
    audio.ring(fold12(p), v, pan, 0);
    if (game.pool[part]) voice(part).slice(1).forEach((o, i) => audio.ring(fold12(p + o), v * 0.55, pan, (i + 1) * 0.055));
  }
}

function strike() {
  if (ui.outro) return;
  if (ui.play) settle();
  ui.reply = null; ui.scrub = null; ui.idle = 0; ui.say[1] = 0;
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
  if (game.moved) { ui.fold = { ...game.moved, t: 0 }; game.moved = null; ui.drag = null; ui.sel = Math.min(ui.sel, items().length - 1); }
  onFrame();
  if (p.before < game.strata.length && p.after === game.strata.length) if (here) ui.after = said.reduce((s, i) => s + readTime(i), 4); else ui.outro = { t: -2.5 }; // first, a moment to see what the strike came to
}

// The cursor stays on a cell the frame still has.
const onFrame = () => { if (!holds(...ui.cur, game.have)) ui.cur = [...game.board.hammer]; };
const touch = () => { ui.idle = 0; ui.say[1] = ui.peek[1] = 0; ui.shown = null; ui.fall = null; ui.scrub = null; if (ui.play) settle(); ui.shown = null; ui.reply = null; save();
  // The widest frame reaches up under a stratum's lines. Once they have had time to be read, building clears them.
  if (game.have.radius > 2 && ui.lore && !ui.lore.next.length && ui.time - ui.lore.t > readTime(ui.lore.i)) ui.lore = null;
};
// One step that way, or across the gap if the frame has one there.
const walk = ([dq, dr]) => { for (let [q, r] = ui.cur; dist(q, r) <= game.have.radius;) { q += dq; r += dr; if (holds(q, r, game.have)) { ui.cur = [q, r]; return; } } };
const ALL = -3; // every slot shakes at once
const verbs = {
  any(device) { audio.wake(); if (device) ui.device = device; if (ui.outro && ui.outro.t > 2) ui.outro.t = Math.max(ui.outro.t, 11); },
  strike,
  act() {
    const h = hand(), [q, r] = ui.cur;
    if (h.slot !== undefined && !h.id) return verbs.cast(h.slot);
    if (game.at(q, r)) { game.turn(q, r, 1); ui.rot = game.at(q, r).rot; } // the next bell faces like the last one handled
    else if (!game.free(q, r)) return audio.thud();
    else if (!game.place(q, r, h.id, ui.rot)) return refuse('hang', ui.sel);
    audio.tick(game.at(q, r).rot); touch();
  },
  turn(by) {
    const b = game.at(...ui.cur);
    if (b) { game.turn(...ui.cur, by); ui.rot = game.at(...ui.cur).rot; audio.tick(b.rot + by); touch(); } else { ui.rot = (ui.rot + by + 6) % 6; audio.tick(ui.rot); }
  },
  lift() {
    const b = game.lift(...ui.cur);
    if (!b) return;
    const i = items().findIndex((x) => x.id === b.part);
    if (i >= 0) { ui.sel = i; ui.rot = b.rot; }
    audio.tick(-5); touch();
  },
  hammer() { game.hammer(...ui.cur); audio.tick(-3); touch(); },
  select(i) { if (i < items().length) { ui.sel = i; ui.peek = [i, 4]; audio.tick(2); } },
  cycle(by) { const n = items().length; ui.sel = (ui.sel + by + n) % n; ui.peek = [ui.sel, 4]; audio.tick(2); },
  cast(slot = game.shelf.findIndex((x) => !x)) {
    const before = game.board;
    if (!game.have.slots || slot >= game.have.slots) return;
    if (depth() > game.have.nest) return refuse('nest', slot < 0 ? ALL : game.have.parts.length + slot);
    if (slot < 0) return refuse('shelf', ALL, game.canCast() && SWAP[ui.device]);
    if (!game.cast(slot)) { ui.shake = [game.have.parts.length + slot, 0.3]; audio.thud(); return; }
    ui.sel = game.have.parts.length + slot; ui.rot = 0; ui.fold = { board: before, slot, t: 0 };
    voice(game.shelf[slot]).forEach((p, i) => audio.ring(fold12(p), 0.12, 0, i * 0.04));
    touch();
  },
  unfold(slot = hand().slot) {
    const before = game.board, places = game.shelf, id = game.shelf[slot];
    const did = slot !== undefined && game.unfold(slot, ui.say[1] > 0 && ui.asked === id); // asked, and the question is still up
    if (!did) return;
    if (did === 'shown' || did === 'kept') {
      if (did === 'shown') { audio.tick(5); touch(); } else audio.thud();
      const put = game.shelf.findIndex((x, i) => x !== places[i]), inTheWay = did === 'kept' && Object.keys(before.bells).length;
      if (put >= 0) ui.fold = { board: before, slot: put, t: 0 };
      say('this frame cannot remake it, so the shelf keeps it', `${AGAIN[ui.device]} again to ${inTheWay ? 'open it anyway' : 'let it go'}`);
      ui.say[1] = 8; ui.asked = id;
      return;
    }
    audio.tick(5); touch();
    if (did === 'swapped') ui.fold = { board: before, slot, t: 0 };
    if (ui.asked === id) { ui.asked = null; if (did === 'opened') return say('it is off the shelf', UNDO[ui.device]); }
    if (did === 'swapped') say('the frame and the shelf changed places', UNDO[ui.device]);
    if (did === 'replaced') say('this took the place of the board on the frame', UNDO[ui.device]);
  },
  clear() { game.clear(); audio.tick(-7); touch(); },
  undo() { if (game.undo()) { audio.tick(-2); touch(); } },
  redo() { if (game.redo()) { audio.tick(0); touch(); } },
  frames() { if (!further() || ui.outro) return; if (ui.play) settle(); audio.tick(-5); lookUp(); },
  leave() {},
  mute() { ui.muted = !ui.muted; audio.mute(ui.muted); },
  scrub(by) { if (ui.play) settle(); ui.scrub = Math.max(0, Math.min(game.sim.ticks, (ui.scrub ?? (by > 0 ? 0 : game.sim.ticks)) + by)); ui.reply = null; },
  strata(by) {
    const to = Math.max(-1, Math.min(game.reached, (ui.next ? game.reached : ui.picked) + by));
    ui.next = to === game.reached; ui.picked = ui.next ? -1 : to;
  },
  nudge(dx, dy) {
    const [q, r] = ui.cur, { radius: R, gone } = game.have;
    if (dx) return walk([dx, 0]);
    const x = px(q, r)[0], row = cells(R, gone).filter(([, b]) => b === r + dy);
    if (row.length) ui.cur = row.reduce((a, c) => (Math.abs(px(...c)[0] - x + 0.1) < Math.abs(px(...a)[0] - x + 0.1) ? c : a));
  },
  steer(x, y) {
    let best = 0;
    UNIT.forEach(([a, b], i) => { if (a * x + b * y > UNIT[best][0] * x + UNIT[best][1] * y) best = i; });
    walk(DIRS[best]);
  },
  pointer(kind, x, y, device = 'mouse') {
    const finger = device === 'touch';
    if (kind === 'cancel') { ui.drag = null; ui.scrubbing = false; return; }
    if (kind === 'hold') { // on something that can be lifted or unfolded; anywhere else it is still a tap or a drag
      if (ui.outro || ui.scrubbing || ui.justCast || ui.drag?.hammer || (ui.drag && !ui.drag.bell)) return;
      ui.drag = null; kind = 'alt';
    }
    ui.mouse = [x, y];
    const c = cellAt(x, y), [hx, hy] = hammerXY();
    const onHammer = Math.hypot(x - hx, y - hy) < (finger ? 12 : 8);
    // A finger never hovers, so its landing also does what pointing does.
    if (kind === 'move' || (finger && kind === 'down')) {
      ui.over = { cell: c, hammer: onHammer };
      // The words that say to point at the shaft read out its latest line themselves.
      ui.picked = x >= SX && y >= 344 ? ui.reached - 1 : shaft.stratumAt(x, y);
      ui.next = ui.picked >= ui.reached; if (ui.picked >= ui.reached) ui.picked = -1;
    }
    if (kind === 'move') {
      ui.device = device;
      if (c && (!finger || ui.drag)) ui.cur = c;
      if (ui.scrubbing) scrubTo(x);
      canvas.style.cursor = onHammer || itemUnder(x, y) >= 0 || onSign(x, y) ? 'pointer' : 'default';
      return;
    }
    if (ui.outro) return;
    if (kind === 'down' && onSign(x, y)) return verbs.frames();
    const it = itemUnder(x, y), item = items()[it];
    if (kind === 'alt') {
      if (item?.slot !== undefined) verbs.unfold(item.slot);
      else if (c) { ui.cur = c; verbs.lift(); }
      return;
    }
    if (kind === 'down') {
      ui.justCast = item?.slot !== undefined && !item.id; // so that holding on does not unfold it again
      if (y > TL.y - TL.h - 4 && y < TL.y + (finger ? 26 : 8) && x > TL.x - 8 && x < TL.x + TL.w + 8) { ui.scrubbing = true; if (ui.play) settle(); scrubTo(x); return; }
      if (item) { if (item.slot !== undefined && !item.id) verbs.cast(item.slot); else verbs.select(it); return; }
      if (onHammer) ui.drag = { hammer: true, x, y };
      else if (c) { ui.drag = { from: c, bell: game.at(...c), x, y, look: finger && key(...c) !== key(...ui.cur) }; ui.cur = c; }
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
    } else if (d.look && d.bell) audio.tick(2); // the first tap on a bell only points at it, so its sums can be read
    else if (c) { ui.cur = c; verbs.act(); }
  },
};
const itemUnder = (x, y) => items().findIndex((_, i) => { const b = itemAt(i); return x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h; });
const scrubTo = (x) => { ui.scrub = Math.max(0, Math.min(1, (x - TL.x) / TL.w)) * game.sim.ticks; ui.reply = null; };
// While the frames are seen from above, every device picks one of them, and nothing reaches the board.
const above = {
  any: verbs.any, mute: verbs.mute,
  act() { audio[ui.valley.go(ui.valley.pick) ? 'tick' : 'thud'](); }, strike: () => above.act(),
  frames() { ui.valley.go(here); }, leave: () => above.frames(), lift: () => above.frames(), undo: () => above.frames(),
  steer(x, y) { if (ui.valley.steer(x, y)) audio.tick(2); }, nudge: (x, y) => above.steer(x, y),
  pointer(kind, x, y, device = 'mouse') {
    const v = ui.valley, n = v.at(x, y); ui.mouse = [x, y]; ui.device = device;
    if (kind === 'alt') return above.frames();
    if (n < 0) return;
    if (kind !== 'up') v.pick = n;
    if (kind === 'move') canvas.style.cursor = games[n] ? 'pointer' : 'default';
    if (kind === 'down') v.held = n;
    if (kind === 'up' && v.held === n) above.act();
  },
};
const live = Object.fromEntries(Object.keys(verbs).map((k) => [k, (...a) => (ui.valley ? above[k]?.(...a) : verbs[k](...a))]));
const poll = listen(canvas, (fx, fy) => (turned ? [fy * VW, (1 - fx) * VH] : [fx * VW, fy * VH]), live);
buttons(document.getElementById('touch'), live);

// --- update
const lines = (i) => (i === 'secret' ? game.script.secret : game.strata[i]);
// A new bell is left for the player to work out. A new limit is not a puzzle and cannot be tested against the old
// one, so it is stated, before and after.
const count = ({ radius, gone, dumb }) => cells(radius, gone).length - dumb.length;
const LIMITS = {
  frame: (was, now) => `${now.gone.length ? 'a new frame:' : 'the frame now has'} ${count(now)} cells, up from ${count(was)}`,
  slots: (was, now) => `the shelf now keeps ${now} cast bells, up from ${was}`,
  hang: (was, now) => `the frame now bears ${now} cast bells at once, up from ${was}`,
  nest: (was, now) => `a cast bell can now have cast bells inside it, ${now} layers deep, up from ${was}`,
};
const news = (i) => {
  if (i === 'secret') return [];
  const g = game.limits(i);
  if (g.nest?.[0] === 0) return ['a whole frame can now be cast as one bell', 'the frame bears 1 cast bell at once'];
  // A new frame cannot take the old board, so the two things that happen to it are said together.
  const { frame, slots, ...rest } = g, moved = frame?.[1].gone.length && slots, said = Object.entries(moved ? rest : g).map(([k, [was, now]]) => LIMITS[k](was, now));
  return moved ? [`${LIMITS.frame(...frame)}. what you struck is on the shelf, which now keeps ${slots[1]}`, ...said] : said;
};
const readTime = (i) => 3.8 + (lines(i).ringers.length + lines(i).survey.length + news(i).join('').length) / 30;
function update(dt) {
  ui.time += dt; ui.idle += dt;
  if (ui.lore) {
    if (ui.play || ui.outro) ui.lore.t += dt; // wait to be read
    else if (ui.lore.next.length && ui.time - ui.lore.t > readTime(ui.lore.i)) ui.lore = { i: ui.lore.next[0], t: ui.time, next: ui.lore.next.slice(1) };
  }
  ui.shake[1] = Math.max(0, ui.shake[1] - dt); ui.balk[1] = Math.max(0, ui.balk[1] - dt); ui.say[1] = Math.max(0, ui.say[1] - dt); ui.peek[1] = Math.max(0, ui.peek[1] - dt);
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
      if (p.before >= game.script.answerFrom && !ui.outro) ui.reply = { ...p, s: -0.5, i: 0, k: Math.max(1, Math.min(2, 5 / p.times[p.times.length - 1])) };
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
  if (ui.outro && (ui.outro.t += dt) > 13) { ui.outro = null; lookUp(); }
  if (ui.after > 0 && !ui.valley && !ui.play && ui.idle > 2 && (ui.after -= dt) <= 0) lookUp(true);
  if (ui.valley) {
    for (const n of ui.valley.strokes()) for (const p of [0, 7]) audio.answer(p + (n ? 7 : 0), 0.4, n ? 0.3 : -0.1);
    if (ui.valley.update(dt)) { const { to } = ui.valley; ui.valley = null; if (to !== here) enter(to); }
  }
}

// --- drawing
const at = (q, r) => { const [x, y] = px(q, r); return [BX + x, BY + y]; };
const along = (f, t) => {
  const u = Math.max(0, Math.min(1, (t - f.start) / Math.max(1e-6, f.end - f.start))) * (f.path.length - 1), i = Math.min(f.path.length - 2, Math.floor(u));
  const [a, b] = [at(...f.path[i]), at(...f.path[i + 1])], k = u - i;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
};
const ANSWER = css(0.88, 0.02, 220);
const sprite = (img, x, y) => ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2));

// Kin and the like need no path, so nothing travels. The tie is a bow, which no sound in flight can follow; it lights
// all at once, and a ring in the caller's colour closes on the bell that heard, landing as it rings.
function drawLink(f, t, idle) {
  const pc = pitchClass(...f.path[0]), [a, b] = [at(...f.path[0]), at(...f.path[1])], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
  const u = (t - f.start) / (f.end - f.start), lit = t !== null && u >= 0 && u <= 1.6, gap = lit && !idle ? 1 : 4, n = Math.floor(len / gap);
  let px0, py0;
  for (let i = Math.ceil(15 / gap); i <= n - 15 / gap; i++) {
    const k = i / n, bow = 0.8 * k * (1 - k), x = Math.round(a[0] + dx * k + dy * bow), y = Math.round(a[1] + dy * k - dx * bow);
    if (x === px0 && y === py0) continue;
    px0 = x; py0 = y;
    ctx.fillStyle = lit && !idle ? hot(pc, 0.82, u < 1 ? 1 - u * 0.5 : 0.5 - (u - 1) * 0.8) : hot(pc, 0.6, (idle ? 0.45 : 0.12) + k * (idle ? 0.5 : 0.2));
    ctx.fillRect(x, y, 1, 1);
  }
  if (lit && u <= 1) { ctx.strokeStyle = hot(pc, 0.85, (idle ? 0.3 : 0.4) + 0.4 * u); hexPath(ctx, ...b, 1.7 - 0.78 * u); ctx.stroke(); }
}

function drawFrame() {
  const { sim } = game, board = game.full(game.board), busy = ui.play || ui.scrub !== null;
  const t = ui.play ? tickAt(ui.play, ui.play.s) : ui.scrub;
  const age = (r) => (ui.play ? ageIn(ui.play, r) : (t - r.tick) * Math.min(1, 40 / Math.max(1, sim.ticks)));
  // Once kin is in hand, the cell under the cursor shows which others share its colour.
  const pointed = !ui.play && (ui.device !== 'mouse' || (ui.over?.cell && !ui.over.hammer));
  const like = pointed && game.have.parts.includes('kin') ? pitchClass(...ui.cur) : -1;
  for (const [q, r] of cells(game.have.radius, game.have.gone)) sprite(cellSprite(pitchClass(q, r), ui.cur[0] === q && ui.cur[1] === r && !ui.play, pitchClass(q, r) === like), ...at(q, r));

  const ringAt = new Map();
  for (const r of sim.rings) if (!r.dead) { if (!ringAt.has(r.cell)) ringAt.set(r.cell, []); ringAt.get(r.cell).push(r); }
  const lateBlow = new Set(sim.rings.filter((r) => r.dead).map((r) => r.cell + '@' + r.tick));

  // Ghost: where sound will go, always visible, with motes that keep real time.
  const few = sim.flights.slice(0, 260), loop = !busy && !ui.reply && sim.ticks > 0 && sim.ticks < 90 ? ((ui.time * 4.5) % (sim.ticks + 5)) : -1;
  for (const f of few) {
    if (f.link) continue;
    const [x0, y0] = at(...f.path[0]), [x1, y1] = at(...f.path[f.path.length - 1]), [ux, uy] = UNIT[f.dir];
    const len = Math.hypot(x1 - x0, y1 - y0) - (f.out ? 20 : 11), dead = lateBlow.has(key(...f.path[f.path.length - 1]) + '@' + f.end);
    ctx.fillStyle = dead ? UI.line : busy ? UI.line : UI.dim;
    for (let d = 16; d < len; d += 4) ctx.fillRect(Math.round(x0 + ux * d), Math.round(y0 + uy * d), 1, 1);
    if (dead) { const x = Math.round(x0 + ux * (len - 2)), y = Math.round(y0 + uy * (len - 2)); ctx.fillStyle = UI.faint; for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]]) ctx.fillRect(x + a, y + b, 1, 1); }
    if (loop >= f.start && loop <= f.end) { const [x, y] = along(f, loop); ctx.fillStyle = dead ? UI.dim : UI.warm; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); }
  }

  // Drawn over the paths. A tie to a bell that had already rung did nothing, so it is not shown.
  const ties = few.filter((f) => f.link && !lateBlow.has(key(...f.path[1]) + '@' + f.end));
  for (const f of ties) if (!busy) drawLink(f, loop < 0 ? null : loop, true);

  for (const k in board.bells) {
    const b = board.bells[k], [q, r] = unkey(k), rs = ringAt.get(k);
    if (ui.drag?.bell && key(...ui.drag.from) === k && Math.hypot(ui.mouse[0] - ui.drag.x, ui.mouse[1] - ui.drag.y) > 8) continue;
    // Grey means it cannot ring again this strike, so a bell with a ring left in it stays bronze.
    const part = game.parts[b.part], used = busy && rs ? rs.filter((x) => age(x) > 1.2).length : 0;
    const spent = used >= (part.twice ? 2 : 1);
    sprite(bell(part, b.rot, { state: !rs || spent ? 'silent' : 'bronze', hue: hueOf(pitchClass(q, r)), used: Math.min(used, 2) }), ...at(q, r));
  }
  if (!busy) for (const k in board.bells) {
    const b = board.bells[k];
    if (game.pool[b.part] && !(ui.drag?.bell && key(...ui.drag.from) === k)) drawBeads(ctx, game.parts[b.part], b.rot, ...at(...unkey(k)), 17, 5, ringAt.has(k) ? UI.bright : UI.dim);
  }
  if (like >= 0) for (const [q, r] of cells(game.have.radius, game.have.gone)) {
    if (pitchClass(q, r) !== like || (q === ui.cur[0] && r === ui.cur[1])) continue;
    ctx.strokeStyle = hot(like, 0.8); hexPath(ctx, ...at(q, r), 0.92); ctx.stroke();
  }
  // Once other is in hand, the cell it would pair with the cursor's. A place and not a pitch, so it has no hue: it wears
  // the white of the answer, which rings in the same place. The centre faces itself, and hears nothing.
  if (pointed && game.have.parts.includes('other') && (ui.cur[0] || ui.cur[1])) {
    ctx.strokeStyle = ANSWER; hexCorners(ctx, ...at(-ui.cur[0], -ui.cur[1]), 0.78); ctx.stroke();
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
    for (const f of ties) drawLink(f, t, false);
    for (const f of few) {
      if (f.link || t < f.start || t > f.end) continue;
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
      ctx.strokeStyle = ANSWER; hexPath(ctx, x, y, 0.78 - a * 0.05); ctx.stroke();
      ctx.globalAlpha *= 0.35; ctx.fillStyle = ANSWER; ctx.fill();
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
  if (!game.at(...ui.cur) && game.free(...ui.cur) && h.id) { ctx.globalAlpha = 0.45; sprite(bell(game.parts[h.id], ui.rot, { state: game.canHang(...ui.cur, h.id) ? 'bronze' : 'silent', hue: hueOf(pitchClass(...ui.cur)) }), x, y); ctx.globalAlpha = 1; }
  ctx.strokeStyle = ui.device === 'mouse' ? UI.dim : UI.bright; hexPath(ctx, x, y, 0.98); ctx.stroke();
}

const brief = (n, room) => forms(n).find((s) => width(s) <= room) ?? forms(n).at(-1);
function drawTray() {
  items().forEach((it, i) => {
    const b = itemAt(i), on = i === ui.sel, over = ui.device === 'mouse' && itemUnder(...ui.mouse) === i;
    const dx = (ui.shake[0] === i || (ui.shake[0] === ALL && it.slot !== undefined)) && ui.shake[1] ? Math.round(Math.sin(ui.time * 60) * 2) : 0;
    if (it.slot === undefined) {
      if (on) { ctx.fillStyle = UI.cellHi; ctx.fillRect(b.x - 4, b.y, b.w, b.h); ctx.fillStyle = UI.bright; ctx.fillRect(b.x - 4, b.y, 1, b.h); }
      sprite(bell(game.parts[it.id], ui.rot, { size: 0.62, hue: 200 }), b.x + 12, b.y + 10);
      text(ctx, it.id, b.x + 32, b.y + 7, on ? UI.bright : over ? UI.text : UI.dim);
    } else {
      const cx = b.x + 18 + dx, cy = b.y + 19;
      ctx.strokeStyle = on ? UI.bright : over ? UI.dim : UI.line; hexPath(ctx, cx, cy, 0.86); ctx.stroke();
      if (it.id && !(ui.fold && ui.fold.slot === it.slot)) {
        sprite(bell(game.parts[it.id], ui.rot, { size: 0.9 }), cx, cy);
        drawBeads(ctx, game.parts[it.id], ui.rot, cx, cy, 13, 3.6, UI.bright);
        // Boards that fill the same cells look alike, so each bell also carries its loudness.
        text(ctx, brief(game.parts[it.id].response.total, 37), cx, cy + 21, on ? UI.bright : over ? UI.text : UI.dim, { align: 0.5 });
      }
      else if (game.canCast()) { ctx.fillStyle = UI.faint; ctx.fillRect(cx - 1, cy - 1, 3, 3); }
    }
  });
  // One mark for every cast bell the frame will bear, filled as they are hung.
  const jolt = (what) => (ui.balk[0] === what && ui.balk[1] ? Math.round(Math.sin(ui.time * 60) * 2) : 0);
  for (let i = 0; i < game.have.hang; i++) {
    const x = METER.hang + i * 11 + jolt('hang'), full = i < game.hung(); hexPath(ctx, x, METER.y, 0.2);
    ctx.strokeStyle = full ? UI.bright : UI.dim; ctx.stroke(); if (full) { ctx.fillStyle = UI.text; ctx.fill(); }
  }
  // And one circle for every layer a cast may have, filled as deep as this frame would go.
  if (game.have.nest) layers(ctx, METER.nest + jolt('nest'), METER.y, game.have.nest, 2.5, depth(), UI.bright);
  if (ui.fold) {
    const { board, slot, t } = ui.fold, b = itemAt(game.have.parts.length + slot), e = t * t * (3 - 2 * t);
    for (const k in board.bells) {
      const [x, y] = at(...unkey(k)), bb = board.bells[k];
      sprite(bell(game.parts[bb.part], bb.rot, { size: Math.max(0.25, Math.round((1 - e * 0.75) * 8) / 8), hue: 0 }), x + (b.x + 18 - x) * e, y + (b.y + 19 - y) * e);
    }
  }
}

// Where a sound leaves a bell on the strip below: a point with a stroke for each way it goes.
function drawLeaving(x, dir, color) {
  ctx.fillStyle = color;
  for (let i = 0; i <= 4; i++) ctx.fillRect(Math.round(x + UNIT[dir % 6][0] * i), Math.round(TL.y + 8 + UNIT[dir % 6][1] * i), 1, 1);
}
// A cast bell pointed at on the shelf plays its own strip: what rings inside, and when, how loud and which way sound gets out.
const insides = new Map();
function drawInside(id) {
  if (!insides.has(id)) insides.set(id, simulate(game.pool[id], game.parts).rings.filter((r) => !r.dead));
  const { ticks, total, exits } = game.parts[id].response, xOf = (t) => TL.x + (t / Math.max(1, ticks)) * TL.w, top = Math.max(1, log10(total)) + 0.4;
  const bar = (t, n, color) => { const h = Math.max(1, Math.round(((log10(n) + 0.4) / top) * (TL.h - 4))); ctx.fillStyle = color; ctx.fillRect(Math.round(xOf(t)) - 1, TL.y - h, 3, h); };
  ctx.fillStyle = UI.line; ctx.fillRect(TL.x, TL.y, TL.w + 1, 1);
  if (ticks <= 60) { ctx.fillStyle = UI.faint; for (let t = 0; t <= ticks; t++) ctx.fillRect(Math.round(xOf(t)), TL.y, 1, 2); }
  for (const r of insides.get(id)) bar(r.tick, r.gain, UI.line);
  const taken = [];
  for (const e of [...exits].sort((a, b) => (a.sum < b.sum ? 1 : a.sum > b.sum ? -1 : a.tick - b.tick))) {
    const s = brief(e.sum, 37), x = xOf(e.tick), w = width(s) / 2 + 4;
    bar(e.tick, e.sum, UI.bright); drawLeaving(x, e.dir + ui.rot, UI.bright);
    if (taken.every(([l, r]) => x + w < l || x - w > r)) { text(ctx, s, x, 301, UI.text, { align: 0.5 }); taken.push([x - w, x + w]); } // the loudest first
  }
}

function drawReadout() {
  const { sim } = game;
  if (ui.shown !== null && ui.shown > 0n) text(ctx, show(ui.shown), BX, 282, ui.play ? UI.bright : UI.text, { k: 2, align: 0.5 });
  const pointedAt = ui.device === 'mouse' ? itemUnder(...ui.mouse) : ui.peek[1] > 0 ? ui.peek[0] : -1;
  const shelved = !ui.play && ui.scrub === null && !ui.say[1] && game.shelf[pointedAt - game.have.parts.length];
  if (shelved) return drawInside(shelved);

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

  // A cast bell under the cursor marks on the strip when its sounds get out.
  const own = game.board.bells[key(...ui.cur)], cast = !ui.play && (ui.device !== 'mouse' || ui.over?.cell) && game.parts[own?.part]?.response;
  if (cast) for (const r of sim.rings) if (!r.dead && r.cell === key(...ui.cur)) for (const e of cast.exits) drawLeaving(xOf(r.tick + e.tick), e.dir + own.rot, UI.bright);

  // The bell under the cursor, as arithmetic.
  const meter = ui.device === 'mouse' || ui.device === 'touch' ? meterAt(...ui.mouse) : null;
  const said = ui.say[1] > 0 ? ui.say[0] : meter && !ui.play ? limit[meter]() : '';
  if (said) text(ctx, said, BX, 301, ui.say[1] > 0 ? UI.bright : UI.text, { align: 0.5 });
  const over = !said && !meter && (ui.device !== 'mouse' || ui.over?.cell);
  const rs = over ? sim.rings.filter((r) => r.cell === key(...ui.cur) && !r.dead) : [];
  if (rs.length && !ui.play) {
    const s = rs.slice(0, 2).map((r) => {
      const each = r.blows.length <= 4 ? r.blows.map((b) => show(b.sum)).join(' + ') : show(r.sum);
      const blow = r.n > 1 ? (r.n <= 4 ? `(${each})` : each) + ` \u00d7 ${r.n}` : each, cast = game.parts[game.board.bells[r.cell]?.part]?.response;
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
  // The widest frame reaches up under these lines, so each one there gets a ground to be read on.
  const put = (s, y, c) => { if (y > 40) { ctx.globalAlpha = 0.8; ctx.fillStyle = UI.void; ctx.fillRect(123, y - 2, width(s) + 6, 11); ctx.globalAlpha = 1; } text(ctx, s, 126, y, c); };
  let n = ui.picked >= 0 ? 1e9 : Math.floor((ui.time - ui.lore.t - 0.3) * 42), y = 8;
  for (const [s, c] of [[e.ringers, UI.warm], [e.survey, UI.cool]]) {
    for (const line of wrap(s, 340)) { if (n > 0) put(line.slice(0, n), y, c); n -= line.length; y += 11; }
    n -= 14; y += 2;
  }
  for (const line of news(pick)) { if (n > 0) put(line.slice(0, n), y + 2, UI.bright); n -= line.length; y += 11; }
  const r = game.records[pick];
  if (r && ui.picked >= 0) text(ctx, `your fewest: ${show(BigInt(r.metal))} bells, ${r.ticks} ticks`, SX, 349, UI.text);
}

// Whatever a stratum gave is outlined where it now lives: for a while when it is won, and whenever it is pointed at.
function drawGiven() {
  const fresh = ui.lore && !ui.play && !ui.outro && ui.time - ui.lore.t < 7, i = ui.picked >= 0 ? ui.picked : fresh ? ui.lore.i : -1;
  if (i === -1) return;
  const part = i === 'secret' ? game.script.secret.part : game.strata[i].gift.part, g = i === 'secret' ? {} : game.limits(i), parts = game.have.parts;
  ctx.save(); ctx.strokeStyle = UI.bright; ctx.globalAlpha = 0.55 + 0.35 * Math.sin(ui.time * 4);
  if (part) { const b = itemAt(parts.indexOf(part)); ctx.strokeRect(b.x - 3.5, b.y + 0.5, b.w - 1, b.h - 2); }
  if (g.frame) for (const [q, r] of cells(g.frame[1].radius, g.frame[1].gone)) if (game.free(q, r) && (!holds(q, r, g.frame[0]) || g.frame[0].dumb.includes(key(q, r)))) { hexPath(ctx, ...at(q, r), 0.94); ctx.stroke(); }
  if (g.slots) for (let s = g.slots[0]; s < g.slots[1]; s++) { const b = itemAt(parts.length + s); hexPath(ctx, b.x + 18, b.y + 19, 0.98); ctx.stroke(); }
  if (g.hang) for (let s = g.hang[0]; s < g.hang[1]; s++) { hexPath(ctx, METER.hang + s * 11, METER.y, 0.36); ctx.stroke(); }
  if (g.nest) { ctx.beginPath(); ctx.arc(METER.nest + 0.5, METER.y + 0.5, g.nest[1] * 2.5 + 2, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}

const HINTS = {
  touch: ['tap place, turn', 'drag bells or hammer', 'hold lift', 'drag the line for time', 'tap a slot to cast'],
  mouse: ['click place, turn', 'q turn back', 'drag bells or hammer', 'right click lift', 'space strike', 'z undo', 'c cast'],
  keys: ['wasd move', 'e place, turn', 'q turn back', 'x lift', 'h hammer', 'tab choose', 'space strike', 'c cast'],
  pad: ['A place, turn', 'right stick turn', 'B lift', 'X hammer', 'Y strike', 'LB RB choose', 'LT RT time', 'start cast'],
};
const READ = { touch: 'tap the shaft to read', mouse: 'point at the shaft to read', keys: '[ ] read', pad: 'right stick read' };
function drawHints() {
  const list = HINTS[ui.device].filter((h) => !h.endsWith('cast') || game.have.slots), wide = list.join('    '), s = width(wide) <= 376 ? wide : list.join('   ');
  text(ctx, s, BX, 347, UI.faint, { align: 0.5 });
  const next = game.strata[ui.reached];
  if (ui.next && next) text(ctx, `next at ${brief(next.need, 60)}, best ${brief(game.best, 60)}`, SX, 349, UI.text);
  else if (ui.reached && ui.picked < 0) text(ctx, READ[ui.device], SX, 349, UI.faint);
}

const LOOK = { mouse: 'frames', touch: 'frames', keys: 'f frames', pad: 'left stick frames' };
const GO = { mouse: 'click a frame to go there    f back', touch: 'tap a frame to go there', keys: 'arrows choose    e go    f back', pad: 'left stick choose    A go    B back' };
// The view from further up.
function drawOutro() {
  if (ui.outro.t < 0) return;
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
  if (!ui.valley || ui.valley.e < 1) { drawFrame(); drawTray(); drawReadout(); drawLore(); drawGiven(); drawHints(); }
  if (further() && !ui.play) drawSign(ctx, SIGN.x, SIGN.y, { open: games.length, here, fresh: been === null, over: ui.device === 'mouse' && onSign(...ui.mouse), time: ui.time, label: LOOK[ui.device] });
  if (ui.valley) ui.valley.draw(ctx, GO[ui.device]);
  if (ui.outro) {
    drawOutro();
    const ring = Math.floor((ui.outro.t - 5.6) / 0.7);
    if (ring !== tolled && ring >= 0 && ring <= 3) { tolled = ring; [0, 7, -5, 3].slice(0, ring + 1).forEach((p) => audio.answer(p - 12, 0.4, 0)); }
  } else tolled = -1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// For poking at. tocsin.game is the live state; tocsin.reset() starts over.
window.tocsin = { get game() { return game; }, games, get here() { return here; }, ui, simulate, verbs, reset() { for (const k of [...games.map((_, i) => keyFor(i)), SAVE + '.at']) localStorage.removeItem(k); location.reload(); } };
if (further() && been === null) { say('there are other frames, and one of them is ringing'); ui.say[1] = 9; }
