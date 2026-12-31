// BigInt helpers. Loudness is always exact; only the display rounds.
export function parseBig(s) {
  const m = /^(\d+)e(\d+)$/.exec(s);
  return m ? BigInt(m[1]) * 10n ** BigInt(m[2]) : BigInt(s);
}

export function log10(b) {
  if (b <= 0n) return -1;
  const s = b.toString();
  return s.length - 1 + Math.log10(Number(s.slice(0, 15)) / 10 ** (Math.min(15, s.length) - 1));
}

export function show(b) {
  const s = b.toString();
  if (s.length <= 9) return s.replace(/\B(?=(\d{3})+$)/g, ' ');
  return s[0] + '.' + s.slice(1, 3) + 'e' + (s.length - 1); // no gap in the exponent: 7.56e1 166 reads as two numbers
}

// The same number written ever shorter, for places with little room.
export function forms(b) {
  const s = b.toString(), e = 'e' + (s.length - 1);
  return s.length <= 6 ? [show(b)] : [show(b), s[0] + '.' + s.slice(1, 3) + e, s[0] + '.' + s[1] + e, s[0] + e];
}
