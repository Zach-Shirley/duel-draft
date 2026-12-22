// Shared by wild-1..4: silly builds must still end, stay finite and stay within the shot limit.
import test from 'node:test'; import assert from 'node:assert/strict';
import { CARDS } from '../src/rules/cards.js'; import { ARENAS } from '../src/rules/arenas.js'; import { makeRng } from '../src/rules/rng.js'; import { playRound } from '../tools/sim.mjs';
function check(r, name) { assert.ok(!r.stuck && r.t < 60, `${name} ended at ${r.t}`); assert.ok(r.maxShots <= 140, name); for (const p of r.st.players) for (const k of ['x', 'y', 'vx', 'vy', 'hp']) assert.ok(Number.isFinite(p[k]), `${name} ${k}`); }
export function wild(part, parts = 4) {
  test(`every card stacked to its limit still ends (${part})`, () => { CARDS.forEach((c, i) => { if (i % parts !== part) return; const n = Math.min(c.max, 6); check(playRound({ arena: ARENAS[i % ARENAS.length], builds: [Array(n).fill(c.id), Array(n).fill(c.id)], seed: i + 1, levels: [3, 3] }), c.id); }); });
  test(`random 14-card builds still end (${part})`, () => { const r = makeRng(50 + part); for (let k = 0; k < 14; k++) { const b = () => Array.from({ length: 14 }, () => CARDS[r.int(CARDS.length)].id), x = [b(), b()]; check(playRound({ arena: ARENAS[(k + part * 3) % ARENAS.length], builds: x, seed: k + 1, levels: [3, 3] }), JSON.stringify(x)); } });
}
