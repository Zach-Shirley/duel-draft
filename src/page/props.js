// The living part of a stage: a middle layer of scenery, spotlights that follow the duelists,
// lamps that swing when something happens near them, and marks left by shots.
import { W, H } from '../rules/arenas.js';
import { TAU, canvas, sprite, rr, disc, poly, grad, ball, mix, alpha, glow, rand, rng, soft, laySoft } from './kit.js';
import { add } from './fx.js';

// ---------------------------------------------------------------- middle layer: frames the picture, never crosses the centre
export const MID = { w: W * 1.1, h: H * 1.2 };
const FRAME = { drapes: 'curtain', boxes: 'curtain', tent: 'curtain', frames: 'flats', ropes: 'ropes', bags: 'ropes', gears: 'pipes', pipes: 'pipes', shelves: 'crates', city: 'roofs', sea: 'rigging', canyon: 'rocks', bricks: 'arch', columns: 'pillars' };
const paint = {
  curtain(c, t, r, w) { for (let i = 5; i >= 0; i--) { const x = i * 34 - 24, bot = H - 40 - i * i * 9; c.fillStyle = grad(c, x, 0, x + 46, 0, mix(t.low, '#000000', 0.2), mix(t.flat, t.mid, 0.25), mix(t.low, t.flat, 0.2)); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 48 + i * 6, 0); c.quadraticCurveTo(x + 40, 260, x + 44 - i * 7, bot); c.quadraticCurveTo(x + 16, bot + 26, x - 8, bot); c.fill(); } c.strokeStyle = t.wood[3]; c.lineWidth = 5; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(-10, 430); c.quadraticCurveTo(70, 470, 150, 400); c.stroke(); c.fillStyle = t.wood[3]; for (let i = 0; i < 4; i++) { c.fillRect(140 + i * 4, 402, 2.4, 34); } c.globalAlpha = 1; },
  flats(c, t, r) { for (let i = 0; i < 2; i++) { const x = -30 + i * 84, y = 200 + i * 110; c.fillStyle = grad(c, x, y, x + 110, y, t.low, mix(t.flat, t.mid, 0.4)); c.fillRect(x, y, 106, H); c.strokeStyle = mix(t.flat, t.wood[3], 0.35); c.lineWidth = 8; c.strokeRect(x, y, 106, H); c.beginPath(); c.moveTo(x, y + 160); c.lineTo(x + 106, y); c.moveTo(x, y + 200); c.lineTo(x + 106, y + 200); c.stroke(); } },
  ropes(c, t, r) { for (let i = 0; i < 6; i++) { const x = 10 + i * 27 + r() * 8, y = 520 - i * 62 + r() * 40; c.strokeStyle = mix(t.flat, t.wood[3], 0.3); c.lineWidth = 6 - i * 0.5; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 9, y / 2, x, y); c.stroke(); c.fillStyle = grad(c, x - 20, 0, x + 20, 0, t.low, mix(t.flat, t.wood[1], 0.4), t.low); if (i % 2) { c.beginPath(); c.ellipse(x, y + 26, 20, 29, 0, 0, TAU); c.fill(); } else { disc(c, x, y, 8); c.fill(); } } c.fillStyle = mix(t.low, t.wood[1], 0.6); c.fillRect(-20, 560, 150, 16); for (let i = 0; i < 4; i++) c.fillRect(i * 38, 576, 8, 200); },
  pipes(c, t, r) { for (const [x, w] of [[14, 44], [70, 26], [112, 18]]) { c.fillStyle = grad(c, x - w / 2, 0, x + w / 2, 0, t.low, mix(t.flat, t.wood[3], 0.3), t.low); c.fillRect(x - w / 2, -10, w, H + 60 - x * 2.4); c.fillStyle = mix(t.flat, t.wood[3], 0.45); for (let y = 90 + x; y < H - 260; y += 190) { rr(c, x - w * 0.68, y, w * 1.36, 16, 4); c.fill(); } } c.fillStyle = mix(t.low, t.wood[3], 0.5); disc(c, 70, 520, 38); c.fill(); c.fillStyle = '#f2e6d2'; disc(c, 70, 520, 30); c.fill(); c.strokeStyle = '#a02c22'; c.lineWidth = 4; c.beginPath(); c.moveTo(70, 520); c.lineTo(88, 504); c.stroke(); },
  crates(c, t, r) { for (const [x, y, s] of [[-30, 590, 130], [96, 640, 90], [-20, 478, 108], [4, 392, 82]]) { c.fillStyle = grad(c, x, y, x + s, y + s, mix(t.flat, t.wood[0], 0.45), mix(t.low, t.wood[1], 0.35)); rr(c, x, y, s, s, 5); c.fill(); c.strokeStyle = mix(t.low, t.wood[2], 0.5); c.lineWidth = 8; rr(c, x + 7, y + 7, s - 14, s - 14, 3); c.stroke(); c.beginPath(); c.moveTo(x + 10, y + s - 10); c.lineTo(x + s - 10, y + 10); c.stroke(); } },
  roofs(c, t, r) { c.fillStyle = grad(c, 0, 420, 0, H, mix(t.flat, t.low, 0.45), t.low); poly(c, [-40, 470, 60, 404, 190, 500, 190, H + 80, -40, H + 80]); c.fill(); c.fillRect(20, 360, 30, 90); c.strokeStyle = mix(t.flat, t.lamp, 0.35); c.lineWidth = 4; c.beginPath(); c.moveTo(-40, 470); c.lineTo(60, 404); c.lineTo(190, 500); c.stroke(); c.fillStyle = '#ffd890'; rr(c, 50, 500, 34, 46, 5); c.fill(); c.fillStyle = t.low; c.fillRect(65, 500, 4, 46); c.fillRect(50, 520, 34, 4); },
  rigging(c, t, r) { c.fillStyle = grad(c, 0, 0, 40, 0, t.low, mix(t.flat, t.wood[0], 0.5), t.low); c.fillRect(6, -10, 26, H + 60); c.strokeStyle = mix(t.flat, t.wood[3], 0.35); c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(20, 40); c.lineTo(20 + i * 42, H + 20); c.stroke(); } for (let y = 170; y < H; y += 52) { c.beginPath(); c.moveTo(20, y); c.quadraticCurveTo(20 + (y - 40) * 0.12, y + 10, 20 + (y - 40) * 0.25, y); c.stroke(); } },
  rocks(c, t, r) { for (let l = 0; l < 2; l++) { c.fillStyle = grad(c, 0, 200, 170, 200, mix(t.flat, t.low, 0.55 + l * 0.2), mix(t.flat, t.low, 0.25 + l * 0.3)); c.beginPath(); c.moveTo(-40, 160 + l * 130); let x = 20 + l * 10, y = 170 + l * 130; while (y < H + 60) { c.lineTo(x, y); x += 8 + r() * 26; y += 18 + r() * 22; c.lineTo(x, y); x -= 4 + r() * 9; y += 40 + r() * 44; } c.lineTo(-40, H + 80); c.fill(); } },
  arch(c, t, r) { c.fillStyle = grad(c, 0, 0, 120, 0, t.low, mix(t.flat, t.mid, 0.35)); c.beginPath(); c.moveTo(-40, -10); c.lineTo(330, -10); c.bezierCurveTo(190, 40, 104, 150, 92, 330); c.lineTo(92, H + 80); c.lineTo(-40, H + 80); c.fill(); c.strokeStyle = alpha(mix(t.flat, t.lamp, 0.3), 0.8); c.lineWidth = 5; c.beginPath(); c.moveTo(330, -10); c.bezierCurveTo(190, 40, 104, 150, 92, 330); c.lineTo(92, H + 80); c.stroke(); c.strokeStyle = alpha(t.low, 0.7); c.lineWidth = 3; for (let y = 60; y < H; y += 44) { c.beginPath(); c.moveTo(-40, y); c.lineTo(Math.max(90, 250 - y * 0.7), y); c.stroke(); } c.fillStyle = '#4f8a52'; for (let i = 0; i < 22; i++) { disc(c, 60 + r() * 40, 300 + r() * 330, 5 + r() * 8); c.globalAlpha = 0.5; c.fill(); } c.globalAlpha = 1; },
  pillars(c, t, r) { const g = grad(c, -10, 0, 108, 0, t.low, mix(t.flat, t.lamp, 0.15), mix(t.flat, t.low, 0.4), t.low); c.fillStyle = g; c.fillRect(0, 60, 98, H); c.strokeStyle = alpha(t.low, 0.5); c.lineWidth = 4; for (let x = 16; x < 98; x += 17) { c.beginPath(); c.moveTo(x, 100); c.lineTo(x, H); c.stroke(); } c.fillStyle = mix(t.flat, t.lamp, 0.25); rr(c, -20, 40, 138, 30, 8); c.fill(); rr(c, -10, 72, 118, 16, 6); c.fill(); rr(c, -20, H - 90, 138, 30, 8); c.fill(); },
};
export function paintMid(arena, t, scale) {
  const o = canvas(Math.round(MID.w * scale), Math.round(MID.h * scale)), c = o.getContext('2d'); c.scale(scale, scale * MID.h / H); const f = FRAME[t.set];
  for (const m of [0, 1]) { c.save(); if (m) { c.translate(MID.w, 0); c.scale(-1, 1); } paint[f](c, t, rng(m * 7 + arena.id.length)); c.restore(); }
  if (f === 'curtain' || f === 'flats' || f === 'pillars') { const n = 9, k = MID.w / n; for (let i = 0; i < n; i++) { c.fillStyle = grad(c, 0, 0, 0, 74, mix(t.flat, t.low, 0.35), mix(t.flat, t.low, 0.75)); c.beginPath(); c.moveTo(i * k, 0); c.quadraticCurveTo((i + 0.5) * k, 118, (i + 1) * k, 0); c.fill(); c.strokeStyle = alpha(t.wood[3], 0.7); c.lineWidth = 3; c.beginPath(); c.moveTo(i * k, 0); c.quadraticCurveTo((i + 0.5) * k, 118, (i + 1) * k, 0); c.stroke(); } }
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = grad(c, 0, 0, 0, H, alpha(t.low, 0.35), alpha(t.low, 0.2), alpha(t.low, 0.75)); c.fillRect(0, 0, MID.w, H); return o;
}

