// Draws one duel. Backdrops and scenery are painted once to an offscreen canvas and reused.
import { W, H } from '../rules/arenas.js';
import { save } from './save.js';
import { THEMES, FAR, PAD, paintFar, paintNear, paintCrowd, slab } from './scenery.js';
import { INK, rr, rand, glow, forget, forgetCells } from './kit.js';
import { add, spray, ring, juice, pops, bump, clearFx, moveFx, drawFx, drawPops } from './fx.js';
import { register, startTrails, endTrails, drawTrail, drawShot, muzzle, impact, wallHit, bounceFx, passFx, splitFx, burst, VIOLET } from './shots.js';
import { duelist, drawMask, figure, knockout, resetFighters } from './fighters.js';
export { drawMask, figure };
let cv, cx, far = null, near = null, crowd = null, backId = '', scale = 1, theme = THEMES.main_stage;
const cam = { x: W / 2, y: H / 2, z: 1, fresh: true }; const motes = Array.from({ length: 34 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() }));
export const toWorld = (mx, my) => [cam.x + (mx - W / 2) / cam.z, cam.y + (my - H / 2) / cam.z];
export const TEAM = ['#ff7a5c', '#5ec8ff'];
let looks = [{ mask: 'plain', color: TEAM[0] }, { mask: 'plain', color: TEAM[1] }];
import { paintMid, MID, setStage, moveStage, drawLight, drawLamps, shove, flare, mark, shakeDust } from './props.js';
let mid = null;
export const setLooks = l => { looks = l; };
export const setBuilds = (st, builds) => st.players.forEach((p, i) => { p.ids = builds[i]; register(p.S, builds[i]); });
export function initDraw(canvas, onLost, onBack) {
  cv = canvas; cx = cv.getContext('2d', { alpha: false });
  cv.addEventListener('contextlost', e => { e.preventDefault(); onLost(); });
  cv.addEventListener('contextrestored', () => { backId = ''; crowd = null; forget(); forgetCells(); onBack(); });
  fit = () => { const r = cv.getBoundingClientRect(), want = Math.max(0.6, Math.min(1.5, r.width / W * Math.min(devicePixelRatio || 1, 1.5)) * detail); if (Math.abs(want - scale) > 0.02) { scale = want; cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); backId = ''; } };
  addEventListener('resize', fit); fit(); setTimeout(fit, 50);
}
// On a computer that cannot keep up, the next round is drawn a little less sharp
let fit = () => {}, detail = 1, slow = 0, seenMs = 0;
export function pace(ms) { if (ms < 200) { slow += (ms - slow) * 0.02; seenMs += ms; } }
export function resetDraw() { if (seenMs > 4000 && slow > 25 && detail > 0.6) { detail *= 0.8; fit(); } slow = seenMs = 0; clearFx(); backId = ''; cam.fresh = true; resetFighters(); }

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
// Turns what happened in the rules into light, sparks, numbers and shake
export function effects(ev, st) {
  const wood = theme.wood[0];
  for (const e of ev) {
    const col = looks[e.i] ? looks[e.i].color : '#ffffff', mine = looks[e.by] ? looks[e.by].color : col;
    switch (e.k) {
      case 'shot': flare(e.x, e.y, 130, '#ffd9a0', 0.12); muzzle(e, col, st.players[e.i]); if (e.big) bump(2.2); break;
      case 'echo': add({ k: 'star', x: e.x, y: e.y, t: 0.12, r: 24, c: '#e6d8ff', a: e.a }); ring(e.x, e.y, 30, col, 0.3, 3); break;
      case 'turret': add({ k: 'star', x: e.x + Math.cos(e.a) * 26, y: e.y + Math.sin(e.a) * 26, t: 0.08, r: 15, c: '#ffe2b0', a: e.a }); break;
      case 'hit': { const big = Math.min(1, e.n / 60); impact(e, mine, st); juice.kx += Math.cos(e.a) * (5 + 12 * big); juice.ky += Math.sin(e.a) * (5 + 12 * big); bump(2 + e.n * 0.09, 0.25 + big * 0.5); break; }
      case 'boom': shove(e.x, e.y, e.r * 3 + 120, 7); flare(e.x, e.y, e.r * 4, '#ff9a4a', 0.5); mark(e.x, e.y, e.r * 0.62, 'burn'); shakeDust(e.x, 260, 8); burst(e, col); bump(4 + e.r * 0.03, 0.2); break;
      case 'puff': if (!e.tired) { mark(e.x - (e.nx || 0) * 3, e.y - (e.ny || 0) * 3, Math.min(20, 4 + (e.r || 7) * 0.7), e.S && e.S.chill ? 'frost' : e.S && e.S.burn ? 'burn' : 'dent'); shove(e.x, e.y, 130, 2); } wallHit(e, col, wood); break;
      case 'bounce': mark(e.x - (e.nx || 0) * 3, e.y - (e.ny || 0) * 3, 5 + (e.r || 7) * 0.3, 'dent'); bounceFx(e, col); break;
      case 'phase': passFx(e, false); break;
      case 'phaseOut': passFx(e, true); break;
      case 'split': splitFx(e); break;
      case 'stick': ring(e.x, e.y, 22, col, 0.25, 4); spray(5, e.x, e.y, 160, { k: 'chip', t: 0.5, r: 4, c: wood, g: 900, s: 10 }); break;
      case 'spark': case 'thud': spray(7, e.x, e.y, 190, { k: e.k === 'thud' ? 'dust' : 'line', t: 0.35, r: 4, c: e.k === 'thud' ? '#d8c09a' : '#ffd9b0', g: 300 }); break;
      case 'catch': ring(e.x, e.y, 34, '#fff', 0.2, 4); spray(5, e.x, e.y, 160, { k: 'star', t: 0.3, r: 5, c: col, n: 4 }); break;
      case 'parry': add({ k: 'ring', x: e.x, y: e.y, r: 52, c: '#fff6e4', t: 0.22, w: 4, from: 0.5 }); break;
      case 'caught': spray(18, e.x, e.y, 460, { k: 'line', t: 0.36, r: 4, c: '#fff2d8' }); juice.flash = 0.12; bump(3, 0.6); ring(e.x, e.y, 105, '#fff6e4', 0.32, 9); ring(e.x, e.y, 70, col, 0.4, 6); add({ k: 'star', x: e.x, y: e.y, t: 0.2, r: 54, c: '#fff6e4', n: 8 }); pops.push({ x: e.x, y: e.y - 62, s: 'Parry!', t: 0.7, c: '#ffe9b0' }); break;
      case 'return': add({ k: 'star', x: e.x, y: e.y, t: 0.2, r: e.strong ? 60 : 36, c: e.strong ? '#ffd257' : '#fff2a8', a: e.a }); spray(e.strong ? 14 : 7, e.x, e.y, 640, { k: 'line', t: 0.26, r: 4, c: '#fff2a8' }, e.a, 0.6); break;
      case 'break': spray(16, e.x, e.y, 320, { k: 'chip', t: 0.9, r: 9, c: wood, g: 900, s: 14 }); for (let i = 0; i < 5; i++) add({ k: 'smoke', x: e.x + rand(-e.w, e.w) / 2, y: e.y + rand(-e.h, e.h) / 2, vy: -20, t: 0.8, r: rand(14, 26), c: '#8f7770', o: 0.6 }); bump(2); break;
      case 'jump': if (e.air) { add({ k: 'ring', x: e.x, y: e.y, r: 26, c: '#f3e2d6', t: 0.26, w: 3.5, from: 0.3, flat: 0.3 }); } spray(4, e.x, e.y, 90, { k: 'dust', t: 0.35, r: 5, c: '#cbb4ad', g: 60 }); break;
      case 'land': spray(e.slam ? 16 : 4, e.x, e.y, e.slam ? 380 : 100, { k: 'dust', t: 0.45, r: e.slam ? 9 : 5, c: '#cbb4ad', g: 60 }); if (e.slam) { bump(8); shove(e.x, e.y, 340, 4); shakeDust(e.x, 200, 6); mark(e.x, e.y + 6, 30, 'dent'); add({ k: 'ring', x: e.x, y: e.y, r: 125, c: '#ffe9cf', t: 0.35, w: 10, from: 0.1, flat: 0.28 }); spray(10, e.x, e.y, 330, { k: 'chip', t: 0.6, r: 6, c: wood, g: 1000, s: 12 }, -1.57, 2.4); } break;
      case 'swap': for (const [x, y] of [[e.x, e.y], [e.x2, e.y2]]) { spray(14, x, y, 280, { k: 'star', t: 0.45, r: 6, c: '#e8c8ff', n: 4 }); ring(x, y, 60, VIOLET, 0.35, 7); } break;
      case 'bell': spray(18, e.x, e.y, 360, { k: 'tri', t: 0.7, r: 8, c: '#d6f0ff', g: 800, s: 14 }); ring(e.x, e.y, 70, '#d6f0ff', 0.3, 7); bump(3); break;
      case 'bellUp': ring(e.x, e.y, 46, '#d6f0ff', 0.4, 4); break;
      case 'lantern': spray(14, e.x, e.y, 260, { k: 'ember', t: 0.5, r: 5, c: '#ffd27a', g: -150 }); ring(e.x, e.y, 44, '#ffd27a', 0.3, 6); break;
      case 'understudy': spray(26, e.x, e.y, 380, { k: 'star', t: 0.7, r: 7, c: '#fff', n: 4 }); ring(e.x, e.y, 120, '#fff', 0.5, 9); pops.push({ x: e.x, y: e.y - 50, s: 'Understudy!', t: 1.1 }); break;
      case 'shove': ring(e.x, e.y, e.r, '#fff', 0.28, 12); ring(e.x, e.y, e.r * 0.8, col, 0.36, 6); spray(14, e.x, e.y, 520, { k: 'line', t: 0.25, r: 4, c: '#fff' }); bump(3); break;
      case 'fall': spray(12, e.x, H - 6, 420, { k: 'dust', t: 0.6, r: 9, c: '#cbb4ad', g: 300 }, -1.57, 1); break;
      case 'down': knockout(st.players[e.i], looks[e.i], Math.sign(e.x - st.players[1 - e.i].x) || 1); spray(34, e.x, e.y, 620, { k: 'line', t: 0.8, r: 6, c: col, g: 500 }); spray(16, e.x, e.y, 340, { k: 'chip', t: 1.2, r: 8, c: col, g: 700, s: 12 }); bump(16, 1); shove(e.x, e.y, 900, 6); flare(e.x, e.y, 520, col, 0.7); shakeDust(W / 2, 600, 16); for (const h of [-1, 1]) add({ k: 'half', x: e.x, y: e.y - 24, vx: h * rand(120, 240), vy: rand(-440, -320), t: 2.2, r: 17, c: h > 0 ? col : '#f5e9de', h, g: 900, s: h * 6 }); ring(e.x, e.y, 190, '#fff', 0.5, 12); ring(e.x, e.y, 130, col, 0.6, 8); add({ k: 'star', x: e.x, y: e.y, t: 0.26, r: 110, c: '#fff', n: 10 }); break;
      case 'hurt': if (e.n >= 1) { const old = pops.find(q => q.who === e.i && q.t > 0.52); if (old) { old.sum += e.n; old.s = String(Math.round(old.sum)); old.big = old.sum > 35; old.t = 0.7; } else pops.push({ who: e.i, sum: e.n, x: e.x + rand(-10, 10), y: e.y - 14, s: String(Math.round(e.n)), t: 0.7, big: e.n > 35 }); } break;   // hits that land together share one number
    }
  }
}

