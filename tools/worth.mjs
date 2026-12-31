// What is a bell worth? Plays each stage many times over with and without it: a cast for every layer allowed, then a board.
// node tools/worth.mjs [--sec 1] [--runs 16] [--out boards.json] "<strata broken> <bell,bell+bell,...>" ...
// Single runs vary by more than most bells are worth, so read the medians and "wins": how often a random run with every
// bell beats a random run without that one (50% means no difference). Values are log10 of loudness.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';
import { anneal, loadParts, SCORES, haveAt } from './solve.mjs';
import { respond, LOG } from '../src/sim.js';
import { parseBig, log10 } from '../src/num.js';

function play({ stage, without, seed, ms }) {
  const have = haveAt(stage), parts = loadParts(), ids = have.parts.filter((p) => !without.includes(p)), pool = {};
  const search = (use, score, n) => anneal({ radius: have.radius, gone: have.gone, parts, ids: use, hang: have.hang, seed: seed * 101 + n, score, ms });
  const cast = () => Object.keys(pool).slice(-2);
  for (let n = 1; n <= have.nest; n++) {
    const id = '#' + n, { board } = search([...ids, ...cast()], SCORES.cast, n);
    pool[id] = board; parts[id] = { id, response: respond(board, parts, LOG) };
  }
  const { board, value, iters } = search([...ids, ...cast()], SCORES.total, 0);
  return { board, pool, value, iters };
}

if (!isMainThread) parentPort.on('message', (job) => parentPort.postMessage(play(job)));
else {
  const args = process.argv.slice(2), opt = (name, dflt) => { const i = args.indexOf('--' + name); return i < 0 ? dflt : args.splice(i, 2)[1]; };
  const ms = +opt('sec', 1) * 1000, runs = +opt('runs', 16), out = opt('out', null);
  const strata = JSON.parse(readFileSync(new URL('../data/strata.json', import.meta.url))).strata;
  const rows = args.flatMap((a) => { const [stage, list = ''] = a.split(' '); return ['', ...list.split(',').filter(Boolean)].map((w) => ({ stage: +stage, without: w ? w.split('+') : [], got: [] })); });
  // Interleaved, so anything else the machine is doing falls on every row alike.
  const todo = Array.from({ length: runs }, (_, seed) => rows.map((row) => ({ row, seed: seed + 1 }))).flat();
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, async () => {
    const w = new Worker(new URL(import.meta.url));
    while (todo.length) {
      const { row, seed } = todo.shift();
      row.got.push(await new Promise((ok, no) => { w.once('message', ok); w.once('error', no); w.postMessage({ stage: row.stage, without: row.without, seed, ms }); }));
      w.removeAllListeners('error');
    }
    await w.terminate();
  }));
  const at = (v, q) => v[Math.min(v.length - 1, Math.floor(v.length * q))];
  console.log('broken  without          need  quarter   median  3quarter      best   change  wins  clears');
  for (const row of rows) {
    row.got.sort((a, b) => a.value - b.value);
    const v = row.got.map((g) => g.value), all = rows.find((r) => r.stage === row.stage && !r.without.length).got.map((g) => g.value), need = log10(parseBig(strata[row.stage].at));
    const wins = all.flatMap((a) => v.map((b) => (a > b ? 1 : a === b ? 0.5 : 0))).reduce((a, b) => a + b, 0) / (all.length * v.length);
    console.log(String(row.stage).padStart(6), ' ' + (row.without.join('+') || '-').padEnd(12), ...[need, at(v, 0.25), at(v, 0.5), at(v, 0.75), v.at(-1)].map((x) => x.toFixed(2).padStart(9)),
      row.without.length ? (at(v, 0.5) - at(all, 0.5)).toFixed(2).padStart(8) + (wins * 100).toFixed(0).padStart(5) + '%' : ' '.repeat(14), (v.filter((x) => x >= need).length / v.length * 100).toFixed(0).padStart(6) + '%');
  }
  if (out) writeFileSync(out, JSON.stringify(rows.map(({ stage, without, got }) => ({ stage, without, best: got.slice(-5).map(({ board, pool, value }) => ({ board, pool, value })) }))));
}