// ---------------------------------------------------------------- surfaces
const MATTER = { lifts: 'metal', trolley: 'metal', furnace: 'metal', the_well: 'stone', staircase: 'stone' };
export function surface(c, arena, t, s, r) {
  const { x, y, w, h } = s, m = MATTER[arena.id] || 'wood';
  if (m === 'wood') { c.lineWidth = 1.2; for (let i = 0; i < w * h / 900; i++) { const q = x + r() * w, z = y + 8 + r() * (h - 8), l = 14 + r() * 44; c.strokeStyle = r() < 0.5 ? 'rgba(255,220,180,.07)' : 'rgba(0,0,0,.16)'; c.beginPath(); c.moveTo(q, z); c.quadraticCurveTo(q + l / 2, z + (r() - 0.5) * 5, q + l, z); c.stroke(); } }
  else if (m === 'metal') { c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = x - h; i < x + w; i += 34) { poly(c, [i, y + h, i + h, y, i + h + 11, y, i + 11, y + h]); c.fill(); } for (let i = x + 12; i < x + w; i += 44) { c.fillStyle = 'rgba(0,0,0,.45)'; disc(c, i + 0.7, y + 14.8, 2.8); c.fill(); c.fillStyle = 'rgba(255,240,220,.5)'; disc(c, i, y + 14, 2); c.fill(); } }
  else { for (let i = 0; i < w * h / 520; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.13)'; disc(c, x + r() * w, y + 6 + r() * h, 1 + r() * 5); c.fill(); } }
  // light from above fades down the face, and the edges turn away from it
  c.fillStyle = grad(c, 0, y, 0, y + Math.min(h, 90), alpha(t.lamp, 0.26), alpha(t.lamp, 0)); c.fillRect(x, y, w, Math.min(h, 90)); const e = Math.min(26, w / 4);
  c.fillStyle = grad(c, x, 0, x + e, 0, 'rgba(0,0,0,.34)', 'rgba(0,0,0,0)'); c.fillRect(x, y + 5, e, h); c.fillStyle = grad(c, x + w - e, 0, x + w, 0, 'rgba(0,0,0,0)', 'rgba(0,0,0,.34)'); c.fillRect(x + w - e, y + 5, e, h);
}

