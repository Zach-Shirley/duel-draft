// The duel itself. No page code in here: the browser and the simulator run exactly this file.
import { W, H } from './arenas.js';
import { buildStats } from './cards.js';
import { makeRng } from './rng.js';

export const DT = 1 / 60;
export const G = 1900, SHOT_G = 520;
export const HW = 15, HH = 24;                 // half body size before size cards
export const CURTAIN_START = 28, CURTAIN_TIME = 14;
// Fairness rule: within any 0.45 s, one player can lose at most 60% of their maximum health.
export const BURST_WINDOW = 0.45, BURST_CAP = 0.6;
const FALL_DAMAGE = 18, MAX_SHOTS = 70;
// A shot is as big as it hits: size grows with the 0.4th power of damage. The page draws exactly this radius.
export const MAX_R = 30, bulk = k => Math.pow(Math.max(0.1, k), 0.4);
export const shotRadius = (S, dmg = S.dmg, k = 1) => Math.max(3, Math.min(MAX_R, S.shotSize * k * bulk(dmg / 26)));
const heavier = (s, k) => { s.dmg *= k; s.base *= bulk(k); s.r = Math.min(MAX_R, s.r * bulk(k)); };

export function createRound({ arena, builds, seed = 1, swap = false }) {
  const rng = makeRng(seed);
  const st = {
    t: 0, rng, arena, over: false, winner: -1, ev: [], shots: [], blasts: [], queue: [], turrets: [], nextId: 1,
    curtainAt: CURTAIN_START, curtain: 0, moon: 1, wind: 0, hot: 0, solids: [], players: [], boards: [],
  };
  st.solids = arena.solids.map(mk);
  const S = builds.map(buildStats);
  st.moon = Math.pow(0.65, Math.min(2, S[0].moon + S[1].moon));
  st.hot = Math.min(3, S[0].hot + S[1].hot);
  st.curtainAt -= 8 * Math.min(2, S[0].early + S[1].early);
  if (S[0].brittle + S[1].brittle > 0) for (const r of st.solids) if (!r.hp) { r.hp = r.maxHp = Math.max(70, Math.min(150, r.w * 0.35)); r.regrow = 5; }
  for (let i = 0; i < 2; i++) {
    const side = swap ? 1 - i : i, [x, y] = arena.spawns[side], s = S[i];
    const p = {
      i, S: s, side, x, y, vx: 0, vy: 0, hw: HW * s.size, hh: HH * s.size, face: side ? -1 : 1, aim: side ? Math.PI : 0,
      hp: s.hp, maxHp: s.hp, ammo: s.ammo, reloadT: 0, gapT: 0, idleT: 0, sinceShot: 9,
      parryT: 0, parryCd: 0, lockT: 0, caught: false, on: null, wall: 0, jumps: s.airJumps, coyote: 0, buffer: 0, held: false, dropT: 0,
      steerT: 0, dashT: 0, slamming: false, gliding: false, slowT: 0, burnT: 0, burnRate: 0, burnFrom: 0, hurtT: 9, recent: [],
      bell: s.bell, bellT: 0, understudy: s.understudy, safeT: 0, hidden: 0, lanternT: 0, lanternA: 0, swapT: 0, bagT: 0, groundT: 0,
      heldParry: false, dealt: 0, stats: { shots: 0, hits: 0, parries: 0, caught: 0, falls: 0 }, flash: 0,
    };
    p.y += HH - p.hh;
    st.players.push(p);
    if (s.wind) st.wind += (side ? -1 : 1) * s.wind;
    const dir = side ? -1 : 1;
    for (let c = 0; c < s.crates; c++) for (let k = 0; k < 2; k++)
      st.solids.push(mk({ x: x + dir * (70 + c * 52) - 24, y: y + 24 - 48 * (k + 1), w: 48, h: 48, hp: 50, crate: true }));
    for (let c = 0; c < s.turret; c++)
      st.turrets.push({ owner: i, x: x - dir * (34 + c * 34), y: y - 34, hp: 60, maxHp: 60, cd: 1.6 + c * 0.7 });
  }
  st.wind = Math.max(-3, Math.min(3, st.wind));
  return st;
}
// Every solid gets the same fields in the same order, which keeps the inner loops fast.
const GROW_FAR = 820;   // how far a Snowball shot flies before it is full size
const mk = r => ({ x: r.x, y: r.y, w: r.w, h: r.h, dead: 0, thin: !!r.thin, hot: !!r.hot, hp: r.hp || 0, maxHp: r.hp || 0, move: r.move || null, turn: r.turn || null, x0: r.x, y0: r.y, dxs: 0, dys: 0, regrow: 0, crate: !!r.crate });

const NO_INPUT = { mx: 0, jump: false, down: false, aim: 0, fire: false, parry: false };

