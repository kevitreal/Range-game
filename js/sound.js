// All sound is made on the fly: no audio files.
let ac, master, noiseB, motor, amb, wind; export const snd = { on: true };
export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  try { ac = new A(); } catch { return; }
  master = ac.createGain(); master.gain.value = snd.on ? .8 : 0; master.connect(ac.destination);
  noiseB = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = ac.createBufferSource(); n.buffer = noiseB; n.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; amb = ac.createGain(); amb.gain.value = .018; n.connect(f).connect(amb).connect(master); n.start();
  setInterval(() => { if (ac.state === 'running' && !snd.night && !snd.paused && Math.random() < .5) bird(); }, 2600);
}
export function setSound(on) { snd.on = on; if (master) master.gain.value = on ? .8 : 0; }
export function pause(p) { snd.paused = p; if (ac) p ? ac.suspend() : ac.resume(); }
function env(g, t, a, v, d) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(f, v, d, type = 'sine', f2, at = 0) { if (!ac || ac.state !== 'running') return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, .002, v, d); o.connect(g).connect(master); o.start(t); o.stop(t + d + .05); }
function hiss(fr, q, v, d, type = 'bandpass') { if (!ac || ac.state !== 'running') return; const t = ac.currentTime, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseB; f.type = type; f.frequency.value = fr; f.Q.value = q; env(g, t, .001, v, d); n.connect(f).connect(g).connect(master); n.start(t, Math.random()); n.stop(t + d + .05); }
function bird() { const b = 2600 + Math.random() * 1800, n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) tone(b * (1 + Math.random() * .15), .012, .09, 'sine', b * .8, i * .13); }
export const sfx = {
  hit(dist) { const v = Math.min(.4, 5 / (dist + 9)); hiss(2300, 1.2, v, .045); tone(1150, v * .4, .05, 'triangle', 500); },
  pick() { tone(1500 + Math.random() * 500, .09, .035, 'triangle', 900); hiss(3800, 3, .06, .025); },
  drop() { tone(1200 + Math.random() * 900, .06, .03, 'triangle', 700); hiss(3000, 2, .09, .03); },
  cash() { tone(1180, .1, .09, 'sine'); tone(1760, .1, .22, 'sine', 0, .07); },
  till() { tone(1560, .045, .07, 'sine'); tone(2090, .04, .12, 'sine', 0, .06); },
  buy() { [660, 880, 1320].forEach((f, i) => tone(f, .1, .18, 'triangle', 0, i * .07)); },
  special() { [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, .08, .25, 'sine', 0, i * .06)); },
  no() { tone(190, .12, .14, 'square', 140); },
  bonk() { hiss(700, 1, .5, .09); tone(240, .4, .16, 'sine', 90); },
  clank() { tone(820, .16, .3, 'square', 780); tone(1930, .1, .35, 'sine', 1900); hiss(2600, 4, .25, .06); },
  step(run) { hiss(run ? 700 : 900, .8, run ? .05 : .028, run ? .09 : .07); },
  horn() { [523, 659, 784].forEach((f, i) => tone(f, .1, .5, 'sawtooth', 0, i * .12)); }
};
export function setMotor(v) {
  if (!ac) return; if (!motor) { const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(master); o.start(); o2.start(); motor = { o, o2, g }; }
  const t = ac.currentTime; motor.g.gain.setTargetAtTime(v < 0 ? 0 : .03 + v * .035, t, .1); motor.o.frequency.setTargetAtTime(48 + Math.max(0, v) * 70, t, .1); motor.o2.frequency.setTargetAtTime(97 + Math.max(0, v) * 150, t, .1);
}
let windV = 0; export function setWind(v) { // air rushing past while running
  v = Math.round(v * 20) / 20; if (!ac || v === windV) return; windV = v; if (!wind) { const n = ac.createBufferSource(), f = ac.createBiquadFilter(); wind = ac.createGain(); n.buffer = noiseB; n.loop = true; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .6; wind.gain.value = 0; n.connect(f).connect(wind).connect(master); n.start(); } wind.gain.setTargetAtTime(v * .05, ac.currentTime, .12);
}
export function puff(v) { if (!ac || ac.state !== 'running') return; const t = ac.currentTime, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseB; f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = .9; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 * v, t + .12); g.gain.linearRampToValueAtTime(0, t + .38); n.connect(f).connect(g).connect(master); n.start(t, Math.random()); n.stop(t + .4); }
