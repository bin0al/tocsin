import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simulate, respond, LOG } from '../src/sim.js';
import { Game } from '../src/game.js';
import { parseBig, show, log10 } from '../src/num.js';
import { DIRS, cells, holds, key, unkey, pitchOf } from '../src/hex.js';

const list = JSON.parse(readFileSync(new URL('../data/parts.json', import.meta.url)));
const script = JSON.parse(readFileSync(new URL('../data/strata.json', import.meta.url)));
const parts = Object.fromEntries(list.map((p) => [p.id, p]));
const b = (part, rot = 0) => ({ part, rot });
const board = (radius, hammer, bells) => ({ radius, hammer, bells });
const size = (x) => (x.radius ? cells(x.radius, x.gone).length : x);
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
  // Twins ring twice, but the second ring turns away, so even two of them facing each other run down.
  const twin = board(1, [0, 0], { '0,0': b('twin'), '1,0': b('twin', 3) });
  assert.equal(simulate(twin, parts).total, 3n);
});

test('a twin sends its second ring out of its other mouth', () => {
  const [q, r] = DIRS[parts.twin.then[0]];
  // The reed throws the sound back. The second ring has to find a bell the first one could not reach.
  const s = simulate(board(1, [0, 0], { '0,0': b('twin'), '1,0': b('reed', 3), [key(q, r)]: b('reed', parts.twin.then[0]) }), parts);
  assert.deepEqual(s.rings.filter((x) => !x.dead).map((x) => x.cell), ['0,0', '1,0', '0,0', key(q, r)]);
  assert.equal(s.total, 4n);
  assert.deepEqual(s.exits.map((e) => e.dir), [parts.twin.then[0]]);
});

test('a twin parts what comes early from what comes late', () => {
  // Two sounds reach the twin on different beats, the first quiet and the second loud. Neither spoils the other.
  const cast = { mouths: [0], response: { total: 101n, ticks: 5, exits: [{ dir: 0, tick: 2, sum: 1n }, { dir: 0, tick: 5, sum: 100n }] } };
  const [q, r] = DIRS[parts.twin.then[0]], all = { ...parts, c: cast };
  const s = simulate(board(2, [-1, 0], { '-1,0': b('c'), '0,0': b('twin'), '1,0': b('reed'), [key(q, r)]: b('reed') }), all);
  const loud = (cell) => s.rings.filter((x) => x.cell === cell && !x.dead).map((x) => x.loud);
  assert.deepEqual([loud('1,0'), loud(key(q, r))], [[1n], [100n]]);
});

test('a cast bell sounds exactly like the board it was made from', () => {
  const inner = simulate(diamond, parts);
  const all = { ...parts, c: { id: 'c', response: respond(diamond, parts) } };
  const outer = simulate(board(1, [0, 0], { '0,0': b('c') }), all);
  assert.equal(outer.total, inner.total);
  assert.equal(outer.exits.length, new Set(inner.exits.map((e) => e.dir + '@' + e.tick)).size);
  // A lone bell on the rim, cast, is indistinguishable from the bell itself.
  const rim = respond(board(1, [1, 0], { '1,0': b('reed') }), parts);
  assert.deepEqual(rim, { total: 1n, ticks: 1, exits: [{ dir: 0, tick: 1, sum: 1n }] });
});

// fork, then two ways round to (0,-1): two sounds of 1 land there together. A reed passes the result on.
const into = (at, then) => board(2, [-2, 0], { '-2,0': b('fork'), '-1,0': b('reed', 1), '-1,-1': b('reed'), '0,-1': b(at), '1,-1': b(then) });

test('loudness is linear: strike a cast bell k times harder, everything is k times louder', () => {
  const all = { ...parts, c: { id: 'c', response: respond(diamond, parts) } };
  const s = simulate(into('reed', 'c'), all);
  assert.equal(s.rings.find((r) => r.cell === '1,-1').gain, 4n * 7n);
});

test('sounds landing together on a cast bell are a power of it, and only the last round gets out', () => {
  const response = respond(diamond, parts), s = simulate(into('c', 'reed'), { ...parts, c: { id: 'c', response } });
  assert.equal(s.rings.find((r) => r.cell === '0,-1').gain, 4n * 7n ** 2n);
  const out = s.flights.filter((f) => f.path[0].join() === '0,-1').map((f) => f.sum);
  assert.deepEqual(out, response.exits.map((e) => 4n * 7n * e.sum));
});