export function step(st, inputs) {
  if (st.over) return st;
  st.t += DT;
  moveScenery(st);
  if (st.t > st.curtainAt) st.curtain = Math.min(1, (st.t - st.curtainAt) / CURTAIN_TIME);
  for (const p of st.players) act(st, p, inputs[p.i] || NO_INPUT);
  runQueue(st);
  runTurrets(st);
  moveShots(st);
  for (let i = st.blasts.length - 1; i >= 0; i--) if ((st.blasts[i].t -= DT) <= 0) st.blasts.splice(i, 1);
  const [a, b] = st.players;
  if (a.hp <= 0 || b.hp <= 0) {
    st.over = true;
    // Both down on the same tick: whoever dealt more damage takes it, and an exact tie replays the round.
    if (a.hp <= 0 && b.hp <= 0) st.winner = Math.abs(a.dealt - b.dealt) < 0.01 ? -1 : a.dealt > b.dealt ? 0 : 1;
    else st.winner = a.hp > 0 ? 0 : 1;
    st.ev.push({ k: 'down', i: a.hp <= 0 ? 0 : 1, x: (a.hp <= 0 ? a : b).x, y: (a.hp <= 0 ? a : b).y });
  }
  return st;
}

// ---------------------------------------------------------------- scenery
export function sceneryAt(r, t) {
  if (r.move) {
    const k = (1 - Math.cos((t / r.move.period + (r.move.phase || 0)) * Math.PI * 2)) / 2;
    return [r.x0 + (r.move.dx || 0) * k, r.y0 + (r.move.dy || 0) * k];
  }
  const a = (t / r.turn.period + r.turn.phase) * Math.PI * 2;
  return [r.x0 + Math.cos(a) * r.turn.r, r.y0 + Math.sin(a) * r.turn.r * 0.85];
}
function moveScenery(st) {
  for (const r of st.solids) {
    if (r.dead > 0 && r.regrow) {
      r.dead -= DT;
      if (r.dead <= 0) {
        const blocked = st.players.some(p => overlap(p, r));
        if (blocked) r.dead = 0.2; else { r.dead = 0; r.hp = r.maxHp; }
      }
    }
    if (!r.move && !r.turn) continue;
    const [nx, ny] = sceneryAt(r, st.t);
    r.dxs = nx - r.x; r.dys = ny - r.y; r.x = nx; r.y = ny;
    if (r.dead) continue;
    for (const p of st.players) {
      if (p.on === r) { p.x += r.dxs; p.y += r.dys; }
      else if (!r.thin && overlap(p, r)) pushOut(p, r);
    }
  }
}
const overlap = (p, r) => p.x + p.hw > r.x && p.x - p.hw < r.x + r.w && p.y + p.hh > r.y && p.y - p.hh < r.y + r.h;
function pushOut(p, r) {
  const l = p.x + p.hw - r.x, rr = r.x + r.w - p.x + p.hw, u = p.y + p.hh - r.y, d = r.y + r.h - p.y + p.hh;
  const m = Math.min(l, rr, u, d);
  if (m === u) { p.y -= u; if (p.vy > 0) p.vy = 0; } else if (m === l) p.x -= l; else if (m === rr) p.x += rr; else { p.y += d; if (p.vy < 0) p.vy = 0; }
}
function hurtScenery(st, r, dmg, by) {
  if (!r.maxHp || r.dead) return;
  r.hp -= dmg;
  if (r.hp <= 0) {
    r.dead = r.regrow || 1e9;
    st.ev.push({ k: 'break', x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, h: r.h });
  }
}

