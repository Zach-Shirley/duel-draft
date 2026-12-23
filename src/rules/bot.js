// Computer opponents. They only see the duel as it was a moment ago (their reaction time),
// and only things a person can see: positions, shots in flight, health, cooldown lights and both builds.
// They never read the other side's inputs. They use the same input object a person does.
import { W, H } from './arenas.js';
import { DT, SHOT_G, moveBody, shotRadius } from './engine.js';
import { CARD } from './cards.js';
import { RATING } from './ratings.js';

export const LEVELS = [
  { name: 'Beginner', delay: 0.6, sigma: 0.36, think: 0.5, dodge: 0.04, parry: 0, parryErr: 0.1, lead: 0, pace: 1.9, tricks: 0, noise: 11, turn: 3, draft: 0, wait: 2.5 },
  { name: 'Rookie', delay: 0.46, sigma: 0.24, think: 0.36, dodge: 0.1, parry: 0.05, parryErr: 0.1, lead: 0.1, pace: 0.9, tricks: 0, noise: 8, turn: 4, draft: 0.2, wait: 1 },
  { name: 'Regular', delay: 0.36, sigma: 0.135, think: 0.24, dodge: 0.4, parry: 0.2, parryErr: 0.07, lead: 0.45, pace: 0.42, tricks: 0, noise: 4, turn: 7, draft: 0.45 },
  { name: 'Veteran', delay: 0.28, sigma: 0.08, think: 0.16, dodge: 0.7, parry: 0.38, parryErr: 0.05, lead: 0.75, pace: 0.18, tricks: 4, noise: 2.2, turn: 10, draft: 0.65 },
  { name: 'Expert', delay: 0.225, sigma: 0.045, think: 0.12, dodge: 0.9, parry: 0.56, parryErr: 0.032, lead: 0.9, pace: 0.07, tricks: 8, noise: 1.2, turn: 13, draft: 0.85 },
  { name: 'Master', delay: 0.18, sigma: 0.02, think: 0.08, dodge: 1, parry: 0.8, parryErr: 0.016, lead: 1, pace: 0, tricks: 14, noise: 0.5, turn: 18, draft: 1 },
];

const OPTIONS = [];
for (const mx of [0, -1, 1]) { for (const j of [0, 1, 2]) OPTIONS.push({ mx, j, down: false }); OPTIONS.push({ mx, j: 0, down: true }); }
const DTG = 1 / 24, STEPS = 17;

export function makeBot(level, rng) {
  return { L: LEVELS[level], level, rng, eyes: [], tick: 0, nextThink: 0, plan: OPTIONS[0], planT: 0, aim: null, want: 0, fireOk: false, hold: 0, err: 0, errT: 0, seen: new Map(), parryAt: -1, lostT: 0, roam: null, roamT: 0, out: { mx: 0, jump: false, down: false, aim: 0, fire: false, parry: false } };
}
export function resetBot(b) { b.eyes = []; b.tick = 0; b.nextThink = 0; b.aim = null; b.seen.clear(); b.parryAt = -1; b.lostT = 0; b.roam = null; b.hold = (b.L.wait || 0.15) + b.rng() * 0.5; b.memory = null; }

export function preferredRange(S, F) {
  let r = 400;
  if (S.near) r -= 130 * Math.min(1.5, S.near / 0.5);
  if (S.range < 1) r = Math.min(r, 120 + 420 * S.range);
  if (S.far) r += 160;
  if (S.homing || S.mine) r += 70;
  if (S.explode > 60) r = Math.max(r, S.explode + 170);
  if (S.slam || S.shove) r -= 60;
  if (F.near || F.range < 0.6 || F.slam) r += 130;
  if (F.far) r -= 110;
  return Math.max(130, Math.min(640, r));
}

function look(st, me) {
  const f = st.players[1 - me], shots = [];
  for (const s of st.shots) if (s.owner !== me) shots.push({ id: s.id, x: s.x, y: s.y, vx: s.vx, vy: s.vy, r: s.r, stuck: s.stuck, back: s.back, dmg: s.dmg, g: s.bag ? 2.4 : s.S.shotGrav, homing: s.bag ? 0 : s.S.homing });
  return { t: st.t, x: f.x, y: f.y, vx: f.vx, vy: f.vy, on: !!f.on, hidden: f.hidden > 0, parrying: f.parryT > 0, ready: f.parryCd <= 0, hp: f.hp, shots };
}

