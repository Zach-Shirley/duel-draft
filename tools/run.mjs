// Balance reports. Usage: node tools/run.mjs <bare|levels|lab|matches> [count] [salt]
// Big samples are split: "lab-part 400 <salt>" writes raw rounds to .shots/lab-<salt>.json, and "lab-report <tag>" merges them.
import fs from 'node:fs';
import { pool } from './pool.mjs';
import { CARDS } from '../src/rules/cards.js';
import { ARENAS } from '../src/rules/arenas.js';
const [, , what, countArg, saltArg] = process.argv, salt = +saltArg || 0, pc = x => (100 * x).toFixed(1) + '%', avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const out = []; const say = s => { out.push(s); console.log(s); }; const t0 = performance.now();
const arenas = R => {
  say('arena            rounds  seconds  curtain  falls/round  left-side wins');
  for (const a of ARENAS) { const r = R.filter(x => x.a === a.id); if (!r.length) continue; const d = r.filter(x => x.s >= 0); say(`${a.id.padEnd(16)} ${String(r.length).padStart(5)}  ${avg(r.map(x => x.t)).toFixed(1).padStart(6)}  ${pc(avg(r.map(x => +x.c))).padStart(7)}  ${avg(r.map(x => x.f)).toFixed(2).padStart(8)}  ${pc(d.filter(x => x.s === 0).length / d.length).padStart(9)}`); }
};
const summary = R => say(`rounds ${R.length}, average ${avg(R.map(x => x.t)).toFixed(1)} s, longest ${Math.max(...R.map(x => x.t)).toFixed(1)} s, reached curtain ${pc(avg(R.map(x => +x.c)))}, draws ${R.filter(x => x.w < 0).length}, never ended ${R.filter(x => x.x).length}, from 90% health to down in under 1 s: ${pc(avg(R.map(x => +(x.k < 1))))}, most shots at once ${Math.max(...R.map(x => x.m || 0))}`);

