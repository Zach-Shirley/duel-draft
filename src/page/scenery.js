// Painted sets. Each arena has its own palette and backdrop, painted once per size into offscreen canvases.
import { W, H } from '../rules/arenas.js';
import { surface } from './props.js';
const T = (sky, mid, low, flat, lamp, wood, set) => ({ sky, mid, low, flat, lamp, wood, set });
// sky glow, middle, edge, painted-flat colour, lamp colour, [platform top, platform body, platform foot, trim], backdrop
export const THEMES = {
  main_stage: T('#6a1c2c', '#34101b', '#12060b', '#7c2436', '#ffcf9a', ['#8a4038', '#5b262c', '#270d14', '#e8b36a'], 'drapes'),
  catwalks: T('#1f4a50', '#142a31', '#080f13', '#2b666a', '#ffd9a0', ['#7c5a3e', '#4c3529', '#1d1412', '#d8a565'], 'ropes'),
  lifts: T('#6b4419', '#332010', '#120a06', '#8d5f28', '#ffd27a', ['#8b6a3c', '#54402a', '#231910', '#f0c676'], 'gears'),
  prop_room: T('#5c3a2c', '#2d1b18', '#110a0a', '#7a4d38', '#ffc78a', ['#7d4e36', '#4d2f26', '#20130f', '#d99a5c'], 'shelves'),
  trolley: T('#2c3f78', '#171f40', '#090b18', '#3d5596', '#ffe0a8', ['#5d6292', '#363a60', '#15172b', '#ffcf82'], 'city'),
  the_well: T('#2f5a42', '#172c25', '#080f0d', '#3f7355', '#d8ffcf', ['#5f7a63', '#364a3f', '#141f1a', '#b9d79a'], 'bricks'),
  rope_bridge: T('#a04a2c', '#4a1f1f', '#150809', '#c4663c', '#ffd8a0', ['#935034', '#572c25', '#24100f', '#ffbe7c'], 'canyon'),
  royal_boxes: T('#7c1f3a', '#3b1020', '#13060b', '#a3324f', '#ffe0a0', ['#a4783c', '#6a2434', '#2b0d18', '#ffd884'], 'boxes'),
  carousel: T('#5a2f78', '#2b1840', '#0f0818', '#7d46a0', '#ffd9f0', ['#9a5a96', '#5b3266', '#22122b', '#ffcf86'], 'tent'),
  backstage: T('#4a3038', '#241a22', '#0c080b', '#61424c', '#ffdfa8', ['#6d5450', '#403032', '#191214', '#caa27a'], 'frames'),
  furnace: T('#a03a12', '#43160d', '#130604', '#8e3a1c', '#ffb060', ['#6c4540', '#3d2626', '#170d0d', '#ff9a4c'], 'pipes'),
  crows_nest: T('#1f4f7a', '#122a45', '#070f1a', '#2f6a9a', '#fff0c8', ['#80603f', '#4f3a2b', '#1e1512', '#e0b878'], 'sea'),
  fly_loft: T('#5c2440', '#2c1322', '#0f070c', '#7c3558', '#ffd2b0', ['#7e4a4a', '#4c2a31', '#1d0f14', '#e6ac7c'], 'bags'),
  staircase: T('#86505a', '#3d2530', '#130b10', '#a8707a', '#fff0d8', ['#b08a80', '#6c4a50', '#2b1a20', '#ffe0ac'], 'columns'),
};
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const lin = (c, y0, y1, ...s) => { const g = c.createLinearGradient(0, y0, 0, y1); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); return g; };

