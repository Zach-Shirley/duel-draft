// Draws the duelists. The body, cloak, mask and pistol all change with the build.
// figure() paints one duelist anywhere (stage, menu, card pictures); duelist() adds movement from the live duel.
import { canvas, TAU, INK, rr, disc, poly, grad, ball, mix, alpha, glow, rand, clamp } from './kit.js';
import { add } from './fx.js';
import { traitsOf, FIRE, ICE, VIOLET, GOLD, MINT, BLOOD } from './shots.js';
const BODY = 1.2;                       // drawn a little larger than the hit box, so near misses feel fair
const anim = [{}, {}];
export const resetFighters = () => { anim[0] = {}; anim[1] = {}; };

const BODY_CARDS = ['thick_coat', 'small_target', 'big_presence', 'quick_wrist', 'long_guard', 'riposte', 'shove_off', 'deep_breath', 'sleight_of_hand', 'stand_firm', 'glass_bell', 'stitches', 'barbed_cloak', 'understudy', 'cornered', 'vanishing_act', 'thick_air', 'watch_lantern', 'spring_heels', 'light_feet', 'parasol', 'quick_exit', 'trapdoor_drop', 'wall_lizard', 'running_shot', 'switcheroo', 'roller_skates', 'moon_set', 'wind_machine', 'hot_stage', 'prop_crates', 'stagehand', 'early_curtain', 'cheap_scenery'];
export function bodyTraits(ids = []) { const b = {}; for (const k of BODY_CARDS) b[k] = 0; for (const id of ids) if (id in b) b[id]++; return b; }
const bodies = new WeakMap(), NONE = bodyTraits();
const bodyOf = p => { if (!p.ids) return NONE; let b = bodies.get(p.ids); if (!b || b.n !== p.ids.length) { b = bodyTraits(p.ids); b.n = p.ids.length; bodies.set(p.ids, b); } return b; };

export function drawMask(c, kind, color, face, r, o = {}) {
  c.save(); c.scale(face * r / 14, r / 14);
  c.fillStyle = color; c.strokeStyle = INK; c.lineWidth = 1.6; c.lineJoin = 'round';
  const shape = f => { c.beginPath(); f(); c.fill(); c.stroke(); };
  if (kind === 'fox' || kind === 'cat') { const h = kind === 'fox' ? 13 : 9; shape(() => { c.moveTo(-12, -6); c.lineTo(-10, -9 - h); c.lineTo(-2, -10); }); shape(() => { c.moveTo(12, -6); c.lineTo(10, -9 - h); c.lineTo(2, -10); }); }
  if (kind === 'ram') for (const s of [-1, 1]) { c.lineWidth = 5; c.strokeStyle = '#7d6446'; c.beginPath(); c.arc(s * 13, -5, 7, 0, 5); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = INK; }
  if (kind === 'jester') for (const s of [-1, 0, 1]) { shape(() => { c.moveTo(s * 7 - 5, -8); c.quadraticCurveTo(s * 13, -26, s * 19, -17 - (s ? 0 : 9)); c.quadraticCurveTo(s * 13, -15, s * 7 + 5, -8); }); shape(() => { c.arc(s * 19, -16 - (s ? 0 : 9), 2.6, 0, 7); }); }
  if (kind === 'crown') shape(() => { c.moveTo(-11, -8); c.lineTo(-13, -21); c.lineTo(-6, -15); c.lineTo(0, -24); c.lineTo(6, -15); c.lineTo(13, -21); c.lineTo(11, -8); });
  if (kind === 'owl') { shape(() => { c.moveTo(-13, -4); c.lineTo(-15, -17); c.lineTo(-4, -11); }); shape(() => { c.moveTo(13, -4); c.lineTo(15, -17); c.lineTo(4, -11); }); }
  { const g = c.createLinearGradient(-12, -12, 12, 14); g.addColorStop(0, '#fffaf2'); g.addColorStop(0.55, '#f1e1d3'); g.addColorStop(1, '#b99c94'); c.fillStyle = g; } shape(() => { if (kind === 'moon') { c.arc(0, 0, 13, 0, 7); } else { c.moveTo(-12, -9); c.quadraticCurveTo(0, -15, 12, -9); c.quadraticCurveTo(13, 7, 0, kind === 'fox' || kind === 'bird' ? 16 : 13); c.quadraticCurveTo(-13, 7, -12, -9); } });
  { const g = c.createLinearGradient(0, -12, 12, 12); g.addColorStop(0, mix(color, '#ffffff', 0.35)); g.addColorStop(0.5, color); g.addColorStop(1, mix(color, '#3a0d1c', 0.45)); c.fillStyle = g; } c.beginPath(); c.moveTo(1, -12); c.quadraticCurveTo(9, -12, 11, -8); c.quadraticCurveTo(12, 6, 1, 12); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-9, -8.5); c.quadraticCurveTo(-3, -11.5, 2, -11); c.stroke(); c.strokeStyle = INK; c.lineWidth = 1.6;
  if (kind === 'bird') shape(() => { c.moveTo(5, -1); c.quadraticCurveTo(20, 1, 21, 9); c.quadraticCurveTo(12, 6, 5, 7); });
  c.fillStyle = INK;
  if (o.squint || o.blink) { c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); if (o.squint) { c.moveTo(-6, -5); c.lineTo(-1.5, -2.5); c.lineTo(-6, 0); c.moveTo(10, -5); c.lineTo(5.5, -2.5); c.lineTo(10, 0); } else { c.moveTo(-6, -2.5); c.lineTo(-0.5, -2.5); c.moveTo(4.5, -2.5); c.lineTo(10, -2.5); } c.stroke(); }
  else if (kind === 'owl' || kind === 'bone') { c.beginPath(); c.arc(-3, -2, 3.6, 0, 7); c.arc(7, -2, 3.6, 0, 7); c.fill(); } else { c.beginPath(); c.moveTo(-7, -4); c.quadraticCurveTo(-2, -6, 0, -1); c.quadraticCurveTo(-4, 1, -7, -4); c.moveTo(11, -4); c.quadraticCurveTo(6, -6, 4, -1); c.quadraticCurveTo(8, 1, 11, -4); c.fill(); }
  if (kind === 'bone') { c.lineWidth = 1.2; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(2 + i * 2.4, 5); c.lineTo(2 + i * 2.2, 9); c.stroke(); } }
  c.restore();
}