// ---------------------------------------------------------------- hanging lamps
const LAMP = { ropes: 'cage', bags: 'cage', gears: 'cage', pipes: 'cage', sea: 'cage', bricks: 'cage', shelves: 'shade', frames: 'shade', city: 'paper', canyon: 'paper', tent: 'paper', drapes: 'crystal', boxes: 'crystal', columns: 'crystal' };
let lamps = [], beams = [], lights = [], marks = 0, near = null, nearK = 1, pad = null, tone = null;
export function setStage(arena, t, layer, k, p) {
  near = layer; nearK = k; pad = p; tone = t; marks = 0; waiting = []; lights = []; const r = rng(arena.id.length * 31 + 5), at = [];
  for (const x of [170, 420, 640, 860, 1110]) { const under = arena.solids.filter(s => x > s.x - 40 && x < s.x + s.w + 40).reduce((q, s) => Math.min(q, s.y), 520), L = Math.min(210, under - 110) * (0.7 + r() * 0.3); if (L > 70) at.push([x + (r() - 0.5) * 50, L]); }
  lamps = at.slice(0, 5).filter((q, i, a) => a.length < 5 || i % 2 === 0).map(([x, L]) => ({ x, L, a: (r() - 0.5) * 0.12, v: 0, dim: 0, kind: LAMP[t.set] }));
  beams = [0, 1].map(i => ({ x: i ? 1000 : 280, tx: i ? 900 : 380, ty: 420 }));
}
// Something happened at x, y: lamps nearby swing away from it
export function shove(x, y, R, power) { for (const l of lamps) { const lx = l.x + Math.sin(l.a) * l.L, ly = l.L * Math.cos(l.a) - 10, d = Math.hypot(lx - x, ly - y); if (d < R) { const k = (1 - d / R) * power; l.v += Math.max(-7, Math.min(7, (lx - x || 1) / (d + 20) * k)); if (k > 3) l.dim = 0.5; } } }
export const flare = (x, y, r, c, t = 0.4) => { if (lights.length < 10) lights.push({ x, y, r, c, t, T: t }); };
// Shots and blasts leave marks on the scenery until the round ends
// They are painted in small batches: every change to the big scenery picture has a cost
let waiting = [], since = 0;
export function mark(x, y, R, kind) { if (near && marks++ < 160) waiting.push([x, y, R, kind]); }
function paintMarks(dt) { since += dt; if (!waiting.length || since < 0.35) return; since = 0; for (const q of waiting) paintMark(...q); waiting = []; }
function paintMark(x, y, R, kind) {
  const c = near.getContext('2d'); c.save(); c.setTransform(nearK, 0, 0, nearK, pad.x * nearK, pad.top * nearK); c.globalCompositeOperation = 'source-atop'; c.translate(x, y); c.rotate(rand(0, TAU));
  if (kind === 'burn') { const g = c.createRadialGradient(0, 0, R * 0.1, 0, 0, R); g.addColorStop(0, 'rgba(12,3,4,.72)'); g.addColorStop(0.55, 'rgba(18,5,5,.4)'); g.addColorStop(1, 'rgba(18,5,5,0)'); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); c.fillStyle = 'rgba(12,3,4,.35)'; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rand(0, 0.5), q = R * rand(0.6, 1.1); poly(c, [Math.cos(a - 0.12) * R * 0.3, Math.sin(a - 0.12) * R * 0.3, Math.cos(a) * q, Math.sin(a) * q, Math.cos(a + 0.12) * R * 0.3, Math.sin(a + 0.12) * R * 0.3]); c.fill(); } }
  else if (kind === 'frost') { c.strokeStyle = 'rgba(214,240,255,.6)'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, q = R * rand(0.6, 1); c.moveTo(0, 0); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.stroke(); }
  else { c.fillStyle = 'rgba(12,3,4,.6)'; disc(c, 0, 0, R * 0.5); c.fill(); c.strokeStyle = 'rgba(255,230,200,.28)'; c.lineWidth = 1.4; c.beginPath(); c.arc(0.8, 0.8, R * 0.5, 0.2, 2.2); c.stroke(); c.strokeStyle = 'rgba(12,3,4,.55)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rand(0, 0.6), q = R * rand(0.8, 1.5); c.moveTo(Math.cos(a) * R * 0.4, Math.sin(a) * R * 0.4); c.lineTo(Math.cos(a + 0.2) * q * 0.7, Math.sin(a + 0.2) * q * 0.7); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.stroke(); }
  c.restore();
}
// Dust shaken loose from above
export function shakeDust(x, R, n) { for (let i = 0; i < n; i++) add({ k: 'dust', x: x + rand(-R, R), y: rand(-10, 30), vx: rand(-8, 8), vy: rand(20, 90), t: rand(0.9, 1.8), r: rand(2, 5), c: '#cbb4a4', g: 60 }); }

