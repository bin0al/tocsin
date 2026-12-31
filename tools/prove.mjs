// For every stratum: find a board that reaches it using only what the player holds at that moment.
// Writes tests/proofs.json (spoilers!), which the test suite replays through the real game.
// Also reports how far brute force gets (cast bells and reeds only) and a clumsy player
// (250 random edits, keeping whatever is no worse).
// node tools/prove.mjs [seconds per search = 2.5] [shaft = 1]   (shaft 2 writes tests/proofs-2.json)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { anneal, loadParts, SCORES, fumble, haveAt, SHAFTS } from './solve.mjs';
import { respond as respondTo, LOG } from '../src/sim.js';
import { walled } from '../src/hex.js';
import { parseBig, log10 } from '../src/num.js';

const which = +(workerData?.which ?? process.argv[3] ?? 1), script = SHAFTS[which - 1];

function stage(i, ms) {
  const have = haveAt(i, script), respond = (b, p, m) => respondTo(walled(b, have.dumb), p, m), need = log10(parseBig(script.strata[i].at)), parts = loadParts(), casts = [], hang = have.hang;
  const best = (list) => list.reduce((x, y) => (y.value > x.value ? y : x));
  const search = (use, score) => best([1, 2, 3].map((seed) => anneal({ radius: have.radius, gone: have.gone, dumb: have.dumb, parts, ids: use, hang, seed: seed + i * 10, score, ms: ms / 3 })));
  const mine = () => casts.slice(-2).map((c) => c.id);
  for (let n = 1; n <= have.nest; n++) {
    const { board } = search([...have.parts, ...mine()], SCORES.cast);
    casts.push({ id: '#' + n, board }); parts['#' + n] = { id: '#' + n, response: respond(board, parts, LOG) };
  }
  const got = search([...have.parts, ...mine()], SCORES.total);
  // The brute: same cast bells, but only reeds around them. Craft has to beat this by a lot.
  const brute = casts.length ? search(['reed', ...mine()], SCORES.total).value : NaN;
  // The clumsy player makes one mediocre cast per nest level, then one mediocre board.
  const tries = [];
  for (let s = 0; s < 40; s++) {
    const p = loadParts(); let use = [...have.parts];
    for (let n = 1; n <= have.nest; n++) {
      const b = fumble({ radius: have.radius, gone: have.gone, dumb: have.dumb, parts: p, ids: use, hang, seed: s * 31 + n + i * 977, score: SCORES.cast, steps: 250 });
      p['#' + n] = { response: respond(b.board, p, LOG) }; use = [...have.parts, '#' + n];
    }
    tries.push(fumble({ radius: have.radius, gone: have.gone, dumb: have.dumb, parts: p, ids: use, hang, seed: s * 57 + i * 977, score: SCORES.total, steps: 250 }).value);
  }
  tries.sort((x, y) => x - y);
  return { i, need, casts, board: got.board, found: got.value, brute, median: tries[20], clear: tries.filter((v) => v >= need).length / 40 };
}

if (!isMainThread) parentPort.postMessage(stage(workerData.i, workerData.ms));
else {
  const ms = +(process.argv[2] || 2.5) * 1000, todo = script.strata.map((_, i) => i).reverse(), done = [];
  const cap = Math.max(1, Math.floor(availableParallelism() / 2));
  await Promise.all(Array.from({ length: cap }, async () => {
    while (todo.length) { const i = todo.shift(); done[i] = await new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { i, ms, which } }).on('message', ok).on('error', no)); }
  }));
  const width = (v) => (Number.isNaN(v) ? '-' : v.toFixed(1)).padStart(8);
  console.log(' #    need  solver  need/solver   brute  clumsy  clears  one strike takes');
  for (const d of done) console.log(String(d.i + 1).padStart(2), width(d.need) + width(d.found), (d.need / d.found).toFixed(2).padStart(12), width(d.brute) + width(d.median), (d.clear * 100).toFixed(0).padStart(6) + '%', String(done.filter((x) => x.i >= d.i && x.need <= d.found).length).padStart(17), d.found >= d.need ? '' : '  UNPROVEN');
  writeFileSync(new URL(`../tests/proofs${which > 1 ? '-' + which : ''}.json`, import.meta.url), JSON.stringify(done.map(({ i, casts, board }) => ({ stratum: i, casts, board })), null, 0));
}
