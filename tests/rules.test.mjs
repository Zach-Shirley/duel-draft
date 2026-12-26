import test from 'node:test'; import assert from 'node:assert/strict';
import { CARDS, CARD, buildStats, cardLines, beforeAfter } from '../src/rules/cards.js';
import { ARENAS, ARENA, W, H } from '../src/rules/arenas.js';
import { createRound, step, hurt, BURST_CAP, DT } from '../src/rules/engine.js';
import { makeBot, botThink, resetBot, COMBOS, LEVELS } from '../src/rules/bot.js';
import { createMatch, offerFor, pick, roundDone, nextArena, RULES } from '../src/rules/match.js';
import { makeRng } from '../src/rules/rng.js'; import { playRound } from '../tools/sim.mjs';
const idle = { mx: 0, jump: false, down: false, aim: 0, fire: false, parry: false };
const flat = { id: 'flat', solids: [{ x: 0, y: 600, w: 1280, h: 60 }], spawns: [[400, 576], [800, 576]] };
const run = (st, n, a = idle, b = idle) => { for (let i = 0; i < n && !st.over; i++) step(st, [typeof a === 'function' ? a(i) : a, typeof b === 'function' ? b(i) : b]); return st; };

test('there are at least 50 cards and 10 arenas with unique ids and names', () => { assert.ok(CARDS.length >= 50); assert.ok(ARENAS.length >= 10); assert.equal(new Set(CARDS.map(c => c.id)).size, CARDS.length); assert.equal(new Set(CARDS.map(c => c.name)).size, CARDS.length); for (const c of CARDS) assert.ok(c.text || cardLines(c).good.length, c.id); });
test('most cards carry a trade-off', () => { const cost = CARDS.filter(c => c.but); assert.ok(cost.length / CARDS.length > 0.55, `${cost.length} of ${CARDS.length}`); });
test('combo table only names real cards', () => { for (const [a, b] of COMBOS) assert.ok(CARD[a] && CARD[b], `${a} ${b}`); });
test('the order cards are drafted in never matters', () => { const r = makeRng(4); for (let k = 0; k < 200; k++) { const b = Array.from({ length: 10 }, () => CARDS[r.int(CARDS.length)].id), c = b.slice().sort(), x = buildStats(b), y = buildStats(c); for (const q in x) assert.ok(Math.abs(x[q] - y[q]) < 1e-6, q); } });
test('copies stack', () => { assert.equal(buildStats(['rubber_rounds', 'rubber_rounds']).bounce, 4); assert.ok(buildStats(['heavy_slug', 'heavy_slug']).dmg > buildStats(['heavy_slug']).dmg); });
test('no burst takes more than the cap from full health, whatever the build', () => {
  const st = createRound({ arena: flat, builds: [Array(6).fill('heavy_slug'), []] }), p = st.players[1]; for (let i = 0; i < 20; i++) hurt(st, p, 500, st.players[0], 'shot'); assert.ok(p.hp >= p.maxHp * (1 - BURST_CAP) - 1e-6); });
test('a timed parry returns the shot; a missed one locks your pistol', () => {
  const st = createRound({ arena: flat, builds: [['dead_level'], []] }); let done = false;
  run(st, 90, i => ({ ...idle, fire: i === 5 }), () => { const s = st.shots[0], near = s && !done && s.x > 690; if (near) done = true; return { ...idle, aim: Math.PI, parry: !!near }; });
  assert.equal(st.players[1].stats.caught, 1); assert.equal(st.players[1].hp, 100); assert.ok(st.players[0].hp < 100, 'returned shot hits the shooter');
  const s2 = createRound({ arena: flat, builds: [[], []] }); run(s2, 14, i => ({ ...idle, parry: i === 0, fire: i > 0 })); assert.equal(s2.players[0].stats.shots, 0); run(s2, 30, { ...idle, fire: true }); assert.ok(s2.players[0].stats.shots > 0); });
test('holding parry does not repeat it', () => { const st = createRound({ arena: flat, builds: [[], []] }); run(st, 600, { ...idle, parry: true }); assert.equal(st.players[0].stats.parries, 1); });
test('both duelists start on solid ground in every arena, from both sides', () => { for (const a of ARENAS) for (const swap of [false, true]) { const st = createRound({ arena: a, builds: [[], []], swap }); run(st, 60); for (const p of st.players) { assert.ok(p.on, `${a.id} ${p.i}`); assert.equal(p.stats.falls, 0, a.id); } } });
test('falling costs health and returns you above ground', () => { const st = createRound({ arena: ARENA.trolley, builds: [[], []] }), p = st.players[0]; p.x = 640; p.y = 700; run(st, 70); assert.equal(p.stats.falls, 1); assert.equal(p.hp, 82); });
test('a round with two idle players still ends', () => { const st = createRound({ arena: flat, builds: [['stitches', 'big_presence', 'big_presence'], ['understudy', 'understudy', 'stitches']] }); run(st, 60 * 70); assert.ok(st.over); assert.ok(st.t < 50, st.t); });
test('same seed, same duel', () => { const f = () => { const r = playRound({ arena: ARENAS[2], builds: [['grapeshot'], ['copycat']], seed: 9 }); return [r.winner, r.t, r.st.players[0].hp, r.st.players[1].hp]; }; assert.deepEqual(f(), f()); });
test('bots cannot react to a shot before their reaction time has passed', () => {
  for (const l of [1, 3, 5]) { const st = createRound({ arena: flat, builds: [[], []] }), b = makeBot(l, makeRng(3)); resetBot(b); let fired = 0;
    for (let i = 0; i < 200; i++) { botThink(b, st, 1); if (fired && st.t - fired < LEVELS[l].delay - 0.06) assert.equal(b.eyes[0].shots.length, 0, `level ${l} saw it after ${(st.t - fired).toFixed(3)} s`); step(st, [{ ...idle, aim: -1.2, fire: i === 100 }, idle]); if (!fired && st.shots.length) fired = st.t; } assert.ok(fired); } });
