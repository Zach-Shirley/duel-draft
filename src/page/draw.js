// Draws one duel. Backdrops and scenery are painted once to an offscreen canvas and reused.
import { W, H } from '../rules/arenas.js';
import { save } from './save.js';
import { THEMES, FAR, PAD, paintFar, paintNear, paintCrowd, slab } from './scenery.js';
let cv, cx, far = null, near = null, crowd = null, backId = '', scale = 1, theme = THEMES.main_stage;
const BODY = 1.18;                       // fighters are drawn a little larger than their hit box, so near misses feel fair
const cam = { x: W / 2, y: H / 2, z: 1, fresh: true }, kick = { x: 0, y: 0 }; let cheer = 0; const motes = Array.from({ length: 34 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() }));
export const toWorld = (mx, my) => [cam.x + (mx - W / 2) / cam.z, cam.y + (my - H / 2) / cam.z];
const parts = [], pops = []; let shake = 0, flash = 0; const tails = [[], []]; const glow = {};
export const TEAM = ['#ff7a5c', '#5ec8ff'];
let looks = [{ mask: 'plain', color: TEAM[0] }, { mask: 'plain', color: TEAM[1] }];
export const setLooks = l => { looks = l; };
export function initDraw(canvas, onLost, onBack) {
  cv = canvas; cx = cv.getContext('2d', { alpha: false });
  cv.addEventListener('contextlost', e => { e.preventDefault(); onLost(); });
  cv.addEventListener('contextrestored', () => { backId = ''; for (const k in glow) delete glow[k]; onBack(); });
  const fit = () => { const r = cv.getBoundingClientRect(), want = Math.min(1.5, Math.max(0.6, r.width / W * Math.min(devicePixelRatio || 1, 1.5))); if (Math.abs(want - scale) > 0.02) { scale = want; cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); backId = ''; } };
  addEventListener('resize', fit); fit(); setTimeout(fit, 50);
}
export function resetDraw() { parts.length = pops.length = 0; shake = flash = cheer = kick.x = kick.y = 0; cam.fresh = true; tails[0].length = tails[1].length = 0; }
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
const rand = (a, b) => a + Math.random() * (b - a);

// Keeps both fighters in view and as large as that allows. Slow to zoom in, quick to zoom out.
function moveCamera(st, dt, focus) {
  let tx = W / 2, ty = H / 2, tz = 1; const P = st.players;
  if (P.length && save.follow !== false) {
    const [a, b] = P; let x0 = Math.min(a.x, b.x) - 250, x1 = Math.max(a.x, b.x) + 250, y0 = Math.min(a.y, b.y) - 215, y1 = Math.max(a.y, b.y) + 150;
    tz = Math.max(1, Math.min(1.55, W / (x1 - x0), H / (y1 - y0))); tx = (x0 + x1) / 2; ty = (y0 + y1) / 2;
    if (focus) { tz = 1.75; tx = focus.x; ty = focus.y - 20; }
    const vw = W / tz / 2, vh = H / tz / 2; tx = Math.max(vw, Math.min(W - vw, tx)); ty = Math.max(vh - 40, Math.min(H - vh, ty));
  }
  const k = cam.fresh ? 1 : 1 - Math.exp(-dt * (tz < cam.z ? 5 : 1.9)), m = cam.fresh ? 1 : 1 - Math.exp(-dt * 3.6); cam.fresh = false;
  cam.z += (tz - cam.z) * k; cam.x += (tx - cam.x) * m; cam.y += (ty - cam.y) * m;
}
function crate(c, r) {
  const k = r.hp / r.maxHp, sh = r.regrow && !r.crate;
  c.fillStyle = sh ? '#5a2c30' : '#9a6540'; rr(c, r.x + 1, r.y + 1, r.w - 2, r.h - 2, r.thin ? 6 : 8); c.fill();
  c.strokeStyle = sh ? '#c98a6a' : '#5b3524'; c.lineWidth = 3; if (sh) c.setLineDash([]);
  rr(c, r.x + 3, r.y + 3, r.w - 6, Math.max(4, r.h - 6), 6); c.stroke();
  if (r.h > 30 && r.w < 80) { c.beginPath(); c.moveTo(r.x + 6, r.y + r.h - 6); c.lineTo(r.x + r.w - 6, r.y + 6); c.stroke(); }
  if (k < 0.99) { c.strokeStyle = 'rgba(20,4,8,.8)'; c.lineWidth = 2; const n = k < 0.4 ? 3 : k < 0.7 ? 2 : 1; for (let i = 0; i < n; i++) { const x = r.x + r.w * (0.25 + 0.25 * i); c.beginPath(); c.moveTo(x, r.y + 2); c.lineTo(x + 7, r.y + r.h * 0.4); c.lineTo(x - 4, r.y + r.h * 0.65); c.lineTo(x + 5, r.y + r.h - 2); c.stroke(); } }
}
function orb(color) {   // glow sprite drawn once per colour
  if (glow[color]) return glow[color];
  const o = document.createElement('canvas'); o.width = o.height = 96; const c = o.getContext('2d'), g = c.createRadialGradient(48, 48, 2, 48, 48, 48); g.addColorStop(0, color); g.addColorStop(0.25, color + '88'); g.addColorStop(1, color + '00'); c.fillStyle = g; c.fillRect(0, 0, 96, 96); return glow[color] = o;
}
const light = (color, x, y, r, a = 1) => { cx.globalAlpha = a; cx.drawImage(orb(color), x - r, y - r, r * 2, r * 2); cx.globalAlpha = 1; };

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

