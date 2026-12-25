// OKLCH to sRGB. Every colour in the game is made here, so lightness stays comparable across hues.
const gamma = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);

export function rgb(L, C, h) {
  for (let c = C; ; c -= 0.005) {
    const a = c * Math.cos((h * Math.PI) / 180), b = c * Math.sin((h * Math.PI) / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const out = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
    if (c <= 0 || out.every((v) => v >= -0.001 && v <= 1.001)) {
      return out.map((v) => Math.round(255 * gamma(Math.min(1, Math.max(0, v)))));
    }
  }
}

const memo = new Map();
export function css(L, C, h, a = 1) {
  const k = `${L.toFixed(3)}|${C.toFixed(3)}|${h}|${a.toFixed(2)}`;
  if (!memo.has(k)) memo.set(k, `rgba(${rgb(L, C, h).join(',')},${a})`);
  return memo.get(k);
}

// Twelve pitch classes, twelve even hue steps.
export const hueOf = (pc) => (pc * 30 + 20) % 360;

export const UI = {
  void: css(0.13, 0.025, 295),
  panel: css(0.17, 0.028, 295),
  cell: css(0.205, 0.03, 295),
  cellHi: css(0.27, 0.035, 295),
  line: css(0.31, 0.035, 295),
  faint: css(0.40, 0.03, 295),
  dim: css(0.54, 0.03, 295),
  text: css(0.74, 0.025, 295),
  bright: css(0.94, 0.03, 95),
  warm: css(0.72, 0.06, 75),
  cool: css(0.72, 0.045, 215),
};
