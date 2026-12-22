// A match: rounds, who drafts, what is offered. No page code.
import { CARDS, CARD } from './cards.js';
import { ARENAS } from './arenas.js';
import { makeRng } from './rng.js';

export const RULES = { target: 5, offer: 4, behindOffer: 5, behindBy: 2, opening: 1 };
const WEIGHT = [0, 10, 7, 4];

export function createMatch({ seed = 1, target = RULES.target, start = [[], []], arenaIds = null, opening = RULES.opening } = {}) {
  const rng = makeRng(seed);
  const m = { rng, target, builds: [start[0].slice(), start[1].slice()], score: [0, 0], round: 0, log: [], bag: [], arenaIds, picks: [], over: false, winner: -1, draws: 0 };
  // Both players draft an opening card, then only the loser of a round drafts.
  for (let k = 0; k < opening; k++) m.picks.push(0, 1);
  return m;
}
export function nextArena(m) {
  if (!m.bag.length) {
    m.bag = ARENAS.filter(a => !m.arenaIds || m.arenaIds.includes(a.id));
    for (let i = m.bag.length - 1; i > 0; i--) { const j = m.rng.int(i + 1); [m.bag[i], m.bag[j]] = [m.bag[j], m.bag[i]]; }
  }
  return m.bag.pop();
}
export function offerFor(m, who) {
  const behind = m.score[1 - who] - m.score[who], n = behind >= RULES.behindBy ? RULES.behindOffer : RULES.offer;
  const pool = CARDS.filter(c => m.builds[who].filter(x => x === c.id).length < c.max), out = [];
  while (out.length < n && pool.length) {
    let tot = 0; for (const c of pool) tot += WEIGHT[c.rare];
    let r = m.rng() * tot, i = 0; while ((r -= WEIGHT[pool[i].rare]) > 0 && i < pool.length - 1) i++;
    out.push(pool.splice(i, 1)[0].id);
  }
  return out;
}
export const pick = (m, who, id) => { if (CARD[id]) m.builds[who].push(id); };
// Sides swap every round so neither player keeps the better half of an uneven arena.
export const swapped = m => m.round % 2 === 1;
export function roundDone(m, winner, info = {}) {
  m.round++;
  m.log.push({ winner, ...info });
  if (winner < 0) { m.draws++; return; }
  m.score[winner]++;
  if (m.score[winner] >= m.target) { m.over = true; m.winner = winner; } else m.picks.push(1 - winner);
}
