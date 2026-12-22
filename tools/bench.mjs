// Speed check: how many milliseconds one simulated round costs.
import { playRound } from './sim.mjs';
import { ARENAS } from '../src/rules/arenas.js';
const N = +process.argv[2] || 28; const t0 = performance.now(); let g = 0;
for (let i = 0; i < N; i++) g += playRound({ arena: ARENAS[i % ARENAS.length], builds: [[], []], seed: i + 1 }).t;
const ms = performance.now() - t0; console.log(`${(ms / N).toFixed(1)} ms per round, ${(g * 1000 / ms).toFixed(0)}x real time`);
