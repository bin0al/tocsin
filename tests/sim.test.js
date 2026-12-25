import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simulate, respond } from '../src/sim.js';
import { Game } from '../src/game.js';
import { parseBig, show, log10 } from '../src/num.js';
import { cells, key, pitchOf } from '../src/hex.js';

const list = JSON.parse(readFileSync(new URL('../data/parts.json', import.meta.url)));
const script = JSON.parse(readFileSync(new URL('../data/strata.json', import.meta.url)));
const parts = Object.fromEntries(list.map((p) => [p.id, p]));
const b = (part, rot = 0) => ({ part, rot });
const board = (radius, hammer, bells) => ({ radius, hammer, bells });
const diamond = board(1, [-1, 0], { '-1,0': b('fork'), '0,0': b('reed', 1), '0,-1': b('reed', 0), '1,-1': b('reed') });

test('one bell rings once at loudness 1 and its sound leaves the frame', () => {
  const s = simulate(board(1, [0, 0], { '0,0': b('reed') }), parts);
  assert.equal(s.total, 1n);
  assert.deepEqual(s.exits.map((e) => [e.dir, e.tick]), [[0, 2]]);
});

test('two sounds landing together make four, not two', () => {
  const s = simulate(diamond, parts);
  assert.equal(s.rings.find((r) => r.cell === '1,-1').loud, 4n);
  assert.equal(s.total, 7n);
});

test('a slow bell on one side breaks the diamond', () => {
  const late = { ...diamond, bells: { ...diamond.bells, '0,0': b('slow', 1) } };
  assert.equal(simulate(late, parts).total, 4n);
  assert.equal(simulate(late, parts).rings.filter((r) => r.dead).length, 1);
});

test('loops end because a bell rings once', () => {
  const loop = board(1, [0, 0], { '0,0': b('reed'), '1,0': b('reed', 3) });
  assert.equal(simulate(loop, parts).total, 2n);
  const twin = board(1, [0, 0], { '0,0': b('twin'), '1,0': b('twin', 3) });
  assert.equal(simulate(twin, parts).total, 4n);
});

test('a cast bell sounds exactly like the board it was made from', () => {
  const inner = simulate(diamond, parts);
  const all = { ...parts, c: { id: 'c', response: respond(diamond, parts) } };
  const outer = simulate(board(1, [0, 0], { '0,0': b('c') }), all);
  assert.equal(outer.total, inner.total);
  assert.equal(outer.exits.length, new Set(inner.exits.map((e) => e.dir + '@' + e.tick)).size);
  // A lone bell on the rim, cast, is indistinguishable from the bell itself.
  const rim = respond(board(1, [1, 0], { '1,0': b('reed') }), parts);
  assert.deepEqual(rim, { total: 1n, ticks: 1, exits: [{ dir: 0, tick: 1, sum: 1n, n: 1n }] });
});

test('loudness is linear: strike a cast bell k times harder, everything is k times louder', () => {
  const all = { ...parts, c: { id: 'c', response: respond(diamond, parts) } };
  const s = simulate(board(2, [-2, 0], { '-2,0': b('fork'), '-1,0': b('reed', 1), '-1,-1': b('reed'), '0,-1': b('c') }), all);
  assert.equal(s.rings.find((r) => r.cell === '0,-1').gain, 4n * 7n);
});

test('kin hears its own colour; other hears the opposite cell', () => {
  const kin = simulate(board(2, [-1, 1], { '-1,1': b('reed', 3), '2,-2': b('kin') }), parts);
  assert.equal(kin.total, 2n);
  const other = simulate(board(2, [-1, 1], { '-1,1': b('reed', 3), '1,-1': b('other') }), parts);
  assert.equal(other.total, 2n);
});

test('turning the board about its centre inverts pitch', () => {
  for (const [q, r] of cells(3)) assert.equal(pitchOf(-q, -r) + pitchOf(q, r), 0);
});

test('undo restores everything, including casting; saves survive a round trip', () => {
  const g = new Game(list, script);
  g.reached = 5; g.refresh();
  g.commit({ ...diamond, radius: 2 });
  const id = g.cast(0);
  assert.ok(id);
  assert.equal(Object.keys(g.board.bells).length, 0);
  g.place(...g.board.hammer, id, 0);
  const total = g.sim.total;
  assert.equal(total, 7n);
  const h = new Game(list, script, JSON.parse(JSON.stringify(g.dump())));
  assert.equal(h.sim.total, total);
  assert.equal(h.metalOf(h.board), 4);
  g.undo(); g.undo();
  assert.equal(g.sim.total, total);
  assert.equal(g.shelf[0], null);
});

test('nesting stops where the shaft says', () => {
  const g = new Game(list, script);
  g.reached = 7; g.refresh();
  g.commit(diamond); const id = g.cast(0);
  g.place(...g.board.hammer, id, 0);
  assert.equal(g.cast(1), null);
  g.reached = 9; g.refresh();
  assert.ok(g.cast(1));
});

test('unison needs a full, centred, symmetrical peal', () => {
  const g = new Game(list, script);
  g.reached = 10; g.refresh();
  const bells = Object.fromEntries(cells(1).map(([q, r]) => [key(q, r), b('crown')]));
  g.commit(board(2, [0, 0], bells));
  assert.ok(g.isUnison(g.sim));
  g.lift(1, 0);
  assert.ok(!g.isUnison(g.sim));
});

test('numbers', () => {
  assert.equal(parseBig('1e28'), 10n ** 28n);
  assert.equal(show(1234567n), '1 234 567');
  assert.equal(show(97235n * 10n ** 20n), '9.72e24');
  assert.ok(Math.abs(log10(5n * 10n ** 40n) - 40.699) < 0.001);
});
