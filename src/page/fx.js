// Particles, numbers, shake. Two passes: ordinary paint, then light that adds up.
import { TAU, INK, rand, puff, orb, clamp } from './kit.js';
export const juice = { shake: 0, flash: 0, cheer: 0, kx: 0, ky: 0 };
export const pops = [];
const live = [], LIMIT = 460;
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
export function drawFx(c, lit) {
  if (lit) c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (const q of live) {
    if (q.lit !== +lit) continue; const u = q.t / q.m, R = q.r; c.globalAlpha = Math.min(1, u * 1.6);
    switch (q.k) {
      case 'glow': c.globalAlpha = u; { const r = R * (0.6 + 0.4 * u); c.drawImage(orb(q.c), q.x - r, q.y - r, r * 2, r * 2); } break;
      case 'ember': c.fillStyle = q.c; c.beginPath(); c.arc(q.x, q.y, R * u, 0, TAU); c.fill(); break;
      case 'dust': c.fillStyle = q.c; c.globalAlpha = u * 0.55; c.beginPath(); c.arc(q.x, q.y, R * (1.3 - u * 0.5), 0, TAU); c.fill(); break;
      case 'line': c.strokeStyle = q.c; c.lineWidth = R * u; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * 0.034, q.y - q.vy * 0.034); c.stroke(); break;
      case 'ring': { const k = 1 - Math.pow(u, 2.2); c.strokeStyle = q.c; c.lineWidth = Math.max(0.6, q.w * u); c.globalAlpha = Math.min(1, u * 1.3); c.beginPath(); if (q.flat) c.ellipse(q.x, q.y, R * (q.from + (1 - q.from) * k), R * (q.from + (1 - q.from) * k) * q.flat, q.a, 0, TAU); else c.arc(q.x, q.y, R * (q.from + (1 - q.from) * k), 0, TAU); c.stroke(); break; }
      case 'star': { c.fillStyle = q.c; c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.beginPath(); const n = q.n || 6; for (let i = 0; i < n * 2; i++) { const r = R * (0.35 + 0.65 * u) * (i % 2 ? 0.24 : i % n === 0 ? 1.45 : 0.8), a = i / n * Math.PI; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.restore(); break; }
      case 'fire': case 'smoke': { const r = R * (1.7 - u * 0.9); c.globalAlpha = Math.min(1, u * 1.2) * (q.o || 0.8); c.drawImage(puff(q.c), q.x - r, q.y - r, r * 2, r * 2); break; }
      case 'home': c.fillStyle = q.c; c.globalAlpha = 1; c.beginPath(); c.arc(q.x, q.y, R, 0, TAU); c.fill(); break;
      case 'drop': c.fillStyle = q.c; { const a = Math.atan2(q.vy, q.vx); c.beginPath(); c.arc(q.x, q.y, R, a - 1.6, a + 1.6); c.lineTo(q.x - Math.cos(a) * R * 2.4, q.y - Math.sin(a) * R * 2.4); c.fill(); } break;
      case 'flake': c.strokeStyle = q.c; c.lineWidth = Math.max(1, R * 0.28); c.beginPath(); for (let i = 0; i < 3; i++) { const a = q.a + i * Math.PI / 3; c.moveTo(q.x - Math.cos(a) * R, q.y - Math.sin(a) * R); c.lineTo(q.x + Math.cos(a) * R, q.y + Math.sin(a) * R); } c.stroke(); break;
      case 'do': q.fn(c, u, q); break;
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
