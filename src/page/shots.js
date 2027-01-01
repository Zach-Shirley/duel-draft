// How a shot looks. Everything is read from the build's real numbers, so a card that changes a shot changes its picture.
// One main form, then every other trait adds its own layer. The coloured rim is always exactly the size that hits.
import { TAU, INK, sprite, orb, glow, glint, ball, grad, disc, poly, mix, alpha, rand, clamp, rng } from './kit.js';
import { add, spray, ring, busy } from './fx.js';

export const FIRE = '#ff8b2e', ICE = '#bdeaff', VIOLET = '#b592ff', GOLD = '#ffd257', BLOOD = '#ff3352', MINT = '#6df7b4';
const known = new WeakMap();
export function register(S, ids) { known.set(S, traits(S, ids)); }
export function traits(S, ids = []) {
  const n = id => { let k = 0; for (const x of ids) if (x === id) k++; return k; };
  const v = { key: '', heavy: n('heavy_slug'), good: n('one_good_shot'), hair: n('hair_trigger'), twin: n('twin_barrel'), grape: n('grapeshot'), iron: n('cannonball'), quick: n('quick_hands'), pockets: n('deep_pockets'), rear: n('rear_guard'), run: n('running_shot'), props: n('falling_props'), swap: n('switcheroo'), thick: n('thick_air'), copy: S.copycat,
    level: n('dead_level'), keg: n('powder_keg'), grav: n('mortar'), bounce: S.bounce, bank: S.bank, phase: S.phase, explode: S.explode, split: S.split, homing: S.homing, grow: S.grow, near: S.near, far: S.far, chill: S.chill, burn: S.burn, hook: S.hook, blade: S.boomerang, mine: S.mine, weave: S.weave, leech: S.leech, last: S.lastWord, opener: S.opener, finish: S.finisher, patient: S.patient, knock: n('battering_round'), air: n('parasol') };
  v.form = v.grow ? 'snow' : v.iron ? 'iron' : v.grav ? 'bomb' : v.homing ? 'hound' : v.blade ? 'blade' : v.split ? 'crystal' : v.mine ? 'mine' : v.bounce ? 'rubber' : v.weave ? 'drill' : v.explode ? 'cracker' : v.heavy || v.good ? 'slug' : v.level ? 'needle' : 'round';
  // trail strands: up to three colours run side by side, so a combination shows all of its parts
  v.tints = [[v.burn, '#ffae4a'], [v.chill, '#f2fcff'], [v.bounce, MINT], [v.phase, VIOLET], [v.leech, BLOOD], [v.split, '#7ff4f4'], [v.homing, '#ff7aa8'], [v.bank, GOLD], [v.finish, '#ff3048'], [v.keg || v.explode, '#ff8a4a'], [v.weave, '#ffcf6a'], [v.mine, '#ff5a5a'], [v.blade, '#dfe9ff'], [v.near, '#ffb13b'], [v.props, '#e0c08e'], [v.hair, '#ffe14a'], [v.quick, '#8fe9ff'], [v.copy, '#cbb2ff'], [v.last, '#fff0a8'], [v.rear, '#ffb0c4'], [v.pockets, '#e0a45a'], [v.heavy || v.good || v.iron, '#ffe3b0']].filter(x => x[0]).slice(0, 3).map(x => x[1]);
  v.key = v.form + ['heavy', 'good', 'iron', 'level', 'keg', 'grav', 'knock', 'hair', 'quick', 'pockets', 'rear', 'props', 'copy', 'last'].map(k => Math.min(3, v[k])).join('') + ['bounce', 'bank', 'phase', 'explode', 'split', 'homing', 'near', 'far', 'chill', 'burn', 'hook', 'blade', 'mine', 'weave', 'leech', 'opener', 'finish'].map(k => (v[k] ? Math.min(4, k === 'bounce' || k === 'phase' ? v[k] : k === 'explode' ? Math.ceil(v[k] / 50) : 1 + (v[k] > 1.1)) : 0)).join('');
  return v;
}
const PLAIN = traits({ bounce: 0, bank: 0, phase: 0, explode: 0, split: 0, homing: 0, grow: 0, near: 0, far: 0, chill: 0, burn: 0, hook: 0, boomerang: 0, mine: 0, weave: 0, leech: 0, lastWord: 0, opener: 0, finisher: 0, patient: 0, copycat: 0 });
export const traitsOf = S => known.get(S) || PLAIN;

const R0 = 36, BOX = 220, MID = BOX / 2;     // sprites are painted with a 36-pixel radius and scaled down

