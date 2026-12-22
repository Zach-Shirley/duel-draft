// Short percussive sounds made from filtered noise and struck-object tones. No files, no music.
import { save } from './save.js';
let ac = null, out = null, noise = null; const last = {};
export function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); level();
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function level() { if (out) out.gain.value = save.mute ? 0 : save.sound * 0.8; }
export function sleep() { if (ac && ac.state === 'running') ac.suspend(); }
function puff(f, q, len, vol, type = 'bandpass', to = f, at = 0) {
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.8); s.stop(t + len + 0.02);
}
function knock(f, to, len, vol, at = 0, type = 'sine') {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
}
const S = {
  shot: e => { puff(e.big ? 900 : 1700, 0.7, e.big ? 0.16 : 0.09, 0.5, 'lowpass', 200); knock(e.big ? 150 : 210, 60, 0.09, 0.45); },
  echo: () => puff(900, 0.8, 0.07, 0.22, 'lowpass', 200), turret: () => puff(1400, 2, 0.05, 0.2),
  hit: e => { puff(500, 0.8, 0.12, 0.6, 'lowpass', 120); knock(130 - Math.min(50, (e.n || 0)), 45, 0.16, 0.7); },
  caught: () => { for (const [f, v] of [[1180, 0.2], [1770, 0.12], [2790, 0.08]]) knock(f, f * 0.995, 0.35, v); puff(5000, 1, 0.04, 0.35); },
  parry: () => puff(700, 1.4, 0.14, 0.22, 'bandpass', 2400), bounce: () => knock(520, 330, 0.05, 0.12), puff: () => puff(700, 1, 0.05, 0.12, 'lowpass', 200),
  boom: () => { puff(1100, 0.5, 0.42, 0.75, 'lowpass', 70); knock(90, 32, 0.32, 0.8); }, jump: () => puff(420, 1, 0.07, 0.1, 'bandpass', 900), land: e => { knock(e.slam ? 85 : 120, 45, e.slam ? 0.2 : 0.06, e.slam ? 0.8 : 0.16); },
  break: () => { for (let i = 0; i < 6; i++) puff(500 + Math.random() * 1800, 5, 0.05, 0.5, 'bandpass', 400, i * 0.018 + Math.random() * 0.02); knock(140, 60, 0.12, 0.4); },
  reload: () => { puff(2600, 6, 0.025, 0.3); puff(1700, 6, 0.03, 0.35, 'bandpass', 1500, 0.07); }, fall: () => puff(800, 1, 0.4, 0.3, 'bandpass', 150), swap: () => puff(300, 2, 0.2, 0.4, 'bandpass', 3000), shove: () => puff(260, 0.7, 0.2, 0.6, 'lowpass', 90),
  bell: () => { for (let i = 0; i < 5; i++) knock(2100 + Math.random() * 2200, 2000, 0.12, 0.1, i * 0.02); }, bellUp: () => knock(1560, 1555, 0.3, 0.07), lantern: () => puff(3000, 1, 0.12, 0.25, 'bandpass', 600), understudy: () => { knock(220, 440, 0.25, 0.3); puff(900, 1, 0.3, 0.3); }, thud: () => knock(100, 40, 0.14, 0.5), bagWarn: () => puff(1500, 8, 0.12, 0.2, 'bandpass', 900), catch: () => puff(2200, 5, 0.03, 0.25),
  down: () => { knock(110, 30, 0.6, 0.9); puff(900, 0.5, 0.5, 0.5, 'lowpass', 60); },
  card: () => puff(2400, 0.9, 0.07, 0.3, 'bandpass', 900), pick: () => { puff(1800, 0.9, 0.08, 0.35, 'bandpass', 700); knock(180, 90, 0.1, 0.3, 0.05); }, tap: () => knock(300, 200, 0.03, 0.14), go: () => { knock(170, 90, 0.12, 0.6); },
  clap: e => { const n = e.n || 60; for (let i = 0; i < n; i++) { const a = Math.random(); puff(900 + Math.random() * 1300, 1.6, 0.03, 0.05 + 0.09 * Math.random(), 'bandpass', 900, a * a * 1.8 + Math.random() * 0.1); } },
};
export function play(k, e = {}) {
  if (!ac || save.mute || save.sound <= 0 || !S[k]) return;
  const t = ac.currentTime; if (last[k] && t - last[k] < 0.03) return; last[k] = t; S[k](e);
}