test('bots do not depend on the other side\'s inputs', () => { const mk = () => { const st = createRound({ arena: flat, builds: [[], []] }), b = makeBot(5, makeRng(3)); resetBot(b); return [st, b]; }; const [s1, b1] = mk(), [s2, b2] = mk(); for (let i = 0; i < 30; i++) { step(s1, [idle, idle]); step(s2, [idle, idle]); s2.players[0].heldParry = s2.players[0].held = true; assert.deepEqual({ ...botThink(b1, s1, 1) }, { ...botThink(b2, s2, 1) }); } });
test('only the loser drafts, with an extra choice when two behind', () => { const m = createMatch({ seed: 3 }); assert.deepEqual(m.picks, [0, 1]); m.picks.length = 0; roundDone(m, 0); assert.deepEqual(m.picks, [1]); assert.equal(offerFor(m, 1).length, RULES.offer); m.picks.length = 0; roundDone(m, 0); assert.equal(offerFor(m, 1).length, RULES.behindOffer); assert.equal(new Set(offerFor(m, 1)).size, RULES.behindOffer); for (let i = 0; i < 9 && !m.over; i++) roundDone(m, 0); assert.ok(m.over); assert.equal(m.winner, 0); });
test('capped cards stop being offered', () => { const m = createMatch({ seed: 3 }); pick(m, 0, 'understudy'); pick(m, 0, 'understudy'); for (let i = 0; i < 300; i++) assert.ok(!offerFor(m, 0).includes('understudy')); });
test('every arena appears before any repeats', () => { const m = createMatch({ seed: 8 }); assert.equal(new Set(ARENAS.map(() => nextArena(m).id)).size, ARENAS.length); });
test('a card only says "at its limit" when the number really does not change', () => {
  const at = (deck, id, k) => { const a = buildStats(deck)[k], b = buildStats([...deck, id])[k]; return [a, b]; };
  assert.deepEqual(beforeAfter(...at([], 'sleight_of_hand', 'reload'), 1), ['1.35', '1.42']);
  assert.deepEqual(beforeAfter(...at([], 'falling_props', 'reload'), 1), ['1.35', '1.42']);
  assert.deepEqual(beforeAfter(...at([], 'quick_hands', 'reload'), 1), ['1.4', '0.7']); // plain rounding stays as it was
  assert.equal(beforeAfter(...at(Array(4).fill('quick_hands'), 'quick_hands', 'reload'), 1), null);
  const r = makeRng(5); for (let i = 0; i < 4000; i++) { const deck = Array.from({ length: 1 + r.int(9) }, () => CARDS[r.int(CARDS.length)].id), c = CARDS[r.int(CARDS.length)], a = buildStats(deck), b = buildStats([...deck, c.id]); for (const k of ['dmg', 'reload', 'fireGap', 'hp', 'speed', 'shotSize', 'parryCd', 'parryWin']) { const t = beforeAfter(a[k], b[k], 1); if (a[k] === b[k]) assert.equal(t, null); else assert.notEqual(t[0], t[1], `${c.id} ${k}`); } }
});
test('every card says what it does in one short line, and says its real downsides just as plainly', () => {
  for (const c of CARDS) { assert.ok(c.text.length > 15 && c.text.length <= 66, c.id + ' ' + c.text.length); assert.ok(c.but.length <= 62 && !/^[A-Z]/.test(c.but), c.id);
    // a cost of 5% or more must be said in words, not only in the numbers
    const worse = Object.entries(c.mul).some(([k, v]) => { const dir = { dmg: 1, hp: 1, speed: 1, shotSpeed: 1, reload: -1, fireGap: -1, parryWin: 1, range: 1, size: -1, accel: 1, jump: 1, parryCd: -1 }[k]; return dir && (v - 1) * dir < -0.0499; }) || ['ammo', 'spread'].some(k => (c.add[k] || 0) * (k === 'ammo' ? 1 : -1) < 0) || c.add.explode || c.add.mine || c.add.recoil;
    if (worse) assert.ok(c.but, c.id + ' hides its cost'); }
});
test('Return Ticket brings a shot back even after it leaves the stage', () => {
  const st = createRound({ arena: { id: 'pit', solids: [{ x: 300, y: 600, w: 200, h: 60 }, { x: 780, y: 600, w: 200, h: 60 }], spawns: [[480, 576], [900, 576]] }, builds: [['return_ticket'], []] });
  run(st, 40); for (let i = 0; i < 60 && !st.shots.length; i++) step(st, [{ ...idle, aim: 0.5, fire: true }, idle]);
  const s0 = st.shots[0]; Object.assign(s0, { x: 640, y: H + 20, vx: 0, vy: 900 }); let out = false, back = false;
  for (let i = 0; i < 400; i++) { step(st, [idle, idle]); for (const s of st.shots) { if (s.y > H + 40) out = true; else if (out) back = true; } }
  assert.ok(out, 'the shot left the stage'); assert.ok(back, 'and came back'); assert.equal(st.shots.length, 0, 'and ended');
});