const FORMS = {
  round(c, col) { c.fillStyle = grad(c, -88, 0, 36, 0, alpha(col, 0), alpha(col, 0.8), '#fff4dc', '#ffffff'); c.beginPath(); c.moveTo(-88, 0); c.quadraticCurveTo(-30, -30, 4, -33); c.arc(0, 0, 33, -1.45, 1.45); c.quadraticCurveTo(-30, 30, -88, 0); c.fill(); },
  needle(c, col) { c.fillStyle = grad(c, -104, 0, 36, 0, alpha(col, 0), alpha(col, 0.8), '#eaffff', '#ffffff'); poly(c, [-104, 0, -20, -20, 10, -33, 36, 0, 10, 33, -20, 20]); c.fill(); c.fillStyle = mix(col, '#ffffff', 0.4); poly(c, [-20, 0, -44, -32, -30, 0, -44, 32]); c.fill(); },
  slug(c, col, v) { const a = v.good ? '#ffe58a' : '#e8b77c', b = v.good ? '#c4841c' : '#8f4a2a'; c.fillStyle = grad(c, 0, -34, 0, 34, a, '#fff3cf', a, b, '#4a1f16'); c.beginPath(); c.moveTo(-58, -30); c.lineTo(4, -33); c.quadraticCurveTo(34, -26, 36, 0); c.quadraticCurveTo(34, 26, 4, 33); c.lineTo(-58, 30); c.closePath(); c.fill(); c.fillStyle = 'rgba(60,20,10,.55)'; for (let i = 0; i < Math.min(3, v.heavy + v.good); i++) c.fillRect(-48 + i * 15, -31, 6, 62); if (v.good) { c.fillStyle = '#fff'; c.globalAlpha = 0.8; c.beginPath(); c.ellipse(6, -14, 18, 5, -0.1, 0, TAU); c.fill(); c.globalAlpha = 1; } },
  iron(c) { c.fillStyle = ball(c, 0, 0, 36, '#d7d2e4', '#77718c', '#35303f', '#15111b'); disc(c, 0, 0, 36); c.fill(); c.strokeStyle = 'rgba(12,8,16,.7)'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 12, 35, 0, 0, TAU); c.stroke(); c.fillStyle = '#c3bdd2'; for (const y of [-22, 0, 22]) { disc(c, Math.sqrt(1 - (y / 36) ** 2) * 12, y, 3); c.fill(); } },
  snow(c) { const r = rng(5); c.fillStyle = '#d5ecfb'; c.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, q = 32 + r() * 5; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); c.fillStyle = ball(c, 0, 0, 38, '#ffffff', '#eef8ff', '#a9cfe8', '#6f9cc0'); disc(c, 0, 0, 33); c.fill(); c.fillStyle = 'rgba(90,140,180,.35)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(r() * 44 - 22, r() * 44 - 22, 4 + r() * 5, 0.3, 2.6); c.fill(); } },
  bomb(c, col, v) { for (const s of [-1, 1]) { c.fillStyle = mix(col, '#2a1014', 0.35); poly(c, [-16, s * 18, -84, s * 54, -74, s * 10, -30, 0]); c.fill(); } c.fillStyle = grad(c, 0, -36, 0, 36, '#8b8f77', '#565b45', '#23251b'); c.beginPath(); c.ellipse(-4, 0, 40, 35, 0, 0, TAU); c.fill(); c.fillStyle = '#f2c14e'; c.fillRect(-14, -34, 10, 68); if (v.grav > 1) c.fillRect(2, -33, 7, 66); c.fillStyle = '#c8452f'; c.beginPath(); c.arc(0, 0, 36, -0.75, 0.75); c.lineTo(14, 24); c.lineTo(14, -24); c.fill(); },
  hound(c, col) { c.fillStyle = grad(c, -90, 0, 30, 0, alpha(col, 0), '#7a2b52', '#c5507d'); c.beginPath(); c.moveTo(-90, 0); c.quadraticCurveTo(-30, -36, 4, -36); c.arc(0, 0, 36, -1.5, 1.5); c.quadraticCurveTo(-30, 36, -90, 0); c.fill(); c.fillStyle = '#4a1734'; for (const q of [-1, 1]) { c.fillStyle = '#4a1734'; poly(c, [2, q * 30, -46, q * 68, -36, q * 18]); c.fill(); c.fillStyle = '#ff7aa8'; poly(c, [-8, q * 32, -37, q * 55, -31, q * 24]); c.fill(); } },
  blade(c, col) { c.fillStyle = grad(c, -36, -36, 36, 36, '#ffffff', '#cbd6ea', mix(col, '#ffffff', 0.2)); for (let k = 0; k < 3; k++) { c.save(); c.rotate(k * TAU / 3); c.beginPath(); c.moveTo(4, -4); c.quadraticCurveTo(30, -34, 12, -36); c.quadraticCurveTo(-20, -30, -12, 6); c.closePath(); c.fill(); c.restore(); } c.fillStyle = '#3a1520'; disc(c, 0, 0, 9); c.fill(); c.fillStyle = GOLD; disc(c, 0, 0, 5); c.fill(); },
  crystal(c, col) { const P = [36, 0, 14, 32, -18, 30, -48, 6, -34, -24, -4, -35, 24, -25]; c.fillStyle = grad(c, -40, -30, 30, 30, '#ffffff', '#9ff0ee', '#3f9fc4', '#2a5a9c'); poly(c, P); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; for (const i of [0, 4, 8, 12]) { c.beginPath(); c.moveTo(-2, -4); c.lineTo(P[i], P[i + 1]); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.55)'; poly(c, [-2, -4, -34, -24, -4, -35]); c.fill(); },
  mine(c, col) { spikes(c, '#b9a8b0'); c.fillStyle = ball(c, 0, 0, 34, '#8a7480', '#4a3540', '#1c0f16'); disc(c, 0, 0, 31); c.fill(); c.fillStyle = '#ff4d4d'; disc(c, 0, 0, 10); c.fill(); c.fillStyle = '#ffd0c0'; disc(c, -3, -3, 4); c.fill(); },
  rubber(c, col, v) { c.fillStyle = ball(c, 0, 0, 36, '#eafff4', '#5fe0a0', '#1f8f68', '#0c4a3a'); disc(c, 0, 0, 36); c.fill(); bands(c, v, '#fff6a8'); },
  drill(c, col) { c.fillStyle = grad(c, 0, -34, 0, 34, '#fff2d6', '#d8a13e', '#6d3a16'); poly(c, [36, 0, 6, -32, -50, -34, -50, 34, 6, 32]); c.fill(); c.strokeStyle = '#5a2b12'; c.lineWidth = 7; for (let x = -44; x < 30; x += 18) { const h = x < 6 ? 34 : 34 - (x - 6) * 1.1; c.beginPath(); c.moveTo(x - 7, -h); c.lineTo(x + 9, h); c.stroke(); } },
  cracker(c, col, v) { c.fillStyle = v.keg ? grad(c, 0, -36, 0, 36, '#b9763f', '#7c4422', '#321509') : grad(c, 0, -36, 0, 36, '#ff7a68', '#cf2c35', '#5a0d1c'); c.beginPath(); c.roundRect(-46, -34, 80, 68, 20); c.fill(); c.fillStyle = v.keg ? '#2a1a16' : '#ffd257'; c.fillRect(-32, -34, 9, 68); c.fillRect(12, -34, 9, 68); if (v.keg) { c.fillStyle = '#ffb14a'; poly(c, [-6, -20, 4, -4, -2, -2, 4, 20, -14, 2, -8, 0]); c.fill(); } },
};
function spikes(c, col) { c.fillStyle = col; for (let i = 0; i < 8; i++) { c.save(); c.rotate(i / 8 * TAU); poly(c, [26, -9, 57, 0, 26, 9]); c.fill(); c.restore(); } }
function bands(c, v, col) { c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = 6; const n = Math.min(4, Math.max(1, Math.round(v.bounce / 1.5))); for (let i = 0; i < n; i++) { c.beginPath(); c.ellipse(0, 0, 35, 8 + i * 9, i * 0.8 + 0.5, 0.15, Math.PI - 0.15); c.stroke(); } }