export function moveStage(st, dt) {
  paintMarks(dt);
  const gust = (st.wind || 0) * (1 + Math.sin(st.t * 1.7) * 0.6);
  for (const l of lamps) { for (const s of st.shots) { const lx = l.x + Math.sin(l.a) * l.L, ly = Math.cos(l.a) * l.L - 8; if (Math.abs(s.x - lx) < 24 + s.r && Math.abs(s.y - ly) < 28 + s.r) { l.v += Math.sign(s.vx || 1) * (0.7 + s.r * 0.06) * Math.min(1, dt * 24); } } l.v += (-Math.sin(l.a) * 900 / l.L - l.v * 0.75 + gust * 1.6) * dt; l.a = Math.max(-1.25, Math.min(1.25, l.a + l.v * dt)); l.dim = Math.max(0, l.dim - dt); }
  beams.forEach((b, i) => { let p = st.players[i]; if (p && p.hp <= 0) p = st.players[1 - i]; const k = 1 - Math.exp(-dt * 4.5), t = p && p.hp > 0 ? p : { x: (i ? 860 : 420) + Math.sin(st.t * 0.35 + i * 2) * 190, y: 440 }; b.tx += (t.x - b.tx) * k; b.ty += (t.y - b.ty) * k; });
  lights = lights.filter(l => (l.t -= dt) > 0);
}
const beamPic = col => sprite('beam' + col, 256, 512, c => { c.fillStyle = grad(c, 0, 0, 0, 512, alpha(col, 0.5), alpha(col, 0.2), alpha(col, 0)); c.filter = 'blur(5px)'; poly(c, [118, 0, 138, 0, 236, 512, 20, 512]); c.fill(); c.filter = 'none'; });
// Light that falls on the set, behind the platforms and fighters
export function drawLight(c, z) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const b of beams) { const y0 = -70, d = Math.hypot(b.tx - b.x, b.ty - y0); c.save(); c.translate(b.x, y0); c.rotate(-Math.atan2(b.tx - b.x, b.ty - y0)); c.globalAlpha = 0.5; const w = 90 + d * 0.32; c.drawImage(beamPic(tone.lamp), -w / 2, 0, w, d * 1.32); c.restore(); glow(c, tone.lamp, b.tx, b.ty, 118, 0.2); }
  const many = lights.length > 2, g = many ? soft(c, 'flares', 8) : c; if (many) g.globalCompositeOperation = 'lighter';
  for (const l of lights) glow(g, l.c, l.x, l.y, l.r, (l.t / l.T) ** 1.5 * 0.75);
  if (many) laySoft(c, 'flares', 8);
  c.restore();
}
export function drawLamps(c, t) {
  for (const l of lamps) {
    c.save(); c.translate(l.x, -60); c.rotate(-l.a); const y = l.L + 60; c.strokeStyle = 'rgba(20,8,12,.9)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -80); c.lineTo(0, y - 24); c.stroke(); const on = l.dim > 0 ? (Math.sin(l.dim * 60) > 0 ? 0.25 : 0.8) : 0.92 + Math.sin(t * 7 + l.x) * 0.05, L = tone.lamp;
    c.globalCompositeOperation = 'lighter'; glow(c, L, 0, y, 92, 0.4 * on); c.globalCompositeOperation = 'source-over'; const [top, body, foot, trim] = tone.wood;
    if (l.kind === 'cage') { c.fillStyle = foot; rr(c, -11, y - 26, 22, 7, 3); c.fill(); c.fillStyle = mix(L, '#ffffff', 0.4 * on); rr(c, -8, y - 19, 16, 26, 7); c.fill(); c.strokeStyle = body; c.lineWidth = 2.6; for (const q of [-9, 0, 9]) { c.beginPath(); c.moveTo(q * 0.8, y - 20); c.quadraticCurveTo(q * 1.4, y - 6, q * 0.7, y + 9); c.stroke(); } c.fillStyle = body; rr(c, -8, y + 7, 16, 5, 2); c.fill(); }
    else if (l.kind === 'shade') { c.fillStyle = mix(L, '#ffffff', 0.5); disc(c, 0, y + 2, 8); c.fill(); c.fillStyle = grad(c, -26, 0, 26, 0, foot, top, foot); c.beginPath(); c.moveTo(-6, y - 26); c.lineTo(6, y - 26); c.quadraticCurveTo(10, y - 8, 27, y + 2); c.lineTo(-27, y + 2); c.quadraticCurveTo(-10, y - 8, -6, y - 26); c.fill(); c.fillStyle = trim; c.fillRect(-27, y, 54, 2.6); }
    else if (l.kind === 'paper') { c.fillStyle = ball(c, 0, y, 21, '#fff6dc', L, mix(L, '#b0402c', 0.55)); c.beginPath(); c.ellipse(0, y, 21, 18, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(120,40,24,.35)'; c.lineWidth = 1.4; for (const q of [-9, 0, 9]) { c.beginPath(); c.ellipse(0, y + q, Math.sqrt(1 - q * q / 324) * 21, 3, 0, 0, Math.PI); c.stroke(); } c.fillStyle = foot; rr(c, -8, y - 21, 16, 5, 2); c.fill(); rr(c, -6, y + 16, 12, 4, 2); c.fill(); }
    else { c.strokeStyle = trim; c.lineWidth = 3; c.beginPath(); c.moveTo(0, y - 24); c.lineTo(0, y); c.moveTo(-26, y - 8); c.quadraticCurveTo(-20, y + 8, 0, y + 3); c.quadraticCurveTo(20, y + 8, 26, y - 8); c.stroke(); for (const q of [-26, 0, 26]) { const h = q ? y - 9 : y - 5; c.fillStyle = '#fff4dc'; c.fillRect(q - 2.4, h - 9, 4.8, 10); c.fillStyle = mix(L, '#ffffff', 0.3); c.beginPath(); c.ellipse(q, h - 14 - on * 2, 3, 6 * on, 0, 0, TAU); c.fill(); } c.fillStyle = 'rgba(225,240,255,.8)'; for (const q of [-17, -6, 6, 17]) { poly(c, [q, y + 5, q + 3, y + 11, q, y + 18, q - 3, y + 11]); c.fill(); } }
    c.restore();
  }
}