// ---------------------------------------------------------------- the pistol, pointing right from the grip at 0,0
export function gun(c, v, S, o = {}) {
  const n = Math.min(4, S.count), long = clamp(20 + v.heavy * 3 + v.good * 5 + v.level * 4 + (v.far ? 6 : 0) + (v.grav ? 2 : 0) - (v.near ? 6 : 0) - (v.grape ? 4 : 0), 13, 40), bore = clamp(4 + (S.shotSize - 7.5) * 0.45 + v.heavy * 0.8, 4, 12), x0 = 8, x1 = x0 + long;
  c.lineWidth = 1.5; c.strokeStyle = INK; c.lineJoin = 'round';
  const body = v.good ? ['#fff0b0', '#d59a2c', '#7c4a14'] : v.iron ? ['#b9b4c8', '#5f596f', '#2a2634'] : ['#f0d3a4', '#c0915a', '#6d4526'];
  if (v.copy) { c.save(); c.globalAlpha *= 0.4; c.translate(-3, -7); rr(c, x0, -bore / 2 - 1, long, bore, 2); c.fillStyle = '#cbb2ff'; c.fill(); c.restore(); }
  if (v.rear) { c.fillStyle = grad(c, 0, -3, 0, 3, ...body); for (let i = 0; i < Math.min(3, v.rear); i++) { rr(c, -12 - i * 3, -4 + i * 3, 16, 5, 2); c.fill(); c.stroke(); } }
  if (v.knock) { c.fillStyle = '#8d93a8'; rr(c, -6, -5, 15, 9, 2); c.fill(); c.stroke(); c.fillStyle = '#d8dcea'; rr(c, -11 - (o.recoil || 0) * 3, -6, 5, 11, 2); c.fill(); c.stroke(); }
  c.fillStyle = '#5b2a24'; c.beginPath(); c.moveTo(7, -1); c.lineTo(15, -1); c.lineTo(13, 11); c.quadraticCurveTo(8, 13, 6, 10); c.closePath(); c.fill(); c.stroke();
  if (v.opener) { c.fillStyle = '#fff'; poly(c, [10, 2, 11.2, 4.6, 14, 5, 11.8, 6.6, 12.4, 9.4, 10, 8, 7.6, 9.4, 8.2, 6.6, 6, 5, 8.8, 4.6]); c.fill(); }
  // barrels
  const gap = bore * 0.92, top = -(n - 1) * gap / 2 - 1.5;
  for (let i = 0; i < n; i++) { c.fillStyle = grad(c, 0, top + i * gap - bore / 2, 0, top + i * gap + bore / 2, ...body); rr(c, x0, top + i * gap - bore / 2, long, bore, 2); c.fill(); c.stroke(); }
  if (v.grape || v.near) { const h = bore * 0.5 + 3 + n; c.fillStyle = grad(c, 0, -h, 0, h, ...body); c.beginPath(); c.moveTo(x1 - 7, -bore / 2 - 2); c.lineTo(x1 + 4, -h - 2); c.lineTo(x1 + 4, h - 1); c.lineTo(x1 - 7, bore / 2); c.closePath(); c.fill(); c.stroke(); }
  const H = bore / 2 + (n - 1) * gap / 2, band = (x, w, col, q = 1.2) => { c.fillStyle = col; rr(c, x, -H - 1.5 - q, w, H * 2 + q * 2, 1.2); c.fill(); };
  if (v.bounce) for (let i = 0; i < Math.min(3, Math.ceil(v.bounce / 2)); i++) band(x0 + 6 + i * 4.5, 2.6, MINT);
  if (v.bank) band(x1 - 9, 2.6, GOLD); if (v.finish) band(x0 + 3, 2.4, '#ff3048');
  if (v.weave) { c.strokeStyle = '#ffcf6a'; c.lineWidth = 1.7; c.beginPath(); for (let x = x0 + 4; x < x1 - 3; x += 4) { c.moveTo(x, -H - 2.5); c.lineTo(x + 3, H); } c.stroke(); }
  if (v.hair) { c.fillStyle = INK; for (let x = x0 + 5; x < x1 - 4; x += 4) { disc(c, x, -1.5, 1.2); c.fill(); } band(x1 - 5, 3, '#ffe14a', 1.6); }
  if (v.quick) { c.strokeStyle = '#8fe9ff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 + 2, -H - 4); c.lineTo(x0 + 6, -H - 7); c.lineTo(x0 + 7, -H - 4); c.lineTo(x0 + 12, -H - 7); c.stroke(); }
  if (v.far) { c.strokeStyle = INK; c.lineWidth = 1.4; c.fillStyle = '#4a4458'; rr(c, x0 + 3, -H - 8, 14, 4.4, 2); c.fill(); c.stroke(); c.fillStyle = '#9fe8ff'; disc(c, x0 + 17, -H - 5.8, 2.1); c.fill(); }
  if (v.homing) { c.fillStyle = '#fff6df'; disc(c, x0 + 8, -H - 5, 4); c.fill(); c.stroke(); c.fillStyle = '#d3203c'; disc(c, x0 + 9.5, -H - 5, 2); c.fill(); }
  if (v.grav) { c.fillStyle = '#6b7154'; c.save(); c.translate(x0 + 6, -H); c.rotate(-0.5); rr(c, 0, -8, 15, 8, 2); c.fill(); c.stroke(); c.restore(); }
  if (v.patient) { const k = clamp((o.wait || 0), 0, 1); c.fillStyle = 'rgba(255,240,200,.35)'; rr(c, x0 - 1, -H - 12, 7, 10, 2); c.fill(); c.fillStyle = GOLD; c.fillRect(x0, -H - 3 - 8 * k, 5, 8 * k); c.strokeStyle = INK; c.lineWidth = 1.3; rr(c, x0 - 1, -H - 12, 7, 10, 2); c.stroke(); if (k >= 1) glow(c, GOLD, x0 + 2, -H - 7, 15, 0.9); }
  // hanging parts
  if (S.ammo > 5) { const r = clamp(3.5 + S.ammo * 0.34, 4, 10); c.fillStyle = ball(c, x0 + 10, H + r - 1, r, '#e8c08a', '#8d5a32', '#4a2a18'); disc(c, x0 + 10, H + r - 2, r); c.strokeStyle = INK; c.lineWidth = 1.4; c.fill(); c.stroke(); c.fillStyle = INK; for (let i = 0; i < 5; i++) { disc(c, x0 + 10 + Math.cos(i * TAU / 5) * r * 0.55, H + r - 2 + Math.sin(i * TAU / 5) * r * 0.55, r * 0.15); c.fill(); } }
  if (v.leech) { c.fillStyle = 'rgba(255,220,225,.4)'; rr(c, x1 - 12, H - 1, 9, 6, 2.5); c.fill(); c.fillStyle = BLOOD; rr(c, x1 - 12, H + 1, 9, 4, 2); c.fill(); }
  if (v.mine) { c.fillStyle = '#4a3540'; for (let i = 0; i < 2; i++) { disc(c, x0 + 4 + i * 7, H + 3, 3); c.fill(); c.fillStyle = '#ff4d4d'; disc(c, x0 + 4 + i * 7, H + 3, 1.1); c.fill(); c.fillStyle = '#4a3540'; } }
  if (v.props) { c.strokeStyle = '#8f6a45'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x1 - 5, H); c.lineTo(x1 - 5, H + 5); c.stroke(); c.fillStyle = '#c69c69'; c.beginPath(); c.ellipse(x1 - 5, H + 9, 4, 5, 0, 0, TAU); c.fill(); }
  if (v.last) { c.fillStyle = GOLD; c.beginPath(); c.arc(x0 + 1, -H - 2, 3.4, Math.PI, 0); c.fill(); }
  // muzzle
  const tip = (col, a = 0.9, r = 13) => glow(c, col, x1 + 1, -1.5, r, a);
  if (v.burn) { band(x1 - 5, 5, '#ff8b2e', 0.6); tip(FIRE, 0.9, 14 + v.burn * 6); } if (v.chill) { band(x1 - 7, 7, '#d6f3ff', 0.8); c.fillStyle = '#eefaff'; for (let i = 0; i < 3; i++) { poly(c, [x1 - 7 + i * 3, H - 1, x1 - 5 + i * 3, H - 1, x1 - 6 + i * 3, H + 4 + i % 2 * 2]); c.fill(); } }
  if (v.phase) { c.strokeStyle = VIOLET; c.lineWidth = 2; for (let i = 0; i < Math.min(2, v.phase); i++) { c.beginPath(); c.ellipse(x1 + 2 + i * 4, -1.5, 2.6, H + 4, 0, 0, TAU); c.stroke(); } }
  if (v.explode) { band(x1 - 4, 4, v.keg ? '#ff5a2a' : '#e0323f', 1.4); if (v.keg) band(x1 - 10, 3, '#ff5a2a', 1.4); }
  if (v.split) { c.fillStyle = '#b8fbff'; for (const q of [-1, 0, 1]) { poly(c, [x1 - 3, -1.5 + q * H - 1.5, x1 + 6 - Math.abs(q) * 2, -1.5 + q * (H + 3), x1 - 3, -1.5 + q * H + 1.5]); c.fill(); } }
  if (v.grow) { c.fillStyle = '#f4fbff'; for (let i = -1; i < 2; i++) { disc(c, x1 - 3, -1.5 + i * (H + 0.5), 3.4); c.fill(); } }
  if (v.blade) { c.fillStyle = '#e6eeff'; c.beginPath(); c.moveTo(x1 - 14, -H - 2); c.quadraticCurveTo(x1 - 4, -H - 12, x1 + 3, -H - 3); c.quadraticCurveTo(x1 - 5, -H - 6, x1 - 14, -H - 2); c.fill(); }
  if (v.hook) { c.strokeStyle = '#eef2f6'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, -1.5); c.lineTo(x1 + 5, -1.5); c.arc(x1 + 5, -5, 3.6, 1.57, -1.9, true); c.stroke(); }
  if (v.level) { c.globalAlpha *= 0.4; c.strokeStyle = '#ff5a5a'; c.lineWidth = 1; c.beginPath(); c.moveTo(x1 + 2, -1.5); c.lineTo(x1 + 60, -1.5); c.stroke(); c.globalAlpha /= 0.4; }
  return x1;
}