test('the log-scale rulebook the solver uses agrees with the exact one', () => {
  const exact = { ...parts, c: { id: 'c', response: respond(diamond, parts) } }, log = { ...parts, c: { id: 'c', response: respond(diamond, parts, LOG) } };
  for (const bd of [diamond, into('reed', 'c'), into('c', 'c'), into('c', 'twin')]) {
    assert.ok(Math.abs(log10(simulate(bd, exact).total) - simulate(bd, log, { math: LOG }).total) < 1e-9);
  }
});

test('a frame bears only so many cast bells, but one can be swapped for another', () => {
  const g = new Game(list, script);
  g.reached = 5; g.refresh();
  g.commit({ ...diamond, radius: 2 });
  const id = g.cast(0);
  assert.equal(g.have.hang, 1);
  assert.ok(g.place(0, 0, id, 0));
  assert.equal(g.place(1, 0, id, 0), false);
  assert.ok(g.place(1, 0, 'reed', 0));
  g.turn(0, 0, 1);
  assert.equal(g.at(0, 0).rot, 1);
  assert.equal(g.hung(), 1);
});

test('a save from before the change keeps what still stands', () => {
  const chain = { radius: 3, hammer: [0, 0], bells: { '0,0': b('#deep'), '1,0': b('#a'), '3,0': b('crown') } };
  const old = {
    v: 1, board: chain, shelf: ['#deep', '#a', null], reached: 14, best: (10n ** 2043n).toString(), secret: false,
    pool: { '#a': { ...diamond, radius: 2 }, '#deep': { radius: 2, hammer: [0, 0], bells: { '0,0': b('#a'), '1,0': b('#a') } } },
    records: { 0: { metal: 3, ticks: 3 }, 12: { metal: 9, ticks: 9 } },
  };
  const g = new Game(list, script, JSON.parse(JSON.stringify(old)));
  assert.equal(g.reached, 5);
  assert.deepEqual([g.best, g.board.radius, g.hung(), Object.keys(g.board.bells).length], [500n, 2, 0, 0]);
  assert.deepEqual(Object.keys(g.records), ['0']);
  assert.equal(g.shelf.length, 1);
  assert.equal(g.metalOf(g.pool[g.shelf[0]]), 4);
  assert.equal(new Game(list, script, JSON.parse(JSON.stringify(g.dump()))).reached, 5);
  // Someone who had not got that far loses nothing at all.
  const early = { v: 1, board: diamond, shelf: [], reached: 2, best: '13', secret: false, pool: {}, records: {} };
  const h = new Game(list, script, early);
  assert.deepEqual([h.reached, h.best, h.sim.total], [2, 13n, 7n]);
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

test('a save from before the twin changed keeps everything, and says which rules it was made under', () => {
  const g = new Game(list, script); g.reached = 6; g.refresh();
  g.commit(board(2, [0, 0], { '0,0': b('twin'), '1,0': b('reed', 3) })); g.cast(0); g.best = 12345n;
  const old = JSON.parse(JSON.stringify(g.dump()));
  assert.equal(old.rules, 3);
  delete old.rules;
  const h = new Game(list, script, old);
  assert.deepEqual([h.reached, h.best, Object.keys(h.pool).length, h.shelf[0]], [6, 12345n, 1, g.shelf[0]]);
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

test('opening a shelved bell onto a board swaps the two, so neither is lost', () => {
  const g = new Game(list, script); g.reached = 5; g.refresh();
  g.commit(diamond); const old = g.cast(0);
  const next = board(2, [0, 0], { '0,0': b('reed'), '1,0': b('reed') });
  g.commit(next);
  assert.equal(g.unfold(0), 'swapped');
  assert.deepEqual(g.board.bells, diamond.bells);
  assert.deepEqual(g.pool[g.shelf[0]], next);
  assert.equal(g.unfold(0), 'swapped', 'and back again');
  assert.equal(g.shelf[0], g.define({ ...diamond, radius: 2 }));
  assert.deepEqual(g.board, next);
  g.undo(); g.undo();
  assert.deepEqual([g.board, g.shelf[0]], [next, old], 'each swap is one undo');
});

test('a shelved bell just opens when the frame has nothing worth keeping, and says so when it could not be kept', () => {
  const g = new Game(list, script); g.reached = 5; g.refresh();
  g.commit(diamond); const id = g.cast(0);
  assert.equal(g.unfold(0), 'opened', 'empty frame');
  assert.equal(g.shelf[0], null);
  g.commit(g.board, [id]);
  assert.equal(g.unfold(0), 'opened', 'the same board again');
  const deep = board(2, [0, 0], { '0,0': b(id) }); // one layer too many to cast yet
  g.commit(deep, [id]);
  assert.equal(g.unfold(0), 'replaced');
  g.undo();
  assert.deepEqual(g.board, deep);
  assert.equal(g.unfold(3), false);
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

test('every stratum either gives a bell or states a limit it raised', () => {
  const g = new Game(list, script);
  g.strata.forEach((s, i) => {
    const l = g.limits(i);
    assert.ok(s.gift.part || Object.keys(l).length);
    for (const [was, now] of Object.values(l)) assert.ok(size(now) > size(was));
  });
  assert.deepEqual(g.limits(10), { slots: [3, 4], hang: [2, 3] });
  assert.deepEqual(g.limits(7), {});
});

test('every pitch class has a mark of its own', async () => {
  const { MARKS } = await import('../src/art.js');
  assert.equal(new Set(MARKS.map(String)).size, 12);
  assert.ok(MARKS.every((m) => m.length === 5 && m.every((row) => row.length === 5)));
});

test('numbers', () => {
  assert.equal(parseBig('1e28'), 10n ** 28n);
  assert.equal(show(1234567n), '1 234 567');
  assert.equal(show(97235n * 10n ** 20n), '9.72e24');
  assert.ok(Math.abs(log10(5n * 10n ** 40n) - 40.699) < 0.001);
});

test('credit tells a special bell that works from one that only fills a cell', async () => {
  const { credit, loudness } = await import('../tools/credit.mjs');
  const once = board(1, [0, 0], { '0,0': b('twin'), '1,0': b('reed') });
  assert.equal(credit({ board: once }).twin.gain, 0);
  // The second bell throws the sound back, and only a twin can ring to it again.
  const back = board(1, [0, 0], { '0,0': b('twin'), '1,0': b('reed', 3) });
  assert.equal(loudness({ board: back }), 3n);
  assert.equal(loudness({ board: back }, { twin: 'reed' }), 2n);
  const nested = { board: board(1, [0, 0], { '0,0': b('#a') }), pool: { '#a': back } };
  assert.deepEqual([credit(nested).twin.frame, credit(nested).twin.inside], [0, 1]);
  assert.ok(Math.abs(credit(nested).twin.gain - Math.log10(1.5)) < 1e-9);
});

test('a cast bell shows what leaves each mouth, in order, so a stray sound ahead of the main one can be seen', async () => {
  const { beads } = await import('../src/art.js');
  const out = (total, ...exits) => ({ total, exits: exits.map(([dir, tick, sum]) => ({ dir, tick, sum })) });
  const big = 25n * 10n ** 24n, all = 68n * 10n ** 24n;
  // Two bells one tester made: equally loud, and only the first spoiled everything it was hung beside.
  assert.deepEqual(beads(out(all, [0, 4, 1n], [0, 23, big], [5, 24, big])), [[0, [1, 3]], [5, [3]]]);
  assert.deepEqual(beads(out(all, [0, 23, big], [5, 24, big])), [[0, [3]], [5, [3]]]);
  assert.deepEqual(beads(out(511n)), []);
  // Room for three: the first two and then the loudest, whenever it comes.
  assert.deepEqual(beads(out(10n ** 9n, [2, 1, 1n], [2, 2, 1n], [2, 3, 1n], [2, 4, 10n ** 8n], [2, 5, 1n])), [[2, [1, 1, 3]]]);
  assert.deepEqual(beads(out(10n ** 9n, [2, 1, 10n ** 8n], [2, 2, 1n], [2, 3, 1n])), [[2, [3, 1, 1]]]);
});

test('a save past strata that have since been raised or reordered loses nothing it had', () => {
  // What each depth held on 2026-12-31, before the late strata were reordered.
  const had = [{ slots: 2, nest: 2, hang: 2 }, { slots: 2, nest: 2, hang: 2 }, { slots: 4, nest: 2, hang: 2 }, { slots: 4, nest: 3, hang: 2 }, { slots: 6, nest: 3, hang: 3 }, { slots: 6, nest: 3, hang: 3, radius: 3 }];
  had.forEach((limits, i) => {
    const reached = 9 + i, best = '1' + '0'.repeat(21); // far short of what those strata ask for now
    const g = new Game(list, script, { v: 2, rules: 2, board: diamond, shelf: [], pool: {}, reached, best, secret: false, records: {} });
    assert.equal(g.reached, reached);
    for (const [k, v] of Object.entries(limits)) assert.ok(g.have[k] >= v, `${k} after ${reached}`);
    g.strike();
    assert.equal(g.reached, reached, 'a quiet strike takes nothing back');
  });
});

test('needs only ever rise, and every limit raised is higher than the last', () => {
  const needs = script.strata.map((s) => parseBig(s.at));
  needs.forEach((n, i) => assert.ok(!i || n > needs[i - 1]));
  const g = new Game(list, script);
  script.strata.forEach((_, i) => { for (const [was, now] of Object.values(g.limits(i))) assert.ok(size(now) > size(was), `stratum ${i + 1}`); });
});

test('when the frame changes shape, the board that no longer fits becomes a bell on the shelf', () => {
  for (const [i, s] of script.strata.entries()) {
    if (!s.gift.gone?.length) continue;
    const g = new Game(list, script); g.reached = i; g.refresh();
    const was = g.have, fill = cells(was.radius, was.gone), reed = Object.fromEntries(fill.map(([q, r]) => [key(q, r), b('reed')]));
    g.commit({ radius: was.radius, hammer: fill[0], bells: reed }, g.shelf.map(() => g.define({ ...diamond, radius: 2 })));
    const struck = g.board, total = g.sim.total;
    g.reached = i + 1; g.refresh();
    assert.equal(g.shelf.length, g.have.slots, 'a new place was made for it');
    assert.equal(g.parts[g.shelf.at(-1)].response.total, total);
    assert.deepEqual(g.pool[g.shelf.at(-1)], struck);
    assert.deepEqual([g.board.bells, g.undo()], [{}, false], 'and there is no undoing back onto the old frame');
    assert.ok(holds(...g.board.hammer, g.have));
    assert.ok(g.canCast() === false && g.nestOf(struck) <= g.have.nest);
    // Nothing hangs where the frame has no cell, and an old board opens with whatever still fits.
    const gap = cells(g.have.radius).find((c) => !holds(...c, g.have));
    assert.equal(g.place(...gap, 'reed', 0), false);
    g.hammer(...gap); assert.ok(holds(...g.board.hammer, g.have));
    // It cannot be made again here, so opening it to look never takes it off the shelf.
    const id = g.shelf.at(-1), last = g.have.slots - 1, fits = fill.filter((c) => holds(...c, g.have)).length;
    assert.equal(g.unfold(last), fits ? 'shown' : 'kept');
    assert.equal(g.unfold(last), fits ? 'shown' : 'kept', 'nor does asking twice');
    assert.equal(g.shelf[last], id);
    // With a full shelf there is nowhere for the board on the frame to go, so nothing moves. With a place free, it goes there.
    const own = cells(g.have.radius, g.have.gone).at(-1);
    g.commit({ radius: g.have.radius, hammer: own, bells: { [key(...own)]: b('fork') } });
    const mine = g.board;
    assert.deepEqual([g.unfold(last), g.board], ['kept', mine]);
    g.shelf = [null, ...g.shelf.slice(1)];
    assert.equal(g.unfold(last), 'shown');
    assert.deepEqual([g.pool[g.shelf[0]], g.shelf[last]], [mine, id]);
    assert.equal(g.unfold(last, true), 'opened', 'only being sure lets it go');
    assert.equal(g.shelf[last], null);
    const left = Object.keys(g.board.bells);
    assert.ok(left.length < fill.length && left.every((k) => holds(...unkey(k), g.have)) && holds(...g.board.hammer, g.have));
    g.undo(); assert.deepEqual(g.pool[g.shelf.at(-1)], struck, 'undo puts it back');
  }
});

test('a layout does not fit the next frame, and every frame is bigger than the last and looks the same from both sides', () => {
  const frames = [script.start, ...script.strata.map((s) => s.gift).filter((x) => x.radius)].map((x) => cells(x.radius, x.gone).map((c) => key(...c)));
  frames.forEach((f, i) => {
    assert.ok(!i || f.length > frames[i - 1].length);
    assert.ok(f.every((k) => { const [q, r] = unkey(k); return f.includes(key(-q || 0, -r || 0)); }), 'the answer needs somewhere to ring');
  });
  assert.equal(script.strata.filter((s) => s.gift.gone?.length).length, 2);
});

test('an old save with a full shelf still keeps the board its frame no longer holds', () => {
  const full = Object.fromEntries(cells(2).map(([q, r]) => [key(q, r), b('reed')]));
  for (const reached of [9, 10, 11, 12, 13]) {
    const g = new Game(list, script); g.reached = reached; g.refresh();
    const id = g.define({ ...diamond, radius: 2 }), old = { ...g.dump(), rules: 2, pool: { [id]: g.pool[id] }, board: board(2, [0, 0], full), shelf: Array(g.have.slots).fill(id) };
    const h = new Game(list, script, JSON.parse(JSON.stringify(old)));
    assert.equal(h.shelf.length, h.have.slots + 1);
    assert.deepEqual(h.pool[h.shelf.at(-1)].bells, full);
    const again = new Game(list, script, JSON.parse(JSON.stringify(h.dump())));
    assert.deepEqual(again.shelf, h.shelf, 'and it is still there next time');
    h.unfold(h.have.slots, true);
    assert.equal(h.shelf.length, h.have.slots, 'its place goes when it does');
    h.undo(); assert.equal(h.shelf.length, h.have.slots + 1);
  }
});

test('pointing at a line in the shaft, or a little to either side, reads that line', async () => {
  const { Shaft, X, W, TOP, bandOf } = await import('../src/shaft.js'), BAND = bandOf(script.strata.length);
  assert.equal(BAND, 23);
  const at = (y, x = X + W / 2) => Shaft.prototype.stratumAt.call({ game: { strata: script.strata } }, x, y);
  script.strata.forEach((_, i) => { const line = TOP + (i + 1) * BAND; for (const off of [-10, -1, 0, 1, 10]) assert.equal(at(line + off), i); });
  assert.deepEqual([at(TOP + 1), at(TOP - 1), at(TOP + BAND, X - 1)], [0, -1, -1]);
});

test('a long exponent is written as one number', () => {
  for (const n of [parseBig('7e1166'), parseBig('123e998')]) assert.ok(!/ /.test(show(n)));
});

// --- the second shaft
const second = JSON.parse(readFileSync(new URL('../data/shaft2.json', import.meta.url)));

test('a bell with no mouth rings, lets nothing out, and still calls its kin', () => {
  const s = simulate(board(3, [0, 0], { '0,0': b('reed'), '1,0': b('dumb'), '-2,-1': b('kin') }), parts); // 1,0 and -2,-1 are the same pitch
  assert.ok(s.flights.every((f) => f.path[0].join() !== '1,0' || f.link === 'kin'));
  assert.equal(s.rings.find((r) => r.cell === '1,0').loud, 1n);
  assert.equal(s.rings.find((r) => r.cell === '-2,-1').tick, 2);
});

test('the bells a frame came with cannot be filled, moved, lifted, cleared or counted, and go into every cast', () => {
  const g = new Game(list, second), own = second.start.dumb;
  assert.equal(own.length, new Set(own).size);
  assert.ok(own.every((k) => { const [q, r] = unkey(k); return holds(q, r, g.have) && own.includes(key(-q || 0, -r || 0)); }));
  for (const k of own) { assert.equal(g.place(...unkey(k), 'reed', 0), false); assert.equal(g.lift(...unkey(k)), null); }
  assert.ok(g.place(0, 0, 'fork', 0));
  g.move([0, 0], unkey(own[0])); assert.deepEqual(Object.keys(g.board.bells), ['0,0']);
  assert.equal(g.metalOf(g.full(g.board)), 1);
  assert.equal(g.sim.total, 3n, 'the fork and the two it strikes');
  g.reached = 2; g.refresh();
  const total = g.sim.total, id = g.cast(0);
  assert.equal(g.parts[id].response.total, total);
  assert.deepEqual(g.board.bells, {});
  assert.equal(g.unfold(0), 'opened'); assert.deepEqual(Object.keys(g.board.bells), ['0,0']);
  g.clear(); assert.equal(g.sim.total, 0n);
  // Saved and loaded, nothing changes.
  g.undo(); g.cast(0);
  const h = new Game(list, second, JSON.parse(JSON.stringify(g.dump())));
  assert.deepEqual([h.shelf, h.parts[h.shelf[0]].response], [g.shelf, g.parts[id].response]);
});

test('when the last find frees the frame, a bell made before it is kept until asked twice', () => {
  const g = new Game(list, second); g.reached = second.strata.length - 1; g.refresh();
  g.place(0, 0, 'reed', 0); const id = g.cast(0); assert.ok(g.makes(id));
  g.place(0, 0, 'reed', 0); g.strike(); g.reached++; g.refresh();
  assert.deepEqual(Object.keys(g.board.bells), ['0,0'], 'the board on the frame still fits, and stays');
  assert.deepEqual(g.limits(second.strata.length - 1).frame.map((f) => f.dumb.length), [18, 0]);
  assert.equal(g.makes(id), false);
  g.clear(); assert.equal(g.unfold(0), 'shown'); assert.equal(g.shelf[0], id);
});

test('the needs of the second shaft only ever rise', () => {
  const needs = second.strata.map((s) => parseBig(s.at));
  needs.forEach((n, i) => assert.ok(!i || n > needs[i - 1]));
});