const SETS = {
  drapes(c, t, r) { for (let x = -30; x < W + 60; x += 64) { const g = c.createLinearGradient(x, 0, x + 64, 0); g.addColorStop(0, 'rgba(0,0,0,.32)'); g.addColorStop(0.45, t.flat); g.addColorStop(1, 'rgba(0,0,0,.32)'); c.globalAlpha = 0.5; c.fillStyle = g; c.fillRect(x, 0, 65, 600); } c.globalAlpha = 0.75; for (let x = -40; x < W; x += 220) { c.fillStyle = t.flat; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 110, 190, x + 220, 0); c.fill(); c.strokeStyle = t.wood[3]; c.lineWidth = 4; c.beginPath(); c.moveTo(x, 4); c.quadraticCurveTo(x + 110, 194, x + 220, 4); c.stroke(); } },
  ropes(c, t, r) { c.strokeStyle = t.flat; for (let i = 0; i < 26; i++) { c.globalAlpha = 0.3 + r() * 0.4; c.lineWidth = 2 + r() * 3; const x = r() * W; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (r() - 0.5) * 60, 300 + r() * 400); c.stroke(); } c.globalAlpha = 0.55; for (const y of [130, 270, 400]) { c.fillStyle = t.flat; c.fillRect(0, y, W, 7); c.fillRect(0, y - 34, W, 3); for (let x = 20; x < W; x += 80) c.fillRect(x, y - 34, 3, 36); } },
  gears(c, t, r) { for (let i = 0; i < 9; i++) { const x = r() * W, y = 90 + r() * 480, R = 50 + r() * 110, n = Math.round(R / 7); c.globalAlpha = 0.28 + r() * 0.3; c.fillStyle = t.flat; c.beginPath(); for (let k = 0; k < n * 4; k++) { const a = k / (n * 4) * 6.283, q = k % 4 < 2 ? R : R * 0.86; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.moveTo(x + R * 0.6, y); c.arc(x, y, R * 0.6, 0, 6.283, true); c.fill(); for (let k = 0; k < 3; k++) { c.save(); c.translate(x, y); c.rotate(k * 1.047 + i); c.fillRect(-R * 0.65, -5, R * 1.3, 10); c.restore(); } } },
  shelves(c, t, r) { for (const y of [180, 320, 460, 600]) { c.globalAlpha = 0.6; c.fillStyle = t.flat; c.fillRect(0, y, W, 9); let x = 20; while (x < W) { const w = 24 + r() * 60, h = 24 + r() * 80; c.globalAlpha = 0.25 + r() * 0.35; const k = r(); if (k < 0.4) { rr(c, x, y - h, w, h, 6); c.fill(); } else if (k < 0.65) { c.beginPath(); c.arc(x + w / 2, y - w / 2, w / 2, 0, 7); c.fill(); } else if (k < 0.85) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w / 2, y - h); c.lineTo(x + w, y); c.fill(); } else { c.fillRect(x + w / 2 - 3, y - h, 6, h); c.beginPath(); c.arc(x + w / 2, y - h, 13, 0, 7); c.fill(); } x += w + 10 + r() * 34; } } },
  city(c, t, r) { c.globalAlpha = 0.9; c.fillStyle = '#e8ecff'; for (let i = 0; i < 70; i++) { c.globalAlpha = 0.2 + r() * 0.6; c.beginPath(); c.arc(r() * W, r() * 330, 0.8 + r() * 1.6, 0, 7); c.fill(); } c.globalAlpha = 0.9; c.fillStyle = '#ffeec4'; c.beginPath(); c.arc(960, 150, 52, 0, 7); c.fill(); for (let l = 0; l < 2; l++) { let x = -20; while (x < W) { const w = 60 + r() * 90, h = 150 + r() * 250 - l * 60; c.globalAlpha = 0.55 + l * 0.35; c.fillStyle = l ? t.low : t.flat; rr(c, x, 640 - h, w, h + 90, [8, 8, 0, 0]); c.fill(); c.fillStyle = '#ffd890'; for (let q = 0; q < 9; q++) if (r() < 0.4) { c.globalAlpha = 0.5; c.fillRect(x + 12 + (q % 3) * (w / 3 - 2), 660 - h + ((q / 3) | 0) * 38, 9, 14); } x += w + r() * 12; } } },
  bricks(c, t, r) { c.fillStyle = t.flat; for (let y = 0; y < H; y += 34) for (let x = (y / 34) % 2 ? -36 : 0; x < W; x += 74) { c.globalAlpha = 0.12 + r() * 0.3; rr(c, x + 2, y + 2, 69, 29, 7); c.fill(); } c.strokeStyle = '#6fae72'; c.lineWidth = 5; for (let i = 0; i < 13; i++) { c.globalAlpha = 0.45; let x = r() * W, y = 0; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 34; y += 22 + r() * 34; c.lineTo(x, y); c.moveTo(x + 9, y); c.arc(x, y, 7, 0, 6); c.moveTo(x, y); } c.stroke(); } },
  canyon(c, t, r) { c.globalAlpha = 0.95; c.fillStyle = '#ffd9a0'; c.beginPath(); c.arc(640, 330, 105, 0, 7); c.fill(); for (let l = 0; l < 3; l++) { c.globalAlpha = 0.6 + l * 0.18; c.fillStyle = [t.flat, '#7a3426', t.low][l]; for (const s of [0, 1]) { c.beginPath(); let x = s ? W : 0, y = 170 + l * 90; c.moveTo(x, H); c.lineTo(x, y); for (let k = 0; k < 7; k++) { x += (s ? -1 : 1) * (36 + r() * 52); c.lineTo(x, y); y += 34 + r() * 60; c.lineTo(x + (s ? -1 : 1) * 8, y); } c.lineTo(x, H); c.fill(); } } },
  boxes(c, t, r) { SETS.drapes(c, t, r); for (const y of [230, 400]) for (let x = 120; x < W - 60; x += 175) { c.globalAlpha = 0.85; c.fillStyle = t.low; c.beginPath(); c.roundRect(x, y - 92, 120, 110, [60, 60, 0, 0]); c.fill(); c.fillStyle = t.lamp; c.globalAlpha = 0.22; c.fill(); c.globalAlpha = 0.9; c.fillStyle = t.low; for (const q of [35, 82]) { c.beginPath(); c.arc(x + q, y - 14, 15, 0, 7); c.fill(); } c.fillStyle = t.wood[3]; c.globalAlpha = 0.6; rr(c, x - 9, y + 4, 138, 13, 6); c.fill(); } },
  tent(c, t, r) { for (let i = -9; i < 10; i++) { c.globalAlpha = 0.5; c.fillStyle = i % 2 ? t.flat : '#d98ab0'; c.beginPath(); c.moveTo(W / 2, -40); c.lineTo(W / 2 + i * 125 - 62, 430); c.lineTo(W / 2 + i * 125 + 62, 430); c.fill(); } for (let i = 0; i < 23; i++) { c.globalAlpha = 0.9; c.fillStyle = i % 2 ? '#ffd890' : '#ffb0d0'; const x = i * 58 + 4, y = 432 + Math.sin(i * 1.05) * 12; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } c.globalAlpha = 0.4; c.fillStyle = t.low; c.fillRect(0, 452, W, H); },
  frames(c, t, r) { for (let i = 0; i < 10; i++) { const x = i * 130 - 20 + r() * 40, w = 90 + r() * 90, h = 230 + r() * 260; c.globalAlpha = 0.5; c.strokeStyle = t.flat; c.lineWidth = 9; c.strokeRect(x, 640 - h, w, h); c.beginPath(); c.moveTo(x, 640); c.lineTo(x + w, 640 - h); c.stroke(); c.globalAlpha = 0.2; c.fillStyle = t.flat; c.fillRect(x, 640 - h, w, h); } for (let x = 110; x < W; x += 210) { c.globalAlpha = 1; c.strokeStyle = t.flat; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 120); c.stroke(); c.fillStyle = t.lamp; c.beginPath(); c.arc(x, 128, 9, 0, 7); c.fill(); } },
  pipes(c, t, r) { for (let i = 0; i < 13; i++) { const x = r() * W, y = 60 + r() * 460, w = 16 + r() * 22; c.globalAlpha = 0.45 + r() * 0.3; c.strokeStyle = t.flat; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, -20); c.lineTo(x, y); c.lineTo(x + (r() < 0.5 ? -1 : 1) * (130 + r() * 260), y); c.stroke(); c.fillStyle = t.wood[3]; c.globalAlpha = 0.35; c.fillRect(x - w * 0.7, y - 60, w * 1.4, 8); } for (const x of [250, 640, 1030]) { c.globalAlpha = 0.95; c.fillStyle = '#ffb14a'; c.beginPath(); c.roundRect(x - 48, 520, 96, 110, [48, 48, 0, 0]); c.fill(); c.fillStyle = t.low; for (let k = -30; k < 40; k += 20) c.fillRect(x + k - 3, 515, 7, 120); } },
  sea(c, t, r) { c.globalAlpha = 1; c.fillStyle = '#fff3d0'; c.beginPath(); c.arc(300, 170, 64, 0, 7); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 50; i++) { c.globalAlpha = 0.2 + r() * 0.5; c.beginPath(); c.arc(r() * W, r() * 340, 1 + r(), 0, 7); c.fill(); } for (const [x, k] of [[900, 1], [560, 0.6]]) { c.globalAlpha = 0.6; c.fillStyle = t.flat; c.fillRect(x, 470 - 270 * k, 6, 280 * k); c.beginPath(); c.moveTo(x + 10, 470 - 260 * k); c.quadraticCurveTo(x + 120 * k, 400 - 100 * k, x + 10, 470 - 40 * k); c.fill(); c.beginPath(); c.moveTo(x - 6, 470 - 210 * k); c.quadraticCurveTo(x - 80 * k, 420 - 80 * k, x - 6, 470 - 40 * k); c.fill(); c.beginPath(); c.moveTo(x - 90 * k, 462); c.lineTo(x + 110 * k, 462); c.lineTo(x + 80 * k, 500); c.lineTo(x - 65 * k, 500); c.fill(); } for (let l = 0; l < 4; l++) { c.globalAlpha = 0.75; c.fillStyle = l % 2 ? '#173a5c' : '#245a86'; c.beginPath(); c.moveTo(-40, H); for (let x = -40; x < W + 60; x += 50) c.quadraticCurveTo(x + 25, 462 + l * 46, x + 50, 494 + l * 46); c.lineTo(W + 60, H); c.fill(); } },
  bags(c, t, r) { SETS.ropes(c, t, r); for (let i = 0; i < 15; i++) { const x = r() * W, y = 120 + r() * 330; c.globalAlpha = 0.6; c.fillStyle = t.flat; c.beginPath(); c.ellipse(x, y, 19, 27, 0, 0, 7); c.fill(); c.fillRect(x - 6, y - 36, 12, 12); c.fillRect(x - 1, 0, 3, y - 30); } },
  columns(c, t, r) { for (let x = 40; x < W; x += 200) { const g = c.createLinearGradient(x, 0, x + 70, 0); g.addColorStop(0, t.low); g.addColorStop(0.4, t.flat); g.addColorStop(1, t.low); c.globalAlpha = 0.7; c.fillStyle = g; c.fillRect(x, 80, 70, 600); c.fillStyle = t.flat; rr(c, x - 14, 56, 98, 26, 8); c.fill(); c.globalAlpha = 0.45; c.fillStyle = t.lamp; c.beginPath(); c.roundRect(x + 100, 180, 74, 240, [37, 37, 0, 0]); c.fill(); c.fillStyle = t.low; c.globalAlpha = 0.8; c.fillRect(x + 135, 180, 5, 240); c.fillRect(x + 100, 290, 74, 5); } },
};