// ---------------------------------------------------------------- one duelist, feet at 0,0 looking right when face is 1
// q: { color, mask, face, aim, ids|b, v, S, k, vx, vy, run, air, recoil, hurt, flash, low, tail, bell, spare, wait, slam, wall, t, still }
export function figure(c, q) {
  const b = q.b || bodyTraits(q.ids), v = q.v, S = q.S, col = q.color, face = q.face || 1, t = q.t || 0, dark = mix(col, '#1c0a14', 0.78), mid = mix(col, '#1c0a14', 0.5), lite = mix(col, '#fff4e4', 0.35), wide = b.thick_coat * 2.2 + b.big_presence * 2.4;
  const breathe = q.air ? 0 : Math.sin(t * 2.6) * 0.5, skates = b.roller_skates > 0, run = q.run || 0, amp = q.amp || 0, hurt = q.hurt || 0;
  c.lineJoin = c.lineCap = 'round';
  // things on the back
  c.save(); c.scale(face, 1);
  if (b.prop_crates) for (let i = 0; i < Math.min(2, b.prop_crates); i++) { c.fillStyle = '#a56f45'; c.strokeStyle = '#4e2c1c'; c.lineWidth = 1.8; rr(c, -26 - i * 3, -36 - i * 13, 14, 13, 2); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-25 - i * 3, -24 - i * 13); c.lineTo(-13 - i * 3, -35 - i * 13); c.stroke(); }
  if (b.deep_breath) { c.fillStyle = grad(c, -24, 0, -12, 0, '#7fb6c9', '#d5f1f7', '#3f6d80'); c.strokeStyle = INK; c.lineWidth = 1.6; for (let i = 0; i < Math.min(2, b.deep_breath); i++) { rr(c, -23 - i * 6, -36, 7, 21, 3.5); c.fill(); c.stroke(); } c.strokeStyle = '#7fb6c9'; c.lineWidth = 2; c.beginPath(); c.moveTo(-19, -36); c.quadraticCurveTo(-14, -52, 4, -34); c.stroke(); }
  if (b.wind_machine) { c.save(); c.translate(-19, -28); c.strokeStyle = '#c8b9c9'; c.lineWidth = 1.8; disc(c, 0, 0, 11); c.stroke(); c.rotate(t * 9 * b.wind_machine); c.fillStyle = '#e6dcea'; for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.beginPath(); c.ellipse(5, 1.5, 5, 2.4, 0.4, 0, TAU); c.fill(); } c.restore(); }
  if (b.parasol && !q.glide) { c.strokeStyle = '#e8c9a0'; c.lineWidth = 2; c.beginPath(); c.moveTo(-4, -10); c.lineTo(-20, -56); c.stroke(); c.fillStyle = lite; poly(c, [-20, -57, -8, -28, -16, -25]); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke(); }
  if (b.cheap_scenery) { c.save(); c.translate(-10, -34); c.rotate(-0.7); c.fillStyle = '#8d5f3a'; c.fillRect(-1.5, -8, 3, 30); c.fillStyle = '#9da3b5'; c.strokeStyle = INK; c.lineWidth = 1.4; rr(c, -8, -15, 16, 8, 2); c.fill(); c.stroke(); c.restore(); }
  if (b.moon_set) { c.globalAlpha *= 0.95; c.fillStyle = '#fff2bf'; const y = -64 + Math.sin(t * 2) * 2; c.beginPath(); c.arc(-13, y, 8, 0.6, 5.2); c.arc(-9.5, y - 1.5, 6.4, 4.7, 1, true); c.fill(); glow(c, '#ffe9a0', -13, y, 22, 0.5); }
  if (b.wall_lizard) { c.strokeStyle = '#6fbf62'; c.lineWidth = 5; c.beginPath(); c.moveTo(-7, -13); c.quadraticCurveTo(-24, -10 + Math.sin(t * 5) * 3, -27, -22 + Math.sin(t * 5 + 1) * 5); c.stroke(); c.lineWidth = 2; c.strokeStyle = '#b6ec9a'; c.beginPath(); c.moveTo(-9, -14); c.quadraticCurveTo(-23, -11 + Math.sin(t * 5) * 3, -26, -21 + Math.sin(t * 5 + 1) * 5); c.stroke(); }
  c.restore();
  // legs: hip, knee, foot
  const legs = (side, near) => {
    const p = run + (side > 0 ? 0 : Math.PI), hx = side * 4, hy = -15; let fx, fy;
    if (q.wall) { fx = side * 5 + q.wall * 6; fy = -4 - (side > 0 ? 7 : 0); } else if (q.air) { fx = side * 5 - clamp((q.vx || 0) / 90, -4, 4); fy = -3 - (side * face > 0 ? 5 : 0) + clamp((q.vy || 0) / 250, -2, 3); } else if (skates) { fx = side * (5 + amp * 6) + Math.sin(t * 5) * amp; fy = -4; } else { fx = side * (4 + (1 - amp) * 2.5) * (1 - amp * 0.6) + Math.sin(p) * 11 * amp * (q.dir || 1); fy = -Math.max(0, Math.cos(p)) * 8 * amp; }
    if (b.spring_heels && !q.wall) fy -= q.air ? 1 : 4;
    const kx = (hx + fx) / 2 + face * (2.5 + amp * 2), ky = (hy + fy) / 2 - 1;
    c.strokeStyle = near ? '#3a1a2a' : '#200d17'; c.lineWidth = 6.4 + Math.min(3, b.big_presence); c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(kx, ky, fx, fy - 3); c.stroke();
    const boot = b.stand_firm ? '#8d94a6' : near ? mid : dark; c.fillStyle = boot; c.strokeStyle = INK; c.lineWidth = 1.3;
    const big = b.stand_firm ? 1.6 + b.stand_firm * 0.8 : 0; c.beginPath(); c.moveTo(fx - 4 - big, fy - 8 - big); c.lineTo(fx + 3.5 + big, fy - 8 - big); c.lineTo(fx + (face > 0 ? 7.5 + big : 4 + big), fy); c.lineTo(fx - (face > 0 ? 4 + big : 7.5 + big), fy); c.closePath(); c.fill(); c.stroke(); if (b.stand_firm) { c.fillStyle = '#e3e7f2'; disc(c, fx, fy - 6, 1.4); c.fill(); }
    if (b.quick_exit) { c.fillStyle = '#ffd257'; poly(c, [fx - 1, fy - 8, fx + 3, fy - 8, fx, fy - 4.5, fx + 2.5, fy - 4.5, fx - 2.5, fy - 0.5, fx - 0.8, fy - 3.6, fx - 3, fy - 3.6]); c.fill(); }
    if (b.light_feet) { c.fillStyle = '#eefff0'; const w = 6 + b.light_feet * 2 + Math.sin(t * 16 + side) * 2 * (q.air || amp ? 1 : 0.3); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(fx - face * (6 + i * 1.5), fy - 8 + i * 2.6, w * (1 - i * 0.22), 2, face * (0.55 - i * 0.35), 0, TAU); c.fill(); } }
    if (skates) { c.fillStyle = '#ffd257'; c.strokeStyle = INK; for (const x of [-4.5, 0.5, 5.5]) { disc(c, fx + x * (face > 0 ? 1 : -1), fy + 2, 2.7); c.fill(); c.stroke(); } if (b.roller_skates > 1) glow(c, '#ffd257', fx, fy + 2, 13, 0.6); }
    if (b.spring_heels) { const h = (q.air ? 7 : 4) + b.spring_heels; c.strokeStyle = '#cfd6e6'; c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(fx + (i % 2 ? 4 : -4), fy + 0.5 + i / 6 * h); c.stroke(); }
    if (b.hot_stage) glow(c, FIRE, fx, fy, 12, 0.7);
  };
  legs(-face, false); legs(face, true);
  // back arm: guard, bracer, gauntlet
  const guard = b.long_guard + b.riposte, sway = Math.sin(run) * 5 * amp, hand = [-face * (11 + wide * 0.5) + sway, -20 + (q.air ? -6 : 0) + breathe];
  c.save(); c.translate(0, breathe); c.rotate((q.lean || 0) - face * (hurt * 0.3 + (q.recoil || 0) * 0.08));
  // coat
  const w = 13 + wide * 0.6, hem = -8, fl = clamp(-(q.vx || 0) / 60, -5, 5), lift = clamp((q.vy || 0) / 160, -3, 5);
  const coat = () => { c.beginPath(); c.moveTo(-7 - wide * 0.4, -35); c.quadraticCurveTo(0, -39, 7 + wide * 0.4, -35); c.quadraticCurveTo(w + 2, -24, w + 1 + fl, hem - lift * 0.4); c.quadraticCurveTo(w * 0.5 + fl, hem + 4 - lift, fl * 0.7, hem + 1.5 - lift); c.quadraticCurveTo(-w * 0.5 + fl, hem + 4 - lift, -w - 1 + fl, hem - lift * 0.4); c.quadraticCurveTo(-w - 2, -24, -7 - wide * 0.4, -35); c.closePath(); };
  coat(); c.fillStyle = grad(c, face * w, 0, -face * w, 0, mix(col, '#331424', 0.62), '#2e1322', '#170910'); c.fill();
  c.save(); coat(); c.clip();
  if (b.switcheroo) { c.fillStyle = alpha(VIOLET, 0.55); c.fillRect(face > 0 ? -30 : 0, -44, 30, 50); }
  if (b.thick_coat) { c.strokeStyle = 'rgba(255,225,200,.22)'; c.lineWidth = 1.3; for (let y = -30; y < 0; y += 7) { c.beginPath(); c.moveTo(-26, y); c.quadraticCurveTo(0, y + 5, 26, y); c.stroke(); } }
  c.fillStyle = alpha(col, 0.95); c.beginPath(); c.moveTo(-face * 1, -37); c.lineTo(face * 5, -36); c.lineTo(face * 8 + fl, 4); c.lineTo(face * 3 + fl, 4); c.fill();   // lining
  c.fillStyle = '#12060b'; c.fillRect(-30, -19, 60, 3.4); c.fillStyle = GOLD; c.fillRect(face * 4 - 2, -20, 5, 5.4);
  if (b.early_curtain) { c.fillStyle = '#b3203a'; for (let x = -24; x < 26; x += 6) { c.beginPath(); c.arc(x + 3, -9, 4, 0, TAU); c.fill(); } c.fillStyle = GOLD; c.fillRect(-26, -13, 52, 2); }
  if (b.hot_stage) { c.fillStyle = grad(c, 0, -16, 0, -4, alpha(FIRE, 0), alpha(FIRE, 0.95)); c.fillRect(-30, -16, 60, 20); }
  c.restore(); coat(); c.strokeStyle = q.flash ? '#fff' : col; c.lineWidth = 2.1; c.stroke();
  if (b.stitches) { c.strokeStyle = '#8dffb0'; c.lineWidth = 1.9; for (let i = 0; i < 2 + Math.min(3, b.stitches); i++) { const x = -9 + i * 4.6, y = -30 + i * 4.6; c.beginPath(); c.moveTo(x - 2.4, y + 2.4); c.lineTo(x + 2.4, y - 2.4); c.moveTo(x - 2.4, y - 2.4); c.lineTo(x + 2.4, y + 2.4); c.stroke(); } if (q.mending) glow(c, '#8dffb0', -2, -22, 26, 0.5); }
  if (b.small_target) { for (const [r, k] of [[6, '#fff'], [4, '#e0323f'], [2, '#fff']]) { c.fillStyle = k; disc(c, -face * 3, -26, r); c.fill(); } }
  if (b.big_presence) for (const s of [-1, 1]) { c.fillStyle = grad(c, 0, -42, 0, -28, lite, mid, dark); c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.ellipse(s * (10 + wide * 0.4), -33, 7.5 + b.big_presence, 6 + b.big_presence * 0.6, s * 0.35, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff3d8'; disc(c, s * (11 + wide * 0.4), -34, 1.5); c.fill(); }
  if (b.thick_coat) { c.fillStyle = '#f0dcc0'; const r = 3.2 + b.thick_coat * 0.5; for (let i = -3; i <= 3; i++) { disc(c, i * (3 + wide * 0.12), -34 + Math.abs(i) * 0.9, r); c.fill(); } c.fillStyle = '#c9ab88'; for (let i = -2; i <= 2; i++) { disc(c, i * 3.6, -31.6 + Math.abs(i), 1.5); c.fill(); } }
  if (b.barbed_cloak) { c.fillStyle = '#e9e2ea'; c.strokeStyle = INK; c.lineWidth = 0.9; const n = 3 + Math.min(2, b.barbed_cloak); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const y = -34 + i * 24 / n, x = s * (8 + wide * 0.4 + i * 1.7); poly(c, [x, y - 2.4, x + s * (7 + b.barbed_cloak), y - 3, x, y + 2.4]); c.fill(); c.stroke(); } }
  if (b.understudy && q.spare !== 0) for (let i = 0; i < Math.min(2, q.spare ?? b.understudy); i++) { c.save(); c.translate(-face * (11 + i * 2), -16 + i * 7); c.scale(0.42, 0.42); drawMask(c, 'plain', '#d9d0e6', -face, 14); c.restore(); }
  if (b.stagehand) { c.save(); c.translate(-face * 8, -15); c.rotate(face * 0.4); c.strokeStyle = '#c3cadb'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 11); c.stroke(); c.lineWidth = 2.4; c.beginPath(); c.arc(0, -2.5, 3.4, 2.2, 7.2); c.stroke(); c.restore(); }
  if (b.trapdoor_drop) { c.strokeStyle = '#8f8a98'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(face * 6, -16); c.lineTo(face * 7, -10); c.stroke(); c.fillStyle = grad(c, 0, -11, 0, -1, '#a7a2b4', '#4a4654'); c.strokeStyle = INK; poly(c, [face * 7 - 3, -11, face * 7 + 3, -11, face * 7 + 6, -2, face * 7 - 6, -2]); c.fill(); c.stroke(); }
  c.restore();
  c.strokeStyle = '#26101c'; c.lineWidth = 5; c.beginPath(); c.moveTo(-face * (6 + wide * 0.4), -31 + breathe); c.quadraticCurveTo(hand[0] - face * 3, -25, hand[0], hand[1]); c.stroke(); c.fillStyle = b.shove_off ? '#f0b060' : '#f3ddca'; c.strokeStyle = INK; c.lineWidth = 1.2; disc(c, hand[0], hand[1], b.shove_off ? 5.4 + b.shove_off : 3); c.fill(); c.stroke();
  if (b.shove_off) { c.strokeStyle = '#8c4a1c'; c.lineWidth = 1.4; for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(hand[0] + i * 2.6 - 1, hand[1] - 4); c.lineTo(hand[0] + i * 2.6 - 1, hand[1] + 3); c.stroke(); } }
  if (guard) { const r = 6.5 + Math.min(4, b.long_guard * 2.4 + b.riposte), gold = b.riposte; c.fillStyle = ball(c, hand[0], hand[1], r, '#fff', gold ? GOLD : '#a9c6e8', gold ? '#9a641c' : '#3c5a86'); c.strokeStyle = INK; c.lineWidth = 1.5; disc(c, hand[0], hand[1], r); c.fill(); c.stroke(); c.strokeStyle = gold ? '#7a3f10' : '#e7f2ff'; c.lineWidth = 1.7; disc(c, hand[0], hand[1], r * 0.62); c.stroke(); if (gold) { c.fillStyle = '#c42038'; disc(c, hand[0], hand[1], 2.2 + b.riposte * 0.4); c.fill(); } }
  if (b.quick_wrist) { c.strokeStyle = '#7ff0ff'; c.lineWidth = 2; for (let i = 0; i < Math.min(3, b.quick_wrist); i++) { disc(c, hand[0], hand[1], 5 + (guard ? 5 : 0) + i * 2.6); c.stroke(); } glow(c, '#7ff0ff', hand[0], hand[1], 16, q.ready === false ? 0.15 : 0.7); }
  if (b.wall_lizard) { c.strokeStyle = '#b6ec9a'; c.lineWidth = 1.5; for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(hand[0], hand[1]); c.lineTo(hand[0] - face * 6, hand[1] + i * 3 + 2); c.stroke(); } }
  // head
  c.save(); c.translate(face * (2 - hurt * 5) + clamp((q.vx || 0) / 130, -3, 3), -42 + breathe * 1.6 - (wide > 4 ? 1.5 : 0) + clamp(-(q.vy || 0) / 300, -2, 3)); const up = Math.asin(Math.sin(q.aim || 0)); c.rotate(clamp(up * 0.35, -0.35, 0.35) * face - hurt * 0.5 * face);
  if (b.running_shot) { c.strokeStyle = '#ffcf4a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-face * 9, -8); c.quadraticCurveTo(-face * 20, -10 + Math.sin(t * 9) * 3, -face * 27, -5 + Math.sin(t * 9 + 1) * 5); c.stroke(); }
  drawMask(c, q.mask || 'plain', col, face, 13.5, { squint: hurt > 0.2, blink: q.blink });
  if (b.running_shot) { c.strokeStyle = '#ffcf4a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-11, -7.5); c.quadraticCurveTo(0, -12, 11, -7.5); c.stroke(); }
  if (b.sleight_of_hand) for (let i = 0; i < 2 + Math.min(2, b.sleight_of_hand); i++) { c.save(); c.translate(-face * 8, -9); c.rotate(-face * (0.95 - i * 0.36)); c.fillStyle = '#fffaf0'; c.strokeStyle = INK; c.lineWidth = 1; rr(c, -3, -13, 6.4, 10, 1.4); c.fill(); c.stroke(); c.fillStyle = i % 2 ? '#16060c' : '#d3203c'; poly(c, [0.2, -11, 2, -8, 0.2, -5, -1.6, -8]); c.fill(); c.restore(); }
  if (b.stagehand) { c.fillStyle = '#d6a33c'; c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); c.arc(0, -8, 11, Math.PI, 0); c.lineTo(face * 17, -7); c.lineTo(-11 * face, -7); c.fill(); c.stroke(); }
  if (b.cornered) { c.strokeStyle = q.low ? '#ff3b2e' : '#7c2a33'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(face * 7, -12); c.lineTo(face * 4, -7); c.lineTo(face * 8, -4); c.lineTo(face * 5, 2); if (b.cornered > 1) { c.moveTo(-face * 7, -11); c.lineTo(-face * 5, -5); c.lineTo(-face * 9, 0); } c.stroke(); if (q.low) { glow(c, '#ff3020', face * 7, -3, 12, 1); glow(c, '#ff3020', -face * 1, -3, 12, 1); } }
  c.restore();
  // front arm and pistol
  if (S && q.armed !== false) {
    const kick = q.recoil || 0; c.save(); c.translate(face * 2, -27 + breathe); c.rotate((q.aim || 0) - face * kick * 0.12); if (face < 0) c.scale(1, -1); c.translate(-kick * 3.2, 0);
    c.strokeStyle = '#3a1828'; c.lineWidth = 5.4; c.beginPath(); c.moveTo(0, 1); c.quadraticCurveTo(5, 5, 10, 4); c.stroke(); if (q.guns) stampGun(c, q.guns, v, S, kick, q.wait); else gun(c, v, S, { recoil: kick, wait: q.wait }); c.fillStyle = '#f3ddca'; c.strokeStyle = INK; c.lineWidth = 1.2; disc(c, 10.5, 4, 3.1); c.fill(); c.stroke(); c.restore();
  }
  if (q.glide) { c.fillStyle = grad(c, 0, -96, 0, -68, lite, col); c.strokeStyle = INK; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-face * 4, -70); c.lineTo(-face * 4, -24); c.stroke(); c.beginPath(); c.arc(0, -68, 27, Math.PI, 0); for (let i = 3; i > 0; i--) c.quadraticCurveTo(-27 + i * 18 - 9, -75, -27 + (i - 1) * 18, -68); c.fill(); c.stroke(); c.beginPath(); for (const x of [-9, 9]) { c.moveTo(0, -95); c.quadraticCurveTo(x, -90, x, -70); } c.stroke(); }
}