// Layers for every trait that is not the main form
function layers(c, col, v) {
  const f = v.form;
  if (v.weave && f !== 'drill') { c.strokeStyle = 'rgba(80,35,10,.7)'; c.lineWidth = 6; c.beginPath(); for (let a = 0; a < 11; a += 0.3) c.lineTo(Math.cos(a) * a * 3, Math.sin(a) * a * 3); c.stroke(); }
  if (v.iron && f !== 'iron') { c.strokeStyle = '#2c2735'; c.lineWidth = 11; disc(c, 0, 0, 29); c.stroke(); c.fillStyle = '#cfc8de'; for (let i = 0; i < 6; i++) { disc(c, Math.cos(i * 1.047) * 29, Math.sin(i * 1.047) * 29, 3.4); c.fill(); } }
  if (v.bounce && f !== 'rubber') bands(c, v, MINT);
  if (v.bounce) { c.strokeStyle = MINT; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < Math.min(4, Math.ceil(v.bounce / 2)); i++) for (const q of [0, Math.PI]) { c.beginPath(); c.arc(0, 0, 45 + i * 11, q - 0.6 + i * 0.1, q + 0.6 - i * 0.1); c.stroke(); } }
  if (v.bank) { c.fillStyle = GOLD; for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * TAU / 4 + 0.785); poly(c, [20, -8, 36, 0, 20, 8]); c.fill(); c.restore(); } }
  if (v.split && f !== 'crystal') { c.strokeStyle = '#d9ffff'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-30, -12); c.lineTo(-6, -4); c.lineTo(10, -32); c.moveTo(-6, -4); c.lineTo(6, 14); c.lineTo(32, 14); c.moveTo(6, 14); c.lineTo(-10, 32); c.stroke(); c.fillStyle = 'rgba(160,240,255,.9)'; for (const a of [2.3, 3.14, 3.98]) { c.save(); c.rotate(a); poly(c, [28, -9, 64, 0, 28, 9]); c.fill(); c.restore(); } }
  if (v.explode && f !== 'cracker') { c.strokeStyle = '#ffb13b'; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-26, 18); c.lineTo(-8, 8); c.lineTo(-12, -10); c.lineTo(6, -20); c.moveTo(-8, 8); c.lineTo(12, 12); c.lineTo(22, 26); c.stroke(); c.strokeStyle = '#fff3b0'; c.lineWidth = 2; c.stroke(); if (v.keg) { c.strokeStyle = '#ff5a2a'; c.lineWidth = 5; disc(c, 0, 0, 23); c.stroke(); } }
  if (v.mine && f !== 'mine') spikes(c, '#d6c4cc');
  if (v.blade && f !== 'blade') { c.fillStyle = '#eef3ff'; for (const s of [-1, 1]) { c.save(); c.scale(s, s); c.beginPath(); c.moveTo(-6, -30); c.quadraticCurveTo(32, -62, 40, -30); c.quadraticCurveTo(22, -40, 8, -28); c.fill(); c.restore(); } }
  if (v.homing) { c.fillStyle = '#fff6df'; c.beginPath(); c.ellipse(9, 0, 17, 14 + Math.min(4, v.homing * 2), 0, 0, TAU); c.fill(); c.fillStyle = '#d3203c'; disc(c, 15, 0, 9); c.fill(); c.fillStyle = '#120308'; disc(c, 18, 0, 5); c.fill(); }
  if (v.leech) { c.strokeStyle = BLOOD; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-28, -8); c.quadraticCurveTo(-8, -26, 6, -8); c.quadraticCurveTo(16, 6, 30, -4); c.moveTo(-22, 18); c.quadraticCurveTo(-4, 4, 12, 22); c.stroke(); }
  if (v.chill) { c.strokeStyle = '#f4fdff'; c.lineWidth = 4; c.fillStyle = 'rgba(190,236,255,.85)'; for (let i = 0; i < 5 + Math.min(4, v.chill * 2); i++) { c.save(); c.rotate(Math.PI + (i - 3) * 0.42); poly(c, [26, -10, 58 + (i % 2) * 18, 0, 26, 10]); c.fill(); c.restore(); } c.globalAlpha = 0.45; c.fillStyle = '#d8f5ff'; disc(c, 0, 0, 36); c.fill(); c.globalAlpha = 1; for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * 1.047); c.beginPath(); c.moveTo(-20, 0); c.lineTo(20, 0); c.stroke(); c.restore(); } }
  if (v.near) { c.strokeStyle = '#ffdf9e'; c.lineWidth = 7; c.lineCap = 'round'; for (const s of [-1, 1]) for (const q of [0, 1]) { c.beginPath(); c.moveTo(30 - q * 18, s * (28 + q * 8)); c.lineTo(58 - q * 22, s * (50 + q * 10)); c.stroke(); } }
  if (v.far) { c.fillStyle = mix(col, '#ffffff', 0.55); for (const s of [-1, 1]) { poly(c, [-10, s * 30, -88, s * 56, -60, s * 14]); c.fill(); } }
  if (v.hair) { c.strokeStyle = '#ffe14a'; c.lineWidth = 6; c.lineJoin = 'round'; for (let i = 0; i < Math.min(3, v.hair); i++) { c.beginPath(); c.moveTo(-42 - i * 20, -22); c.lineTo(-58 - i * 20, 0); c.lineTo(-42 - i * 20, 22); c.stroke(); } }
  if (v.quick) { c.fillStyle = '#c9f6ff'; for (const q of [-1, 1]) { poly(c, [6, q * 32, -30, q * 60, -22, q * 42, -62, q * 50, -18, q * 24]); c.fill(); } }
  if (v.pockets) { c.fillStyle = '#e0a45a'; c.strokeStyle = '#5b2f16'; c.lineWidth = 3; for (let i = 0; i < 1 + Math.min(3, v.pockets); i++) { const a = 2.2 + i * 0.63; c.save(); c.translate(Math.cos(a) * 50, Math.sin(a) * 50); c.rotate(0); c.beginPath(); c.roundRect(-13, -8, 24, 16, [3, 8, 8, 3]); c.fill(); c.stroke(); c.restore(); } }
  if (v.rear) { c.fillStyle = '#ffb0c4'; for (const q of [-1, 1]) poly(c, [q * 40, -20, q * 66, 0, q * 40, 20]), c.fill(); }
  if (v.props) { c.strokeStyle = '#e0c08e'; c.lineWidth = 6; for (const x of [-12, 8]) { c.beginPath(); c.ellipse(x, 0, 7, 34, 0, 0, TAU); c.stroke(); } c.fillStyle = '#b08a5e'; disc(c, -52, 0, 15); c.fill(); c.fillRect(-42, -6, 10, 12); }
  if (v.last) { c.strokeStyle = '#fff0a8'; c.lineWidth = 5; c.setLineDash([16, 13]); disc(c, 0, 0, 47); c.stroke(); c.setLineDash([]); }
  if (v.opener) { c.fillStyle = '#fff'; poly(c, [0, -62, 9, -9, 62, 0, 9, 9, 0, 62, -9, 9, -62, 0, -9, -9]); c.fill(); }
  if (v.finish) { c.strokeStyle = '#ff2742'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-17, -17); c.lineTo(17, 17); c.moveTo(17, -17); c.lineTo(-17, 17); c.stroke(); }
  if (v.hook) { c.strokeStyle = '#eef2f6'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(20, 0); c.lineTo(58, 0); c.arc(58, -21, 21, 1.57, -2.1, true); c.stroke(); poly(c, [32, -44, 56, -56, 54, -30]); c.fillStyle = '#eef2f6'; c.fill(); }
}
const SPIN = { iron: 5, snow: 7, blade: 22, crystal: 3, mine: 8, rubber: 9 };
const bodyOf = (v, col, ghost) => sprite('shot' + v.key + col + (ghost ? 'g' : ''), BOX, BOX, c => {
  c.translate(MID, MID); if (ghost) c.globalAlpha = 0.45;
  FORMS[v.form](c, col, v); layers(c, col, v); c.globalAlpha = 1;
  // rim in the owner's colour: its outer edge is the real hit size
  c.lineWidth = 8; c.strokeStyle = INK; disc(c, 0, 0, R0 + 1); c.globalAlpha = 0.5; c.stroke(); c.globalAlpha = 1; c.lineWidth = 6; c.strokeStyle = col; if (ghost) c.setLineDash([14, 10]); disc(c, 0, 0, R0 - 3); c.stroke();
  if (v.phase) { c.setLineDash([20, 12]); c.lineWidth = 4; c.strokeStyle = VIOLET; disc(c, 0, 0, R0 + 10); c.stroke(); if (v.phase > 1) { disc(c, 0, 0, R0 + 20); c.stroke(); } }
});
const flameOf = (n, frame) => sprite(`flame${n}${frame}`, 260, 160, c => {
  c.translate(190, 80); const r = rng(frame * 77 + 3), L = 130 + n * 26;
  for (const [k, col] of [[1, alpha('#ff5a1e', 0.75)], [0.74, alpha('#ff9a2e', 0.85)], [0.45, alpha('#ffe08a', 0.95)]]) {
    c.fillStyle = col; const w = 58 * k; c.beginPath(); c.moveTo(46 * k, 0); c.quadraticCurveTo(30 * k, -w, -8, -w * 0.95);
    const tips = 4; for (let i = 0; i < tips; i++) { const y = -w * 0.8 + (i + 0.5) / tips * w * 1.6, l = L * k * (0.55 + r() * 0.45) * (1 - Math.abs(y) / w * 0.5); c.quadraticCurveTo(-l * 0.5, y - 6, -l, y + (r() - 0.5) * 22); c.quadraticCurveTo(-l * 0.4, y + 5, -l * 0.28, y + w * 0.4 / tips * 2); }
    c.quadraticCurveTo(30 * k, w, 46 * k, 0); c.fill();
  }
});

