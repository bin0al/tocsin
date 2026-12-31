// The whole rulebook. Pure, deterministic, no DOM. Everything else is presentation.
//
//  board  = { radius, hammer: [q, r], bells: { "q,r": { part, rot } } }
//  parts  = { id: { mouths: [dir...], lag?, twice?, then?: [dir...], link?: 'kin' | 'other', response? } }
//
//  1. The hammer hits one cell at tick 0 with loudness 1.
//  2. A ringing bell sends its loudness out of every mouth. Sound moves one cell a tick,
//     straight on through empty cells, until it meets a bell or leaves the frame.
//  3. Everything reaching a bell on the same tick lands as one blow: (sum) x (how many).
//     Two sounds leaving a cast bell by one mouth on one tick are one sound.
//  4. A bell rings once a strike. Later sound is swallowed. A twin rings twice, the second time out of its other mouth.
//  5. A cast bell plays its whole inner board, and whatever left that board leaves the bell.
//     Struck by n sounds at once it plays n rounds, each starting as loud as the last one ended,
//     and the last round is the one that gets out: so n is a power, not a factor.
//  How many cast bells a frame will hold is the game's business (game.js), not a rule of sound.
import { DIRS, inside, key, unkey, pitchClass } from './hex.js';

// Loudness arithmetic. EXACT is the game. LOG works on log10 of loudness, for searching.
export const EXACT = {
  zero: 0n, one: 1n, add: (a, b) => a + b, mul: (a, b) => a * b,
  times: (a, n) => (n === 1 ? a : a * BigInt(n)), pow: (a, n) => (n === 1 ? a : a ** BigInt(n)),
};
export const LOG = {
  zero: -Infinity, one: 0, mul: (a, b) => a + b, times: (a, n) => a + Math.log10(n), pow: (a, n) => (n ? a * n : 0),
  add(a, b) {
    const hi = Math.max(a, b), gap = Math.min(a, b) - hi;
    return gap > -17 ? hi + Math.log1p(10 ** gap) / Math.LN10 : hi;
  },
};

const MAX_FLIGHTS = 4000; // drawing data only; never affects the result

export function simulate(board, parts, { math = EXACT, record = true } = {}) {
  const { zero, one, add, mul, times, pow } = math;
  const { radius, bells } = board;
  const queue = new Map(); // tick -> Map(cell -> [{ dir, sum }])
  const spent = new Map(); // cell -> rings so far
  const rings = [];
  const flights = [];
  const exits = [];
  let total = zero;
  let last = 0;
  let pending = 0;

  const linked = Object.keys(bells).filter((k) => parts[bells[k].part].link)
    .map((k) => [k, ...unkey(k), parts[bells[k].part].link]);

  const put = (tick, q, r, dir, sum) => {
    if (!queue.has(tick)) queue.set(tick, new Map());
    const at = queue.get(tick);
    const k = key(q, r);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push({ dir, sum });
    pending++;
  };

  // Send sound out of a cell; it crosses empty cells and lands on the next bell or outside.
  const send = (q, r, dir, sum, arrive) => {
    const [dq, dr] = DIRS[dir];
    const path = [[q, r]];
    let t = arrive;
    let cq = q + dq, cr = r + dr;
    while (inside(cq, cr, radius) && !bells[key(cq, cr)]) {
      path.push([cq, cr]);
      cq += dq; cr += dr; t++;
    }
    path.push([cq, cr]);
    const out = !inside(cq, cr, radius);
    if (record && flights.length < MAX_FLIGHTS) flights.push({ start: arrive - 1, end: t, path, dir, sum, out });
    if (out) { exits.push({ dir, tick: t, sum }); last = Math.max(last, t); }
    else put(t, cq, cr, dir, sum);
  };

  const [hq, hr] = board.hammer;
  if (bells[key(hq, hr)]) put(0, hq, hr, -1, one);

  for (let t = 0; pending > 0; t++) {
    const at = queue.get(t);
    if (!at) continue;
    queue.delete(t);
    for (const [k, blows] of at) {
      pending -= blows.length;
      const bell = bells[k];
      const part = parts[bell.part];
      const count = spent.get(k) || 0;
      if (count >= (part.twice ? 2 : 1)) {
        if (record) rings.push({ tick: t, cell: k, dead: true, blows });
        continue;
      }
      spent.set(k, count + 1);
      const n = blows.length;
      const sum = blows.reduce((a, b) => add(a, b.sum), zero);
      const loud = times(sum, n);
      const [q, r] = unkey(k);
      let gain = loud;
      if (part.response) {
        const { total: whole, exits: out } = part.response;
        const round = n === 1 ? loud : mul(loud, pow(whole, n - 1)); // how loud the final round starts
        gain = mul(round, whole);
        for (const e of out) send(q, r, (e.dir + bell.rot) % 6, mul(round, e.sum), t + e.tick);
      } else {
        for (const m of (count && part.then) || part.mouths) send(q, r, (m + bell.rot) % 6, loud, t + 1 + (part.lag || 0));
      }
      total = add(total, gain);
      last = Math.max(last, t + (part.response ? part.response.ticks : 0));
      if (record) rings.push({ tick: t, cell: k, loud, gain, blows, sum, n });
      // Linked bells need no path: 'kin' hears its own colour, 'other' hears the cell opposite.
      for (const [kk, q2, r2, link] of linked) {
        if (kk === k) continue;
        const hears = link === 'kin' ? pitchClass(q2, r2) === pitchClass(q, r) : q2 === -q && r2 === -r;
        if (!hears) continue;
        put(t + 1, q2, r2, -2, loud);
        if (record) flights.push({ start: t, end: t + 1, path: [[q, r], [q2, r2]], link, sum: loud });
      }
    }
  }
  return { total, ticks: last, rings, flights, exits };
}

// What a finished board does when it is treated as a single bell struck with loudness 1.
export function respond(board, parts, math = EXACT) {
  const s = simulate(board, parts, { math, record: false });
  const merged = new Map();
  for (const e of s.exits) {
    const k = e.dir + '@' + e.tick;
    const m = merged.get(k);
    if (m) m.sum = math.add(m.sum, e.sum); else merged.set(k, { ...e });
  }
  return { total: s.total, ticks: s.ticks, exits: [...merged.values()].sort((a, b) => a.tick - b.tick || a.dir - b.dir) };
}