// ---------------------------------------------------------------- bodies
// Shared by the real players and by the bots when they imagine a move.
export function moveBody(st, p, mx, jump, down, dt) {
  const S = p.S, slow = p.slowT > 0 ? 0.6 : 1;
  const boost = S.cornered && p.hp < p.maxHp * 0.4 ? 1 + 0.18 * S.cornered / 0.5 : 1;
  const top = S.speed * slow * boost;
  const pressed = jump && !p.held;
  p.held = jump;
  p.buffer = pressed ? 0.1 : Math.max(0, p.buffer - dt);
  p.coyote = p.on ? 0.09 : Math.max(0, p.coyote - dt);
  p.dropT = Math.max(0, p.dropT - dt);
  p.steerT = Math.max(0, p.steerT - dt);
  if (p.dashT > 0) p.dashT -= dt;
  else if (p.steerT <= 0) {
    const want = mx * top, rate = (p.on ? 3600 : 2300) * S.accel * dt, d = want - p.vx;
    // Keep knockback in the air: braking is weaker than steering when nothing is pressed.
    const r = !p.on && mx === 0 ? rate * 0.35 : rate;
    p.vx += Math.abs(d) < r ? d : Math.sign(d) * r;
  }
  const wind = st.wind * 38;
  if (p.buffer > 0) {
    if (p.coyote > 0) { p.vy = -S.jump; p.on = null; p.coyote = 0; p.buffer = 0; p.jumped = 1; }
    else if (p.wall) { p.vy = -S.jump * 0.94; p.vx = -p.wall * Math.max(300, S.speed) * 1.05; p.steerT = 0.13; p.wall = 0; p.buffer = 0; p.jumps = Math.max(p.jumps, Math.min(1, S.airJumps)); p.jumped = 1; }
    else if (p.jumps > 0) { p.vy = -S.jump * 0.92; p.jumps--; p.buffer = 0; p.jumped = 2; }
  }
  if (down && p.on && p.on.thin) { p.dropT = 0.2; p.on = null; }
  let g = G * st.moon * S.fall;
  if (!jump && p.vy < 0 && p.dashT <= 0) g *= 2.1;
  if (down && !p.on) { g *= 1.7; if (S.slam && !p.slamming && p.vy > -200) { p.slamming = true; p.vy = Math.max(p.vy, 900); } }
  p.gliding = S.glide > 0 && jump && p.vy > 0 && !down;
  if (p.dashT <= 0) p.vy += g * dt;
  const maxFall = p.gliding ? 165 : p.slamming ? 1500 : 950;
  if (p.vy > maxFall) p.vy = maxFall;
  if (p.wall && p.vy > 0 && mx === p.wall && !down) { const lim = S.cling ? 0 : 130; if (p.vy > lim) p.vy = lim; }

  // sideways
  p.wall = 0;
  let nx = p.x + (p.vx + (p.on ? wind * 0.6 : wind)) * dt;
  for (const r of st.solids) {
    if (r.dead || r.thin) continue;
    if (p.y + p.hh <= r.y + 0.01 || p.y - p.hh >= r.y + r.h - 0.01) continue;
    if (nx + p.hw > r.x && p.x + p.hw <= r.x + 4) { nx = r.x - p.hw; p.wall = 1; if (p.vx > 0) p.vx = 0; }
    else if (nx - p.hw < r.x + r.w && p.x - p.hw >= r.x + r.w - 4) { nx = r.x + r.w + p.hw; p.wall = -1; if (p.vx < 0) p.vx = 0; }
  }
  if (nx < p.hw) { nx = p.hw; p.wall = -1; if (p.vx < 0) p.vx = 0; }
  if (nx > W - p.hw) { nx = W - p.hw; p.wall = 1; if (p.vx > 0) p.vx = 0; }
  p.x = nx;
  // up and down
  const wasOn = p.on;
  let ny = p.y + p.vy * dt, on = null;
  for (const r of st.solids) {
    if (r.dead) continue;
    if (p.x + p.hw <= r.x + 0.01 || p.x - p.hw >= r.x + r.w - 0.01) continue;
    if (p.vy >= 0) {
      if (r.thin && (p.dropT > 0 || p.y + p.hh > r.y + 3)) continue;
      if (p.y + p.hh <= r.y + 6 && ny + p.hh >= r.y) { ny = r.y - p.hh; on = r; }
    } else if (!r.thin && p.y - p.hh >= r.y + r.h - 6 && ny - p.hh < r.y + r.h) { ny = r.y + r.h + p.hh; p.vy = 0; }
  }
  if (ny < -160) { ny = -160; if (p.vy < 0) p.vy = 0; }
  p.y = ny;
  p.landed = on && !wasOn;
  p.on = on;
  if (on) { p.vy = 0; p.jumps = S.airJumps; p.wall = 0; }
}

function act(st, p, inp) {
  const S = p.S, foe = st.players[1 - p.i];
  const mx = inp.mx > 0.3 ? 1 : inp.mx < -0.3 ? -1 : 0;
  p.jumped = 0;
  moveBody(st, p, mx, inp.jump, inp.down, DT);
  if (p.jumped) st.ev.push({ k: 'jump', i: p.i, x: p.x, y: p.y + p.hh, air: p.jumped === 2 });
  if (p.landed) {
    st.ev.push({ k: 'land', i: p.i, x: p.x, y: p.y + p.hh, slam: p.slamming });
    if (p.slamming) {
      const d = Math.hypot(foe.x - p.x, foe.y - p.y);
      if (d < 125 && S.slam) { hurt(st, foe, 30 * S.slam, p, 'slam'); push(foe, p.x, p.y, 420); }
      p.lockT = Math.max(p.lockT, 0.12);
    }
    p.slamming = false;
  }
  if (p.on && p.on.hot) { hurt(st, p, 12, null, 'fire'); p.vy = -780; p.on = null; p.slamming = false; }
  if (p.y - p.hh > H + 20) {
    p.stats.falls++;
    hurt(st, p, FALL_DAMAGE * (S.brittle ? 0.5 : 1), null, 'fall');
    st.ev.push({ k: 'fall', i: p.i, x: p.x });
    // Drop back in over the nearest standing ground, not over the hole you fell into.
    p.x = safeColumn(st, p.x); p.y = -50; p.vy = 160; p.vx = 0; p.slamming = false; p.safeT = Math.max(p.safeT, 0.35);
  }

  // timers
  p.gapT -= DT; p.lockT -= DT; p.sinceShot += DT; p.hurtT += DT; p.safeT -= DT; p.hidden -= DT; p.swapT -= DT; p.bagT -= DT; p.slowT -= DT;
  p.flash = Math.max(0, p.flash - DT);
  p.groundT = p.on ? p.groundT + DT : 0;
  if (p.burnT > 0) { p.burnT -= DT; hurt(st, p, p.burnRate * DT, st.players[p.burnFrom], 'burn'); }
  if (st.hot && p.groundT > 1) hurt(st, p, 7 * st.hot * DT * (S.hot ? 0.33 : 1), null, 'burn');
  if (S.mend && p.hurtT > 2.5) heal(st, p, S.mend * DT);
  if (S.bell && p.bell < S.bell) { p.bellT += DT; if (p.bellT > 7) { p.bell++; p.bellT = 0; st.ev.push({ k: 'bellUp', i: p.i, x: p.x, y: p.y }); } }
  if (S.lantern) { p.lanternA += DT * 2.6; p.lanternT -= DT; }
  if (st.curtain > 0) {
    const edge = st.curtain * W / 2;
    if (p.x < edge || p.x > W - edge) hurt(st, p, p.maxHp * (0.1 + 0.22 * st.curtain) * DT * (S.early ? 0.5 : 1), null, 'curtain');
  }

  // aim
  if (Number.isFinite(inp.aim)) p.aim = inp.aim;
  p.face = Math.cos(p.aim) >= 0 ? 1 : -1;

  // parry
  p.parryCd -= DT;
  if (p.parryT > 0) {
    p.parryT -= DT;
    if (p.parryT <= 0 && !p.caught) p.lockT = Math.max(p.lockT, 0.22);   // a missed parry leaves you open
  }
  if (inp.parry && !p.heldParry && p.parryCd <= 0) startParry(st, p, foe, mx, inp);
  p.heldParry = inp.parry;

  // reload: after an empty magazine, or after 0.9 s without firing
  if (p.ammo < S.ammo && (p.ammo <= 0 || p.sinceShot > 0.9)) {
    p.reloadT += DT * (S.cling && p.wall ? 2 : 1) * (p.slowT > 0 ? 0.6 : 1);
    if (p.reloadT >= S.reload) { p.ammo = S.ammo; p.reloadT = 0; st.ev.push({ k: 'reload', i: p.i, x: p.x, y: p.y }); }
  } else p.reloadT = 0;
  if (inp.fire && p.gapT <= 0 && p.lockT <= 0 && p.ammo > 0 && p.parryT <= 0) fire(st, p);
}