function duelist(p, i, t) {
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
  if (p.parryT > 0) { const R = p.hh + 20; light('#fff2d8', p.x, p.y, R * 1.7, 0.7); cx.strokeStyle = '#fff6e4'; cx.lineWidth = 5; cx.beginPath(); cx.arc(p.x, p.y, R, 0, 7); cx.stroke(); }
  if (p.bell > 0) { cx.strokeStyle = 'rgba(210,240,255,.75)'; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(p.x, p.y - 4, p.hw + 15, p.hh + 15, 0, 0, 7); cx.stroke(); }
  if (S.lantern) { const a = p.lanternA, x = p.x + Math.cos(a) * 54, y = p.y + Math.sin(a) * 40; const ok = p.lanternT <= 0; light(ok ? '#ffd27a' : '#6b4a4a', x, y, ok ? 26 : 12, 0.9); cx.fillStyle = ok ? '#ffe9b8' : '#6b4a4a'; rr(cx, x - 5, y - 6, 10, 12, 3); cx.fill(); }
  if (S.thickAir) { cx.strokeStyle = 'rgba(190,215,255,.13)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(p.x, p.y, 170, 0, 7); cx.stroke(); }
  if (p.gliding) { cx.fillStyle = L.color; cx.strokeStyle = '#1a0710'; cx.lineWidth = 2; cx.beginPath(); cx.arc(p.x, p.y - p.hh - 26, 26, Math.PI, 0); cx.closePath(); cx.fill(); cx.stroke(); cx.beginPath(); cx.moveTo(p.x, p.y - p.hh - 26); cx.lineTo(p.x, p.y - 6); cx.stroke(); }
  if (p.slowT > 0) light('#a8dcff', p.x, p.y, 40, 0.45); if (p.burnT > 0 && Math.random() < 0.5) parts.push({ x: p.x + rand(-12, 12), y: p.y + rand(-15, 15), vx: 0, vy: -90, t: 0.4, m: 0.4, r: 4, c: '#ff9a4a' });
  // ammo pips and parry light sit above the head where the eyes already are
  const n = S.ammo, yy = p.y - p.hh * BODY - 42, w = Math.min(7, 64 / n);
  if (p.hidden <= 0 || !p.bot) {
    if (p.reloadT > 0 && p.ammo === 0) { cx.fillStyle = 'rgba(0,0,0,.45)'; rr(cx, p.x - 24, yy, 48, 5, 2.5); cx.fill(); cx.fillStyle = '#f3e6da'; rr(cx, p.x - 24, yy, Math.max(4, 48 * p.reloadT / S.reload), 5, 2.5); cx.fill(); }
    else for (let q = 0; q < n; q++) { cx.fillStyle = q < p.ammo ? '#f3e6da' : 'rgba(243,230,218,.22)'; cx.fillRect(p.x - n * w / 2 + q * w + 0.8, yy, w - 1.6, 5); }
    const cd = Math.max(0, p.parryCd) / S.parryCd; cx.lineWidth = 3; cx.strokeStyle = 'rgba(0,0,0,.4)'; cx.beginPath(); cx.arc(p.x + p.hw + 27, yy + 2, 6, 0, 7); cx.stroke(); cx.strokeStyle = cd > 0 ? 'rgba(255,240,215,.45)' : '#fff0d7'; cx.beginPath(); cx.arc(p.x + p.hw + 27, yy + 2, 6, -Math.PI / 2, -Math.PI / 2 + (1 - cd) * 6.283); cx.stroke();
  }
}

// Turns what happened in the rules into sparks, numbers and shake
export function effects(ev) {
  for (const e of ev) {
    const spray = (n, c, v, r = 3, t = 0.4) => { for (let i = 0; i < n && parts.length < 400; i++) { const a = rand(0, 6.283), s = rand(0.2, 1) * v; parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, t: rand(0.5, 1) * t, m: t, r: rand(0.5, 1) * r, c }); } };
    if (e.k === 'hit') {
      const big = Math.min(1, e.n / 60), c = Math.cos(e.a), sn = Math.sin(e.a); cheer = Math.min(1, cheer + 0.25 + big * 0.5); kick.x += c * (5 + 12 * big); kick.y += sn * (5 + 12 * big);
      parts.push({ x: e.x, y: e.y, vx: 0, vy: 0, t: 0.16, m: 0.16, r: 26 + 34 * big, c: '#fff', star: e.a });
      for (let i = 0; i < 9 + big * 12; i++) { const a = e.a + rand(-0.55, 0.55), v = rand(200, 620) * (0.7 + big * 0.6), t = rand(0.18, 0.42); parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t, m: t, r: rand(2.5, 5), c: i % 3 ? looks[e.i].color : '#fff', line: 1, g: 500 }); }
      shake = Math.min(12, shake + 2 + e.n * 0.09); } else if (e.k === 'boom') { spray(16, '#ffb070', e.r * 3.6, 6, 0.45); for (let i = 0; i < 7; i++) parts.push({ x: e.x + rand(-20, 20), y: e.y + rand(-20, 20), vx: rand(-60, 60), vy: rand(-90, -20), t: 0.7, m: 0.7, r: rand(10, 22), c: '#4a3034', g: -60 }); shake = Math.min(14, shake + 5); cheer = Math.min(1, cheer + 0.2); }
    else if (e.k === 'caught') { spray(16, '#fff2d8', 420, 3, 0.35); flash = 0.12; cheer = Math.min(1, cheer + 0.6); parts.push({ x: e.x, y: e.y, vx: 0, vy: 0, t: 0.3, m: 0.3, r: 95, c: '#fff6e4', ring: 1 }); pops.push({ x: e.x, y: e.y - 62, s: 'Parry!', t: 0.6 }); } else if (e.k === 'break') { for (let i = 0; i < 12; i++) parts.push({ x: e.x + rand(-e.w, e.w) / 2, y: e.y + rand(-e.h, e.h) / 2, vx: rand(-160, 160), vy: rand(-240, 0), t: 0.8, m: 0.8, r: rand(3, 8), c: '#9a6540', sq: 1, g: 900 }); }
    else if (e.k === 'bounce' || e.k === 'puff' || e.k === 'spark' || e.k === 'phase') spray(3, '#ffd9b0', 130, 2.5, 0.25); else if (e.k === 'down') { spray(50, looks[e.i].color, 560, 6, 0.9); shake = 16; cheer = 1; for (const h of [-1, 1]) parts.push({ x: e.x, y: e.y - 24, vx: h * rand(120, 240), vy: rand(-420, -300), t: 2.2, m: 2.2, r: 17, c: looks[e.i].color, half: h, g: 900 }); parts.push({ x: e.x, y: e.y, vx: 0, vy: 0, t: 0.5, m: 0.5, r: 190, c: '#fff', ring: 1 }); } else if (e.k === 'jump') { if (e.air) spray(5, '#cbb4ad', 90, 3, 0.3); }
    else if (e.k === 'land') { if (e.slam) { spray(18, '#cbb4ad', 330, 5); shake = 8; } } else if (e.k === 'shot') light && parts.push({ x: e.x, y: e.y, vx: 0, vy: 0, t: 0.07, m: 0.07, r: e.big ? 32 : 20, c: '#ffe2b0', star: e.a }); else if (e.k === 'swap') { spray(14, '#e8c8ff', 260); e.x = e.x2; e.y = e.y2; spray(14, '#e8c8ff', 260); }
    else if (e.k === 'bell' || e.k === 'lantern') spray(14, '#d6f0ff', 260); else if (e.k === 'understudy') { spray(30, '#fff', 360, 4, 0.6); pops.push({ x: e.x, y: e.y - 50, s: 'Understudy!', t: 1.1 }); } else if (e.k === 'shove') spray(16, '#fff', 420, 3, 0.25);
    if (e.k === 'hurt' && e.n >= 1) {
      // hits that land together share one number
      const old = pops.find(q => q.who === e.i && q.t > 0.52);
      if (old) { old.sum += e.n; old.s = String(Math.round(old.sum)); old.big = old.sum > 35; old.t = 0.7; } else pops.push({ who: e.i, sum: e.n, x: e.x + rand(-10, 10), y: e.y - 14, s: String(Math.round(e.n)), t: 0.7, big: e.n > 35 });
    }
  }
  if (pops.length > 30) pops.splice(0, pops.length - 30);
}