if (what === 'bare') { const R = await pool('bare', +countArg || 560, { salt }); summary(R); say(`accuracy ${pc(avg(R.flatMap(x => x.acc)))}, parries per round ${avg(R.map(x => x.par)).toFixed(1)}, of which caught ${pc(R.reduce((a, x) => a + x.ca, 0) / R.reduce((a, x) => a + x.par, 0))}`); arenas(R); }
if (what === 'levels') {
  for (const l of process.env.LEVEL ? [+process.env.LEVEL] : [2, 3, 4, 5]) {
    const R = await pool('bare', +countArg || 280, { salt, levels: [l, l - 1] });
    const M = await pool('match', Math.round((+countArg || 280) / 7), { salt, levels: [l, l - 1], styles: ['combos', 'combos'] });
    say(`level ${l} beats level ${l - 1}: ${pc(R.filter(x => x.w === 0).length / R.length)} of bare rounds (${R.length}), ${pc(M.filter(x => x.winner === 0).length / M.length)} of full matches (${M.length})`);
  }
}
if (what === 'lab-part') { const R = await pool('lab', +countArg || 400, { salt }); fs.mkdirSync('.shots', { recursive: true }); fs.writeFileSync(`.shots/lab-${salt}.json`, JSON.stringify(R)); }
if (what === 'lab' || what === 'lab-report') {
  const R = what === 'lab' ? await pool('lab', +countArg || 4000, { salt }) : fs.readdirSync('.shots').filter(f => f.startsWith(`lab-${countArg}`)).flatMap(f => JSON.parse(fs.readFileSync('.shots/' + f))); summary(R);
  const byN = {}; for (const r of R) (byN[r.n] ||= []).push(r);
  for (const n in byN) say(`  ${n} cards each: ${avg(byN[n].map(x => x.t)).toFixed(1)} s, sudden downs ${pc(avg(byN[n].map(x => +(x.k < 1))))}, curtain ${pc(avg(byN[n].map(x => +x.c)))}`);
  arenas(R);
  const c = {}, pairs = {};
  for (const r of R) { if (r.w < 0) continue; for (const i of [0, 1]) {
    const won = r.w === i ? 1 : 0, set = [...new Set(r.b[i])].filter(x => !r.b[1 - i].includes(x)).sort();
    for (const id of set) { const e = c[id] ||= [0, 0]; e[0] += won; e[1]++; }
    for (let a = 0; a < set.length; a++) for (let b = a + 1; b < set.length; b++) { const e = pairs[set[a] + ' + ' + set[b]] ||= [0, 0]; e[0] += won; e[1]++; }
  } }
  const rows = CARDS.map(k => { const e = c[k.id] || [0, 0]; return { id: k.id, win: e[0] / e[1], n: e[1] }; }).sort((a, b) => b.win - a.win);
  const se = r => 1.96 * Math.sqrt(0.25 / r.n);
  say(`\ncard win rate with equal random builds (50% is neutral; margin about ±${pc(se(rows[0]))})`);
  for (const r of rows) say(`${r.id.padEnd(18)} ${pc(r.win).padStart(6)}  n=${r.n}`);
  const P = Object.entries(pairs).map(([k, e]) => { const [a, b] = k.split(' + '); const exp = (c[a][0] / c[a][1]) + (c[b][0] / c[b][1]) - 0.5; return { k, n: e[1], win: e[0] / e[1], low: e[0] / e[1] - 1.64 * Math.sqrt(0.25 / e[1]), extra: e[0] / e[1] - exp }; }).filter(p => p.n >= Math.max(20, R.length / 250)).sort((a, b) => b.low - a.low);
  say('\nstrongest pairs (sorted by the cautious end of the estimate)'); for (const p of P.slice(0, 20)) say(`${p.k.padEnd(38)} ${pc(p.win)}  beyond the two cards alone ${pc(p.extra)}  n=${p.n}`);
  say('\nweakest pairs'); for (const p of P.slice().sort((a, b) => a.win - b.win).slice(0, 10)) say(`${p.k.padEnd(38)} ${pc(p.win)}  n=${p.n}`);
  if (process.env.RATE) fs.writeFileSync(new URL('../src/rules/ratings.js', import.meta.url), '// Measured by "node tools/run.mjs lab": points above or below an even win rate. Bots draft with these.\nexport const RATING = {\n' + rows.map(r => `  ${r.id}: ${((r.win - 0.5) * 50).toFixed(1)},`).join('\n') + '\n};\n');
  if (process.env.JSON_OUT) fs.writeFileSync(process.env.JSON_OUT, JSON.stringify(rows));
}
if (what === 'builds') {
  const { COMBOS } = await import('../src/rules/bot.js'); const x = (id, n) => Array(n).fill(id);
  const EXTRA = [['copycat', 'corkscrew'], ['riposte', 'trapdoor_drop'], ['thick_air', 'trapdoor_drop'], ['blood_price', 'splinter'], ['one_good_shot', 'rubber_rounds'], ['bloodhound', 'slow_burn'], ['big_presence', 'deep_breath'], ['copycat', 'stand_firm'], ['dead_level', 'watch_lantern'], ['riposte', 'understudy']];
  const DREAM = { 'Homing swarm': ['bloodhound', 'snowball', 'twin_barrel', 'copycat', 'slow_burn', 'deep_pockets'], 'Bounce house': ['rubber_rounds', 'rubber_rounds', 'trick_angle', 'trick_angle', 'splinter', 'twin_barrel'], 'Cannon': ['one_good_shot', 'one_good_shot', 'heavy_slug', 'quick_hands', 'last_word', 'cannonball'], 'Shotgun rush': ['grapeshot', 'close_quarters', 'close_quarters', 'fish_hook', 'light_feet', 'quick_hands'], 'Fortress': ['big_presence', 'thick_coat', 'stitches', 'understudy', 'barbed_cloak', 'thick_air'], 'Parry master': ['quick_wrist', 'quick_wrist', 'riposte', 'riposte', 'deep_breath', 'long_guard'], 'Bomb squad': ['powder_keg', 'firecracker', 'splinter', 'mortar', 'twin_barrel', 'sleeper_mines'], 'Bullet hose': ['hair_trigger', 'hair_trigger', 'deep_pockets', 'falling_props', 'slow_burn', 'blood_price'], 'Floating moon': ['moon_set', 'parasol', 'parasol', 'spring_heels', 'hot_stage', 'hot_stage'], 'Three stagehands': [...x('stagehand', 3), 'prop_crates', 'thick_coat', 'stitches'], 'Lantern guard': [...x('watch_lantern', 3), 'thick_air', 'riposte', 'quick_wrist'], 'Copy machine': [...x('copycat', 3), 'twin_barrel', 'heavy_slug', 'corkscrew'] };
  const pairs = [...COMBOS, ...EXTRA], [part, parts] = (process.env.PART || '0/1').split('/').map(Number), all = [...pairs.map(p => [p.join(' + '), p]), ...Object.entries(DREAM)].filter((_, i) => i % parts === part);
  const n = +countArg || 120, R = await pool('versus', all.length * n, { salt, list: all.map(a => a[1]) });
  for (const [i, [name, b]] of all.entries()) { const q = R.filter(r => r.b === i); say(`${pc(avg(q.map(r => +r.w))).padStart(6)}  ${b.length > 2 ? 'BUILD ' : 'pair  '}${name.padEnd(36)} ${avg(q.map(r => r.t)).toFixed(1)} s, sudden downs ${pc(avg(q.map(r => +(r.k < 1))))}  n=${q.length}`); }
}
if (what === 'ladder') {
  const { RIVALS } = await import('../src/page/rivals.js'); const only = process.env.LEVEL ? [+process.env.LEVEL || process.env.LEVEL] : ['newcomer', 1, 2, 3, 4];
  for (const l of only) for (const [i, v] of RIVALS.entries()) { if (i >= (+process.env.FIRST || 10)) break; const M = await pool('match', +countArg || 40, { salt: salt + i, levels: [l, v.level], styles: ['combos', v.style], start: [[], v.start], target: v.target, extra: +process.env.EXTRA || 0 }); say(`a ${l === 'newcomer' ? l : 'level-' + l} player beats ${String(i + 1).padStart(2)}. ${v.name.padEnd(15)} ${pc(M.filter(x => x.winner === 0).length / M.length).padStart(6)} of ${M.length} matches`); }
}
if (what === 'matches') {
  const M = await pool('match', +countArg || 300, { salt, target: +process.env.TARGET || undefined }); const all = M.flatMap(m => m.rounds);
  say(`matches ${M.length}, rounds per match ${avg(M.map(m => m.rounds.length)).toFixed(1)}, fighting time per match ${(avg(M.map(m => m.time)) / 60).toFixed(1)} min (longest ${(Math.max(...M.map(m => m.time)) / 60).toFixed(1)}), round ${avg(all.map(r => r.t)).toFixed(1)} s, longest round ${Math.max(...all.map(r => r.t)).toFixed(1)} s`);
  say(`winner of round 1 wins the match: ${pc(M.filter(m => m.rounds[0].w === m.winner).length / M.length)}`);
  for (const k of [2, 3]) { const b = M.filter(m => Math.max(...m.lead) >= k), back = b.filter(m => m.lead[1 - m.winner] >= k); say(`someone led by ${k}+: ${pc(b.length / M.length)} of matches; the trailing player came back to win ${pc(back.length / b.length)}`); }
  say(`went to the deciding round: ${pc(M.filter(m => Math.min(...m.score) === Math.max(...m.score) - 1).length / M.length)}, shut-outs ${pc(M.filter(m => Math.min(...m.score) === 0).length / M.length)}`);
  const w = [0, 0]; for (const r of all) if (r.w >= 0 && r.n[0] !== r.n[1]) w[+((r.n[0] > r.n[1]) === (r.w === 0))]++; say(`the player with more cards wins the round: ${pc(w[1] / (w[0] + w[1]))}`);
  const st = {}; for (const m of M) for (const i of [0, 1]) if (m.styles[0] !== m.styles[1]) { const e = st[m.styles[i]] ||= [0, 0]; e[0] += m.winner === i; e[1]++; }
  for (const k in st) say(`  drafting style ${k.padEnd(9)} wins ${pc(st[k][0] / st[k][1])} of ${st[k][1]}`);
  say(`first seat wins ${pc(M.filter(m => m.winner === 0).length / M.length)}, draws ${M.reduce((a, m) => a + m.draws, 0)}, never ended ${M.reduce((a, m) => a + m.stuck, 0)}, sudden downs ${pc(avg(all.map(r => +(r.kt < 1))))}`);
}
say(`(${((performance.now() - t0) / 1000).toFixed(0)} s to run)`);
if (process.env.OUT) fs.appendFileSync(process.env.OUT, '\n```\n' + out.join('\n') + '\n```\n');
