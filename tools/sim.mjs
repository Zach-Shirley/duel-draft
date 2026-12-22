import { createRound, step } from '../src/rules/engine.js';
import { makeBot, botThink, resetBot, choose } from '../src/rules/bot.js';
import { createMatch, nextArena, offerFor, pick, roundDone, swapped } from '../src/rules/match.js';
import { makeRng } from '../src/rules/rng.js';

export function playRound({ arena, builds, levels = [4, 4], seed = 1, swap = false, watch = null, bots = null }) {
  const rng = makeRng(seed ^ 0x5bd1e995);
  const st = createRound({ arena, builds, seed, swap });
  bots = bots || [makeBot(levels[0], rng), makeBot(levels[1], rng)];
  bots.forEach(resetBot);
  // fast kill check: time from being above 90% health to being down
  const high = [0, 0]; let maxShots = 0, maxEv = 0;
  while (!st.over && st.t < 90) {
    st.ev.length = 0;
    const a = botThink(bots[0], st, 0), b = botThink(bots[1], st, 1);
    step(st, [a, b]);
    for (const p of st.players) if (p.hp > p.maxHp * 0.9) high[p.i] = st.t;
    if (st.shots.length > maxShots) maxShots = st.shots.length;
    if (st.ev.length > maxEv) maxEv = st.ev.length;
    if (watch) watch(st);
  }
  const loser = st.winner < 0 ? -1 : 1 - st.winner;
  return { winner: st.winner, t: st.t, stuck: !st.over, sideWin: st.winner < 0 ? -1 : st.players[st.winner].side, killTime: loser < 0 ? 9 : st.t - high[loser], curtain: st.curtain > 0, maxShots, maxEv, st };
}

export function playMatch({ seed, levels = [4, 4], styles = ['combos', 'combos'], target, start, opening, flip = true }) {
  const m = createMatch({ seed, target, start, opening }), rng = makeRng(seed * 7919 + 13);
  const bots = [makeBot(levels[0], rng), makeBot(levels[1], rng)];
  const skill = levels.map(l => [0, 0.2, 0.45, 0.65, 0.85, 1][l]);
  let time = 0, worst = 0, fast = 0, stuck = 0; const lead = [0, 0]; const rounds = [];
  while (!m.over && m.round < 60) {
    while (m.picks.length) { const w = m.picks.shift(); pick(m, w, choose(offerFor(m, w), m.builds[w], m.builds[1 - w], rng, skill[w], styles[w])); }
    const arena = nextArena(m), r = playRound({ arena, builds: m.builds, seed: seed * 1000 + m.round, swap: swapped(m) !== (flip && seed % 2 === 1), bots });
    rounds.push({ arena: arena.id, side: r.sideWin, t: r.t, w: r.winner, n: m.builds.map(b => b.length), kt: r.killTime, curtain: r.curtain });
    time += r.t; if (r.killTime < 1) fast++; if (r.stuck) stuck++; worst = Math.max(worst, r.t);
    roundDone(m, r.winner);
    for (const i of [0, 1]) lead[i] = Math.max(lead[i], m.score[i] - m.score[1 - i]);
  }
  return { winner: m.winner, score: m.score, builds: m.builds, time, rounds, lead, fast, stuck, worst, draws: m.draws };
}
