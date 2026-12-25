// Bells are synthesised once into buffers from real bell partials (hum, prime, tierce, quint, nominal),
// then repitched per cell. The centre cell is D.
const CENTRE = 293.66;
let ac, out, wet, bufs, live = 0;

function render(sec, fn) {
  const n = Math.floor(sec * ac.sampleRate), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = fn(i / ac.sampleRate, i, n);
  return b;
}
const tau = Math.PI * 2;
const bellTone = (partials, attack) => (t) => {
  let v = 0;
  for (const [ratio, amp, decay] of partials) v += amp * Math.sin(tau * CENTRE * ratio * t) * Math.exp(-t / decay);
  return v * 0.3 * Math.min(1, t / attack);
};

export function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 6;
  out = ac.createGain(); out.gain.value = 0.55;
  out.connect(comp).connect(ac.destination);
  const conv = ac.createConvolver();
  let lp = 0;
  const ir = ac.createBuffer(2, ac.sampleRate * 4, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < d.length; i++) { const t = i / ac.sampleRate; lp += ((Math.random() * 2 - 1) - lp) * (0.5 * Math.exp(-t) + 0.04); d[i] = lp * Math.exp(-t / 1.1); }
  }
  conv.buffer = ir;
  wet = ac.createGain(); wet.gain.value = 0.35;
  wet.connect(conv).connect(out);
  bufs = {
    bell: render(3.2, bellTone([[0.5, 0.45, 1.3], [1, 0.9, 0.9], [1.2, 0.5, 0.6], [1.5, 0.3, 0.45], [2, 0.6, 0.35], [2.67, 0.2, 0.2], [3.01, 0.16, 0.16], [4.17, 0.1, 0.09], [5.4, 0.07, 0.05]], 0.002)),
    answer: render(3.6, bellTone([[0.5, 0.9, 1.4], [1, 0.5, 1.1], [1.2, 0.35, 0.9], [1.503, 0.15, 0.7]], 0.16)),
    wood: render(0.09, (t) => (Math.sin(tau * 210 * t) + 0.5 * Math.sin(tau * 523 * t)) * Math.exp(-t / 0.014) * 0.5),
    dead: render(0.12, (t) => Math.sin(tau * 82 * t) * Math.exp(-t / 0.03) * 0.5),
  };
}

function play(buf, semis, vel, pan = 0, delay = 0, send = 1) {
  if (!ac || live > 56) return;
  const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
  s.buffer = buf; s.playbackRate.value = 2 ** (semis / 12); g.gain.value = vel; p.pan.value = pan;
  s.connect(g).connect(p); p.connect(out);
  if (send) p.connect(wet);
  live++; s.onended = () => live--;
  s.start(ac.currentTime + delay);
}
export const ring = (semis, vel, pan, delay) => play(bufs?.bell, semis, vel, pan, delay);
export const answer = (semis, vel, pan) => play(bufs?.answer, semis - 12, vel, pan);
export const tick = (semis = 0) => play(bufs?.wood, semis, 0.35, 0, 0, 0);
export const thud = (vel = 0.5) => play(bufs?.dead, 0, vel, 0, 0, 0);
export function mute(m) { if (out) out.gain.value = m ? 0 : 0.55; }