function cape(c, p, i, t, a, b, L, k) {
  const tail = a.tail ||= [], n = 8, ax = p.x - p.face * 5 * k, ay = p.y + p.hh - 34 * k;
  if (!tail.length || Math.hypot(tail[0].x - ax, tail[0].y - ay) > 130) { tail.length = 0; for (let j = 0; j < n; j++) tail.push({ x: ax, y: ay + j * 5 * k }); }
  tail[0].x = ax; tail[0].y = ay; const len = (5 + b.barbed_cloak * 0.6 + b.vanishing_act * 0.5) * k;
  for (let j = 1; j < n; j++) { const u = tail[j - 1], w = tail[j]; w.x += -p.vx * 0.006 - p.face * 0.7 + Math.sin(t * 7 + j) * 0.4; w.y += 1.5 - p.vy * 0.003; const dx = w.x - u.x, dy = w.y - u.y, d = Math.hypot(dx, dy) || 1; w.x = u.x + dx / d * len; w.y = u.y + dy / d * len; }
  const edge = s => { const o = []; for (let j = 0; j < n; j++) { const u = tail[Math.max(0, j - 1)], w = tail[Math.min(n - 1, j + 1)], dx = w.x - u.x, dy = w.y - u.y, d = Math.hypot(dx, dy) || 1, r = (5 + j * 0.75) * k * s; o.push([tail[j].x - dy / d * r, tail[j].y + dx / d * r]); } return o; };
  const A = edge(1), B = edge(-1), e = tail[n - 1], g = c.createLinearGradient(tail[0].x, tail[0].y, e.x + 0.01, e.y); g.addColorStop(0, mix(L.color, '#1c0a14', 0.45)); g.addColorStop(1, b.vanishing_act ? alpha(L.color, 0) : L.color);
  c.fillStyle = g; c.beginPath(); for (const [x, y] of A) c.lineTo(x, y); c.lineTo(e.x + (e.x - tail[n - 2].x) * 0.7, e.y + (e.y - tail[n - 2].y) * 0.7); for (let j = n - 1; j >= 0; j--) c.lineTo(B[j][0], B[j][1]); c.closePath(); c.fill(); c.strokeStyle = alpha(INK, 0.6); c.lineWidth = 1.2; if (!b.vanishing_act) c.stroke();
  if (b.vanishing_act) { c.fillStyle = '#fff'; for (let j = 1; j < n; j++) { const s = 1 + (Math.sin(t * 6 + j * 2) + 1) * 0.7; c.fillRect(tail[j].x - s / 2 + Math.sin(j * 9) * 4 * k, tail[j].y - s / 2, s, s); } }
  if (b.barbed_cloak) { c.fillStyle = '#e9e2ea'; for (const [E, s] of [[A, 1], [B, -1]]) for (let j = 2; j < n; j += 2) { const [x, y] = E[j], dx = x - tail[j].x, dy = y - tail[j].y, d = Math.hypot(dx, dy) || 1; poly(c, [x + dy / d * 3 * k, y - dx / d * 3 * k, x + dx / d * 8 * k, y + dy / d * 8 * k, x - dy / d * 3 * k, y + dx / d * 3 * k]); c.fill(); } }
}