export function draw(st, dt, extra = {}) {
  const P = st.players;
  if (backId !== st.arena.id + cv.width) { theme = THEMES[st.arena.id]; far = paintFar(st.arena, scale); near = paintNear(st.arena, scale * 1.3); crowd = crowd && crowd.k === scale ? crowd : Object.assign(paintCrowd(scale), { k: scale }); backId = st.arena.id + cv.width; }
  moveCamera(st, dt, st.over && P.length ? P.find(p => p.hp <= 0) : null);
  const sh = save.shake && shake > 0.3 ? shake : 0; shake *= Math.pow(0.001, dt); kick.x *= Math.pow(0.0005, dt); kick.y *= Math.pow(0.0005, dt); cheer = Math.max(0, cheer - dt * 1.1);
  const z = cam.z, jx = rand(-sh, sh) * 0.7 + (save.shake ? kick.x : 0), jy = rand(-sh, sh) * 0.7 + (save.shake ? kick.y : 0);
  // far set: moves at a third of the camera's speed
  const fz = 1 + (z - 1) * 0.35, fx = W / 2 - FAR.w * fz / 2 - (cam.x - W / 2) * 0.3, fy = H / 2 - FAR.h * fz / 2 - (cam.y - H / 2) * 0.3;
  cx.setTransform(scale, 0, 0, scale, 0, 0); cx.drawImage(far, Math.min(0, Math.max(W - FAR.w * fz, fx)), Math.min(0, Math.max(H - FAR.h * fz, fy)), FAR.w * fz, FAR.h * fz);
  cx.fillStyle = theme.lamp; for (const m of motes) { m.x += (m.s - 0.4) * 9 * dt; m.y -= (4 + m.s * 9) * dt; if (m.y < -5) { m.y = H; m.x = Math.random() * W; } cx.globalAlpha = 0.12 + 0.22 * m.s; cx.beginPath(); cx.arc(m.x, m.y, 0.8 + m.s * 1.7, 0, 7); cx.fill(); } cx.globalAlpha = 1;
  const view = () => cx.setTransform(scale * z, 0, 0, scale * z, scale * (W / 2 - cam.x * z + jx), scale * (H / 2 - cam.y * z + jy)); view();
  const nearAll = !st.solids.some(r => r.regrow && r.dead);
  if (nearAll) cx.drawImage(near, -PAD.x, -PAD.top, W + PAD.x * 2, H + PAD.top + PAD.bottom);
  for (const r of st.solids) if (r.regrow) { if (r.dead) { cx.strokeStyle = 'rgba(255,220,190,.22)'; cx.lineWidth = 2; rr(cx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8); cx.stroke(); } else if (!nearAll && !r.move && !r.turn) slab(cx, theme, r); }
  for (const r of st.solids) {
    if (r.dead) continue;
    if (r.hot) { light('#ff7a30', r.x + r.w / 2, r.y + 10, r.w * 0.6, 0.55); cx.fillStyle = '#ff8a3c'; rr(cx, r.x, r.y, r.w, r.h, 10); cx.fill(); cx.fillStyle = '#ffd08a'; rr(cx, r.x + 6, r.y + 3, r.w - 12, 5, 3); cx.fill(); }
    else if (r.move || r.turn) { if (r.move && r.move.dy) { cx.strokeStyle = 'rgba(240,210,180,.25)'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(r.x + r.w / 2, -300); cx.lineTo(r.x + r.w / 2, r.y); cx.stroke(); } slab(cx, theme, r, true); }
    else if (r.maxHp && !(r.regrow && !r.crate && r.hp === r.maxHp)) crate(cx, r);
  }
  if (st.wind) { cx.strokeStyle = 'rgba(255,255,255,.09)'; cx.lineWidth = 2; cx.beginPath(); for (let i = 0; i < 14; i++) { const x = ((st.t * st.wind * 420 + i * 197) % 1400 + 1400) % 1400 - 60, y = (i * 83) % 640 + 40; cx.moveTo(x, y); cx.lineTo(x + 70, y + 3); } cx.stroke(); }
  if (st.hot) { cx.fillStyle = `rgba(255,110,40,${0.10 + 0.04 * Math.sin(st.t * 5)})`; for (const r of st.solids) if (!r.dead) cx.fillRect(r.x, r.y - 5, r.w, 6); }
  for (const t of st.turrets) { cx.save(); cx.translate(t.x, t.y); cx.fillStyle = '#3a1a22'; cx.strokeStyle = looks[t.owner].color; cx.lineWidth = 2.4; rr(cx, -13, -8, 26, 42, 8); cx.fill(); cx.stroke(); cx.rotate(t.a || 0); cx.fillStyle = '#d9b98a'; rr(cx, 4, -4, 20, 8, 3); cx.fill(); cx.restore(); cx.fillStyle = looks[t.owner].color; cx.fillRect(t.x - 14, t.y - 18, 28 * t.hp / t.maxHp, 3); }
  for (const q of st.queue) if (q.bag) { cx.strokeStyle = 'rgba(255,230,190,.5)'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(q.x, -200); cx.lineTo(q.x, 60); cx.stroke(); }
  for (const p of st.players) if (p.hp > 0) duelist(p, p.i, st.t);
  // shots: bright core in the owner's colour with a streak behind
  for (const s of st.shots) {
    const col = looks[s.owner].color;
    if (s.bag) { cx.fillStyle = '#b08a5e'; cx.strokeStyle = '#3a2018'; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(s.x, s.y, 13, 17, 0, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = '#6d4a33'; cx.fillRect(s.x - 5, s.y - 22, 10, 6); continue; }
    if (s.stuck) { const on = Math.sin(st.t * 14) > 0; light(col, s.x, s.y, 24, on ? 0.8 : 0.35); cx.fillStyle = '#2a1220'; cx.strokeStyle = col; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(s.x, s.y, 8, 0, 7); cx.fill(); cx.stroke(); continue; }
    const v = Math.hypot(s.vx, s.vy) || 1, len = Math.min(46, v * 0.035), nx = s.vx / v, ny = s.vy / v;
    light(col, s.x, s.y, s.r * 3 + 6, 0.75); cx.strokeStyle = col; cx.lineCap = 'round'; cx.lineWidth = s.r * 1.3; cx.globalAlpha = 0.5; cx.beginPath(); cx.moveTo(s.x - nx * len, s.y - ny * len); cx.lineTo(s.x, s.y); cx.stroke(); cx.globalAlpha = 1;
    cx.fillStyle = s.parried ? '#fff2a8' : '#fff'; cx.beginPath(); cx.arc(s.x, s.y, Math.max(3, s.r * 0.8), 0, 7); cx.fill();
  }
  for (const b of st.blasts) { const k = b.t / 0.25; light('#ff9a50', b.x, b.y, b.r * 1.25, k * 0.8); cx.strokeStyle = looks[b.i].color; cx.globalAlpha = k; cx.lineWidth = 3; cx.beginPath(); cx.arc(b.x, b.y, b.r * (1.05 - k * 0.3), 0, 7); cx.stroke(); cx.globalAlpha = 1; }
  for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; if ((q.t -= dt) <= 0) { parts.splice(i, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 260) * dt; cx.globalAlpha = Math.min(1, q.t / q.m * 1.4); cx.fillStyle = q.c; if (q.star !== undefined) { const u = q.t / q.m; cx.save(); cx.translate(q.x, q.y); cx.rotate(q.star); cx.beginPath(); for (let n = 0; n < 12; n++) { const R = q.r * u * (n % 2 ? 0.28 : n % 6 === 0 ? 1.5 : 0.85), a = n / 12 * 6.283; cx.lineTo(Math.cos(a) * R, Math.sin(a) * R); } cx.fill(); cx.restore(); }
    else if (q.ring) { cx.strokeStyle = q.c; cx.lineWidth = 7 * q.t / q.m; cx.beginPath(); cx.arc(q.x, q.y, q.r * (1 - 0.75 * q.t / q.m), 0, 7); cx.stroke(); }
    else if (q.line) { cx.strokeStyle = q.c; cx.lineWidth = q.r * q.t / q.m; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(q.x, q.y); cx.lineTo(q.x - q.vx * 0.035, q.y - q.vy * 0.035); cx.stroke(); }
    else if (q.half) { cx.save(); cx.translate(q.x, q.y); cx.rotate(q.half * (q.m - q.t) * 6); cx.beginPath(); cx.moveTo(0, -15); cx.quadraticCurveTo(q.half * 16, -13, q.half * 16, -4); cx.quadraticCurveTo(q.half * 12, 12, 0, 16); cx.lineTo(q.half * 4, 6); cx.lineTo(-q.half * 2, 0); cx.lineTo(q.half * 4, -7); cx.closePath(); cx.fillStyle = q.half > 0 ? q.c : '#f5e9de'; cx.fill(); cx.strokeStyle = '#1a0710'; cx.lineWidth = 2; cx.stroke(); cx.restore(); }
    else if (q.sq) cx.fillRect(q.x - q.r / 2, q.y - q.r / 2, q.r, q.r); else { cx.beginPath(); cx.arc(q.x, q.y, q.r * Math.sqrt(q.t / q.m), 0, 7); cx.fill(); } }
  cx.globalAlpha = 1; cx.textAlign = 'center';
  for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i]; if ((q.t -= dt) <= 0) { pops.splice(i, 1); continue; } q.y -= 42 * dt; cx.globalAlpha = Math.min(1, q.t * 3); cx.font = `700 ${q.big ? 27 : 19}px system-ui,sans-serif`; cx.lineWidth = 4; cx.strokeStyle = 'rgba(20,4,8,.8)'; cx.strokeText(q.s, q.x, q.y); cx.fillStyle = '#fff'; cx.fillText(q.s, q.x, q.y); }
  cx.globalAlpha = 1;
  const left = st.curtainAt - st.t;
  if (st.curtain > 0) for (const m of [0, 1]) { const e = st.curtain * W / 2; cx.save(); if (m) { cx.translate(W, 0); cx.scale(-1, 1); } for (let x = e; x > -40; x -= 34) { cx.fillStyle = Math.round((e - x) / 34) % 2 ? '#6d1424' : '#94203a'; cx.globalAlpha = 0.8; cx.fillRect(x - 34, -200, 34.5, H + 240); } cx.globalAlpha = 1; cx.fillStyle = '#f0c987'; cx.fillRect(e - 4, -200, 4, H + 240); cx.restore(); }
  cx.setTransform(scale, 0, 0, scale, 0, 0);
  if (P.length) for (const m of [0, 1]) { const by = H - 52 + m * 16 - Math.abs(Math.sin(st.t * 9 + m * 1.7)) * cheer * 13; cx.globalAlpha = m ? 0.92 : 0.6; cx.drawImage(crowd, -70 - (cam.x - W / 2) * (0.35 + m * 0.2) - m * 37, by, 1500, 110); } cx.globalAlpha = 1;
  if (left < 3 && left > -1.5 && !extra.quiet) banner('The curtain is closing: stay in the middle', 190, 26);
  if (flash > 0) { flash -= dt; if (save.flash) { cx.fillStyle = `rgba(255,245,225,${flash * 0.9})`; cx.fillRect(0, 0, W, H); } }
  if (extra.banner) banner(extra.banner, 250, 64); if (extra.sub) banner(extra.sub, 306, 24);
}
function banner(s, y, size) { cx.textAlign = 'center'; cx.font = `800 ${size}px system-ui,sans-serif`; cx.lineWidth = size / 6; cx.lineJoin = 'round'; cx.strokeStyle = 'rgba(20,4,8,.75)'; cx.strokeText(s, W / 2, y); cx.fillStyle = '#fbeee2'; cx.fillText(s, W / 2, y); }
export function drawIdle(arena, dt) { draw({ arena, solids: arena.solids.map(r => ({ dead: 0, maxHp: r.hp || 0, ...r })), wind: 0, hot: 0, turrets: [], queue: [], players: [], shots: [], blasts: [], t: performance.now() / 1000, curtainAt: 1e9, curtain: 0 }, dt); }
