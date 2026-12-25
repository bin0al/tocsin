// For every stratum: find a board that reaches it using only what the player holds at that moment.
// Writes tests/proofs.json (spoilers!), which the test suite replays through the real game.
// Also reports how far a clumsy player gets: 250 random edits, keeping whatever is no worse.
// node tools/prove.mjs [seconds per search = 2.5]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';
import { anneal, loadParts, SCORES, fumble } from './solve.mjs';
import { respond } from '../src/sim.js';
import { parseBig, log10 } from '../src/num.js';

const script = JSON.parse(readFileSync(new URL('../data/strata.json', import.meta.url)));
const haveAt = (n) => {
  const have = { ...script.start, parts: [...script.start.parts] };
  for (const { gift: { part, ...rest } } of script.strata.slice(0, n)) { if (part) have.parts.push(part); Object.assign(have, rest); }
  return have;
};

function stage(i, ms) {
  const have = haveAt(i), need = log10(parseBig(script.strata[i].at)), parts = loadParts(), casts = [];
  const plain = have.parts.filter((p) => p !== 'kin');
  let ids = have.parts, best = null;
  const seeds = [1, 2, 3];
  const search = (radius, use, score, t) => seeds.map((seed) => anneal({ radius, parts, ids: use, seed: seed + i * 10, score, ms: t / seeds.length })).reduce((a, b) => (b.value > a.value ? b : a));
  for (let nest = 0; nest <= have.nest; nest++) {
    if (nest > 0) {
      const use = casts.length ? [...plain, casts[casts.length - 1].id] : plain;
      const { board } = search(Math.min(2, have.radius), use, SCORES.exit, ms);
      const id = '#' + nest;
      if (!Number.isFinite(respond(board, parts, 1).total)) break;
      casts.push({ id, board }); parts[id] = { id, response: respond(board, parts, 1) };
      ids = [...have.parts, id];
    }
    const got = search(have.radius, ids, SCORES.total, ms);
    if (!best || got.value > best.value) best = { ...got, casts: [...casts] };
    if (Math.log10(best.value) >= Math.max(need * 1.6, need + 1)) break;
  }
  // The clumsy player makes one mediocre cast per nest level, then one mediocre board.
  const tries = [];
  for (let s = 0; s < 40; s++) {
    const p = loadParts(); let use = [...have.parts], good = true;
    for (let n = 1; n <= have.nest; n++) {
      const b = fumble({ radius: have.radius, parts: p, ids: use, seed: s * 31 + n + i * 977, score: SCORES.exit, steps: 250 });
      const response = respond(b.board, p, 1);
      if (!Number.isFinite(response.total) || !response.exits.length) { good = false; break; }
      p['#' + n] = { response }; use = [...have.parts, '#' + n];
    }
    tries.push(good ? fumble({ radius: have.radius, parts: p, ids: use, seed: s * 57 + i * 977, score: SCORES.total, steps: 250 }).value : Infinity);
  }
  tries.sort((a, b) => a - b);
  return { i, need, casts: best.casts, board: best.board, found: Math.log10(best.value), median: Math.log10(tries[20]), clear: tries.filter((v) => Math.log10(v) >= need).length / 40 };
}

if (!isMainThread) parentPort.postMessage(stage(workerData.i, workerData.ms));
else {
  const ms = +(process.argv[2] || 2.5) * 1000, todo = script.strata.map((_, i) => i).reverse(), done = [];
  const cap = Math.max(1, Math.floor(availableParallelism() / 2));
  await Promise.all(Array.from({ length: cap }, async () => {
    while (todo.length) { const i = todo.shift(); done[i] = await new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { i, ms } }).on('message', ok).on('error', no)); }
  }));
  console.log(' #  need   solver  need/solver  clumsy  clears');
  for (const d of done) console.log(String(d.i + 1).padStart(2), d.need.toFixed(1).padStart(6), d.found.toFixed(1).padStart(7), (d.need / d.found).toFixed(2).padStart(9), d.median.toFixed(1).padStart(10), (d.clear * 100).toFixed(0).padStart(6) + '%', d.found >= d.need ? '' : '  UNPROVEN');
  writeFileSync(new URL('../tests/proofs.json', import.meta.url), JSON.stringify(done.map(({ i, casts, board }) => ({ stratum: i, casts, board })), null, 0));
}
