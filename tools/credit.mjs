// What did each special bell do for a board? Swaps every one of a kind, inside casts too, for the plain bell with the same
// mouths, and strikes again. x1 means it was only standing in for a plain bell.
// node tools/credit.mjs strikes.jsonl...   (from tools/harness/play; prints every strike that set a record)
import { readFileSync } from 'node:fs';
import { simulate, respond } from '../src/sim.js';
import { log10, show } from '../src/num.js';

const list = JSON.parse(readFileSync(new URL('../data/parts.json', import.meta.url)));
const special = (p) => p.lag || p.twice || p.link;
export const PLAIN = Object.fromEntries(list.filter(special).map((p) => [p.id, list.find((x) => !special(x) && String(x.mouths) === String(p.mouths))?.id]).filter(([, to]) => to));

// Loudness of { board, pool }, with some bells standing in for others. The pool is stored children-first.
export function loudness({ board, pool = {} }, swap = {}) {
  const parts = Object.fromEntries(list.map((p) => [p.id, p])), order = Object.keys(pool), done = new Set();
  const fix = (b) => ({ ...b, bells: Object.fromEntries(Object.entries(b.bells).map(([k, x]) => [k, { ...x, part: swap[x.part] ?? x.part }])) });
  const define = (id) => { if (done.has(id)) return; done.add(id); for (const { part } of Object.values(pool[id].bells)) if (pool[part]) define(part); parts[id] = { id, response: respond(fix(pool[id]), parts) }; };
  order.forEach(define);
  return simulate(fix(board), parts).total;
}
export function census({ board, pool = {} }, n = {}, inside = false) {
  for (const { part } of Object.values(board.bells)) if (pool[part]) census({ board: pool[part], pool }, n, true); else { n[part] ??= [0, 0]; n[part][inside ? 1 : 0]++; }
  return n;
}
// For each special bell used: how many times louder it made the board than a plain one would have, as log10.
export function credit(game) {
  const whole = log10(loudness(game)), n = census(game);
  return Object.fromEntries(Object.keys(PLAIN).filter((id) => n[id]).map((id) => [id, { frame: n[id][0], inside: n[id][1], gain: whole - log10(loudness(game, { [id]: PLAIN[id] })) }]));
}

if (process.argv[1]?.endsWith('credit.mjs')) for (const file of process.argv.slice(2)) {
  console.log(file);
  let best = 0n;
  readFileSync(file, 'utf8').trim().split('\n').map(JSON.parse).forEach((s, i) => {
    if (BigInt(s.total) <= best) return; best = BigInt(s.total);
    const c = Object.entries(credit(s)).map(([id, x]) => `${id} ${x.frame}+${x.inside} x${x.gain < 6 ? (10 ** x.gain).toFixed(2) : '1e' + x.gain.toFixed(0)}`);
    console.log(String(i + 1).padStart(5), `broken ${s.after}`.padEnd(10), show(best).padStart(12), '  ', c.join('   ') || 'plain bells only');
  });
}