export function botThink(b, st, me) {
  const L = b.L, p = st.players[me], S = p.S, foeS = st.players[1 - me].S, out = b.out, rng = b.rng;
  if (b.tick++ % 3 === 0) b.eyes.push(look(st, me));
  while (b.eyes.length > 1 && b.eyes[1].t <= st.t - L.delay) b.eyes.shift();
  const v = b.eyes[0];
  if (st.t - v.t < L.delay - 0.05 && st.t > L.delay) return out;
  if (b.aim === null) b.aim = p.aim;
  b.planT += DT; b.hold -= DT; b.errT -= DT; b.roamT -= DT;
  if (!v.hidden || !b.memory) b.memory = v;
  const see = b.memory, lag = Math.min(0.5, st.t - see.t);
  // Where the opponent probably is now
  const ex = Math.max(20, Math.min(W - 20, see.x + see.vx * lag * L.lead));
  const ey = see.y + (see.on ? 0 : (see.vy * lag + 700 * lag * lag) * L.lead);

  if (st.t >= b.nextThink) {
    b.nextThink = st.t + L.think * (0.8 + rng() * 0.4);
    // incoming shots, carried forward from what was seen
    const inc = [];
    for (const s of v.shots) {
      const dx = p.x - s.x, dy = p.y - s.y;
      if (!s.stuck && Math.abs(dx) + Math.abs(dy) > 900) continue;
      let known = b.seen.get(s.id);
      if (!known) b.seen.set(s.id, known = { dodge: rng() < L.dodge, parry: rng() < L.parry, err: rng.gauss() * L.parryErr });
      inc.push({ s, known });
      if (inc.length > 14) break;
    }
    if (b.seen.size > 300) b.seen.clear();
    const age = st.t - v.t, g = SHOT_G * st.moon;
    const paths = inc.map(({ s, known }) => {
      const arr = new Float32Array(STEPS * 2);
      for (let k = 0; k < STEPS; k++) {
        const t = age + k * DTG;
        arr[k * 2] = s.stuck ? s.x : s.x + s.vx * t + 130 * st.wind * t * t;
        arr[k * 2 + 1] = s.stuck ? s.y : s.y + s.vy * t + 0.5 * g * s.g * t * t;
      }
      // a curving shot is expected to keep curving
      if (s.homing) { const v0 = Math.hypot(s.vx, s.vy); let a = Math.atan2(s.vy, s.vx), x = arr[0], y = arr[1]; for (let k = 1; k < STEPS; k++) { let d = Math.atan2(p.y - y, p.x - x) - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; a += Math.max(-1.3 * DTG, Math.min(1.3 * DTG, d)); x += Math.cos(a) * v0 * DTG; y += Math.sin(a) * v0 * DTG; arr[k * 2] = x; arr[k * 2 + 1] = y; } }
      let end = STEPS;
      if (!s.stuck) for (let k = 0; k < STEPS; k++) if (solidAt(st, arr[k * 2], arr[k * 2 + 1])) { end = k; break; }
      return { arr, end, s, known };
    });
    // movement: imagine each option for 0.7 s and keep the best one
    const pref = preferredRange(S, foeS);
    if (b.lostT > 1.6 && b.roamT <= 0) { const r = rng.pick(st.solids.filter(q => !q.dead && !q.hot && q.w > 80)); if (r) { b.roam = r; b.roamT = 1.3 + rng(); } b.lostT = 0.6; }
    let best = null, bs = -1e9;
    const threats = paths.filter(q => q.known.dodge && q.end > 0);
    // only scenery within reach of the next 0.7 s matters to an imagined move
    near.moon = st.moon; near.wind = st.wind; near.solids.length = 0;
    const rx = 60 + Math.max(S.speed, Math.abs(p.vx)) * 0.75, ry = 330;
    for (const r of st.solids) if (!r.dead && r.x < p.x + rx && r.x + r.w > p.x - rx && r.y < p.y + ry * 2 && r.y + r.h > p.y - ry) near.solids.push(r);
    for (let n = -1; n < OPTIONS.length; n++) {
      const o = n < 0 ? b.plan : OPTIONS[n];       // last plan first, so worse ideas can be dropped early
      if (n >= 0 && o === b.plan) continue;
      if (o.down && (!p.on || !p.on.thin) && (p.on || !S.slam) && !(!p.on && p.vy > -50)) continue;
      if (o.j === 2 && !p.held && (p.on || p.jumps <= 0) && !p.wall) continue;
      const sc = imagine(b, st, p, o, threats, ex, ey, pref, bs - 11 - L.noise) + (rng() - 0.5) * 2 * L.noise + (o === b.plan ? 1.2 : 0);
      if (sc > bs) { bs = sc; best = o; }
    }
    b.plan = best || OPTIONS[0]; b.planT = 0;

    // parry: only for shots expected to connect, timed with human error
    if (p.parryCd <= 0 && b.parryAt < 0) for (const q of paths) {
      if (!q.known.parry || q.s.stuck || q.known.used) continue;
      let px = p.x, py = p.y;
      for (let k = 0; k < Math.min(q.end, 10); k++) {
        if (Math.hypot(q.arr[k * 2] - px, q.arr[k * 2 + 1] - py) < p.hh + 14 + q.s.r) { b.parryAt = Math.max(st.t, st.t + k * DTG - S.parryWin * 0.45 + q.known.err); q.known.used = true; break; }
        px += p.vx * DTG * 0.8; if (!p.on) py += p.vy * DTG * 0.8;
      }
      if (b.parryAt >= 0) break;
    }
    const gap = Math.hypot(ex - p.x, ey - p.y);
    if (b.parryAt < 0 && p.parryCd <= 0 && L.draft > 0.5) {
      if ((S.shove && gap < 105) || (S.sleight && p.ammo === 0 && !inc.length && rng() < 0.3)) b.parryAt = st.t;
    }

    // aim
    if (b.errT <= 0) { b.err = rng.gauss() * L.sigma; b.errT = 0.25 + rng() * 0.35; }
    let sol = solve(st, p, S, ex, ey, see.vx * L.lead, see.on ? 0 : see.vy * 0.5 * L.lead);
    let miss = tryPath(st, p, S, sol, ex, ey, see.vx * L.lead);
    const reach = 24 + shotRadius(S) + (S.homing ? 30 : 0) + (S.count > 1 ? 18 : 0);
    if (miss > reach && L.tricks) for (let k = 0; k < L.tricks; k++) {
      const a = S.bounce || S.shotGrav > 1.4 || S.explode ? rng() * 6.283 : sol + (rng() - 0.5) * 0.9;
      const m = tryPath(st, p, S, a, ex, ey, see.vx * L.lead);
      if (m < miss) { miss = m; sol = a; }
    }
    b.want = sol; b.good = miss <= reach;
    b.lostT = b.good ? 0 : b.lostT + L.think;
    b.fireOk = b.good || (miss > 1e4 && rng() < 0.35) || (L.tricks === 0 && gap < 420 && rng() < 0.25);
    // Opponent's parry light is on: strong bots vary their rhythm instead of feeding it.
    if (b.fireOk && see.ready && L.tricks > 4 && foeS.riposte && rng() < 0.45) b.fireOk = false;
    if (see.parrying && L.tricks) b.fireOk = false;
    if (S.patient && p.sinceShot < 1.02 && gap > 330 && p.ammo > 0 && L.tricks) b.fireOk = false;
    if (v.hidden && rng() < 0.6) b.fireOk = false;
    if (S.explode > 60 && gap < S.explode * 0.7 && L.tricks > 4 && p.hp < 45) b.fireOk = false;
  }

  // hands
  let d = b.want + b.err - b.aim; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  const mt = L.turn * DT; b.aim += Math.abs(d) < mt ? d : Math.sign(d) * mt;
  const o = b.plan;
  out.mx = o.mx; out.down = o.down;
  out.jump = o.j === 1 ? b.planT < 0.4 : o.j === 2 ? b.planT > 0.034 && b.planT < 0.4 : false;
  out.aim = b.aim;
  out.fire = false;
  if (b.fireOk && Math.abs(d) < 0.09 + L.sigma && b.hold <= 0) { out.fire = true; if (p.gapT <= 0 && p.ammo > 0) b.hold = L.pace * (0.3 + rng() * 1.4); }
  out.parry = false;
  if (b.parryAt >= 0 && st.t >= b.parryAt) { out.parry = !p.heldParry; b.parryAt = -1; }
  return out;
}