export function draw(st, dt, extra = {}) {
  const P = st.players;
  if (backId !== st.arena.id + cv.width) { theme = THEMES[st.arena.id]; far = paintFar(st.arena, scale); near = paintNear(st.arena, scale * 1.3); mid = paintMid(st.arena, theme, scale * 0.8); setStage(st.arena, theme, near, scale * 1.3, PAD); crowd = crowd && crowd.k === scale ? crowd : Object.assign(paintCrowd(scale), { k: scale }); backId = st.arena.id + cv.width; }
  moveCamera(st, dt, st.over && P.length ? P.find(p => p.hp <= 0) : null); moveFx(dt); moveStage(st, dt);
  const sh = save.shake && juice.shake > 0.3 ? juice.shake : 0, z = cam.z, jx = rand(-sh, sh) * 0.7 + (save.shake ? juice.kx : 0), jy = rand(-sh, sh) * 0.7 + (save.shake ? juice.ky : 0);
  // far set: moves at a third of the camera's speed
  const fz = 1 + (z - 1) * 0.35, fx = W / 2 - FAR.w * fz / 2 - (cam.x - W / 2) * 0.3, fy = H / 2 - FAR.h * fz / 2 - (cam.y - H / 2) * 0.3;
  cx.setTransform(scale, 0, 0, scale, 0, 0); cx.drawImage(far, Math.min(0, Math.max(W - FAR.w * fz, fx)), Math.min(0, Math.max(H - FAR.h * fz, fy)), FAR.w * fz, FAR.h * fz);
  const mz = 1 + (z - 1) * 0.4, mw = MID.w * mz, mh = MID.h * mz; { const x = W / 2 - mw / 2 - (cam.x - W / 2) * 0.45, y = Math.min(0, H / 2 - mh / 2 - (cam.y - H / 2) * 0.45), part = (u, v, w, h) => cx.drawImage(mid, u * mid.width, v * mid.height, w * mid.width, h * mid.height, x + u * mw, y + v * mh, w * mw, h * mh); part(0, 0, 0.25, 1); part(0.75, 0, 0.25, 1); part(0.25, 0, 0.5, 0.12); }   // its middle is empty
  cx.fillStyle = theme.lamp; for (const m of motes) { m.x += (m.s - 0.4) * 9 * dt; m.y -= (4 + m.s * 9) * dt; if (m.y < -5) { m.y = H; m.x = Math.random() * W; } cx.globalAlpha = 0.12 + 0.22 * m.s; cx.beginPath(); cx.arc(m.x, m.y, 0.8 + m.s * 1.7, 0, 7); cx.fill(); } cx.globalAlpha = 1;
  cx.setTransform(scale * z, 0, 0, scale * z, scale * (W / 2 - cam.x * z + jx), scale * (H / 2 - cam.y * z + jy));
  drawLight(cx, z); drawLamps(cx, st.t);
  const nearAll = !st.solids.some(r => r.regrow && r.dead);
  if (nearAll) cx.drawImage(near, -PAD.x, -PAD.top, W + PAD.x * 2, H + PAD.top + PAD.bottom);
  for (const r of st.solids) if (r.regrow) { if (r.dead) { cx.strokeStyle = 'rgba(255,220,190,.22)'; cx.lineWidth = 2; rr(cx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8); cx.stroke(); } else if (!nearAll && !r.move && !r.turn) slab(cx, theme, r, false, st.arena); }
  for (const r of st.solids) {
    if (r.dead) continue;
    if (r.hot) { glow(cx, '#ff7a30', r.x + r.w / 2, r.y + 10, r.w * 0.6, 0.55); cx.fillStyle = '#ff8a3c'; rr(cx, r.x, r.y, r.w, r.h, 10); cx.fill(); cx.fillStyle = '#ffd08a'; rr(cx, r.x + 6, r.y + 3, r.w - 12, 5, 3); cx.fill(); }
    else if (r.move || r.turn) { if (r.move && r.move.dy) { cx.strokeStyle = 'rgba(240,210,180,.25)'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(r.x + r.w / 2, -300); cx.lineTo(r.x + r.w / 2, r.y); cx.stroke(); } slab(cx, theme, r, true); }
    else if (r.maxHp && !(r.regrow && !r.crate && r.hp === r.maxHp)) crate(cx, r);
  }
  if (st.wind) { cx.strokeStyle = 'rgba(255,255,255,.09)'; cx.lineWidth = 2; cx.beginPath(); for (let i = 0; i < 14; i++) { const x = ((st.t * st.wind * 420 + i * 197) % 1400 + 1400) % 1400 - 60, y = (i * 83) % 640 + 40; cx.moveTo(x, y); cx.lineTo(x + 70, y + 3); } cx.stroke(); }
  if (st.hot) { cx.fillStyle = `rgba(255,110,40,${0.10 + 0.04 * Math.sin(st.t * 5)})`; for (const r of st.solids) if (!r.dead) cx.fillRect(r.x, r.y - 5, r.w, 6); }
  for (const t of st.turrets) { cx.save(); cx.translate(t.x, t.y); cx.fillStyle = '#3a1a22'; cx.strokeStyle = looks[t.owner].color; cx.lineWidth = 2.4; rr(cx, -13, -8, 26, 42, 8); cx.fill(); cx.stroke(); cx.rotate(t.a || 0); cx.fillStyle = '#d9b98a'; rr(cx, 4, -4, 20, 8, 3); cx.fill(); cx.restore(); cx.fillStyle = looks[t.owner].color; cx.fillRect(t.x - 14, t.y - 18, 28 * t.hp / t.maxHp, 3); }
  for (const q of st.queue) if (q.bag) { cx.strokeStyle = 'rgba(255,230,190,.5)'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(q.x, -200); cx.lineTo(q.x, 60); cx.stroke(); }
  const many = st.shots.length;
  cx.globalCompositeOperation = 'lighter'; startTrails(many); for (const s of st.shots) drawTrail(cx, s, st.t, looks[s.owner].color, P[s.owner], many); endTrails(cx); cx.globalCompositeOperation = 'source-over';
  drawFx(cx, false);
  for (const p of P) if (p.hp > 0) duelist(cx, p, p.i, st.t, looks);
  for (const s of st.shots) drawShot(cx, s, st.t, looks[s.owner].color, many > 28);
  drawFx(cx, true); drawPops(cx, dt);
  const left = st.curtainAt - st.t;
  if (st.curtain > 0) for (const m of [0, 1]) { const e = st.curtain * W / 2; cx.save(); if (m) { cx.translate(W, 0); cx.scale(-1, 1); } for (let x = e; x > -40; x -= 34) { cx.fillStyle = Math.round((e - x) / 34) % 2 ? '#6d1424' : '#94203a'; cx.globalAlpha = 0.8; cx.fillRect(x - 34, -200, 34.5, H + 240); } cx.globalAlpha = 1; cx.fillStyle = '#f0c987'; cx.fillRect(e - 4, -200, 4, H + 240); cx.restore(); }
  cx.setTransform(scale, 0, 0, scale, 0, 0);
  if (P.length) for (const m of [0, 1]) { const by = H - 52 + m * 16 - Math.abs(Math.sin(st.t * 9 + m * 1.7)) * juice.cheer * 13; cx.globalAlpha = m ? 0.92 : 0.6; cx.drawImage(crowd, -70 - (cam.x - W / 2) * (0.35 + m * 0.2) - m * 37, by, 1500, 110); } cx.globalAlpha = 1;
  if (left < 3 && left > -1.5 && !extra.quiet) banner('The curtain is closing: stay in the middle', 190, 26);
  if (juice.flash > 0 && save.flash) { cx.fillStyle = `rgba(255,245,225,${juice.flash * 0.9})`; cx.fillRect(0, 0, W, H); }
  if (extra.banner) banner(extra.banner, 250, 64); if (extra.sub) banner(extra.sub, 306, 24);
}
function banner(s, y, size) { cx.textAlign = 'center'; cx.font = `800 ${size}px system-ui,sans-serif`; cx.lineWidth = size / 6; cx.lineJoin = 'round'; cx.strokeStyle = 'rgba(20,4,8,.75)'; cx.strokeText(s, W / 2, y); cx.fillStyle = '#fbeee2'; cx.fillText(s, W / 2, y); }
export function drawIdle(arena, dt) { draw({ arena, solids: arena.solids.map(r => ({ dead: 0, maxHp: r.hp || 0, ...r })), wind: 0, hot: 0, turrets: [], queue: [], players: [], shots: [], blasts: [], t: performance.now() / 1000, curtainAt: 1e9, curtain: 0 }, dt); }
