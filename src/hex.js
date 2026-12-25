// Axial hex coordinates, pointy-top. Direction 0 is east, counting counter-clockwise.
export const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

export const key = (q, r) => q + ',' + r;
export const unkey = (k) => k.split(',').map(Number);
export const dist = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
export const inside = (q, r, radius) => dist(q, r) <= radius;

export function cells(radius) {
  const out = [];
  for (let r = -radius; r <= radius; r++) {
    for (let q = -radius; q <= radius; q++) {
      if (inside(q, r, radius)) out.push([q, r]);
    }
  }
  return out;
}

// Semitones from the centre cell. East is a fifth, north-east a major third,
// south-east a minor third.
export const pitchOf = (q, r) => 7 * q + 3 * r;
export const pitchClass = (q, r) => (((7 * q + 3 * r) % 12) + 12) % 12;
