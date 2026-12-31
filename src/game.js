// Game state: the board, the shelf of cast bells, what the shaft has given, undo, saving. No DOM.
import { cells, dist, holds, key, unkey, walled } from './hex.js';
import { simulate, respond } from './sim.js';
import { parseBig } from './num.js';

const hash = (s) => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { a = (a * 33) ^ s.charCodeAt(i); b = (b * 33) ^ s.charCodeAt(i); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const canon = (b) => JSON.stringify([b.radius, b.hammer, Object.keys(b.bells).sort().map((k) => [k, b.bells[k].part, b.bells[k].rot])]);

// Saves from before cast bells changed (v1) come back to the stratum that first gives one.
const RECAST = 5;

// 2: the twin's second ring found a mouth of its own. 3: the frame changes shape twice on the way down.
// The format is still v2, and older saves load as they are: casts are worked out afresh from their boards, and a board that
// the frame no longer holds is put on the shelf.
export const RULES = 3;

export class Game {
  constructor(partList, script, saved) {
    this.base = Object.fromEntries(partList.map((p) => [p.id, p]));
    this.parts = { ...this.base };
    this.script = script;
    this.strata = script.strata.map((s) => ({ ...s, need: parseBig(s.at) }));
    this.pool = {}; // cast id -> board. Content-addressed, never mutated.
    this.reached = 0;
    this.best = 0n;
    this.secret = false;
    this.records = {};
    this.past = []; this.future = [];
    this.shelf = [];
    this.board = { radius: script.start.radius, hammer: [0, 0], bells: {} };
    if (saved) this.restore(saved);
    this.refresh();
  }

  // --- what the player currently has
  refresh() {
    const have = { dumb: [], ...this.script.start, parts: [...this.script.start.parts] };
    for (const s of this.strata.slice(0, this.reached)) {
      const { part, ...rest } = s.gift;
      if (part) have.parts.push(part);
      Object.assign(have, rest);
    }
    if (this.secret && this.script.secret) have.parts.push(this.script.secret.part);
    this.have = have;
    while (this.shelf.length < have.slots) this.shelf.push(null);
    // An old save can hold one bell more than the shelf keeps (see reframe). Its place goes when it does.
    while (this.shelf.length > have.slots && !this.shelf.at(-1)) this.shelf = this.shelf.slice(0, -1);
    if (this.board.radius < have.radius || !this.fits(this.board)) this.reframe();
    this.view = null;
  }

  // A cell the player can hang a bell in: the frame has it, and has not filled it with one of its own.
  free(q, r) { return holds(q, r, this.have) && !this.have.dumb.includes(key(q, r)); }
  full(board) { return walled(board, this.have.dumb); }
  fits(board) { return holds(...board.hammer, this.have) && Object.keys(board.bells).every((k) => this.free(...unkey(k))); }
  // Whether this frame could make that bell again: every cell of it, and the frame's own bells just where they were.
  makes(id) {
    const own = Object.entries(this.pool[id].bells), dumb = own.filter(([, b]) => b.part === 'dumb').map(([k]) => k);
    return dumb.length === this.have.dumb.length && own.every(([k, b]) => (b.part === 'dumb' ? this.have.dumb.includes(k) : this.free(...unkey(k)))) && holds(...this.pool[id].hammer, this.have);
  }
  // The part of a board this frame has cells for.
  trim(board) {
    const [q, r] = board.hammer, near = ([a, b]) => dist(a - q, b - r);
    return {
      radius: this.have.radius, bells: Object.fromEntries(Object.entries(board.bells).filter(([k, b]) => b.part !== 'dumb' && this.free(...unkey(k)))),
      hammer: cells(this.have.radius, this.have.gone).reduce((a, c) => (near(c) < near(a) ? c : a)),
    };
  }
  // The frame has changed. If bells no longer fit, the board that was struck on the old one becomes a bell on the shelf, where
  // the same stratum made a place for it. Undo cannot go back past that: the old frame is not there to go back to.
  reframe() {
    const old = this.struck ?? this.board, next = this.trim(this.board);
    if (Object.keys(next.bells).length < Object.keys(this.board.bells).length) {
      next.bells = {}; this.past = []; this.future = [];
      const free = this.shelf.indexOf(null), slot = free < 0 ? this.shelf.length : free;
      this.shelf = [...this.shelf]; this.shelf[slot] = this.define(old);
      this.moved = { board: old, slot };
    } else if (this.have.gone.length && !this.past.every(([b]) => this.fits(b))) { this.past = []; this.future = []; }
    this.board = next;
  }

  // What a stratum changed about the frame itself, as { limit: [before, after] }. Bells are not limits.
  limits(i) {
    const had = { ...this.script.start };
    for (const s of this.strata.slice(0, i)) Object.assign(had, s.gift);
    const { part, radius, gone, dumb, ...rest } = this.strata[i].gift, was = { radius: had.radius, gone: had.gone, dumb: had.dumb ?? [] };
    const shape = (radius || dumb) && { frame: [was, { radius: radius ?? was.radius, gone: gone ?? was.gone, dumb: dumb ?? was.dumb }] };
    return { ...shape, ...Object.fromEntries(Object.entries(rest).map(([k, now]) => [k, [had[k], now]])) };
  }

  get sim() { return (this.view ??= simulate(this.full(this.board), this.parts)); }

  // --- editing. Every edit is one undo step; nothing ever costs anything.
  commit(board, shelf = this.shelf) {
    this.past.push([this.board, this.shelf]); this.future = [];
    if (this.past.length > 500) this.past.shift();
    this.board = board; this.shelf = shelf; this.view = null;
  }
  step(from, to) {
    if (!from.length) return false;
    to.push([this.board, this.shelf]);
    [this.board, this.shelf] = from.pop();
    this.refresh();
    return true;
  }
  undo() { return this.step(this.past, this.future); }
  redo() { return this.step(this.future, this.past); }

  at(q, r) { return this.board.bells[key(q, r)]; }
  // A frame bears only so many cast bells, however good they are.
  hung(board = this.board) { return Object.values(board.bells).filter((b) => this.pool[b.part]).length; }
  canHang(q, r, part) { return !this.pool[part] || this.hung() - (this.pool[this.at(q, r)?.part] ? 1 : 0) < this.have.hang; }
  place(q, r, part, rot) {
    if (!this.free(q, r) || !this.canHang(q, r, part)) return false;
    this.commit({ ...this.board, bells: { ...this.board.bells, [key(q, r)]: { part, rot } } });
    return true;
  }
  turn(q, r, by) {
    const b = this.at(q, r);
    if (b) this.place(q, r, b.part, (b.rot + by + 6) % 6);
  }
  lift(q, r) {
    if (!this.at(q, r)) return null;
    const bells = { ...this.board.bells }, b = bells[key(q, r)];
    delete bells[key(q, r)];
    this.commit({ ...this.board, bells });
    return b;
  }
  move(from, to) {
    const bells = { ...this.board.bells }, a = key(...from), b = key(...to);
    if (a === b || !bells[a] || !this.free(...to)) return;
    const [x, y] = [bells[a], bells[b]];
    bells[b] = x; if (y) bells[a] = y; else delete bells[a];
    this.commit({ ...this.board, bells });
  }
  hammer(q, r) {
    if (holds(q, r, this.have) && key(q, r) !== key(...this.board.hammer)) this.commit({ ...this.board, hammer: [q, r] });
  }
  clear() { if (Object.keys(this.board.bells).length) this.commit({ ...this.board, bells: {} }); }

  // --- casting
  nestOf(board) { return 1 + Math.max(0, ...Object.values(board.bells).map((b) => (this.pool[b.part] ? this.nestOf(this.pool[b.part]) : 0))); }
  metalOf(board) { return Object.values(board.bells).reduce((n, b) => n + (this.pool[b.part] ? this.metalOf(this.pool[b.part]) : b.part === 'dumb' ? 0 : 1), 0); }

  define(board) {
    const id = '#' + hash(canon(board));
    if (!this.pool[id]) {
      this.pool[id] = board;
      const response = respond(board, this.parts);
      this.parts[id] = { id, cast: true, response, board, mouths: [...new Set(response.exits.map((e) => e.dir))] };
    }
    return id;
  }
  canCast() { return this.sim.total > 0n && this.nestOf(this.board) <= this.have.nest; }
  cast(slot) {
    if (this.shelf[slot] || slot >= this.have.slots || !this.canCast()) return null;
    const id = this.define(this.full(this.board)), shelf = [...this.shelf];
    shelf[slot] = id;
    this.commit({ ...this.board, bells: {} }, shelf);
    return id;
  }
  // Open a shelved bell back out onto the frame. A board already there is cast into the slot in its place, so neither is
  // lost. Only a board that cannot be cast is 'replaced', and undo brings that back.
  // One made on a frame of another shape cannot be made again, so it leaves the shelf only when `sure`. Until then the bells
  // that still have a cell are 'shown' if there is somewhere to put what is on the frame, and otherwise nothing is touched ('kept').
  unfold(slot, sure = false) {
    const id = this.shelf[slot];
    if (!id) return false;
    const next = this.trim(this.pool[id]), shelf = [...this.shelf];
    const busy = Object.keys(this.board.bells).length > 0 && canon(this.board) !== canon(next), swap = busy && this.canCast();
    if (!sure && !this.makes(id)) {
      const free = shelf.indexOf(null);
      if (!Object.keys(next.bells).length || (busy && !(swap && free >= 0))) return 'kept';
      if (canon(this.board) === canon(next)) return 'shown';
      if (busy) shelf[free] = this.define(this.full(this.board));
      this.commit(next, shelf);
      return 'shown';
    }
    shelf[slot] = swap ? this.define(this.full(this.board)) : null;
    this.commit(next, shelf); this.refresh();
    return swap ? 'swapped' : busy ? 'replaced' : 'opened';
  }

  // --- striking
  strike() {
    const sim = this.sim;
    const metal = this.metalOf(this.board), before = this.reached;
    this.struck = this.full(this.board);
    while (this.reached < this.strata.length && sim.total >= this.strata[this.reached].need) this.reached++;
    if (sim.total > this.best) this.best = sim.total;
    this.strata.forEach((s, i) => {
      if (sim.total < s.need) return;
      const r = (this.records[i] ??= { metal, ticks: sim.ticks });
      r.metal = Math.min(r.metal, metal); r.ticks = Math.min(r.ticks, sim.ticks);
    });
    const unison = !!this.script.secret && !this.secret && before >= this.script.answerFrom && this.isUnison(sim);
    if (unison) this.secret = true;
    return { sim, before, after: this.reached, unison };
  }
  // The answer is your strike turned about the centre. Unison: there is no difference.
  isUnison(sim) {
    const live = sim.rings.filter((r) => !r.dead);
    if (live.length < 7) return false;
    const set = new Set(live.map((r) => r.cell + '@' + r.tick + '@' + r.loud));
    return live.every((r) => { const [a, b] = unkey(r.cell); return set.has(key(-a || 0, -b || 0) + '@' + r.tick + '@' + r.loud); });
  }

  // --- saving
  dump() {
    const pool = {}, keep = (b) => { for (const { part } of Object.values(b.bells)) if (this.pool[part] && !pool[part]) { keep(this.pool[part]); pool[part] = this.pool[part]; } };
    keep(this.board);
    for (const id of this.shelf) if (id && !pool[id]) { keep(this.pool[id]); pool[id] = this.pool[id]; }
    return { v: 2, rules: RULES, board: this.board, shelf: this.shelf, pool, reached: this.reached, best: this.best.toString(), secret: this.secret, records: this.records };
  }
  restore(d) {
    if (d.v === 1) d = this.recast(d);
    if (d.v !== 2) return;
    const remap = {}; // pool is stored children-first, so each board's parts already exist
    const fix = (b) => ({ ...b, bells: Object.fromEntries(Object.entries(b.bells).map(([k, x]) => [k, { ...x, part: remap[x.part] || x.part }])) });
    for (const [id, b] of Object.entries(d.pool)) remap[id] = this.define(fix(b));
    this.board = fix(d.board);
    this.shelf = d.shelf.map((id) => id && remap[id]);
    this.reached = d.reached; this.best = BigInt(d.best); this.secret = d.secret; this.records = d.records;
  }
  // Everything earned before the first cast bell still stands. Past that, only what the frame can hold.
  recast(d) {
    this.secret = d.secret; this.reached = Math.min(d.reached, RECAST); this.refresh();
    const { parts, radius, slots, hang } = this.have, all = (b, ok) => b.radius <= radius && Object.values(b.bells).every((x) => ok(x.part));
    const pool = Object.fromEntries(Object.entries(d.pool).filter(([, b]) => all(b, (p) => parts.includes(p))));
    const keep = all(d.board, (p) => parts.includes(p) || pool[p]) && Object.values(d.board.bells).filter((x) => pool[x.part]).length <= hang;
    return {
      v: 2, pool, secret: d.secret, reached: this.reached,
      board: keep ? d.board : { radius, hammer: [0, 0], bells: {} },
      shelf: d.shelf.filter((id) => pool[id]).slice(0, slots),
      best: (d.reached > RECAST ? this.strata[RECAST - 1].need : BigInt(d.best)).toString(),
      records: Object.fromEntries(Object.entries(d.records).filter(([i]) => i < RECAST)),
    };
  }
}
