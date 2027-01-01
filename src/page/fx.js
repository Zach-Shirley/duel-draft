// Particles, numbers, shake. Two passes: ordinary paint, then light that adds up.
import { TAU, INK, rand, puff, orb, clamp, cell, drawCell, drawRing } from './kit.js';
// Small particles are stamped from ready-made pictures: hundreds of separate shapes a frame are slow on a laptop's graphics chip
const dot = c => cell('d' + c, g => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill(); });
const streak = c => cell('l' + c, g => { const k = g.createLinearGradient(-31, 0, 31, 0); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(0.5, c); k.addColorStop(1, c); g.fillStyle = k; g.beginPath(); g.moveTo(-31, 0); g.quadraticCurveTo(10, -30, 24, -30); g.quadraticCurveTo(31, 0, 24, 30); g.quadraticCurveTo(10, 30, -31, 0); g.fill(); });
const starPic = (c, n) => cell('s' + n + c, g => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const r = 21.4 * (i % 2 ? 0.24 : i % n === 0 ? 1.45 : 0.8), a = i / n * Math.PI; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
const flakePic = c => cell('f' + c, g => { g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; g.moveTo(-Math.cos(a) * 26, -Math.sin(a) * 26); g.lineTo(Math.cos(a) * 26, Math.sin(a) * 26); } g.stroke(); });
const softPic = c => cell('p' + c, g => { const im = puff(c); g.drawImage(im, -31, -31, 62, 62); });
const block = c => cell('b' + c, g => { g.fillStyle = c; g.fillRect(-32, -32, 64, 64); });
const stamp = (c, n, x, y, r) => drawCell(c, n, x - r, y - r, r * 2, r * 2);
export const juice = { shake: 0, flash: 0, cheer: 0, kx: 0, ky: 0 };
export const pops = [];
const live = [], LIMIT = 340;
export const busy = () => live.length / LIMIT;
export function clearFx() { live.length = pops.length = 0; juice.shake = juice.flash = juice.cheer = juice.kx = juice.ky = 0; }
const KIND = { glow: 1, line: 1, ring: 1, star: 1, ember: 1, home: 1, smoke: 0, tri: 0, chip: 0, flake: 1, drop: 0, half: 0, shell: 0, dust: 0, do: 0, fire: 1 };
// q: { k, x, y, vx, vy, t (seconds), r, c, g (gravity), drag, a (angle), s (spin), w, to }
let still = false; export const quiet = v => { still = v; };      // card pictures use the same code without leaving sparks on the stage
export function add(q) { if (still || live.length >= LIMIT && q.t < 1) return; q.m = q.t; q.vx ||= 0; q.vy ||= 0; q.r ||= 3; q.a ||= 0; q.s ||= 0; q.lit = KIND[q.k]; live.push(q); }
export function spray(n, x, y, v, q, a = 0, wide = TAU) { n = Math.round(n * (busy() > 0.7 ? 0.4 : 1)); for (let i = 0; i < n; i++) { const an = a + rand(-wide / 2, wide / 2), s = v * rand(0.25, 1); add({ ...q, x, y, vx: Math.cos(an) * s, vy: Math.sin(an) * s, r: (q.r || 3) * rand(0.55, 1.1), t: q.t * rand(0.6, 1.1), a: rand(0, TAU), s: q.s ? rand(-q.s, q.s) : 0 }); } }
export const ring = (x, y, r, c, t = 0.3, w = 6, from = 0.2) => add({ k: 'ring', x, y, r, c, t, w, from });
export function moveFx(dt) {
  juice.shake *= Math.pow(0.001, dt); juice.kx *= Math.pow(0.0005, dt); juice.ky *= Math.pow(0.0005, dt); juice.cheer = Math.max(0, juice.cheer - dt * 1.1); juice.flash = Math.max(0, juice.flash - dt);
  let n = 0;
  for (const q of live) {
    if ((q.t -= dt) <= 0) continue;
    if (q.to) { const dx = q.to.x - q.x, dy = q.to.y - q.y, d = Math.hypot(dx, dy) || 1, k = 1 - Math.pow(0.02, dt); q.vx += (dx / d * 620 - q.vx) * k; q.vy += (dy / d * 620 - q.vy) * k; if (d < 16) continue; }
    q.vy += (q.g || 0) * dt; if (q.drag) { const k = Math.pow(q.drag, dt); q.vx *= k; q.vy *= k; } q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.s * dt; live[n++] = q;
  }
  live.length = n;
}
const ALL = [''], LIT = ['glow', 'ring', 'rest'];
export function drawFx(c, lit) {
  if (lit) c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; const m = c.getTransform(), fine = 84 / Math.hypot(m.a, m.b);   // rings up to this size come from a ready-made picture without looking soft
  // Added light looks the same in any order, so pieces painted from the same picture go together: changing pictures is what costs
  for (const k of lit ? LIT : ALL) for (const q of live) {
    if (q.lit !== +lit || (k && (LIT.includes(q.k) ? q.k : 'rest') !== k)) continue; const u = q.t / q.m, R = q.r; c.globalAlpha = Math.min(1, u * 1.6);
    switch (q.k) {
      case 'glow': c.globalAlpha = u; { const r = R * (0.6 + 0.4 * u); c.drawImage(orb(q.c), q.x - r, q.y - r, r * 2, r * 2); } break;
      case 'ember': stamp(c, dot(q.c), q.x, q.y, R * u); break;
      case 'dust': c.globalAlpha = u * 0.55; stamp(c, dot(q.c), q.x, q.y, R * (1.3 - u * 0.5)); break;
      case 'line': { const l = Math.hypot(q.vx, q.vy) * 0.034 + R; c.save(); c.translate(q.x, q.y); c.rotate(Math.atan2(q.vy, q.vx)); drawCell(c, streak(q.c), -l, -R * u * 0.75, l + R * u * 0.5, R * u * 1.5); c.restore(); break; }
      case 'ring': { const k = 1 - Math.pow(u, 2.2), r = R * (q.from + (1 - q.from) * k), w = Math.max(0.6, q.w * u); c.globalAlpha = Math.min(1, u * 1.3); if (r < fine && drawRing(c, q.c, q.x, q.y, r, w, q.flat, q.a)) break; c.strokeStyle = q.c; c.lineWidth = w; c.beginPath(); if (q.flat) c.ellipse(q.x, q.y, r, r * q.flat, q.a, 0, TAU); else c.arc(q.x, q.y, r, 0, TAU); c.stroke(); break; }
      case 'star': { c.save(); c.translate(q.x, q.y); c.rotate(q.a); stamp(c, starPic(q.c, q.n || 6), 0, 0, R * (0.35 + 0.65 * u) * 1.5); c.restore(); break; }
      case 'fire': case 'smoke': { const r = R * (1.7 - u * 0.9); c.globalAlpha = Math.min(1, u * 1.2) * (q.o || 0.8); if (r < 60) stamp(c, softPic(q.c), q.x, q.y, r); else c.drawImage(puff(q.c), q.x - r, q.y - r, r * 2, r * 2); break; }
      case 'home': c.globalAlpha = 1; stamp(c, dot(q.c), q.x, q.y, R); break;
      case 'drop': c.fillStyle = q.c; { const a = Math.atan2(q.vy, q.vx); c.beginPath(); c.arc(q.x, q.y, R, a - 1.6, a + 1.6); c.lineTo(q.x - Math.cos(a) * R * 2.4, q.y - Math.sin(a) * R * 2.4); c.fill(); } break;
      case 'flake': c.save(); c.translate(q.x, q.y); c.rotate(q.a); stamp(c, flakePic(q.c), 0, 0, R * 1.2); c.restore(); break;
      case 'do': q.fn(c, u, q); break;
      case 'chip': c.save(); c.translate(q.x, q.y); c.rotate(q.a); drawCell(c, block(q.c), -R / 2, -R / 2, R, R * 0.8); c.restore(); break;
      default: c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.fillStyle = q.c;
        if (q.k === 'tri') { c.beginPath(); c.moveTo(R * 1.5, 0); c.lineTo(-R * 0.7, R * 0.6); c.lineTo(-R * 0.4, -R * 0.7); c.fill(); }
        else if (q.k === 'shell') { c.fillRect(-R, -R * 0.45, R * 2, R * 0.9); c.fillStyle = '#fff3c4'; c.fillRect(-R, -R * 0.45, R * 2, R * 0.3); }
        else if (q.k === 'half') { const h = q.h; c.beginPath(); c.moveTo(0, -17); c.quadraticCurveTo(h * 18, -15, h * 18, -5); c.quadraticCurveTo(h * 14, 13, 0, 18); c.lineTo(h * 4, 7); c.lineTo(-h * 2, 0); c.lineTo(h * 4, -8); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.fillStyle = INK; c.beginPath(); c.ellipse(h * 8, -3, 4, 2.4, h * 0.4, 0, TAU); c.fill(); }
        else c.fillRect(-R / 2, -R / 2, R, R * 0.8);
        c.restore();
    }
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
export function drawPops(c, dt) {
  c.textAlign = 'center'; c.lineJoin = 'round';
  for (let i = pops.length - 1; i >= 0; i--) {
    const q = pops[i]; if ((q.t -= dt) <= 0) { pops.splice(i, 1); continue; }
    q.y -= 42 * dt; const age = (q.m ||= q.t + dt) - q.t, z = age < 0.12 ? 1 + (0.12 - age) * 5 : 1; c.globalAlpha = Math.min(1, q.t * 3.5);
    c.font = `800 ${(q.big ? 28 : 19) * z}px system-ui,sans-serif`; c.lineWidth = 5; c.strokeStyle = 'rgba(20,4,8,.85)'; c.strokeText(q.s, q.x, q.y); c.fillStyle = q.c || '#fff'; c.fillText(q.s, q.x, q.y);
  }
  c.globalAlpha = 1; if (pops.length > 30) pops.splice(0, pops.length - 30);
}
export const bump = (shake, cheer = 0) => { juice.shake = Math.min(15, juice.shake + shake); juice.cheer = clamp(juice.cheer + cheer, 0, 1); };