// A duelist wearing many cards is hundreds of small shapes. They are painted on a sheet of their own, every third frame, and stamped.
const PW = 190, PH = 160, OX = 95, OY = 124;
// The pistol keeps one picture per pose, since shot cards pile most of their detail onto it
function stampGun(c, guns, v, S, kick, wait) {
  const key = Math.round(Math.min(kick, 2.6) * 2.5) + '|' + Math.round(clamp(wait ?? 2, 0, 1.2) * 5); let g = guns[key];
  if (!g) { g = guns[key] = canvas(330, 210); const x = g.getContext('2d'); x.scale(3, 3); x.translate(25, 35); x.lineJoin = x.lineCap = 'round'; gun(x, v, S, { recoil: kick, wait }); }
  c.drawImage(g, -25, -35, 110, 70);
}
function dressed(c, a, look, i) {
  const m = c.getTransform(), k = Math.min(2.4, Math.ceil(Math.hypot(m.a, m.b) * 4) / 4); let q = a.sheet;
  if (!q || q.k !== k) { q = a.sheet = canvas(Math.ceil(PW * k), Math.ceil(PH * k)); q.k = k; q.g = q.getContext('2d', { willReadFrequently: true }); q.face = 0; }
  if (a.gunsFor !== look.S) { a.gunsFor = look.S; a.guns = {}; } look.guns = a.guns;
  if ((q.n = (q.n || i) + 1) % 3 === 0 || q.face !== look.face) { const g = q.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, q.width, q.height); g.setTransform(k, 0, 0, k, OX * k, OY * k); g.globalAlpha = 1; figure(g, look); q.face = look.face; }
  c.drawImage(q, -OX, -OY, PW, PH);
}