function safeColumn(st, x) {
  let best = x, bd = 1e9;
  for (const r of st.solids) {
    if (r.dead || r.hot || r.w < 60) continue;
    const c = Math.max(r.x + 25, Math.min(r.x + r.w - 25, x)), d = Math.abs(c - x);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}

function startParry(st, p, foe, mx, inp) {
  const S = p.S;
  p.parryT = S.parryWin; p.parryCd = S.parryCd; p.caught = false; p.stats.parries++;
  st.ev.push({ k: 'parry', i: p.i, x: p.x, y: p.y });
  if (S.sleight) { p.ammo = S.ammo; p.reloadT = 0; }
  if (S.shove) {
    const d = Math.hypot(foe.x - p.x, foe.y - p.y), R = 130 + 25 * (S.shove - 1);
    st.ev.push({ k: 'shove', i: p.i, x: p.x, y: p.y, r: R });
    if (d < R) { hurt(st, foe, 18 * S.shove, p, 'shove'); push(foe, p.x, p.y, 620); }
  }
  if (S.exit) {
    const dy = inp.jump ? -1 : inp.down ? 1 : 0, dx = mx || (dy ? 0 : p.face), n = Math.hypot(dx, dy) || 1, v = 760 + 130 * S.exit;
    p.vx = dx / n * v; p.vy = dy / n * v * 0.8; p.dashT = 0.15; p.on = null;
  }
  if (S.vanish) p.hidden = S.vanish;
}

function heal(st, p, n) {
  if (st.curtain > 0 || p.hp <= 0) return;     // no healing once the curtain starts closing
  p.hp = Math.min(p.maxHp, p.hp + n);
}
function push(p, x, y, v) {
  const dx = p.x - x, dy = p.y - y - 20, n = Math.hypot(dx, dy) || 1;
  p.vx += dx / n * v; p.vy += dy / n * v * 0.8; if (p.vy < -60) p.on = null;
  p.steerT = Math.max(p.steerT, 0.1);
}

export function hurt(st, p, n, from, kind) {
  if (n <= 0 || p.hp <= 0 || st.over) return 0;
  const S = p.S, instant = kind !== 'burn' && kind !== 'curtain';
  if (instant && p.safeT > 0) return 0;
  if (instant && kind !== 'fall' && kind !== 'fire' && kind !== 'barbs' && p.bell > 0) {
    p.bell--; p.bellT = 0; p.safeT = 0.12; st.ev.push({ k: 'bell', i: p.i, x: p.x, y: p.y }); return 0;
  }
  if (S.firm && p.on && Math.abs(p.vx) < 20 && kind !== 'curtain') n *= 1 - S.firm;
  if (kind !== 'curtain') {
    while (p.recent.length && p.recent[0][0] < st.t - BURST_WINDOW) p.recent.shift();
    let sum = 0; for (const r of p.recent) sum += r[1];
    n = Math.min(n, p.maxHp * BURST_CAP - sum);
    if (n <= 0) return 0;
    p.recent.push([st.t, n]);
  }
  n = Math.min(n, p.hp);
  p.hp -= n;
  if (instant) {
    p.hurtT = 0; p.bellT = 0; p.flash = 0.12;
    st.ev.push({ k: 'hurt', i: p.i, x: p.x, y: p.y - p.hh, n, kind });
  }
  if (from && from !== p) {
    from.dealt += n;
    if (S.barbs && instant && kind !== 'barbs' && kind !== 'slam') hurt(st, from, n * S.barbs, p, 'barbs');
  }
  if (p.hp <= 0.001) {
    if (p.understudy > 0) {
      p.understudy--; p.hp = Math.min(20, p.maxHp); p.safeT = 0.8; p.burnT = 0;
      st.ev.push({ k: 'understudy', i: p.i, x: p.x, y: p.y });
    } else p.hp = 0;
  }
  return n;
}

// ---------------------------------------------------------------- shooting
function fire(st, p) {
  const S = p.S;
  let mul = 1;
  if (S.lastWord && p.ammo === 1) mul *= 1 + S.lastWord;
  if (S.patient && p.sinceShot > 1) mul *= 1 + S.patient;
  if (S.glide && !p.on) mul *= 1 + S.glide;
  if (S.cornered && p.hp < p.maxHp * 0.4) mul *= 1 + S.cornered;
  if (S.running) mul *= 1 + S.running * Math.min(1, Math.abs(p.vx) / 420);
  p.ammo--; p.gapT = S.fireGap; p.sinceShot = 0; p.stats.shots++; p.reloadT = 0;
  if (p.hidden > 0) p.hidden = Math.min(p.hidden, 0.15);
  volley(st, p, p.x, p.y - 4, p.aim, mul, 0);
  for (let c = 1; c <= S.rear; c++) volley(st, p, p.x, p.y - 4, p.aim + Math.PI + (c - 1) * 0.3, mul * 0.6, 0);
  for (let c = 1; c <= S.copycat; c++) st.queue.push({ t: 0.5 * c, i: p.i, x: p.x, y: p.y - 4, a: p.aim, mul: mul * 0.45 });
  if (S.recoil) { p.vx -= Math.cos(p.aim) * 230 * S.recoil; p.vy -= Math.sin(p.aim) * 190 * S.recoil; if (p.vy < -60) p.on = null; }
  st.ev.push({ k: 'shot', i: p.i, x: p.x + Math.cos(p.aim) * 26, y: p.y - 4 + Math.sin(p.aim) * 26, a: p.aim, big: S.dmg * mul > 45, S, mul });
}
function volley(st, p, x, y, a, mul, gen) {
  const S = p.S, fan = Math.min(0.09 + S.spread * 0.25, 1.4 / S.count);
  for (let k = 0; k < S.count; k++) {
    const off = (k - (S.count - 1) / 2) * fan + (st.rng() - 0.5) * 2 * S.spread * 0.6;
    const s = spawn(st, p.i, S, x, y, a + off, S.shotSpeed, S.dmg * mul, gen, 26);
    if (s) { s.echo = gen === 1; s.mul = mul; }
  }
}
function spawn(st, owner, S, x, y, a, v, dmg, gen, lead = 0) {
  let mine = 0; for (const s of st.shots) if (s.owner === owner) mine++;
  if (mine >= MAX_SHOTS) return null;
  const c = Math.cos(a), sn = Math.sin(a);
  const s = {
    id: st.nextId++, owner, S, x, y, vx: c * v, vy: sn * v, r: shotRadius(S, dmg, gen ? 0.7 : 1), base: shotRadius(S, dmg, gen ? 0.7 : 1), dmg, gen, age: 0,
    life: 2.1 * S.range, bounce: S.bounce, phase: S.phase, bounced: 0, inside: null, back: 0, stuck: false, far: 0, ignore: -1, ignoreT: 0, x0: x, y0: y, wv: 0, dead: false, echo: false, shard: false, mul: 1, parried: 0,
  };
  if (lead) stepShot(st, s, c * lead, sn * lead);     // muzzle offset still respects walls
  if (!s.dead) st.shots.push(s);
  return s;
}
function runQueue(st) {
  for (let i = st.queue.length - 1; i >= 0; i--) {
    const q = st.queue[i]; q.t -= DT;
    if (q.t > 0) continue;
    st.queue.splice(i, 1);
    if (q.bag) {
      const s = spawn(st, q.i, st.players[q.i].S, q.x, -30, Math.PI / 2, 500, 21, 2);
      if (s) { s.bag = true; s.r = s.base = 15; s.life = 3; s.bounce = s.phase = 0; }
    } else { volley(st, st.players[q.i], q.x, q.y, q.a, q.mul, 1); st.ev.push({ k: 'echo', i: q.i, x: q.x, y: q.y, a: q.a, S: st.players[q.i].S }); }
  }
}
const TURRET_S = { ...buildStats([]), shotGrav: 0 };
function runTurrets(st) {
  for (let i = st.turrets.length - 1; i >= 0; i--) {
    const t = st.turrets[i], foe = st.players[1 - t.owner];
    if (t.hp <= 0) { st.ev.push({ k: 'break', x: t.x, y: t.y, w: 26, h: 30 }); st.turrets.splice(i, 1); continue; }
    if ((t.cd -= DT) > 0) continue;
    t.cd = 2.1;
    if (foe.hidden > 0) continue;
    t.a = Math.atan2(foe.y - t.y, foe.x - t.x);
    const s = spawn(st, t.owner, TURRET_S, t.x, t.y, t.a, 700, 11, 2, 16);
    if (s) { s.r = s.base = 5; s.dart = true; }
    st.ev.push({ k: 'turret', x: t.x, y: t.y, a: t.a, i: t.owner });
  }
}

function moveShots(st) {
  const list = st.shots;
  for (let n = 0; n < list.length; n++) {
    const s = list[n]; if (s.dead) continue;
    const S = s.S, foe = st.players[1 - s.owner], own = st.players[s.owner];
    s.age += DT; s.ignoreT -= DT; s.far += Math.hypot(s.vx, s.vy) * DT;
    if (s.stuck) {
      s.life -= DT;
      if (s.life <= 0 || (s.age > 0.35 && Math.hypot(foe.x - s.x, foe.y - s.y) < 66)) { blast(st, s, Math.max(85, S.explode), s.dmg * 1.1, -1); s.dead = true; }
      else tryParry(st, s, foe);
      continue;
    }
    let drag = 1;
    if (foe.S.thickAir && Math.hypot(foe.x - s.x, foe.y - s.y) < 170) drag = 1 - foe.S.thickAir;
    if (s.back) {
      const dx = own.x - s.x, dy = own.y - s.y, d = Math.hypot(dx, dy) || 1, v = 820;
      s.vx += (dx / d * v - s.vx) * 0.14; s.vy += (dy / d * v - s.vy) * 0.14;
      if (d < 30) { s.dead = true; if (own.ammo < own.S.ammo && !s.gen && own.reloadT === 0) own.ammo++; st.ev.push({ k: 'catch', i: s.owner, x: own.x, y: own.y }); continue; }
    } else {
      s.vy += SHOT_G * (s.bag ? 2.4 : S.shotGrav) * st.moon * DT;
      s.vx += st.wind * 260 * DT;
      if (S.homing && !s.bag && foe.hidden <= 0 && s.age > 0.08 && s.age < 1) {
        const v = Math.hypot(s.vx, s.vy), want = Math.atan2(foe.y - s.y, foe.x - s.x), cur = Math.atan2(s.vy, s.vx);
        let d = want - cur; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const turn = Math.min(3, 0.8 + 0.5 * S.homing) * DT, a = cur + Math.max(-turn, Math.min(turn, d));
        s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v;
      }
    }
    if (S.grow && !s.bag) s.r = Math.min(MAX_R, s.base * (1 + Math.min(1, s.far / GROW_FAR) * 1.3));
    let mx = s.vx * DT * drag, my = s.vy * DT * drag;
    if (S.weave && !s.bag) {
      const v = Math.hypot(s.vx, s.vy) || 1, w = Math.sin(s.age * 16) * 22 * Math.min(2, S.weave), dw = w - s.wv; s.wv = w;
      mx += -s.vy / v * dw; my += s.vx / v * dw;
    }
    stepShot(st, s, mx, my);
    if (s.dead) continue;
    if (!s.back && s.age >= s.life * (S.boomerang && !s.gen ? 0.4 : 1)) endShot(st, s, true);
    if (s.age > 6) s.dead = true;
  }
  let w = 0; for (let n = 0; n < list.length; n++) if (!list[n].dead) list[w++] = list[n];
  list.length = w;
}

function stepShot(st, s, mx, my) {
  const n = Math.max(1, Math.ceil(Math.hypot(mx, my) / 9)); mx /= n; my /= n;
  for (let k = 0; k < n; k++) {
    const px = s.x, py = s.y; s.x += mx; s.y += my;
    if (hitPlayers(st, s) || s.dead) return;
    if (!s.back && (s.y > H + 40 || s.y < -420)) { s.S.boomerang && !s.gen ? (s.back = 1) : (s.dead = true); return; }
    const wr = Math.min(s.r, 7);
    // turrets can be shot
    for (const t of st.turrets) if (t.owner !== s.owner && Math.abs(s.x - t.x) < 16 + s.r && Math.abs(s.y - t.y) < 18 + s.r) { t.hp -= s.dmg; st.ev.push({ k: 'spark', x: s.x, y: s.y }); s.dead = true; return; }
    if (s.back) continue;
    let hitR = null, ax = 0, ay = 0;
    if (s.x < wr) { hitR = EDGE; ax = 1; } else if (s.x > W - wr) { hitR = EDGE; ax = -1; }
    else for (const r of st.solids) {
      if (r.dead || r.thin) continue;
      if (s.x + wr <= r.x || s.x - wr >= r.x + r.w || s.y + wr <= r.y || s.y - wr >= r.y + r.h) continue;
      if (s.inside === r) { hitR = r; break; }
      hitR = r;
      const wasX = px + wr <= r.x || px - wr >= r.x + r.w, wasY = py + wr <= r.y || py - wr >= r.y + r.h;
      if (wasX && !wasY) ax = mx > 0 ? -1 : 1; else if (wasY && !wasX) ay = my > 0 ? -1 : 1;
      else if (Math.abs(mx) > Math.abs(my)) ax = mx > 0 ? -1 : 1; else ay = my > 0 ? -1 : 1;
      break;
    }
    if (!hitR) { if (s.inside) st.ev.push({ k: 'phaseOut', x: s.x, y: s.y, a: Math.atan2(my, mx), r: s.r, i: s.owner }); s.inside = null; continue; }
    if (s.inside === hitR) continue;
    if (hitR !== EDGE) hurtScenery(st, hitR, s.dmg * (s.S.brittle ? 1.5 : 1), s.owner);
    if (s.phase > 0 && hitR !== EDGE && !s.bag) { s.phase--; s.inside = hitR; st.ev.push({ k: 'phase', x: s.x, y: s.y, a: Math.atan2(my, mx), nx: ax, ny: ay, r: s.r, i: s.owner }); continue; }
    s.x = px; s.y = py;
    if (s.bounce > 0 && !(s.S.mine && !s.gen)) {
      s.bounce--; s.bounced++; if (s.S.bank) heavier(s, 1 + s.S.bank); s.ignore = -1; s.squash = st.t; s.sa = ax ? 0 : 1;
      if (ax) { s.vx = Math.abs(s.vx) * ax; mx = Math.abs(mx) * ax; } else { s.vy = Math.abs(s.vy) * ay * 0.96; my = Math.abs(my) * ay; }
      s.life = Math.max(s.life, s.age + 0.7);
      st.ev.push({ k: 'bounce', x: s.x, y: s.y, nx: ax, ny: ay, r: s.r, i: s.owner, S: s.S, n: s.bounced });
      continue;
    }
    s.nx = ax; s.ny = ay;
    endShot(st, s, false);
    return;
  }
}
const EDGE = {};

// A shot reached a wall or the end of its range. Order: return, become a mine, split, burst.
function endShot(st, s, tired) {
  const S = s.S;
  if (s.bag) { s.dead = true; st.ev.push({ k: 'thud', x: s.x, y: s.y }); return; }
  if (S.boomerang && !s.gen && !s.back && s.ignore < 0) { s.back = 1; s.vx *= -0.4; s.vy *= -0.4; return; }
  if (S.mine && !s.gen && !tired) {
    let n = 0, oldest = null; for (const o of st.shots) if (o.stuck && o.owner === s.owner) { n++; oldest = oldest || o; }
    if (n >= 5 && oldest) oldest.life = 0;
    s.stuck = true; s.life = 3 + S.mine; s.age = 0; s.vx = s.vy = 0; st.ev.push({ k: 'stick', x: s.x, y: s.y, nx: s.nx, ny: s.ny, i: s.owner }); return;
  }
  s.dead = true;
  if (S.split && !s.gen && !tired) {
    const base = Math.atan2(s.ny || -0.3, s.nx || 0), k = S.split * 2 + 1;
    for (let i = 0; i < k; i++) (spawn(st, s.owner, S, s.x + (s.nx || 0) * 3, s.y + (s.ny || 0) * 3, base + (i - (k - 1) / 2) * (2.2 / k) , 640, s.dmg * 0.4, 1) || {}).shard = true;
    st.ev.push({ k: 'split', x: s.x, y: s.y, nx: s.nx, ny: s.ny, r: s.r, i: s.owner });
  }
  if (S.explode) blast(st, s, S.explode * (s.gen ? 0.55 : 1), s.dmg * 0.65, -1);
  else st.ev.push({ k: 'puff', x: s.x, y: s.y, i: s.owner, nx: s.nx || 0, ny: s.ny || 0, r: s.r, tired, a: Math.atan2(s.vy, s.vx), S });
}

function blast(st, s, R, dmg, skip) {
  st.blasts.push({ x: s.x, y: s.y, r: R, t: 0.25, i: s.owner });
  st.ev.push({ k: 'boom', x: s.x, y: s.y, r: R, i: s.owner, S: s.S, nx: s.nx || 0, ny: s.ny || 0 });
  for (const p of st.players) {
    if (p.i === skip) continue;
    const dx = Math.max(0, Math.abs(p.x - s.x) - p.hw), dy = Math.max(0, Math.abs(p.y - s.y) - p.hh), d = Math.hypot(dx, dy);
    if (d > R) continue;
    if (p.parryT > 0) { if (p.i !== s.owner) catchParry(st, p); continue; }
    const k = 1 - 0.5 * d / R;
    hurt(st, p, dmg * k * (p.i === s.owner ? 0.35 : 1), st.players[s.owner], 'blast');
    push(p, s.x, s.y, 300 * k * Math.min(2, s.S.knock));
  }
  for (const r of st.solids) if (r.maxHp && !r.dead) {
    const dx = Math.max(r.x - s.x, 0, s.x - r.x - r.w), dy = Math.max(r.y - s.y, 0, s.y - r.y - r.h);
    if (dx * dx + dy * dy < R * R) hurtScenery(st, r, dmg * 0.7, s.owner);
  }
}

function catchParry(st, p) {
  if (!p.caught) {
    p.caught = true; p.parryCd *= 0.5; p.parryT = Math.max(p.parryT, 0.08); p.stats.caught++;
    if (p.S.breath) heal(st, p, p.S.breath);
    st.ev.push({ k: 'caught', i: p.i, x: p.x, y: p.y });
  }
}
function tryParry(st, s, p) {
  if (p.parryT <= 0) return false;
  if (Math.hypot(p.x - s.x, p.y - s.y) > p.hh + 20 + s.r) return false;
  catchParry(st, p);
  const v = Math.max(500, s.stuck ? 900 : Math.hypot(s.vx, s.vy)) * (1 + p.S.riposte * 0.4);
  s.owner = p.i; heavier(s, 1 + p.S.riposte); s.vx = Math.cos(p.aim) * Math.min(v, 2100); s.vy = Math.sin(p.aim) * Math.min(v, 2100);
  s.age = s.far = 0; s.life = 2.1 * Math.max(0.6, s.S.range); s.back = 0; s.stuck = false; s.inside = null; s.ignore = -1; s.ignoreT = 0; s.gen = Math.max(1, s.gen); s.wv = 0; s.x0 = s.x; s.y0 = s.y; s.parried = 1; st.ev.push({ k: 'return', i: p.i, x: s.x, y: s.y, a: Math.atan2(s.vy, s.vx), r: s.r, strong: p.S.riposte > 0 });
  return true;
}

function hitPlayers(st, s) {
  const foe = st.players[1 - s.owner];
  if (foe.hp <= 0 || (s.ignore === foe.i && s.ignoreT > 0)) return false;
  if (foe.S.lantern && foe.lanternT <= 0 && Math.hypot(foe.x - s.x, foe.y - s.y) < 64) {
    foe.lanternT = 4.5 / foe.S.lantern; s.dead = true; st.ev.push({ k: 'lantern', i: foe.i, x: s.x, y: s.y }); return true;
  }
  if (tryParry(st, s, foe)) return true;
  const dx = Math.max(0, Math.abs(foe.x - s.x) - foe.hw), dy = Math.max(0, Math.abs(foe.y - s.y) - foe.hh);
  if (dx * dx + dy * dy > s.r * s.r) return false;
  strike(st, s, foe);
  return true;
}

function strike(st, s, foe) {
  const S = s.S, own = st.players[s.owner], base = s.gen === 2;    // gen 2 = turrets and sandbags: plain damage only
  let d = s.dmg;
  if (!base) {
    const far = Math.hypot(s.x - s.x0, s.y - s.y0);
    if (S.grow) d *= 1 + S.grow * Math.min(1, s.far / GROW_FAR);
    if (S.near) d *= 1 + S.near * Math.max(0, Math.min(1, (420 - far) / 240));
    if (S.far) d *= 1 + S.far * Math.max(0, Math.min(1, (far - 200) / 400));
    if (S.opener && foe.hp > foe.maxHp * 0.75) d *= 1 + S.opener;
    if (S.finisher && foe.hp < foe.maxHp * 0.4) d *= 1 + S.finisher;
  }
  if (s.back) d *= 0.5;
  if (foe.S.thickAir) d *= 1 - foe.S.thickAir * 0.74;
  const n = hurt(st, foe, d, own, s.bag ? 'bag' : 'shot');
  own.stats.hits++;
  const v = Math.hypot(s.vx, s.vy) || 1, kb = Math.min(700, (70 + d * 3.2) * S.knock) * (S.hook && !base ? -0.9 : 1);
  foe.vx += s.vx / v * kb; foe.vy += s.vy / v * kb * 0.6 - 40; if (foe.vy < -60) foe.on = null;
  st.ev.push({ k: 'hit', i: foe.i, x: s.x, y: s.y, a: Math.atan2(s.vy, s.vx), n: d, r: s.r, S: base ? null : S, by: s.owner });
  if (!base && n > 0) {
    if (S.leech) heal(st, own, n * S.leech);
    if (S.chill) foe.slowT = Math.max(foe.slowT, 1.8 * S.chill);
    if (S.burn) { const left = foe.burnT > 0 ? foe.burnT * foe.burnRate : 0; foe.burnT = 3; foe.burnRate = Math.min(22, (left + n * S.burn) / 3); foe.burnFrom = s.owner; }
    if (S.sandbag && foe.bagT <= 0) { foe.bagT = 0.6; for (let k = 0; k < S.sandbag; k++) st.queue.push({ t: 0.45 + k * 0.25, bag: true, i: s.owner, x: foe.x + (k ? (st.rng() - 0.5) * 160 : 0) }); st.ev.push({ k: 'bagWarn', x: foe.x }); }
    if (S.swap && own.swapT <= 0 && own.hp > 0 && foe.hp > 0) {
      own.swapT = 1.5; const { x, y } = own; own.x = foe.x; own.y = foe.y; foe.x = x; foe.y = y; own.on = foe.on = null;
      const h = own.hh - foe.hh; own.y -= h; foe.y += h;
      st.ev.push({ k: 'swap', x: own.x, y: own.y, x2: foe.x, y2: foe.y });
    }
  }
  s.dead = true;
  if (S.explode && !base) blast(st, s, S.explode * (s.gen ? 0.55 : 1), s.dmg * 0.5, foe.i);
}