// The far layer is larger than the view so it can slide slowly behind the action.
export const FAR = { w: W * 1.2, h: H * 1.2 };
export function paintFar(arena, scale) {
  const t = THEMES[arena.id], o = document.createElement('canvas'); o.width = Math.round(FAR.w * scale); o.height = Math.round(FAR.h * scale); const c = o.getContext('2d'); c.scale(scale * 1.2, scale * 1.2);
  const g = c.createRadialGradient(W / 2, 290, 40, W / 2, 360, 800); g.addColorStop(0, t.sky); g.addColorStop(0.5, t.mid); g.addColorStop(1, t.low); c.fillStyle = g; c.fillRect(0, 0, W, H);
  let s = 7; for (const ch of arena.id) s = (s * 31 + ch.charCodeAt(0)) >>> 0; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  c.save(); SETS[t.set](c, t, r); c.restore(); c.globalAlpha = 1;
  // haze: pushes the set back so shots and fighters stay the brightest things on screen
  c.fillStyle = lin(c, 0, H, t.low + '66', t.mid + '99', t.low + 'ee'); c.fillRect(0, 0, W, H);
  for (const [x, a] of [[230, 0.3], [1050, -0.3], [640, 0]]) { c.save(); c.translate(x, -30); c.rotate(-a); c.fillStyle = lin(c, 0, 760, t.lamp + '1e', t.lamp + '00'); c.beginPath(); c.moveTo(-16, 0); c.lineTo(16, 0); c.lineTo(165, 780); c.lineTo(-165, 780); c.fill(); c.restore(); }
  const v = c.createRadialGradient(W / 2, H / 2, 330, W / 2, H / 2, 800); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  return o;
}
export function slab(c, t, s, moving, arena) {
  const { x, y, w, h } = s, [top, body, foot, trim] = t.wood;
  if (s.thin) {
    c.fillStyle = 'rgba(0,0,0,.28)'; rr(c, x + 5, y + 9, w - 6, h, 7); c.fill(); c.fillStyle = lin(c, y, y + h, trim, top, foot); rr(c, x, y, w, h, 6); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; for (let i = x + 30; i < x + w - 10; i += 30) { c.beginPath(); c.moveTo(i, y + 3); c.lineTo(i, y + h - 1); c.stroke(); }
    c.strokeStyle = foot; c.lineWidth = 5; for (const q of [x + 16, x + w - 16]) { const d = q < x + w / 2 ? 1 : -1; c.beginPath(); c.moveTo(q, y + h); c.lineTo(q, y + h + 20); c.lineTo(q + d * 20, y + h); c.stroke(); } return;
  }
  c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, x + 7, y + 8, w, h, 11); c.fill();
  c.fillStyle = lin(c, y, y + Math.max(h, 40), top, body, foot); rr(c, x, y, w, h, Math.min(11, h / 2)); c.fill();
  c.save(); rr(c, x, y, w, h, Math.min(11, h / 2)); c.clip();
  c.strokeStyle = 'rgba(0,0,0,.24)'; c.lineWidth = 2; for (let i = x + 44; i < x + w - 12; i += 44) { c.beginPath(); c.moveTo(i, y + 9); c.lineTo(i, y + h); c.stroke(); } c.strokeStyle = 'rgba(255,255,255,.05)'; for (let j = y + 30; j < y + h; j += 26) { c.beginPath(); c.moveTo(x, j); c.lineTo(x + w, j + 3); c.stroke(); }
  if (arena) { let q = Math.round(x * 7 + y * 13 + w) >>> 0; surface(c, arena, t, s, () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296); }
  if (h >= 36 && w >= 90) { // hanging trim along the front
    c.fillStyle = body; c.strokeStyle = trim; c.lineWidth = 2.5; const n = Math.max(2, Math.round(w / 62)), k = w / n; for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(x + i * k, y + 8); c.quadraticCurveTo(x + (i + 0.5) * k, y + 34, x + (i + 1) * k, y + 8); c.fill(); c.stroke(); c.fillStyle = trim; c.beginPath(); c.arc(x + i * k, y + 11, 3.2, 0, 7); c.fill(); c.fillStyle = body; }
  }
  c.fillStyle = trim; c.fillRect(x, y, w, 5); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x + 6, y + 1, w - 12, 1.5); c.restore();
  if (moving) { c.fillStyle = trim; for (const q of [13, w - 13]) { c.beginPath(); c.arc(x + q, y + h / 2 + 2, 4, 0, 7); c.fill(); } }
}
export const PAD = { x: 20, top: 20, bottom: 40 };
export function paintNear(arena, scale) {
  const t = THEMES[arena.id], o = document.createElement('canvas'); o.width = Math.round((W + PAD.x * 2) * scale); o.height = Math.round((H + PAD.top + PAD.bottom) * scale); const c = o.getContext('2d'); c.scale(scale, scale); c.translate(PAD.x, PAD.top);
  // posts under wide platforms, down to the pit
  for (const s of arena.solids) if (!s.thin && !s.move && !s.turn && !s.hp && !s.hot && s.w > 90 && s.h < 130) for (const q of s.w > 400 ? [0.12, 0.5, 0.88] : [0.25, 0.75]) { c.fillStyle = lin(c, s.y + s.h, H + 40, t.wood[2], t.low); c.fillRect(s.x + s.w * q - 9, s.y + s.h - 6, 18, H); }
  for (const s of arena.solids) if (!s.move && !s.turn && !s.hp && !s.hot) slab(c, t, s, false, arena);
  return o;
}
// Heads in the front rows. Drawn over the bottom edge; they bob when something happens.
export function paintCrowd(scale) {
  const o = document.createElement('canvas'); o.width = Math.round(1500 * scale); o.height = Math.round(110 * scale); const c = o.getContext('2d'); c.scale(scale, scale); let s = 5; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  c.fillStyle = '#0b0407'; for (let x = 0; x < 1500; x += 46 + r() * 22) { const y = 56 + r() * 16, k = 17 + r() * 6; c.beginPath(); c.arc(x, y, k, 0, 7); c.fill(); c.beginPath(); c.roundRect(x - k * 1.5, y + k * 0.8, k * 3, 90, 18); c.fill(); if (r() < 0.25) { c.fillRect(x - k * 0.9, y - k * 1.9, k * 1.8, k * 1.3); c.fillRect(x - k * 1.4, y - k * 0.8, k * 2.8, 5); } }
  return o;
}
