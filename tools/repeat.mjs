// How deep does one good layout get by being put back into itself, with no new idea? The late strata should outrun this.
// node tools/repeat.mjs [strata broken when the layout is made = 8] [seconds per search = 2] [runs = 20]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { anneal, loadParts, SCORES, haveAt } from './solve.mjs';
import { respond, simulate, LOG } from '../src/sim.js';

function run({ stage, ms, seed }) {
  const have = haveAt(stage), parts = loadParts(), out = [];
  const make = (ids, n) => anneal({ radius: have.radius, parts, ids, hang: have.hang, seed: seed * 71 + n, score: SCORES.cast, ms }).board;
  parts['#0'] = { id: '#0', response: respond(make(have.parts, 1), parts, LOG) };
  const layout = make([...have.parts, '#0'], 2);
  for (let n = 0; n < 3; n++) { // the same layout, with the last cast in place of the one before
    const board = { ...layout, bells: Object.fromEntries(Object.entries(layout.bells).map(([k, x]) => [k, x.part === '#0' ? { ...x, part: '#' + n } : x])) };
    out.push(simulate(board, parts, { math: LOG, record: false }).total);
    parts['#' + (n + 1)] = { id: '#' + (n + 1), response: respond(board, parts, LOG) };
  }
  return out;
}

if (!isMainThread) parentPort.on('message', (job) => parentPort.postMessage(run(job)));
else {
  const [stage = 8, sec = 2, runs = 20] = process.argv.slice(2).map(Number), rows = [], todo = Array.from({ length: runs }, (_, i) => i + 1);
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, async () => {
    const w = new Worker(new URL(import.meta.url));
    while (todo.length) rows.push(await new Promise((ok, no) => { w.removeAllListeners(); w.once('message', ok); w.once('error', no); w.postMessage({ stage, ms: sec * 1000, seed: todo.shift() }); }));
    await w.terminate();
  }));
  const at = (n, q) => ('1e' + rows.map((r) => r[n]).sort((a, b) => a - b)[Math.min(runs - 1, Math.floor(runs * q))].toFixed(0)).padStart(9);
  console.log(' '.repeat(22) + 'quarter   median 3quarter     best');
  ['the layout', 'put in itself once', 'put in itself twice'].forEach((s, n) => console.log(s.padEnd(20), at(n, 0.25) + at(n, 0.5) + at(n, 0.75) + at(n, 1)));
}
