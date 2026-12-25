// Simulated-annealing search for the loudest board. Used to place the strata thresholds.
// node tools/solve.mjs [--sec 8] [--casts file.json] "<radius> <part,part,...> [total|exit]" ...
// Runs each query over a few restarts, spread over at most half the machine's cores.
import { Worker, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { readFileSync } from 'node:fs';
import { cells, key } from '../src/hex.js';
import { simulate, respond } from '../src/sim.js';

export const SCORES = {
  total: (s) => s.total,
  exit: (s) => Math.max(0, ...s.exits.map((e) => e.sum * e.n)),
};

export function anneal({ radius, parts, ids, seed, score, ms }) {
  const spots = cells(radius);
  let s = (seed * 2654435761) >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const val = (b) => { const x = score(simulate(b, parts, { one: 1, record: false })); return x > 0 ? Math.log(x) : -5; };
  const heat = ids.some((i) => parts[i].response) ? 6 : 1.2;
  const end = Date.now() + ms, rounds = 3;
  let best = null, bestV = -1, iters = 0;
  for (let round = 0; round < rounds; round++) {
    const t0 = Date.now(), t1 = t0 + (end - t0) / (rounds - round);
    let cur = { radius, hammer: pick(spots), bells: {} };
    for (const [q, r] of spots) if (rnd() < 0.7) cur.bells[key(q, r)] = { part: pick(ids), rot: Math.floor(rnd() * 6) };
    let curV = val(cur), temp = heat;
    for (let i = 0; ; i++, iters++) {
      if (i % 128 === 0) { const now = Date.now(); if (now >= t1) break; temp = heat * (1 - (now - t0) / (t1 - t0)) ** 2 + 0.01; }
      const next = { radius, hammer: cur.hammer, bells: { ...cur.bells } };
      for (let m = rnd() < 0.3 ? 2 : 1; m > 0; m--) {
        const c = pick(spots), k = key(...c), x = rnd();
        if (x < 0.05) next.hammer = c;
        else if (x < 0.15) delete next.bells[k];
        else if (x < 0.6 && next.bells[k]) next.bells[k] = { ...next.bells[k], rot: Math.floor(rnd() * 6) };
        else next.bells[k] = { part: pick(ids), rot: Math.floor(rnd() * 6) };
      }
      const v = val(next);
      if (v >= curV || rnd() < Math.exp((v - curV) / temp)) { cur = next; curV = v; }
      if (curV > bestV) { bestV = curV; best = cur; }
    }
  }
  return { board: best, value: Math.exp(bestV), iters };
}

// A player who edits at random and keeps anything that is no worse.
export function fumble({ radius, parts, ids, seed, score, steps }) {
  const spots = cells(radius);
  let s = (seed * 2654435761) >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  let board = { radius, hammer: [0, 0], bells: {} }, value = 0;
  for (let i = 0; i < steps; i++) {
    const k = key(...pick(spots)), old = board.bells[k], x = rnd();
    const bells = { ...board.bells, [k]: old && x < 0.5 ? { ...old, rot: Math.floor(rnd() * 6) } : { part: pick(ids), rot: Math.floor(rnd() * 6) } };
    const next = { radius, hammer: x > 0.96 ? pick(spots) : board.hammer, bells }, v = score(simulate(next, parts, { one: 1, record: false }));
    if (v >= value) { board = next; value = v; }
  }
  return { board, value };
}

export function loadParts(castFile) {
  const parts = Object.fromEntries(JSON.parse(readFileSync(new URL('../data/parts.json', import.meta.url))).map((p) => [p.id, p]));
  if (castFile) for (const [id, board] of Object.entries(JSON.parse(readFileSync(castFile)))) parts[id] = { id, response: respond(board, parts, 1) };
  return parts;
}

if (workerData?.solve) {
  const { castFile, radius, ids, seed, mode, ms } = workerData.solve;
  parentPort.postMessage(anneal({ radius, ids, seed, ms, parts: loadParts(castFile), score: SCORES[mode] }));
} else if (process.argv[1]?.endsWith('solve.mjs')) {
  const args = process.argv.slice(2);
  const opt = (name, dflt) => { const i = args.indexOf('--' + name); return i < 0 ? dflt : args.splice(i, 2)[1]; };
  const ms = +opt('sec', 8) * 1000, castFile = opt('casts', null), restarts = +opt('restarts', 2);
  const jobs = args.flatMap((a) => { const [radius, ids, mode = 'total'] = a.split(' '); return Array.from({ length: restarts }, (_, i) => ({ q: a, castFile, radius: +radius, ids: ids.split(','), mode, seed: i + 1, ms })); });
  const top = {}; let live = 0;
  const cap = Math.max(1, Math.floor(availableParallelism() / 2));
  await new Promise((done) => {
    const pump = () => {
      while (live < cap && jobs.length) {
        const job = jobs.shift(); live++;
        new Worker(new URL(import.meta.url), { workerData: { solve: job } })
          .on('message', (m) => { if (!top[job.q] || m.value > top[job.q].value) top[job.q] = m; })
          .on('error', (e) => { throw e; })
          .on('exit', () => { live--; pump(); });
      }
      if (!live && !jobs.length) done();
    };
    pump();
  });
  for (const a of args) console.log(a.padEnd(44), top[a].value.toPrecision(5).padStart(12), ' bells', Object.keys(top[a].board.bells).length, ' iters', top[a].iters, process.env.SHOW ? JSON.stringify(top[a].board) : '');
}
