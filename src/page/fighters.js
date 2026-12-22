// Draws the duelists.
import { glow, rr, rand } from './kit.js';
import { add } from './fx.js';
const BODY = 1.18, tails = [[], []];   // drawn a little larger than the hit box, so near misses feel fair
export const resetFighters = () => { tails[0].length = tails[1].length = 0; };
export function drawMask(c, kind, color, face, r) {
  c.save(); c.scale(face * r / 14, r / 14);
  c.fillStyle = color; c.strokeStyle = '#1a0710'; c.lineWidth = 1.6; c.lineJoin = 'round';
  const shape = f => { c.beginPath(); f(); c.fill(); c.stroke(); };
  if (kind === 'fox' || kind === 'cat') { const h = kind === 'fox' ? 13 : 9; shape(() => { c.moveTo(-12, -6); c.lineTo(-10, -9 - h); c.lineTo(-2, -10); }); shape(() => { c.moveTo(12, -6); c.lineTo(10, -9 - h); c.lineTo(2, -10); }); }
  if (kind === 'ram') for (const s of [-1, 1]) { c.lineWidth = 5; c.strokeStyle = '#7d6446'; c.beginPath(); c.arc(s * 13, -5, 7, 0, 5); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = '#1a0710'; }
  if (kind === 'jester') for (const s of [-1, 0, 1]) { shape(() => { c.moveTo(s * 7 - 5, -8); c.quadraticCurveTo(s * 13, -26, s * 19, -17 - (s ? 0 : 9)); c.quadraticCurveTo(s * 13, -15, s * 7 + 5, -8); }); shape(() => { c.arc(s * 19, -16 - (s ? 0 : 9), 2.6, 0, 7); }); }
  if (kind === 'crown') shape(() => { c.moveTo(-11, -8); c.lineTo(-13, -21); c.lineTo(-6, -15); c.lineTo(0, -24); c.lineTo(6, -15); c.lineTo(13, -21); c.lineTo(11, -8); });
  if (kind === 'owl') { shape(() => { c.moveTo(-13, -4); c.lineTo(-15, -17); c.lineTo(-4, -11); }); shape(() => { c.moveTo(13, -4); c.lineTo(15, -17); c.lineTo(4, -11); }); }
  c.fillStyle = '#f5e9de'; shape(() => { if (kind === 'moon') { c.arc(0, 0, 13, 0, 7); } else { c.moveTo(-12, -9); c.quadraticCurveTo(0, -15, 12, -9); c.quadraticCurveTo(13, 7, 0, kind === 'fox' || kind === 'bird' ? 16 : 13); c.quadraticCurveTo(-13, 7, -12, -9); } });
  c.fillStyle = color; c.beginPath(); c.moveTo(1, -12); c.quadraticCurveTo(9, -12, 11, -8); c.quadraticCurveTo(12, 6, 1, 12); c.fill();
  if (kind === 'bird') shape(() => { c.moveTo(5, -1); c.quadraticCurveTo(20, 1, 21, 9); c.quadraticCurveTo(12, 6, 5, 7); });
  c.fillStyle = '#1a0710';
  if (kind === 'owl' || kind === 'bone') { c.beginPath(); c.arc(-3, -2, 3.6, 0, 7); c.arc(7, -2, 3.6, 0, 7); c.fill(); } else { c.beginPath(); c.moveTo(-7, -4); c.quadraticCurveTo(-2, -6, 0, -1); c.quadraticCurveTo(-4, 1, -7, -4); c.moveTo(11, -4); c.quadraticCurveTo(6, -6, 4, -1); c.quadraticCurveTo(8, 1, 11, -4); c.fill(); }
  if (kind === 'bone') { c.lineWidth = 1.2; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(2 + i * 2.4, 5); c.lineTo(2 + i * 2.2, 9); c.stroke(); } }
  c.restore();
}

