// Can one layout still carry a player through the late strata? Walks two players down from stratum 8, many times over.
//   stubborn: keeps one layout, hangs the newest cast in it, turns it to suit the frame, and makes a few edits, each the best there is
//   patient:  searches for a new layout each time, with a short search (0.45 s builds about as well as a careful person)
// Every need should sit above the stubborn player and below the patient one.
// node tools/repeat.mjs [edits = 3] [seconds per search = 0.45] [runs = 20]
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { readFileSync } from 'node:fs';
import { anneal, loadParts, SCORES, haveAt } from './solve.mjs';
import { respond, simulate, LOG } from '../src/sim.js';
import { cells, holds, key, unkey } from '../src/hex.js';
import { parseBig, log10 } from '../src/num.js';

const strata = JSON.parse(readFileSync(new URL('../data/strata.json', import.meta.url))).strata;
const total = (b, parts) => simulate(b, parts, { math: LOG, record: false }).total;

function carry(old, newest, have, parts, edits) {
  const spots = cells(have.radius, have.gone), ids = [...have.parts, newest], isCast = (p) => p[0] === '#';
  const value = (b) => (Object.values(b.bells).filter((x) => isCast(x.part)).length > have.hang ? -Infinity : total(b, parts));
  const spin = ([q, r], n) => { for (; n > 0; n--) [q, r] = [q + r, -q]; return [q, r]; }; // 60 degrees counter-clockwise, as DIRS runs
  let beam = Array.from({ length: 6 }, (_, n) => {
    const bells = {}, hammer = spin(old.hammer, n);
    for (const [k, b] of Object.entries(old.bells)) { const c = spin(unkey(k), n); if (holds(...c, have)) bells[key(...c)] = { part: isCast(b.part) ? newest : b.part, rot: (b.rot + n) % 6 }; }
    const board = { radius: have.radius, hammer: holds(...hammer, have) ? hammer : spots[0], bells };
    return { board, v: value(board) };
  }), best = beam.reduce((a, b) => (b.v > a.v ? b : a));
  for (let e = 0; e < edits; e++) {
    const seen = new Map(), add = (board) => { const k = JSON.stringify(board); if (!seen.has(k)) seen.set(k, { board, v: value(board) }); };
    for (const { board: b } of beam) for (const c of spots) {
      const k = key(...c), { [k]: here, ...rest } = b.bells;
      add({ ...b, hammer: c }); if (here) add({ ...b, bells: rest });
      for (const part of ids) for (let rot = 0; rot < 6; rot++) add({ ...b, bells: { ...rest, [k]: { part, rot } } });
    }
    beam = [...seen.values()].sort((a, b) => b.v - a.v).slice(0, 5);
    if (beam[0].v > best.v) best = beam[0];
  }
  return best.board;
}

function walk({ seed, ms, edits }) {
  const parts = loadParts(), out = []; let n = 0;
  const make = (have, casts, score) => anneal({ radius: have.radius, gone: have.gone, parts, ids: [...have.parts, ...casts], hang: have.hang, seed: seed * 101 + ++n, score, ms }).board;
  const cast = (board) => { const id = '#' + n + Object.keys(parts).length; parts[id] = { id, response: respond(board, parts, LOG) }; return id; };
  // Both start from the same good board on the first frame.
  const at8 = haveAt(8), small = cast(make(at8, [], SCORES.cast)), first = make(at8, [small], SCORES.cast);
  let old = first, newest = cast(first), shelf = [newest], deep = small;
  for (let i = 9; i < strata.length; i++) {
    const have = haveAt(i), moved = strata[i - 1].gift.radius && i > 9;
    if (moved) { deep = shelf[1]; newest = cast(old); shelf = [cast(out.at(-1).fresh)]; }
    old = carry(old, newest, have, parts, edits);
    if (!strata[i - 1].gift.radius) shelf = [shelf[0], cast(make(have, [deep], SCORES.cast))]; // one more good bell, as deep as is allowed
    const fresh = make(have, shelf, SCORES.total);
    out.push({ stubborn: total(old, parts), patient: total(fresh, parts), fresh });
  }
  return out.map(({ stubborn, patient }) => ({ stubborn, patient }));
}

if (!isMainThread) parentPort.on('message', (job) => parentPort.postMessage(walk(job)));
else {
  const [edits = 3, sec = 0.45, runs = 20] = process.argv.slice(2).map(Number), rows = [], todo = Array.from({ length: runs }, (_, i) => i + 1);
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, async () => {
    const w = new Worker(new URL(import.meta.url));
    while (todo.length) rows.push(await new Promise((ok, no) => { w.removeAllListeners(); w.once('message', ok); w.once('error', no); w.postMessage({ seed: todo.shift(), ms: sec * 1000, edits }); }));
    await w.terminate();
  }));
  console.log(' #     need |  stubborn: median  3quarter  clears |  patient: quarter   median  clears     (log10)');
  for (let i = 9; i < strata.length; i++) {
    const need = log10(parseBig(strata[i].at)), of = (who) => rows.map((r) => r[i - 9][who]).sort((a, b) => a - b), s = of('stubborn'), p = of('patient');
    const q = (a, x) => a[Math.min(runs - 1, Math.floor(runs * x))].toFixed(0).padStart(9), clear = (a) => ((a.filter((v) => v >= need).length / runs) * 100).toFixed(0).padStart(6) + '%';
    console.log(String(i + 1).padStart(2), need.toFixed(0).padStart(8), '|', ' '.repeat(8) + q(s, 0.5), q(s, 0.75), clear(s), '|', ' '.repeat(7) + q(p, 0.25), q(p, 0.5).padStart(8), clear(p));
  }
}
