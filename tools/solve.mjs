// Simulated-annealing search for the loudest board. Used to place the strata thresholds.
// node tools/solve.mjs [--sec 8] [--hang 1] [--casts file.json] "<radius> <part,part,...> [total|cast]" ...
// Works on log10 of loudness throughout, so there is no ceiling. Runs each query over a few
// restarts, spread over at most half the machine's cores.
import { Worker, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { readFileSync } from 'node:fs';
import { cells, holds, key, walled } from '../src/hex.js';
import { simulate, respond, LOG } from '../src/sim.js';

export const SCORES = {
  total: (s) => s.total,
  // A good cast is loud in itself (that is what gets raised to a power) and lets some of it out.
  cast: (s) => s.total + 0.5 * Math.max(-9, ...s.exits.map((e) => e.sum)),
};
const random = (seed) => {
  let s = (seed * 2654435761) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
const hung = (b, parts) => { let n = 0; for (const k in b.bells) if (parts[b.bells[k].part].response) n++; return n; };

export function anneal({ radius, gone = [], dumb = [], parts, ids, hang = 0, seed, score, ms }) {
  const spots = cells(radius, gone).filter((c) => !dumb.includes(key(...c))), rnd = random(seed), pick = (a) => a[Math.floor(rnd() * a.length)];
  const casts = ids.filter((i) => parts[i].response), plain = ids.filter((i) => !parts[i].response);
  const choose = () => pick(casts.length && rnd() < 0.3 ? casts : plain);
  const val = (b) => (hung(b, parts) > hang ? -1e9 : Math.max(-5, score(simulate(walled(b, dumb), parts, { math: LOG, record: false }))));
  const heat = Math.max(0.5, ...casts.map((c) => parts[c].response.total * 0.35));
  const end = Date.now() + ms, rounds = 3;
  let best = null, bestV = -1e9, iters = 0;
  for (let round = 0; round < rounds; round++) {
    const t0 = Date.now(), t1 = t0 + (end - t0) / (rounds - round);
    let cur = { radius, hammer: pick(spots), bells: {} };
    for (const [q, r] of spots) if (rnd() < 0.7) cur.bells[key(q, r)] = { part: pick(plain), rot: Math.floor(rnd() * 6) };
    let curV = val(cur), temp = heat;
    for (let i = 0; ; i++, iters++) {
      if (i % 64 === 0) { const now = Date.now(); if (now >= t1) break; temp = heat * (1 - (now - t0) / (t1 - t0)) ** 2.5 + 0.004; }
      const next = { radius, hammer: cur.hammer, bells: { ...cur.bells } }, on = next.bells;
      for (let m = rnd() < 0.35 ? 2 : 1; m > 0; m--) {
        const c = pick(spots), k = key(...c), x = rnd();
        if (x < 0.05) next.hammer = c;
        else if (x < 0.15) delete on[k];
        else if (x < 0.22) { const j = key(...pick(spots)), a = on[k], b = on[j]; if (a) on[j] = a; else delete on[j]; if (b) on[k] = b; else delete on[k]; }
        else if (x < 0.6 && on[k]) on[k] = { ...on[k], rot: Math.floor(rnd() * 6) };
        else on[k] = { part: choose(), rot: Math.floor(rnd() * 6) };
      }
      const v = val(next);
      if (v >= curV || rnd() < Math.exp((v - curV) / temp)) { cur = next; curV = v; }
      if (curV > bestV) { bestV = curV; best = cur; }
    }
  }
  return { board: best, value: bestV, iters };
}

// A player who edits at random and keeps anything that is no worse.
export function fumble({ radius, gone = [], dumb = [], parts, ids, hang = 0, seed, score, steps }) {
  const spots = cells(radius, gone).filter((c) => !dumb.includes(key(...c))), rnd = random(seed), pick = (a) => a[Math.floor(rnd() * a.length)];
  let board = { radius, hammer: holds(0, 0, { radius, gone }) ? [0, 0] : spots[0], bells: {} }, value = -Infinity;
  for (let i = 0; i < steps; i++) {
    const k = key(...pick(spots)), old = board.bells[k], x = rnd();
    const bells = { ...board.bells, [k]: old && x < 0.5 ? { ...old, rot: Math.floor(rnd() * 6) } : { part: pick(ids), rot: Math.floor(rnd() * 6) } };
    const next = { radius, hammer: x > 0.96 ? pick(spots) : board.hammer, bells };
    if (hung(next, parts) > hang) continue;
    const v = score(simulate(walled(next, dumb), parts, { math: LOG, record: false }));
    if (v >= value) { board = next; value = v; }
  }
  return { board, value };
}

// What a player holds once n strata are broken.
export const SHAFTS = ['strata', 'shaft2'].map((f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url))));
export const haveAt = (n, script = SHAFTS[0]) => {
  const have = { ...script.start, parts: [...script.start.parts] };
  for (const { gift: { part, ...rest } } of script.strata.slice(0, n)) { if (part) have.parts.push(part); Object.assign(have, rest); }
  return have;
};

export function loadParts(castFile) {
  const parts = Object.fromEntries(JSON.parse(readFileSync(new URL('../data/parts.json', import.meta.url))).map((p) => [p.id, p]));
  if (castFile) for (const [id, board] of Object.entries(JSON.parse(readFileSync(castFile)))) parts[id] = { id, response: respond(board, parts, LOG) };
  return parts;
}

if (workerData?.solve) {
  const { castFile, radius, ids, hang, seed, mode, ms } = workerData.solve;
  parentPort.postMessage(anneal({ radius, ids, hang, seed, ms, parts: loadParts(castFile), score: SCORES[mode] }));
} else if (process.argv[1]?.endsWith('solve.mjs')) {
  const args = process.argv.slice(2);
  const opt = (name, dflt) => { const i = args.indexOf('--' + name); return i < 0 ? dflt : args.splice(i, 2)[1]; };
  const ms = +opt('sec', 8) * 1000, castFile = opt('casts', null), hang = +opt('hang', 1), restarts = +opt('restarts', 2);
  const jobs = args.flatMap((a) => { const [radius, ids, mode = 'total'] = a.split(' '); return Array.from({ length: restarts }, (_, i) => ({ q: a, castFile, hang, radius: +radius, ids: ids.split(','), mode, seed: i + 1, ms })); });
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
  for (const a of args) console.log(a.padEnd(44), `1e${top[a].value.toFixed(2)}`.padStart(12), ' bells', Object.keys(top[a].board.bells).length, ' iters', top[a].iters, process.env.SHOW ? JSON.stringify(top[a].board) : '');
}
