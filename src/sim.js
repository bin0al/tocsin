// The whole rulebook. Pure, deterministic, no DOM. Everything else is presentation.
//
//  board  = { radius, hammer: [q, r], bells: { "q,r": { part, rot } } }
//  parts  = { id: { mouths: [dir...], lag?, twice?, link?: 'kin' | 'other', response? } }
//
//  1. The hammer hits one cell at tick 0 with loudness 1.
//  2. A ringing bell sends its loudness out of every mouth. Sound moves one cell a tick,
//     straight on through empty cells, until it meets a bell or leaves the frame.
//  3. Everything reaching a bell on the same tick lands as one blow: (sum) x (how many).
//  4. A bell rings once a strike. Later sound is swallowed.
//  5. A cast bell plays its whole inner board, and whatever left that board leaves the bell.
import { DIRS, inside, key, unkey, pitchClass } from './hex.js';

const MAX_FLIGHTS = 4000; // drawing data only; never affects the result

export function simulate(board, parts, { one = 1n, record = true } = {}) {
  const zero = one - one;
  const { radius, bells } = board;
  const queue = new Map(); // tick -> Map(cell -> [{ dir, sum, n }])
  const spent = new Map(); // cell -> rings so far
  const rings = [];
  const flights = [];
  const exits = [];
  let total = zero;
  let last = 0;
  let pending = 0;

  const linked = Object.keys(bells).filter((k) => parts[bells[k].part].link)
    .map((k) => [k, ...unkey(k), parts[bells[k].part].link]);

  const put = (tick, q, r, dir, sum, n) => {
    if (!queue.has(tick)) queue.set(tick, new Map());
    const at = queue.get(tick);
    const k = key(q, r);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push({ dir, sum, n });
    pending++;
  };

  // Send sound out of a cell; it crosses empty cells and lands on the next bell or outside.
  const send = (tick, q, r, dir, sum, n, arrive) => {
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
    if (record && flights.length < MAX_FLIGHTS) flights.push({ start: arrive - 1, end: t, path, dir, sum, n, out });
    if (out) { exits.push({ dir, tick: t, sum, n }); last = Math.max(last, t); }
    else put(t, cq, cr, dir, sum, n);
  };

  const [hq, hr] = board.hammer;
  if (bells[key(hq, hr)]) put(0, hq, hr, -1, one, one);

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
      let sum = zero, n = zero;
      for (const b of blows) { sum += b.sum; n += b.n; }
      const loud = sum * n;
      const [q, r] = unkey(k);
      let gain = loud;
      if (part.response) {
        gain = loud * part.response.total;
        for (const e of part.response.exits) {
          send(t, q, r, (e.dir + bell.rot) % 6, loud * e.sum, e.n, t + e.tick);
        }
      } else {
        for (const m of part.mouths) send(t, q, r, (m + bell.rot) % 6, loud, one, t + 1 + (part.lag || 0));
      }
      total += gain;
      last = Math.max(last, t + (part.response ? part.response.ticks : 0));
      if (record) rings.push({ tick: t, cell: k, loud, gain, blows, sum, n });
      // Linked bells need no path: 'kin' hears its own colour, 'other' hears the cell opposite.
      for (const [kk, q2, r2, link] of linked) {
        if (kk === k) continue;
        const hears = link === 'kin' ? pitchClass(q2, r2) === pitchClass(q, r) : q2 === -q && r2 === -r;
        if (!hears) continue;
        put(t + 1, q2, r2, -2, loud, one);
        if (record) flights.push({ start: t, end: t + 1, path: [[q, r], [q2, r2]], link, sum: loud, n: one });
      }
    }
  }
  return { total, ticks: last, rings, flights, exits };
}

// What a finished board does when it is treated as a single bell struck with loudness 1.
export function respond(board, parts, one = 1n) {
  const s = simulate(board, parts, { one, record: false });
  const merged = new Map();
  for (const e of s.exits) {
    const k = e.dir + '@' + e.tick;
    const m = merged.get(k);
    if (m) { m.sum += e.sum; m.n += e.n; } else merged.set(k, { ...e });
  }
  return { total: s.total, ticks: s.ticks, exits: [...merged.values()].sort((a, b) => a.tick - b.tick || a.dir - b.dir) };
}
