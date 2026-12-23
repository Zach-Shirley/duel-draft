import { parentPort } from 'node:worker_threads';
import { playRound, playMatch } from './sim.mjs';
import { ARENAS } from '../src/rules/arenas.js';
import { CARDS } from '../src/rules/cards.js';
import { makeRng } from '../src/rules/rng.js';
const STYLES = ['random', 'strong', 'combos', 'shots', 'defence', 'movement', 'arena', 'random'];

// Two equal-sized random builds, one round. Nobody "earned" their cards by losing, so card win rates are unbiased.
export function randomBuild(rng, n) { const b = []; while (b.length < n) { const c = CARDS[rng.int(CARDS.length)]; if (b.filter(x => x === c.id).length < c.max) b.push(c.id); } return b; }
const jobs = {
  lab(i, d) {
    const rng = makeRng(i * 31 + (d.salt || 0) * 1e6 + 5), n = d.size || 1 + (i % 6);
    const builds = [randomBuild(rng, n), randomBuild(rng, n)];
    const r = playRound({ arena: ARENAS[i % ARENAS.length], builds, levels: [4, 4], seed: i + 1 + (d.salt || 0) * 1e6, swap: rng() < 0.5 });
    return { n, b: builds, w: r.winner, t: r.t, k: r.killTime, c: r.curtain, a: r.st.arena.id, s: r.sideWin, x: r.stuck, m: r.maxShots, f: r.st.players[0].stats.falls + r.st.players[1].stats.falls };
  },
  bare(i, d) {
    const r = playRound({ arena: ARENAS[i % ARENAS.length], builds: d.builds || [[], []], levels: d.levels || [4, 4], seed: i + 1 + (d.salt || 0) * 1e6, swap: ((i / ARENAS.length) | 0) % 2 > 0 });
    const q = r.st.players.map(p => p.stats);
    return { w: r.winner, t: r.t, k: r.killTime, c: r.curtain, a: r.st.arena.id, s: r.sideWin, x: r.stuck, f: q[0].falls + q[1].falls, acc: [q[0].hits / (q[0].shots || 1), q[1].hits / (q[1].shots || 1)], par: q[0].parries + q[1].parries, ca: q[0].caught + q[1].caught };
  },
  // One fixed build against random builds of the same size.
  versus(i, d) {
    const b = d.list[i % d.list.length], rng = makeRng(i * 17 + d.salt * 1e6 + 3), k = (i / d.list.length) | 0, me = rng.int(2), foe = randomBuild(rng, b.length);
    const r = playRound({ arena: ARENAS[(k * 5 + i) % ARENAS.length], builds: me ? [foe, b] : [b, foe], levels: [4, 4], seed: i + 1 + d.salt * 1e6, swap: rng() < 0.5 });
    return { b: i % d.list.length, w: r.winner === me, t: r.t, k: r.killTime, x: r.stuck };
  },
  match(i, d) {
    const rng = makeRng(i + 77), styles = d.styles || [rng.pick(STYLES), rng.pick(STYLES)];
    const r = playMatch({ seed: i + 1 + (d.salt || 0) * 1e6, levels: d.levels || [4, 4], styles, target: d.target, start: d.start, extra: d.extra });
    return { ...r, styles };
  },
};
parentPort.on('message', ({ job, from, to, data }) => { const out = []; for (let i = from; i < to; i++) out.push(jobs[job](i, data)); parentPort.postMessage(out); });
