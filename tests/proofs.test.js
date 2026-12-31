// Replays the solver's boards through the real game: every stratum must be reachable
// with only what the player holds on arrival. Regenerate with `node tools/prove.mjs`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game } from '../src/game.js';

const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const list = read('../data/parts.json'), script = read('../data/strata.json'), proofs = read('./proofs.json');

export function stage(proof) {
  const g = new Game(list, script);
  g.reached = proof.stratum; g.refresh();
  const ids = {};
  const fix = (b) => ({ ...b, bells: Object.fromEntries(Object.entries(b.bells).map(([k, x]) => [k, { ...x, part: ids[x.part] || x.part }])) });
  for (const c of proof.casts) ids[c.id] = g.define(fix(c.board));
  g.commit(fix(proof.board));
  return g;
}

test('there is a proof for every stratum', () => assert.equal(proofs.length, script.strata.length));

for (const proof of proofs) {
  test(`stratum ${proof.stratum + 1} can be reached`, () => {
    const g = stage(proof), allowed = new Set(g.have.parts), direct = new Set();
    const check = (b) => { for (const x of Object.values(b.bells)) { if (g.pool[x.part]) check(g.pool[x.part]); else assert.ok(allowed.has(x.part), x.part + ' is not unlocked yet'); } assert.ok(b.radius <= g.have.radius); assert.ok(g.hung(b) <= g.have.hang, 'too many cast bells on one frame'); };
    check(g.board);
    assert.ok(g.fits(g.board), 'a bell hangs where the frame has no cell');
    for (const x of Object.values(g.board.bells)) if (g.pool[x.part]) direct.add(x.part);
    assert.ok(direct.size <= g.have.slots);
    assert.ok(g.nestOf(g.board) - 1 <= g.have.nest);
    const t0 = performance.now();
    assert.ok(g.sim.total >= g.strata[proof.stratum].need);
    g.strike();
    assert.ok(g.reached > proof.stratum);
    assert.ok(performance.now() - t0 < 1000, 'an edit must never stall the game');
  });
}