function solidAt(st, x, y) {
  if (x < 0 || x > W) return true;
  for (const r of st.solids) if (!r.dead && !r.thin && x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return true;
  return false;
}
export function clearLine(st, x1, y1, x2, y2) {
  for (const r of st.solids) {
    if (r.dead || r.thin) continue;
    const dx = x2 - x1 || 1e-6, dy = y2 - y1 || 1e-6;
    const ax = (r.x - x1) / dx, bx = (r.x + r.w - x1) / dx, ay = (r.y - y1) / dy, by = (r.y + r.h - y1) / dy;
    const t0 = Math.max(0, Math.min(ax, bx), Math.min(ay, by)), t1 = Math.min(1, Math.max(ax, bx), Math.max(ay, by));
    if (t0 <= t1) return false;
  }
  return true;
}

const near = { solids: [], moon: 1, wind: 0 };
const ghost = { x: 0, y: 0, vx: 0, vy: 0, hw: 0, hh: 0, S: null, slowT: 0, hp: 0, maxHp: 0, held: false, buffer: 0, coyote: 0, dropT: 0, steerT: 0, dashT: 0, wall: 0, jumps: 0, on: null, slamming: false, gliding: false, jumped: 0, landed: false };
function imagine(b, st, p, o, paths, ex, ey, pref, floor) {
  const g = ghost;
  g.x = p.x; g.y = p.y; g.vx = p.vx; g.vy = p.vy; g.hw = p.hw; g.hh = p.hh; g.S = p.S; g.slowT = p.slowT; g.hp = p.hp; g.maxHp = p.maxHp;
  g.held = p.held; g.buffer = p.buffer; g.coyote = p.coyote; g.dropT = p.dropT; g.steerT = p.steerT; g.dashT = p.dashT; g.wall = p.wall; g.jumps = p.jumps; g.on = p.on; g.slamming = p.slamming;
  let score = 0, fell = false, ground = p.groundT;
  const fear = 1.5 - 0.7 * p.hp / p.maxHp;
  const edge = st.curtain * W / 2, soon = Math.min(1, Math.max(0, (st.t + 1.5 - st.curtainAt) / 14)) * W / 2;
  for (let k = 0; k < STEPS; k++) {
    const t = k * DTG;
    moveBody(near, g, o.mx, o.j === 1 ? t < 0.4 : o.j === 2 ? t > 0.02 && t < 0.4 : false, o.down, DTG);
    if (g.y - g.hh > H) { score -= 26 * (p.S.brittle ? 0.5 : 1); fell = true; break; }
    if (g.on && g.on.hot) { score -= 20; break; }
    ground = g.on ? ground + DTG : 0;
    if (st.hot && ground > 0.9) score -= 0.9 * st.hot;
    if (g.x < edge || g.x > W - edge) score -= 1.6;
    for (const q of paths) {
      if (k >= q.end || q.gone) continue;
      const pad = q.s.stuck ? 72 : q.s.r + 7;
      if (Math.abs(q.arr[k * 2] - g.x) < g.hw + pad && Math.abs(q.arr[k * 2 + 1] - g.y) < g.hh + pad) { score -= Math.min(45, 6 + q.s.dmg) * fear * (1.15 - k / STEPS * 0.5); q.gone = true; }
    }
    if (score < floor) break;
  }
  for (const q of paths) q.gone = false;
  if (fell || score < floor) return score;
  if (!g.on) {
    // still in the air: is there anything to land on?
    let under = 1e9;
    for (const r of st.solids) if (!r.dead && !r.hot && r.y > g.y - 10) under = Math.min(under, Math.max(0, r.x - g.x, g.x - r.x - r.w));
    score -= Math.min(16, Math.max(0, under - 10) * 0.12) * (g.jumps ? 0.6 : 1.3);
  }
  if (g.x < soon + 40 || g.x > W - soon - 40) score -= 12;
  if (b.roamT > 0 && b.roam) {
    score -= Math.hypot(g.x - b.roam.x - b.roam.w / 2, (g.y - b.roam.y + 24) * 1.4) * 0.05;
  } else {
    const d = Math.hypot(ex - g.x, ey - g.y);
    score -= Math.min(16, Math.abs(d - pref) * 0.035);
    if (clearLine(st, g.x, g.y - 4, ex, ey)) score += 7;
    if (g.y < ey - 20) score += 2;
    if (g.x < 60 || g.x > W - 60) score -= 2;
    if (b.lostT > 0.5) score -= Math.abs(g.y - ey) * 0.03;
  }
  if (o.mx === 0 && !p.S.firm) score -= 1.5;
  return score;
}

function solve(st, p, S, ex, ey, evx, evy) {
  const g = SHOT_G * S.shotGrav * st.moon, w = st.wind * 260, y0 = p.y - 4;
  let t = Math.hypot(ex - p.x, ey - y0) / S.shotSpeed, ax = 0, ay = 0;
  for (let k = 0; k < 4; k++) {
    ax = ex + evx * t - 0.5 * w * t * t; ay = ey + evy * t - 0.5 * g * t * t;
    t = Math.min(1.6, Math.hypot(ax - p.x, ay - y0) / S.shotSpeed);
  }
  return Math.atan2(ay - y0, ax - p.x);
}
// Follows an imagined shot and returns how close it gets to the moving target. Over 1e4 means "blocked by something breakable".
function tryPath(st, p, S, a, ex, ey, evx) {
  let x = p.x, y = p.y - 4, vx = Math.cos(a) * S.shotSpeed, vy = Math.sin(a) * S.shotSpeed, best = 1e4 - 1, bounce = S.mine ? 0 : S.bounce, phase = S.phase, inside = null;
  const life = Math.min(1.5, 2.1 * S.range), h = Math.min(1 / 45, 18 / S.shotSpeed), g = SHOT_G * S.shotGrav * st.moon, w = st.wind * 260;
  for (let t = 0; t < life; t += h) {
    vy += g * h; vx += w * h; x += vx * h; y += vy * h;
    const d = Math.hypot(ex + evx * Math.min(t, 0.6) - x, (ey - y) * 0.75);
    if (d < best) best = d;
    if (best < 16 || y > H) return best;
    if (x < 4 || x > W - 4) { if (bounce-- <= 0) return best; vx = -vx; x += 2 * vx * h; continue; }
    let hit = null;
    for (const r of st.solids) if (!r.dead && !r.thin && x > r.x - 5 && x < r.x + r.w + 5 && y > r.y - 5 && y < r.y + r.h + 5) { hit = r; break; }
    if (!hit) { inside = null; continue; }
    if (hit === inside) continue;
    if (phase > 0) { phase--; inside = hit; continue; }
    if (bounce > 0) {
      bounce--; const ox = x - vx * h;
      if (ox > hit.x - 5 && ox < hit.x + hit.w + 5) { vy = -vy; y += 2 * vy * h; } else { vx = -vx; x += 2 * vx * h; }
      continue;
    }
    // a burst only counts where the shot really ends
    if (S.explode) best = Math.min(best, Math.max(0, d - S.explode * 0.6));
    return hit.maxHp && best > 60 ? 1e4 + 1 : best;
  }
  return best;
}

// ---------------------------------------------------------------- drafting
// Cards that lift each other. Used by bots and shown to players as "works with".
export const COMBOS = [
  ['rubber_rounds', 'trick_angle'], ['grapeshot', 'close_quarters'], ['grapeshot', 'deep_pockets'], ['twin_barrel', 'cold_snap'], ['twin_barrel', 'blood_price'],
  ['bloodhound', 'snowball'], ['bloodhound', 'cannonball'], ['bloodhound', 'stage_door'], ['mortar', 'splinter'], ['firecracker', 'rubber_rounds'], ['firecracker', 'splinter'], ['powder_keg', 'twin_barrel'],
  ['one_good_shot', 'last_word'], ['one_good_shot', 'quick_hands'], ['one_good_shot', 'sleight_of_hand'], ['heavy_slug', 'patient_shot'], ['long_view', 'dead_level'], ['patient_shot', 'one_good_shot'],
  ['hair_trigger', 'deep_pockets'], ['hair_trigger', 'falling_props'], ['hair_trigger', 'slow_burn'], ['copycat', 'twin_barrel'], ['copycat', 'heavy_slug'], ['return_ticket', 'one_good_shot'], ['return_ticket', 'snowball'],
  ['sleeper_mines', 'rubber_rounds'], ['fish_hook', 'close_quarters'], ['fish_hook', 'trapdoor_drop'], ['battering_round', 'rear_guard'], ['rear_guard', 'rubber_rounds'],
  ['quick_wrist', 'riposte'], ['long_guard', 'riposte'], ['quick_wrist', 'deep_breath'], ['quick_wrist', 'shove_off'], ['quick_wrist', 'sleight_of_hand'], ['quick_exit', 'close_quarters'],
  ['big_presence', 'blood_price'], ['big_presence', 'barbed_cloak'], ['thick_coat', 'stitches'], ['small_target', 'light_feet'], ['cornered', 'understudy'], ['stand_firm', 'long_view'],
  ['roller_skates', 'running_shot'], ['light_feet', 'running_shot'], ['parasol', 'spring_heels'], ['parasol', 'moon_set'], ['hot_stage', 'parasol'], ['hot_stage', 'moon_set'], ['wall_lizard', 'one_good_shot'],
  ['prop_crates', 'stagehand'], ['prop_crates', 'mortar'], ['cheap_scenery', 'firecracker'], ['early_curtain', 'thick_coat'], ['wind_machine', 'mortar'], ['stitches', 'vanishing_act'],
];
const PAIRS = new Map();
for (const [a, b] of COMBOS) { (PAIRS.get(a) || PAIRS.set(a, new Set()).get(a)).add(b); (PAIRS.get(b) || PAIRS.set(b, new Set()).get(b)).add(a); }
export const worksWith = id => [...(PAIRS.get(id) || [])];

// style: random | strong | combos | shots | defence | movement | arena
export function choose(offer, mine, theirs, rng, skill = 1, style = 'combos') {
  if (style === 'random' || rng() > skill + 0.15) return rng.pick(offer);
  let best = offer[0], bs = -1e9;
  for (const id of offer) {
    const c = CARD[id];
    let s = (RATING[id] || 0) + rng() * 1.5;
    const partners = PAIRS.get(id);
    if (partners && style !== 'strong') for (const m of new Set(mine)) if (partners.has(m)) s += 3;
    if (style === c.kind) s += 7;
    // answers to the other build
    const has = x => theirs.includes(x);
    if (id === 'thick_air' && (has('cannonball') || has('snowball') || has('bloodhound'))) s += 3;
    if (id === 'glass_bell' && (has('one_good_shot') || has('heavy_slug') || has('mortar'))) s += 3;
    if (id === 'barbed_cloak' && (has('hair_trigger') || has('grapeshot'))) s += 2;
    if (id === 'stand_firm' && has('slow_burn')) s += 1;
    if (id === 'stage_door' && has('prop_crates')) s += 2;
    if (id === 'small_target' && !has('bloodhound') && !has('powder_keg')) s += 1;
    if ((id === 'long_guard' || id === 'riposte') && (has('one_good_shot') || has('cannonball'))) s += 2;
    if (id === 'deep_pockets' && mine.includes('one_good_shot')) s -= 2;
    if (id === 'grapeshot' && mine.includes('long_view')) s -= 3;
    if (id === 'long_view' && mine.includes('grapeshot')) s -= 4;
    if (id === 'mortar' && mine.includes('dead_level')) s -= 2;
    if (s > bs) { bs = s; best = id; }
  }
  return best;
}