export function duelist(c, p, i, t, looks) {
  const L = looks[i], S = p.S, b = bodyOf(p), v = traitsOf(S), k = p.hh / 24 * BODY, a = anim[i], dt = clamp(t - (a.t ?? t), 0, 0.05); a.t = t;
  // what the body is doing
  a.run = (a.run || 0) + Math.abs(p.vx) * dt * 0.052 / Math.sqrt(k); const amp = p.on ? clamp(Math.abs(p.vx) / 220, 0, 1) : 0; a.amp = (a.amp || 0) + (amp - (a.amp || 0)) * Math.min(1, dt * 14);
  if (p.on && !a.was) a.sq = -clamp((a.vy || 0) / 2600, 0.06, 0.3); if (!p.on && a.was && p.vy < -200) a.sq = 0.24; a.was = !!p.on; a.vy = p.vy; a.v = (a.v || 0) + (-(a.sq || 0) * 420 - (a.v || 0) * 20) * dt; a.sq = clamp((a.sq || 0) + a.v * dt, -0.32, 0.3);
  a.lean = (a.lean || 0) + (clamp(p.vx / 330 * 0.16, -0.32, 0.32) * (b.roller_skates ? 1.7 : 1) - (a.lean || 0)) * Math.min(1, dt * 10);
  const recoil = Math.max(0, 1 - p.sinceShot / 0.14) * clamp(S.dmg / 30, 0.7, 2.6), hurt = Math.max(0, 1 - p.hurtT / 0.28), low = p.hp < p.maxHp * 0.4;
  let see = 1; if (p.hidden > 0) see = p.bot ? 0 : 0.28;
  if (see <= 0) { if (Math.random() < 0.08) add({ k: 'star', x: p.x + rand(-14, 14), y: p.y + rand(-20, 20), t: 0.4, r: 4, c: '#cbb2ff', n: 4 }); return; }
  // a soft shadow and a rim of light keep the fighter in front of the scenery
  if (p.on) { c.fillStyle = 'rgba(8,2,5,.4)'; c.beginPath(); c.ellipse(p.x, p.y + p.hh + 1, 17 * k, 3.6 * k, 0, 0, TAU); c.fill(); }
  c.globalAlpha = see * 0.5; glow(c, L.color, p.x, p.y - 4, 62 * k, 0.55); c.globalAlpha = see;
  if (b.thick_air) { c.lineWidth = 2; for (let j = 0; j < 9; j++) { const an = j / 9 * TAU + t * 0.25, r = 128 + (j * 37 % 42); c.strokeStyle = `rgba(190,220,255,${0.12 + 0.05 * Math.sin(t * 2 + j)})`; c.beginPath(); c.arc(p.x, p.y, r, an, an + 0.55); c.stroke(); } c.strokeStyle = 'rgba(190,215,255,.12)'; disc(c, p.x, p.y, 170); c.stroke(); }
  if (b.roller_skates && p.on && Math.abs(p.vx) > 330 && Math.random() < 0.5) add({ k: 'line', x: p.x - Math.sign(p.vx) * 8, y: p.y + p.hh, vx: -p.vx * 0.5, vy: rand(-90, -20), t: 0.2, r: 2.4, c: GOLD, g: 500 });
  const speed = Math.hypot(p.vx, p.vy);
  if ((p.dashT > 0 || (b.running_shot && Math.abs(p.vx) > 330) || p.slamming) && !(a.gh > t)) { a.gh = t + 0.035; const q = { x: p.x, y: p.y + p.hh, k, L, face: p.face }; add({ k: 'do', x: q.x, y: q.y, t: 0.2, fn: (g, u) => { g.globalAlpha = u * 0.42; g.fillStyle = q.L.color; g.save(); g.translate(q.x, q.y); g.scale(q.k, q.k); g.beginPath(); g.ellipse(0, -21, 12, 17, 0, 0, TAU); g.ellipse(q.face * 2, -42, 12, 13, 0, 0, TAU); g.fill(); g.restore(); } }); }
  cape(c, p, i, t, a, b, L, k);
  c.save(); c.translate(p.x, p.y + p.hh); c.scale(k * (1 - a.sq * 0.8), k * (1 + a.sq)); c.rotate(a.lean * (p.on ? 1 : 0.7));
  const look = { b, v, S, color: L.color, mask: L.mask, face: p.face, aim: p.aim - a.lean * (p.on ? 1 : 0.7), vx: p.vx, vy: p.on ? 0 : p.vy, run: a.run, amp: a.amp, dir: Math.sign(p.vx) || 1, air: !p.on, wall: !p.on && p.wall ? p.wall : 0, recoil, hurt, flash: p.flash > 0, low, spare: p.understudy, wait: p.sinceShot, glide: p.gliding, ready: p.parryCd <= 0, mending: S.mend && p.hurtT > 2.5 && p.hp < p.maxHp, blink: (t + i * 1.7) % 3.4 < 0.12, t };
  if (p.ids && p.ids.length > 5) dressed(c, a, look, i); else figure(c, look);
  c.restore();
  if (p.flash > 0) { c.globalCompositeOperation = 'lighter'; glow(c, '#ffffff', p.x, p.y - 4, 46 * k, clamp(p.flash / 0.12, 0, 1) * 0.8); c.globalCompositeOperation = 'source-over'; }
  c.globalAlpha = 1;
  if (p.slamming) { c.globalCompositeOperation = 'lighter'; c.fillStyle = grad(c, 0, p.y - 110, 0, p.y + p.hh, alpha(L.color, 0), alpha('#ffe9cf', 0.55)); poly(c, [p.x - 6, p.y - 120, p.x + 6, p.y - 120, p.x + 24 * k, p.y + p.hh, p.x - 24 * k, p.y + p.hh]); c.fill(); c.globalCompositeOperation = 'source-over'; }
  // parry: a bright turning shield that ends exactly where it stops catching
  if (p.parryT > 0) {
    const R = p.hh + 20, u = clamp(p.parryT / S.parryWin, 0, 1), gold = b.riposte > 0; c.globalCompositeOperation = 'lighter'; glow(c, gold ? '#ffd890' : '#fff2d8', p.x, p.y, R * 1.9, 0.32); c.globalCompositeOperation = 'source-over';
    c.strokeStyle = gold ? GOLD : '#fff6e4'; c.lineWidth = 3 + 4 * u; disc(c, p.x, p.y, R); c.stroke(); c.lineWidth = 2.4; c.strokeStyle = L.color; for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(p.x, p.y, R + 6, t * 14 + j * TAU / 3, t * 14 + j * TAU / 3 + 1.1); c.stroke(); }
    if (gold) { c.fillStyle = '#fff0b8'; for (let j = 0; j < 4; j++) { c.save(); c.translate(p.x, p.y); c.rotate(p.aim + (j - 1.5) * 0.4); poly(c, [R + 4, -5, R + 15, 0, R + 4, 5]); c.fill(); c.restore(); } }
  }
  if (p.bell > 0) {
    const w = p.hw + 17, h = p.hh + 20, x = p.x, y = p.y + p.hh; c.fillStyle = 'rgba(200,236,255,.10)'; c.strokeStyle = 'rgba(214,242,255,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w, y - h); c.bezierCurveTo(x - w, y - h * 2.05, x + w, y - h * 2.05, x + w, y - h); c.lineTo(x + w, y); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3.4; c.beginPath(); c.arc(x - w + 15, y - h - 3, 9, Math.PI, 4.4); c.stroke(); c.beginPath(); c.moveTo(x - w + 6, y - h + 6); c.lineTo(x - w + 6, y - 14); c.lineWidth = 2; c.stroke(); c.fillStyle = '#e4f6ff'; disc(c, x, y - h * 1.79 - 5, 4); c.fill(); c.fillStyle = 'rgba(214,242,255,.8)'; c.fillRect(x - w - 3, y - 3, w * 2 + 6, 3); if (p.bell > 1) { c.strokeStyle = 'rgba(214,242,255,.4)'; c.lineWidth = 1.5; c.strokeRect(x - w - 5, y - h, w * 2 + 10, h); }
  }
  if (S.lantern) for (let j = 0; j < Math.min(3, b.watch_lantern || 1); j++) { const an = p.lanternA + j * TAU / Math.min(3, b.watch_lantern || 1), x = p.x + Math.cos(an) * 54, y = p.y + Math.sin(an) * 40; lantern(c, x, y, p.lanternT <= 0, t); }
  if (p.slowT > 0) { c.globalAlpha = 0.55; c.fillStyle = '#d8f4ff'; for (let j = 0; j < 7; j++) { const x = p.x + (j - 3) * 5 * k; poly(c, [x - 4, p.y + p.hh, x, p.y + p.hh - (10 + (j * 7) % 9) * k, x + 4, p.y + p.hh]); c.fill(); } c.globalAlpha = 1; glow(c, ICE, p.x, p.y, 48 * k, 0.4); if (Math.random() < 0.2) add({ k: 'flake', x: p.x + rand(-18, 18), y: p.y + rand(-26, 18), vy: 30, t: 0.6, r: 4, c: ICE, s: 3 }); }
  if (p.burnT > 0) { if (Math.random() < 0.75) add({ k: 'ember', x: p.x + rand(-13, 13), y: p.y + rand(-16, 20), vy: rand(-130, -70), t: 0.5, r: rand(3, 6.5), c: Math.random() < 0.6 ? FIRE : '#ffd98a' }); glow(c, FIRE, p.x, p.y + 4, 50 * k, 0.45 + 0.15 * Math.sin(t * 22)); }
  if (b.cornered && low && Math.random() < 0.4) add({ k: 'ember', x: p.x + rand(-12, 12), y: p.y + rand(-20, 16), vy: -110, t: 0.4, r: 4, c: '#ff3b2e' });
  status(c, p, S);
}
export function lantern(c, x, y, lit, t) {
  if (lit) { c.globalCompositeOperation = 'lighter'; glow(c, '#ffc85a', x, y, 40 + Math.sin(t * 9) * 4, 0.95); c.globalCompositeOperation = 'source-over'; } c.strokeStyle = '#c99a4a'; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y - 9, 4, Math.PI, 0); c.stroke();
  c.fillStyle = lit ? '#fff0b8' : '#4a3638'; rr(c, x - 5, y - 7, 10, 13, 3); c.fill(); c.strokeStyle = lit ? '#c99a4a' : '#7a6660'; c.lineWidth = 1.8; c.stroke(); c.fillStyle = lit ? '#c99a4a' : '#7a6660'; c.fillRect(x - 6, y - 9, 12, 3); c.fillRect(x - 6, y + 5, 12, 3); if (lit) { c.fillStyle = '#ff8b2e'; c.beginPath(); c.ellipse(x, y, 2.2, 4, 0, 0, TAU); c.fill(); }
}
// ammo and the parry light sit above the head, where the eyes already are
function status(c, p, S) {
  const n = S.ammo, yy = p.y - p.hh * BODY - 40, w = Math.min(7, 64 / n);
  if (p.reloadT > 0 && p.ammo === 0) { c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, p.x - 24, yy, 48, 5, 2.5); c.fill(); c.fillStyle = '#f3e6da'; rr(c, p.x - 24, yy, Math.max(4, 48 * p.reloadT / S.reload), 5, 2.5); c.fill(); }
  else for (let q = 0; q < n; q++) { c.fillStyle = q < p.ammo ? (S.lastWord && p.ammo === 1 ? GOLD : '#f3e6da') : 'rgba(243,230,218,.22)'; c.fillRect(p.x - n * w / 2 + q * w + 0.8, yy, w - 1.6, 5); }
  const cd = Math.max(0, p.parryCd) / S.parryCd, x = p.x + Math.max(p.hw + 27, 40); c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.4)'; disc(c, x, yy + 2, 6); c.stroke(); c.strokeStyle = cd > 0 ? 'rgba(255,240,215,.45)' : '#fff0d7'; c.beginPath(); c.arc(x, yy + 2, 6, -Math.PI / 2, -Math.PI / 2 + (1 - cd) * TAU); c.stroke();
}
// A knocked-out duelist: the coat tumbles away and the pistol flies
export function knockout(p, look, dir) {
  const S = p.S, v = traitsOf(S), b = bodyOf(p), k = p.hh / 24 * BODY, face = p.face;
  add({ k: 'do', x: p.x, y: p.y, vx: dir * 190, vy: -330, g: 900, s: dir * 5, t: 1.8, fn: (c, u, q) => { c.globalAlpha = Math.min(1, u * 3); c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.scale(k, k); c.translate(0, 24); figure(c, { b, v, S, color: look.color, mask: look.mask, face, aim: 0, air: true, vx: 120, vy: 300, hurt: 1, armed: false, spare: 0, t: 0 }); c.restore(); } });
  add({ k: 'do', x: p.x, y: p.y, vx: -dir * 130, vy: -420, g: 900, s: -dir * 11, t: 1.8, fn: (c, u, q) => { c.globalAlpha = Math.min(1, u * 3); c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.scale(k, k); c.translate(-15, 0); gun(c, v, S); c.restore(); } });
}