// Follows where the shot has been, so bounces and curves leave a bent trail
let heap = null;       // when the stage is crowded, trails of one colour are gathered and painted together
export const startTrails = many => { heap = many > 28 ? new Map() : null; };
export function endTrails(c) { if (!heap) return; for (const { p, col, a } of heap.values()) { c.fillStyle = col; c.globalAlpha = a; c.fill(p); } c.globalAlpha = 1; heap = null; }
function ribbon(c, h, w, col, a, side = 0, step = 2) {
  const n = h.length; if (n < 6) return; let to = c; const back = [];
  if (heap) { const key = col + a; let q = heap.get(key); if (!q) heap.set(key, q = { p: new Path2D(), col, a }); to = q.p; to.moveTo(h[0], h[1]); } else { c.fillStyle = col; c.globalAlpha = a; c.beginPath(); }
  for (let i = 0; i < n; i += step) { const j = Math.min(n - 2, i + 2), p = Math.max(0, i - 2), dx = h[p] - h[j], dy = h[p + 1] - h[j + 1], d = Math.hypot(dx, dy) || 1, k = w * (1 - i / n), nx = -dy / d * k, ny = dx / d * k; const ox = -dy / d * side * (1 - i / n * 0.4), oy = dx / d * side * (1 - i / n * 0.4); to.lineTo(h[i] + nx + ox, h[i + 1] + ny + oy); back.push(h[i] - nx + ox, h[i + 1] - ny + oy); }
  for (let i = back.length - 2; i >= 0; i -= 2) to.lineTo(back[i], back[i + 1]); if (heap) to.closePath(); else c.fill();
}
// First pass (light): halo, trail and flames, under the bodies
export function drawTrail(c, s, t, col, own, many) {
  const v = s.dart || s.bag ? PLAIN : traitsOf(s.S), R = s.r, sp = Math.hypot(s.vx, s.vy) || 1, a = Math.atan2(s.vy, s.vx), h = s.h ||= [];
  if (s.stuck || s.bag) { h.length = 0; return; }
  const long = Math.min(24, 7 + (v.level ? 6 : 0) + (v.homing ? 6 : 0) + (v.far ? 3 + s.far / 90 : 0) + (v.good ? 4 : 0) + (v.weave ? 5 : 0) - (v.near ? s.far / 60 : 0) - (many > 40 ? 4 : 0));
  h.unshift(s.x, s.y); if (h.length > long * 2) h.length = Math.max(4, long * 2) & ~1;
  const dim = s.echo ? 0.5 : 1, hot = s.mul >= 1.9;
  (R < 16 ? glint : glow)(c, s.parried ? '#fff0a0' : hot ? GOLD : v.chill ? ICE : v.explode && !v.burn ? '#ff9a4a' : col, s.x, s.y, R * (hot ? 4 : 2.7) + 5, 0.6 * dim);
  const full = many > 28, st = full ? 6 : 2;   // a crowded stage gets one strand per shot, in turn, instead of all of them
  if (!full || !v.tints.length) ribbon(c, h, R * (v.near ? 1.5 - Math.min(0.9, s.far / 420) : v.level ? 0.5 : v.tints.length > 1 ? 1.25 : 0.95), col, 0.55 * dim, 0, st);
  const T = v.tints; if (!T.length) { if (!v.grow && !full) ribbon(c, h, R * 0.42, '#ffe9c8', 0.7 * dim); } else if (full) { ribbon(c, h, R * 0.95, s.id % 3 ? col : T[s.id % T.length], 0.6 * dim, 0, st); } else { c.globalCompositeOperation = 'source-over'; for (let i = 0; i < T.length; i++) ribbon(c, h, R * (T.length > 1 ? 0.36 : 0.55), T[i], 0.9 * dim, (i - (T.length - 1) / 2) * R * 0.85); c.globalCompositeOperation = 'lighter'; }
  if (v.copy && !s.echo && h.length > 12) { const k = R / R0, im = bodyOf(v, col, true); c.globalAlpha = 0.7; for (const q of [6, 12]) if (h.length > q + 1) c.drawImage(im, h[q] - MID * k, h[q + 1] - MID * k, BOX * k, BOX * k); }
  if (v.weave && h.length > 8) { c.lineWidth = Math.max(1.4, R * 0.24); c.strokeStyle = '#ffcf6a'; for (const q of [0, Math.PI]) { c.globalAlpha = 0.8; c.beginPath(); for (let i = 0; i < h.length - 2; i += 2) { const dx = h[i] - h[i + 2], dy = h[i + 1] - h[i + 3], d = Math.hypot(dx, dy) || 1, k = Math.sin(t * 40 - i * 0.55 + q) * R * 1.25; c.lineTo(h[i] - dy / d * k, h[i + 1] + dx / d * k); } c.stroke(); } }
  if (v.level) { c.globalAlpha = 0.4 * dim; c.strokeStyle = '#fff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx / sp * Math.min(s.far, 190), s.y - s.vy / sp * Math.min(s.far, 190)); c.stroke(); }
  if (v.burn) { const n = Math.min(3, Math.round(v.burn / 0.55)), im = flameOf(n, ((t * 18 + s.id) | 0) % 4), k = R / 46 * (1.4 + n * 0.22); c.globalAlpha = 0.9; c.save(); c.translate(s.x, s.y); c.rotate(a); c.drawImage(im, -190 * k, -80 * k, 260 * k, 160 * k); c.restore(); }
  if (hot) { c.save(); c.translate(s.x, s.y); c.rotate(t * 6); c.globalAlpha = 0.9; c.fillStyle = GOLD; c.beginPath(); for (let i = 0; i < 16; i++) { const r = R * (i % 2 ? 1.05 : i % 4 ? 2.1 : 3.3); c.lineTo(Math.cos(i * TAU / 16) * r, Math.sin(i * TAU / 16) * r); } c.fill(); c.restore(); }
  c.globalAlpha = 1;
  // loose bits, fewer when the stage is full of shots
  const p = Math.min(1, 26 / Math.max(1, many)) * (1 - busy()), odds = k => Math.random() < k * p, bx = s.x - s.vx / sp * R, by = s.y - s.vy / sp * R;
  if (v.burn && odds(0.5)) add({ k: 'ember', x: bx + rand(-R, R) * 0.6, y: by + rand(-R, R) * 0.6, vx: s.vx * 0.12, vy: s.vy * 0.12 - 50, t: 0.4, r: rand(1.5, 3.4), c: Math.random() < 0.5 ? FIRE : '#ffd98a', g: -120 });
  if (v.chill && odds(0.3)) add({ k: 'flake', x: bx, y: by, vx: rand(-30, 30), vy: rand(-10, 40), t: 0.55, r: rand(2.5, 5), c: ICE, s: 4 });
  if (v.grow && odds(0.45)) add({ k: 'dust', x: bx + rand(-R, R) * 0.5, y: by + rand(-R, R) * 0.5, vx: s.vx * 0.08, vy: rand(-10, 40), t: 0.45, r: rand(1.5, 2 + R * 0.24), c: '#eaf6ff', g: 120 });
  if (v.explode && odds(0.55)) { add({ k: 'line', x: bx, y: by, vx: -s.vx * 0.12 + rand(-90, 90), vy: -s.vy * 0.12 + rand(-90, 90), t: 0.2, r: 2.4, c: '#ffe08a', g: 300 }); if (odds(0.5)) add({ k: 'smoke', x: bx, y: by, vy: -14, t: 0.5, r: R * 0.9, c: v.keg ? '#51383c' : '#6b4b4b', o: 0.5 }); }
  if (v.leech && odds(0.28)) add({ k: 'drop', x: bx, y: by, vx: s.vx * 0.1, vy: 20, t: 0.5, r: rand(1.6, 3), c: BLOOD, g: 700 });
  if (v.phase && odds(0.25)) add({ k: 'ring', x: s.x, y: s.y, r: R * 1.9, c: VIOLET, t: 0.28, w: 2.4, from: 0.5 });
  if (v.knock && odds(0.3)) add({ k: 'ring', x: s.x, y: s.y, vx: s.vx * 0.1, vy: s.vy * 0.1, r: R * 2.6, c: '#ffe7c9', t: 0.24, w: 3, from: 0.3, flat: 0.34, a: a + Math.PI / 2 });
  if (v.homing && odds(0.2)) add({ k: 'ember', x: bx, y: by, vx: 0, vy: 0, t: 0.45, r: R * 0.32, c: '#ff7aa8' });
  if (v.opener && odds(0.18)) add({ k: 'star', x: bx + rand(-R, R), y: by + rand(-R, R), t: 0.3, r: rand(3, 6), c: '#fff', n: 4 });
  if (v.bank && s.bounced && odds(0.4)) add({ k: 'star', x: bx, y: by, vy: 30, t: 0.35, r: rand(3, 5) + s.bounced, c: GOLD, n: 4 });
  if (v.run && s.mul > 1.2 && odds(0.3)) add({ k: 'line', x: bx + rand(-R, R), y: by + rand(-R, R), vx: s.vx * 0.9, vy: s.vy * 0.9, t: 0.12, r: 2, c: '#d8ffcf' });
  if (v.hair && odds(0.35)) add({ k: 'line', x: bx + rand(-R, R), y: by + rand(-R, R), vx: s.vx * 0.5, vy: s.vy * 0.5, t: 0.14, r: 2.2, c: '#ffe14a' });
  if (v.props && odds(0.4)) add({ k: 'dust', x: bx, y: by, vx: rand(-15, 15), vy: 20, t: 0.5, r: rand(1.5, 3), c: '#e0c08e', g: 500 });
  if (v.finish && odds(0.2)) add({ k: 'line', x: bx, y: by + rand(-R, R), vx: s.vx * 0.35, vy: s.vy * 0.35, t: 0.2, r: 3, c: '#ff3048' });
  if (v.hook && own && many < 14 && !s.gen && !s.parried) { const mx = (own.x + s.x) / 2, my = (own.y + s.y) / 2 + 26 - Math.min(22, s.far * 0.03); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#d9cbb8'; c.globalAlpha = 0.75; c.lineWidth = 1.8; c.beginPath(); c.moveTo(own.x, own.y - 4); c.quadraticCurveTo(mx, my, s.x, s.y); c.stroke(); c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; }
}
// Second pass: the solid body
export function drawShot(c, s, t, col, crowd) {
  const R = s.r;
  if (s.bag) { bag(c, s.x, s.y, 15); return; }
  const v = s.dart ? PLAIN : traitsOf(s.S);
  if (s.stuck) { stuck(c, s, t, col, v); return; }
  const im = bodyOf(v, col, s.echo || s.inside), spin = SPIN[v.form], k = R / R0, q = s.squash ? clamp(1 - (t - s.squash) / 0.14, 0, 1) : 0;
  c.save(); c.translate(s.x, s.y); if (q) c.scale(s.sa ? 1 + q * 0.45 : 1 - q * 0.4, s.sa ? 1 - q * 0.4 : 1 + q * 0.45);
  c.rotate(spin && !v.hook && !v.homing ? t * spin * (s.vx < 0 ? -1 : 1) + s.id : Math.atan2(s.vy, s.vx)); c.drawImage(im, -MID * k, -MID * k, BOX * k, BOX * k); c.restore();
  if (v.explode && !v.burn && !crowd) { const f = 0.6 + 0.4 * Math.sin(t * 60 + s.id); c.globalCompositeOperation = 'lighter'; glow(c, '#ffd070', s.x - s.vx * 0.0009 * R, s.y - s.vy * 0.0009 * R, R * 1.5 * f, 0.9); c.globalCompositeOperation = 'source-over'; }
  if (s.shard) { c.strokeStyle = '#d9ffff'; c.lineWidth = 1.5; const a = Math.atan2(s.vy, s.vx); c.beginPath(); c.moveTo(s.x + Math.cos(a) * R * 1.7, s.y + Math.sin(a) * R * 1.7); c.lineTo(s.x - Math.cos(a) * R * 2, s.y - Math.sin(a) * R * 2); c.stroke(); }
  if (s.parried) { c.strokeStyle = '#fff2a8'; c.lineWidth = 2.2; c.globalAlpha = 0.9; disc(c, s.x, s.y, R + 4 + Math.sin(t * 30) * 1.5); c.stroke(); c.globalAlpha = 1; }
}
export function bag(c, x, y, r) { c.fillStyle = ball(c, x, y, r * 1.2, '#e0bd8c', '#b08a5e', '#5e3f28'); c.strokeStyle = '#3a2018'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + 2, r, r * 1.05, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#6d4a33'; c.beginPath(); c.roundRect(x - 6, y - r - 7, 12, 8, 3); c.fill(); c.strokeStyle = '#8f6a45'; c.beginPath(); c.moveTo(x - 6, y - 5); c.lineTo(x + 6, y + 7); c.moveTo(x + 6, y - 5); c.lineTo(x - 6, y + 7); c.stroke(); }
function stuck(c, s, t, col, v) {
  const R = Math.max(8, s.r), soon = s.life < 1, on = Math.sin(t * (soon ? 40 : 12) + s.id) > 0, armed = s.age > 0.35;
  c.globalCompositeOperation = 'lighter'; glow(c, armed && on ? '#ff5040' : col, s.x, s.y, R * 3.2, on ? 0.85 : 0.35); if (armed) { c.strokeStyle = col; c.globalAlpha = 0.16 + (on ? 0.1 : 0); c.lineWidth = 1.5; c.setLineDash([5, 7]); disc(c, s.x, s.y, 66); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; } c.globalCompositeOperation = 'source-over';
  const im = bodyOf(v, col), k = R / R0; c.save(); c.translate(s.x, s.y); c.rotate(Math.atan2(s.ny || 0, s.nx || 0) + 1.57); c.drawImage(im, -MID * k, -MID * k, BOX * k, BOX * k); c.restore();
  c.fillStyle = on ? '#fff0e0' : '#ff4d4d'; disc(c, s.x, s.y, R * 0.3); c.fill();
}

// ---------------------------------------------------------------- moments
export function muzzle(e, col, p) {
  const v = traitsOf(e.S), a = e.a, x = e.x, y = e.y, big = clamp((e.S.dmg * (e.mul || 1)) / 60, 0.25, 1.6), hot = (e.mul || 1) >= 1.9, dx = Math.cos(a), dy = Math.sin(a);
  add({ k: 'star', x: x + dx * 6, y: y + dy * 6, t: 0.09, r: 17 + 20 * big, c: hot ? GOLD : v.chill ? '#dff6ff' : '#ffe6ba', a, n: v.level ? 4 : 6 }); add({ k: 'glow', x, y, t: 0.13, r: 42 + 46 * big, c: v.chill ? ICE : col });
  if (v.level) add({ k: 'line', x: x + dx * 40, y: y + dy * 40, vx: dx * 1700, vy: dy * 1700, t: 0.09, r: 5, c: '#fff' });
  if (v.grape || v.near) spray(v.grape ? 14 : 8, x, y, 620, { k: 'line', t: 0.18, r: 3.6, c: '#ffcf86' }, a, v.grape ? 1.1 : 0.8);
  if (v.heavy || v.iron || v.good || v.grav) { ring(x, y, 24 + 22 * big, '#ffe2bd', 0.2, 5); for (let i = 0; i < 4; i++) add({ k: 'smoke', x, y, vx: dx * rand(40, 170) + rand(-30, 30), vy: dy * rand(40, 170) - 20, t: 0.55, r: 9 + 9 * big, c: '#7d6660', o: 0.55 }); }
  if (v.burn) spray(9, x, y, 330, { k: 'ember', t: 0.35, r: 5, c: FIRE, g: -200 }, a, 0.7);
  if (v.chill || v.grow) spray(6, x, y, 210, { k: v.chill ? 'flake' : 'dust', t: 0.4, r: 4.5, c: ICE, s: 5 }, a, 0.9);
  if (v.phase) add({ k: 'ring', x, y, r: 24, c: VIOLET, t: 0.25, w: 4, from: 0.2, flat: 0.4, a: a + 1.57 });
  if (v.explode) spray(6, x, y, 260, { k: 'line', t: 0.25, r: 2.6, c: '#ffd070', g: 400 }, a, 1.4);
  if (v.leech) spray(4, x, y, 220, { k: 'drop', t: 0.35, r: 2.6, c: BLOOD, g: 700 }, a, 0.7);
  if (v.homing) add({ k: 'ring', x, y, r: 26, c: '#ff7aa8', t: 0.25, w: 3, from: 0.9 });
  if (p) add({ k: 'shell', x: p.x + dx * 6, y: p.y - 10, vx: -p.face * rand(70, 170), vy: rand(-260, -170), t: 0.7, r: 2.5 + 2 * Math.min(1, big), c: v.good ? GOLD : '#d79a4a', g: 1100, s: rand(-22, 22), a: a });
}
export function impact(e, col, st) {      // on a fighter
  const v = e.S ? traitsOf(e.S) : PLAIN, big = clamp(e.n / 60, 0.1, 1.4), a = e.a, x = e.x, y = e.y, own = st && st.players[e.by];
  add({ k: 'star', x, y, t: 0.17, r: 24 + 36 * big, c: '#fff', a }); add({ k: 'glow', x, y, t: 0.22, r: 60 + 70 * big, c: col }); ring(x, y, 34 + 50 * big, '#fff', 0.24, 5 + 4 * big);
  spray(9 + big * 13, x, y, 520 + 260 * big, { k: 'line', t: 0.36, r: 4.6, c: col, g: 500 }, a, 1.25); spray(4 + big * 5, x, y, 420, { k: 'line', t: 0.25, r: 3.4, c: '#fff' }, a + Math.PI, 1.9);
  if (v.burn) { spray(13, x, y, 230, { k: 'ember', t: 0.6, r: 6, c: FIRE, g: -260 }); spray(6, x, y, 150, { k: 'ember', t: 0.5, r: 4, c: '#ffe08a', g: -300 }); }
  if (v.chill) { spray(10, x, y, 330, { k: 'tri', t: 0.6, r: 6, c: '#d6f3ff', g: 700, s: 14 }); spray(6, x, y, 160, { k: 'flake', t: 0.7, r: 7, c: ICE, s: 4, g: 60 }); ring(x, y, 60, ICE, 0.35, 5); }
  if (v.grow) spray(14, x, y, 300, { k: 'dust', t: 0.55, r: 8, c: '#f2faff', g: 420 });
  if (v.leech && own) for (let i = 0; i < 5 + big * 5; i++) add({ k: 'home', x, y, vx: rand(-260, 260), vy: rand(-300, 100), t: 0.9, r: rand(2.4, 4), c: BLOOD, to: own });
  if (v.hook && own) add({ k: 'line', x: (x + own.x) / 2, y: (y + own.y) / 2, vx: (own.x - x) * 14, vy: (own.y - y) * 14, t: 0.12, r: 4, c: '#fff0d8' });
  if (v.knock) add({ k: 'ring', x, y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, r: 84, c: '#ffe7c9', t: 0.32, w: 12, from: 0.2, flat: 0.4, a: a + 1.57 });
  if (v.iron) { ring(x, y, 78, '#d8d0ea', 0.3, 10); spray(5, x, y, 260, { k: 'chip', t: 0.6, r: 7, c: '#6b647d', g: 900, s: 12 }); }
  if (v.opener && e.n > e.S.dmg * 1.3) spray(7, x, y, 300, { k: 'star', t: 0.4, r: 9, c: '#fff', n: 4 });
  if (v.finish && e.n > e.S.dmg * 1.6) for (const q of [0.785, -0.785]) add({ k: 'line', x: x + Math.cos(q) * 50, y: y + Math.sin(q) * 50, vx: Math.cos(q) * 2900, vy: Math.sin(q) * 2900, t: 0.24, r: 11, c: '#ff3048', drag: 0.001 });
  if (v.swap) spray(8, x, y, 240, { k: 'star', t: 0.4, r: 7, c: '#e8c8ff', n: 4 });
}
export function wallHit(e, col, wood) {   // the end of a shot on scenery, or fading out in the air
  const v = traitsOf(e.S), a = Math.atan2(e.ny, e.nx), k = clamp(e.r / 10, 0.6, 2.4);
  if (e.tired) { spray(4, e.x, e.y, 70, { k: 'ember', t: 0.25, r: 3, c: col }); return; }
  add({ k: 'glow', x: e.x, y: e.y, t: 0.15, r: 26 * k, c: col }); add({ k: 'star', x: e.x, y: e.y, t: 0.1, r: 13 * k, c: '#fff1d4', a });
  spray(5 + 4 * k, e.x, e.y, 300 * Math.sqrt(k), { k: 'line', t: 0.26, r: 3, c: '#ffe3b4', g: 700 }, a, 2.3); spray(3 + 3 * k, e.x, e.y, 210, { k: 'chip', t: 0.6, r: 3 + 3 * k, c: wood, g: 1000, s: 14 }, a, 1.8);
  add({ k: 'smoke', x: e.x, y: e.y, vx: e.nx * 40, vy: e.ny * 40, t: 0.5, r: 11 * k, c: '#8f7770', o: 0.5 });
  if (v.burn) spray(6, e.x, e.y, 120, { k: 'ember', t: 0.7, r: 4, c: FIRE, g: -160 }, a, 2); if (v.chill) spray(7, e.x, e.y, 220, { k: 'tri', t: 0.5, r: 5, c: '#d6f3ff', g: 700, s: 12 }, a, 2.4); if (v.grow) spray(9, e.x, e.y, 190, { k: 'dust', t: 0.5, r: 4 + 3 * k, c: '#f2faff', g: 350 }, a, 2.6); if (v.leech) spray(4, e.x, e.y, 170, { k: 'drop', t: 0.5, r: 3, c: BLOOD, g: 700 }, a, 2);
}
export function bounceFx(e, col) {
  const v = traitsOf(e.S), a = Math.atan2(e.ny, e.nx), flat = e.nx ? 1.57 : 0, k = clamp(e.r / 9, 0.7, 2.4);
  for (let i = 0; i < 2; i++) add({ k: 'ring', x: e.x + e.nx * i * 5, y: e.y + e.ny * i * 5, vx: e.nx * 50 * i, vy: e.ny * 50 * i, r: (22 + i * 12) * k, c: i ? MINT : '#fff', t: 0.26 + i * 0.08, w: 4.5, from: 0.25, flat: 0.32, a: flat });
  spray(6, e.x, e.y, 260, { k: 'line', t: 0.22, r: 3, c: MINT, g: 300 }, a, 2.4);
  if (v.bank) { add({ k: 'star', x: e.x, y: e.y, t: 0.22, r: 15 + 7 * e.n, c: GOLD, n: 4 }); spray(2 + 2 * Math.min(4, e.n), e.x, e.y, 200, { k: 'star', t: 0.4, r: 5, c: GOLD, n: 4 }, a, 2.4); }
  if (v.burn) spray(4, e.x, e.y, 110, { k: 'ember', t: 0.45, r: 4, c: FIRE, g: -200 }, a, 2);
}
export function passFx(e, out) {          // through a wall: a doorway of light where it enters and where it leaves
  const flat = Math.abs(Math.cos(e.a)) > 0.5 ? 1.57 : 0, k = clamp(e.r / 8, 0.8, 2.2);
  for (let i = 0; i < 3; i++) add({ k: 'ring', x: e.x, y: e.y, r: (18 + i * 11) * k, c: i === 1 ? '#e9dcff' : VIOLET, t: 0.32 + i * 0.09, w: 5 - i, from: out ? 0.15 : 0.95 - i * 0.2, flat: 0.36, a: flat });
  add({ k: 'glow', x: e.x, y: e.y, t: 0.3, r: 40 * k, c: VIOLET }); spray(8, e.x, e.y, out ? 260 : 120, { k: 'ember', t: 0.35, r: 3.2, c: '#dac8ff' }, e.a + (out ? 0 : Math.PI), 1.3);
}
export function splitFx(e) { const a = Math.atan2(e.ny, e.nx); add({ k: 'star', x: e.x, y: e.y, t: 0.16, r: 30, c: '#dcffff', n: 8 }); ring(e.x, e.y, 36, '#9ff0ee', 0.25, 5); spray(12, e.x, e.y, 340, { k: 'tri', t: 0.55, r: 7, c: '#a8f2f4', g: 800, s: 16 }, a, 2.8); }
export function burst(e, col) {
  const v = e.S ? traitsOf(e.S) : PLAIN, R = e.r, k = R / 80, ice = v.chill && !v.burn, core = ice ? '#e8faff' : '#fff0bd', mid = ice ? ICE : v.keg ? '#ff6a20' : '#ff9a3c';
  add({ k: 'glow', x: e.x, y: e.y, t: 0.28, r: R * 1.6, c: mid }); add({ k: 'glow', x: e.x, y: e.y, t: 0.16, r: R * 1.1, c: core }); add({ k: 'star', x: e.x, y: e.y, t: 0.15, r: R * 0.75, c: core, n: 9, a: rand(0, 1) });
  add({ k: 'ring', x: e.x, y: e.y, r: R, c: '#fff', t: 0.3, w: 7 + 5 * k, from: 0.35 }); add({ k: 'ring', x: e.x, y: e.y, r: R, c: col, t: 0.42, w: 5, from: 0.6 });
  spray(8 + 9 * k, e.x, e.y, R * 6.5, { k: 'line', t: 0.34, r: 5, c: ice ? '#e0f6ff' : '#ffc46a', g: 500 }); spray(5 + 5 * k, e.x, e.y, R * 2.4, { k: ice ? 'tri' : 'ember', t: 0.8, r: ice ? 7 : 5.5, c: ice ? '#cfeeff' : FIRE, g: ice ? 800 : 160, s: 12 });
  for (let i = 0; i < 6 + 4 * k; i++) { const a = rand(0, TAU), d = rand(R * 0.1, R * 0.6); add({ k: 'fire', x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, vx: Math.cos(a) * R, vy: Math.sin(a) * R - 30, t: rand(0.25, 0.5), r: R * rand(0.3, 0.5), c: i % 3 ? mid : core, o: 1, drag: 0.05 }); }
  for (let i = 0; i < 5 + 4 * k; i++) { const a = rand(0, TAU), d = rand(0, R * 0.55); add({ k: 'smoke', x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60 - 40, t: rand(0.6, 1.1), r: R * rand(0.2, 0.36), c: i % 3 ? '#4a3034' : ice ? '#9fc6da' : '#a6482a', o: 0.75, drag: 0.2 }); }
}