export function duelist(cx, p, i, t, looks) {
  const L = looks[i], S = p.S, k = p.hh / 24 * BODY, tail = tails[i];
  // cape: a short chain that trails behind the shoulders
  const ax = p.x - p.face * 5 * k, ay = p.y - 8 * k;
  if (!tail.length || Math.hypot(tail[0].x - ax, tail[0].y - ay) > 130) { tail.length = 0; for (let n = 0; n < 7; n++) tail.push({ x: ax, y: ay + n * 6 * k }); }
  tail[0].x = ax; tail[0].y = ay;
  for (let n = 1; n < 7; n++) { const a = tail[n - 1], b = tail[n]; b.x += -p.vx * 0.006 - p.face * 0.7 + Math.sin(t * 7 + n) * 0.4; b.y += 1.5 - p.vy * 0.003; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, len = 6.2 * k; b.x = a.x + dx / d * len; b.y = a.y + dy / d * len; }
  let alpha = p.hidden > 0 ? 0.0 : 1; if (p.hidden > 0 && !p.bot) alpha = 0.25;
  if (alpha <= 0) return;
  cx.globalAlpha = alpha;
  cx.fillStyle = L.color; cx.beginPath(); cx.moveTo(tail[0].x, tail[0].y - 7 * k);
  for (let n = 1; n < 7; n++) cx.lineTo(tail[n].x - 5 * k * (n / 7) , tail[n].y - (7 - n * 0.4) * k); for (let n = 6; n >= 0; n--) cx.lineTo(tail[n].x + 5 * k * (n / 7), tail[n].y + (6 + n * 0.3) * k); cx.closePath(); cx.globalAlpha = alpha * 0.75; cx.fill(); cx.globalAlpha = alpha;
  const sq = Math.max(-0.14, Math.min(0.16, p.vy / 5200)), run = p.on ? Math.sin(p.x * 0.09) * Math.min(1, Math.abs(p.vx) / 200) : 0;
  cx.save(); cx.translate(p.x, p.y + p.hh); cx.scale(k * (1 - sq), k * (1 + sq)); cx.rotate(p.vx / 330 * 0.1);
  cx.strokeStyle = '#1a0710'; cx.lineWidth = 5; cx.lineCap = 'round'; const air = p.on ? 0 : 5;
  cx.beginPath(); cx.moveTo(-5, -14); cx.lineTo(-6 + run * 8, -2 - Math.max(0, run) * 5 - air); cx.moveTo(5, -14); cx.lineTo(6 - run * 8, -2 - Math.max(0, -run) * 5 - air * 0.4); cx.stroke();
  // coat
  cx.fillStyle = p.flash > 0 ? '#fff' : '#2a1220'; cx.strokeStyle = L.color; cx.lineWidth = 2.4; cx.beginPath(); cx.moveTo(-8, -34); cx.quadraticCurveTo(0, -39, 8, -34); cx.quadraticCurveTo(16, -20, 14, -8); cx.quadraticCurveTo(0, -3, -14, -8); cx.quadraticCurveTo(-16, -20, -8, -34); cx.fill(); cx.stroke();
  cx.translate(p.face * 2, -36); cx.rotate(Math.max(-0.35, Math.min(0.35, Math.asin(Math.sin(p.aim)) * 0.35)) * p.face); drawMask(cx, L.mask, L.color, p.face, 13); cx.restore();
  // pistol
  cx.save(); cx.translate(p.x, p.y - 5); cx.rotate(p.aim); cx.scale(BODY, BODY); const rec = Math.max(0, 0.1 - p.sinceShot) * 60; cx.translate(-rec, 0); if (p.face < 0) cx.scale(1, -1);
  cx.fillStyle = '#d9b98a'; cx.strokeStyle = '#1a0710'; cx.lineWidth = 1.6; rr(cx, 10, -4, 19 + Math.min(8, S.dmg / 12), 5 + Math.min(5, S.shotSize / 5), 2.5); cx.fill(); cx.stroke(); cx.fillStyle = '#5b2a24'; rr(cx, 9, -2, 6, 11, 2.5); cx.fill(); cx.stroke(); cx.restore();
  cx.globalAlpha = 1;
  // parry
  if (p.parryT > 0) { const R = p.hh + 20; glow(cx, '#fff2d8', p.x, p.y, R * 1.7, 0.7); cx.strokeStyle = '#fff6e4'; cx.lineWidth = 5; cx.beginPath(); cx.arc(p.x, p.y, R, 0, 7); cx.stroke(); }
  if (p.bell > 0) { cx.strokeStyle = 'rgba(210,240,255,.75)'; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(p.x, p.y - 4, p.hw + 15, p.hh + 15, 0, 0, 7); cx.stroke(); }
  if (S.lantern) { const a = p.lanternA, x = p.x + Math.cos(a) * 54, y = p.y + Math.sin(a) * 40; const ok = p.lanternT <= 0; glow(cx, ok ? '#ffd27a' : '#6b4a4a', x, y, ok ? 26 : 12, 0.9); cx.fillStyle = ok ? '#ffe9b8' : '#6b4a4a'; rr(cx, x - 5, y - 6, 10, 12, 3); cx.fill(); }
  if (S.thickAir) { cx.strokeStyle = 'rgba(190,215,255,.13)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(p.x, p.y, 170, 0, 7); cx.stroke(); }
  if (p.gliding) { cx.fillStyle = L.color; cx.strokeStyle = '#1a0710'; cx.lineWidth = 2; cx.beginPath(); cx.arc(p.x, p.y - p.hh - 26, 26, Math.PI, 0); cx.closePath(); cx.fill(); cx.stroke(); cx.beginPath(); cx.moveTo(p.x, p.y - p.hh - 26); cx.lineTo(p.x, p.y - 6); cx.stroke(); }
  if (p.slowT > 0) glow(cx, '#a8dcff', p.x, p.y, 40, 0.45); if (p.burnT > 0 && Math.random() < 0.5) add({ k: 'ember', x: p.x + rand(-12, 12), y: p.y + rand(-15, 15), vy: -90, t: 0.4, r: 4, c: '#ff9a4a' });
  // ammo pips and parry light sit above the head where the eyes already are
  const n = S.ammo, yy = p.y - p.hh * BODY - 42, w = Math.min(7, 64 / n);
  if (p.hidden <= 0 || !p.bot) {
    if (p.reloadT > 0 && p.ammo === 0) { cx.fillStyle = 'rgba(0,0,0,.45)'; rr(cx, p.x - 24, yy, 48, 5, 2.5); cx.fill(); cx.fillStyle = '#f3e6da'; rr(cx, p.x - 24, yy, Math.max(4, 48 * p.reloadT / S.reload), 5, 2.5); cx.fill(); }
    else for (let q = 0; q < n; q++) { cx.fillStyle = q < p.ammo ? '#f3e6da' : 'rgba(243,230,218,.22)'; cx.fillRect(p.x - n * w / 2 + q * w + 0.8, yy, w - 1.6, 5); }
    const cd = Math.max(0, p.parryCd) / S.parryCd; cx.lineWidth = 3; cx.strokeStyle = 'rgba(0,0,0,.4)'; cx.beginPath(); cx.arc(p.x + p.hw + 27, yy + 2, 6, 0, 7); cx.stroke(); cx.strokeStyle = cd > 0 ? 'rgba(255,240,215,.45)' : '#fff0d7'; cx.beginPath(); cx.arc(p.x + p.hw + 27, yy + 2, 6, -Math.PI / 2, -Math.PI / 2 + (1 - cd) * 6.283); cx.stroke();
  }
}
