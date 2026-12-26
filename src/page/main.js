import { CARDS, CARD, buildStats, cardLines, effectLines, beforeAfter } from '../rules/cards.js';
import { ARENAS, ARENA } from '../rules/arenas.js';
import { createRound, step, DT } from '../rules/engine.js';
import { makeBot, botThink, resetBot, choose, worksWith, LEVELS } from '../rules/bot.js';
import { createMatch, nextArena, offerFor, pick, roundDone, swapped, RULES } from '../rules/match.js';
import { makeRng } from '../rules/rng.js';
import { save, store, wipe } from './save.js';
import { icon } from './icons.js';
import * as snd from './sound.js';
import * as inp from './input.js';
import { initDraw, draw, drawIdle, effects, resetDraw, pace, setLooks, setBuilds, drawMask, toWorld, TEAM } from './draw.js';
import { picture, duo, AW, AH } from './art.js';
import { RIVALS, BOT_LOOK } from './rivals.js';
import { touchOnly, upright, initTouch, showTouch, clearTouch, fillScreen, leaveFull } from './touch.js';

const $ = s => document.querySelector(s), screen = $('#screen'), hud = $('#hud'), toastEl = $('#toast');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let G = null;            // the duel in progress
let mode = 'menu';       // menu | intro | fight | after | draft | paused | end | lost
let idleArena = ARENAS[Math.floor(Math.random() * ARENAS.length)], backTo = home, toastT = 0;
// A phone plays by touch unless a gamepad was chosen
const solo = () => (touchOnly && !save.quick.device.startsWith('pad') ? 'touch' : save.quick.device), pair = () => (touchOnly && save.two.join() === 'keysL,keysR' ? ['touch', 'pad0'] : save.two);
const byTouch = () => !!G && G.dev.includes('touch');

// ------------------------------------------------------------ screen helpers
function show(html, clear) { binding = null; tip.className = tipKey = ''; screen.innerHTML = touchOnly ? html.replaceAll(' autofocus', '') : html; screen.className = 'on' + (clear ? ' clear' : ''); screen.scrollTop = 0; paintMasks(); paintArt(); const f = screen.querySelector('[autofocus]'); if (f) f.focus({ preventScroll: true }); }
function hide() { binding = null; screen.className = ''; screen.innerHTML = ''; }
function toast(s) { toastEl.textContent = s; toastEl.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.className = ''; }, 2200); }
function paintMasks() { screen.querySelectorAll('canvas[data-mask]').forEach(c => { const k = +c.dataset.big || 1; c.width = c.height = 144 * k; const x = c.getContext('2d'); x.translate(72 * k, 82 * k); drawMask(x, c.dataset.mask, c.dataset.color, +c.dataset.face || 1, 40 * k); }); }
const maskTag = (m, color, extra = '') => `<canvas data-mask="${m}" data-color="${color}" ${extra}></canvas>`;
screen.addEventListener('click', e => { snd.wake(); const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; snd.play('tap'); acts[b.dataset.do]?.(b.dataset.v, b); });
screen.addEventListener('change', e => { const b = e.target.closest('[data-ch]'); if (b) acts[b.dataset.ch]?.(b.type === 'checkbox' ? b.checked : b.value, b); });
screen.addEventListener('input', e => { if (e.target.dataset.ch === 'volume') acts.volume(e.target.value); });

// Card pictures are painted when they come into view, a few at a time, so a long list opens at once
const seen = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); if (!wanted.length) requestAnimationFrame(paintSome); wanted.push(e.target); } }, { rootMargin: '300px' }), wanted = [];
function paintOne(c) { const k = +c.dataset.k; c.width = AW * k; c.height = AH * k; c.getContext('2d').drawImage(picture(c.dataset.art, k), 0, 0); }
function paintSome() { const t = performance.now(); while (wanted.length && performance.now() - t < 9) { const c = wanted.shift(); if (c.isConnected) paintOne(c); } if (wanted.length) requestAnimationFrame(paintSome); }
function paintArt() { seen.disconnect(); wanted.length = 0; screen.querySelectorAll('canvas[data-art]').forEach(c => (c.dataset.k > 1 ? paintOne(c) : seen.observe(c))); }
const RARE = ['', 'Common', 'Uncommon', 'Rare'], calm = matchMedia('(prefers-reduced-motion:reduce)');
function cardHtml(id, { key, build, tag = 'button', small, foot = '', unseen, attrs = '' } = {}) {
  const c = CARD[id]; let lines; const q = small ? 1 : 1.5;
  if (build) { const a = buildStats(build), b = buildStats([...build, id]); lines = compare(a, b, c); } else { const l = cardLines(c); lines = [...l.good.map(x => ['good', x]), ...l.bad.map(x => ['bad', x])]; }
  const mates = build ? worksWith(id).filter(x => build.includes(x)) : [];
  return `<${tag} class="card ${c.kind} r${c.rare} ${small ? 'small' : ''} ${unseen ? 'unseen' : ''}" ${attrs}><span class="art"><canvas aria-hidden="true" data-art="${id}" data-k="${q}" width="${AW}" height="${AH}"></canvas>${key ? `<span class="key">${key}</span>` : ''}<span class="gems" role="img" aria-label="${RARE[c.rare]}" title="${RARE[c.rare]}">${'<i></i>'.repeat(c.rare)}</span><strong>${c.name}</strong></span><span class="bd"><span class="tx">${c.text}</span>${c.but ? `<span class="tx but">But ${c.but}</span>` : ''}${mates.length ? `<span class="pair">Works with ${mates.slice(0, 2).map(x => CARD[x].name).join(', ')}</span>` : ''}<ul>${lines.map(([k, s]) => `<li class="${k}">${s}</li>`).join('')}</ul>${foot}</span></${tag}>`;
}
const said = c => c.text + (c.but ? ` But ${c.but}` : '');
const SHOW = { hp: ['Health', 1, 0], dmg: ['Damage', 1, 0], count: ['Shots at once', 1, 0], ammo: ['Ammo', 1, 0], reload: ['Reload', -1, 1, 's'], fireGap: ['Time between shots', -1, 2, 's'], shotSpeed: ['Shot speed', 1, 0], shotSize: ['Shot size', 1, 0], range: ['Shot flight time', 1, 0, '%', 100], shotGrav: ['Shot drop', -1, 0, '%', 100], accel: ['Acceleration', 1, 0, '%', 100], spread: ['Spread', -1, 0, '', 100], knock: ['Knockback', 1, 1, 'x'], parryCd: ['Parry cooldown', -1, 1, 's'], parryWin: ['Parry window', 1, 2, 's'], speed: ['Move speed', 1, 0], jump: ['Jump', 1, 0], airJumps: ['Air jumps', 1, 0], size: ['Body size', -1, 0, '%', 100] };
function compare(a, b, c) {
  const e = effectLines(c), out = [...e.good.map(x => ['good', x]), ...e.bad.map(x => ['bad', x])]; for (const k in SHOW) { if (!(k in c.add) && !(k in c.mul)) continue; const [n, dir, dp, u = '', m = 1] = SHOW[k], t = beforeAfter(a[k], b[k], dp, m); if (!t) { out.push(['dim', `${n} already at its limit`]); continue; } out.push([(b[k] - a[k]) * dir > 0 ? 'good' : 'bad', `${n} ${t[0]}${u} → ${t[1]}${u}`]); }
  return out.sort((x, y) => (x[0] === 'bad') - (y[0] === 'bad'));
}
const count = ids => { const m = new Map(); for (const id of ids) m.set(id, (m.get(id) || 0) + 1); return [...m]; };
const chips = ids => `<div class="chips">${count(ids).map(([id, n]) => { const l = cardLines(CARD[id]); return `<span class="chip ${CARD[id].kind}" title="${esc(CARD[id].name + ': ' + [said(CARD[id]), ...l.good, ...l.bad].filter(Boolean).join(' · '))}">${icon(id)}${n > 1 ? `<em>${n}</em>` : ''}</span>`; }).join('')}</div>`;

// ------------------------------------------------------------ menus
function home() {
  mode = 'menu'; G = null; hud.hidden = true; backTo = home; leaveFull();
  const s = save.going;
  show(`<div class="wrap home"><div><h1>Duel Draft</h1><p>Two duelists, one stage. Lose a round and you draft an upgrade. Cards stack until it gets silly.</p>
  <div class="menu">${s ? `<button class="main" data-do="resume" autofocus>Continue duel (${s.score[0]}–${s.score[1]})</button>` : ''}<button class="${s ? '' : 'main'}" data-do="ladder" ${s ? '' : 'autofocus'}>Solo ladder</button><button data-do="quick">Quick duel</button><button data-do="two">Two players</button><button data-do="cards">Card collection</button><button data-do="lab">Card lab</button><div class="row"><button data-do="help">How to play</button><button data-do="settings">Settings</button></div></div></div>
  <canvas class="duo" width="640" height="420" aria-hidden="true"></canvas></div>`);
}
// Title screen: the two duelists change builds every few seconds
const DUOS = ['roller_skates running_shot slow_burn', 'big_presence thick_coat cannonball', 'spring_heels light_feet hair_trigger', 'barbed_cloak riposte powder_keg', 'parasol moon_set twin_barrel', 'glass_bell stitches grapeshot', 'watch_lantern long_guard mortar', 'cold_snap wall_lizard deep_pockets', 'understudy shove_off heavy_slug', 'copycat vanishing_act bloodhound'].map(x => x.split(' '));
function paintDuo(now) { const el = screen.querySelector('canvas.duo'); if (!el || !el.offsetWidth) return; const c = el.getContext('2d'), t = calm.matches ? 1 : now / 1000, n = Math.floor(t / 3.2), g = c.createRadialGradient(320, 220, 10, 320, 220, 205); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 640, 420); g.addColorStop(0, 'rgba(216,54,74,.35)'); g.addColorStop(1, 'rgba(216,54,74,0)'); c.fillStyle = g; c.fillRect(0, 0, 640, 420); c.setTransform(2, 0, 0, 2, 0, 0); duo(c, [DUOS[(n + (n % 2)) % 10], DUOS[(n + 1 - (n % 2) + 4) % 10]], t); }
function ladder() {
  backTo = home; const n = save.ladder;
  show(`<div class="wrap"><h2>Solo ladder</h2><p class="dim">Beat each rival to meet the next. The first two duels go to 3 rounds, the rest to ${RULES.target}. Lose one and your next try starts with an extra card.</p><div class="rivals">${RIVALS.map((r, i) => `<button class="rival ${i === n ? 'on' : ''}" data-do="rival" data-v="${i}" ${i > n ? 'disabled' : ''} ${i === Math.min(n, 9) ? 'autofocus' : ''}>${maskTag(r.mask, r.color)}<span>${i + 1}. ${r.name}</span><small>${i < n ? 'Beaten' : i > n ? 'Locked' : LEVELS[r.level].name}</small></button>`).join('')}</div>
  <p>${n < 10 ? `<b>${RIVALS[n].name}.</b> ${RIVALS[n].line}` : 'You beat the whole ladder. Any rival will take a rematch.'}</p><div class="row"><label class="dim">Controls ${deviceSelect('quickDevice', solo())}</label><button data-do="home">Back</button></div></div>`);
}
const deviceSelect = (ch, v, x = '') => `<select data-ch="${ch}" ${x}>${Object.entries(inp.DEVICES).map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
const targetSelect = () => `<select data-ch="target">${[3, 5, 7].map(n => `<option ${n === save.target ? 'selected' : ''} value="${n}">First to ${n} rounds</option>`).join('')}</select>`;
function quick() {
  backTo = home;
  show(`<div class="wrap narrow"><h2>Quick duel</h2><p class="dim">One match against the computer.</p><h3>Opponent</h3><div class="row">${[0, 1, 2, 3, 4, 5].map(l => `<button class="${save.quick.level === l ? 'on' : ''}" data-do="level" data-v="${l}">${LEVELS[l].name}</button>`).join('')}</div><h3>Match</h3><div class="row">${targetSelect()}${deviceSelect('quickDevice', solo())}</div><div class="row" style="margin-top:22px"><button class="main" data-do="startQuick" autofocus>Start duel</button><button data-do="home">Back</button></div></div>`);
}
function two() {
  backTo = home;
  show(`<div class="wrap narrow"><h2>Two players</h2><p class="dim">${touchOnly ? 'One of you plays on the screen, the other with a gamepad paired to this phone. Two gamepads work too.' : `Share one keyboard, or plug in gamepads. Keyboard players' pistols point at the opponent on their own; timing, arc and lead are up to you.`}</p><h3>Controls</h3><div class="set"><label>Red player</label>${deviceSelect('dev', pair()[0], 'data-v="0"')}<label>Blue player</label>${deviceSelect('dev', pair()[1], 'data-v="1"')}<label>Match</label>${targetSelect()}</div>${keysTable(pair())}<p class="dim">Gamepads found: ${inp.padCount()}. Press a button on a gamepad to wake it.</p><div class="row" style="margin-top:16px"><button class="main" data-do="startTwo" autofocus>Start duel</button><button data-do="home">Back</button></div></div>`);
}
const keysTable = ds => `<div class="builds">${ds.map((d, i) => `<div class="panel"><b style="color:${TEAM[i]}">${inp.DEVICES[d]}</b>${keysFor(d)}</div>`).join('')}</div>`;
function keysFor(d) {
  if (d === 'touch') return '<div class="keys"><kbd>Left thumb</kbd><span>Drag to move. Push up to jump, pull down to drop through boards</span><kbd>Fire</kbd><span>Hold to shoot at your opponent. Drag from it to aim yourself</span><kbd>Jump</kbd><span>Again in the air, or off walls</span><kbd>Parry</kbd><span>Tap just before a shot lands</span></div>';
  if (d.startsWith('pad')) return '<div class="keys"><kbd>Left stick</kbd><span>Move, down to drop</span><kbd>A</kbd><span>Jump</span><kbd>Right stick</kbd><span>Aim</span><kbd>RT / RB</kbd><span>Fire</span><kbd>LT / LB</kbd><span>Parry</span></div>';
  const k = inp.keysOf(d), n = inp.keyName, r = (a, b) => `<span>${a}</span><span>${b}</span>`;
  return `<div class="keys">${r(`<kbd>${n(k.left)}</kbd> <kbd>${n(k.right)}</kbd>`, 'Move')}${r(`<kbd>${n(k.jump)}</kbd>${d === 'mouse' ? ' <kbd>Space</kbd>' : ''}`, 'Jump, again in the air, or off walls')}${r(`<kbd>${n(k.down)}</kbd>`, 'Drop through boards, fall faster')}${d === 'mouse' ? r('<kbd>Mouse</kbd> <kbd>Left click</kbd>', 'Aim and fire (hold to repeat)') + r(`<kbd>Right click</kbd> <kbd>${n(k.parry)}</kbd>`, 'Parry') : r(`<kbd>${n(k.fire)}</kbd>`, 'Fire') + r(`<kbd>${n(k.parry)}</kbd>`, 'Parry') + r(`<kbd>${n(k.up)}</kbd> <kbd>${n(k.low)}</kbd>`, 'Aim higher or lower')}</div>`;
}
function help(first) {
  const go = first === true;
  show(`<div class="wrap narrow"><h2>How to play</h2><div class="panel">${keysFor(G ? G.dev[0] || 'mouse' : solo())}</div>${go ? '<p>Shoot the other duelist until their health runs out. Lose a round and you draft a card that makes you stronger.</p>' : `<p><b>Parry.</b> For a fifth of a second you catch any shot and send it where you aim. A catch cuts the wait in half. A miss leaves you unable to fire for a moment.</p><p><b>Draft.</b> The loser of each round picks a card. Cards add up: additions first, then percentages. Two behind? You choose from five.</p><p><b>Curtain.</b> After 28 seconds it closes in from both sides and healing stops.</p><p><b>Fair play.</b> No burst can take more than 60% of your health within half a second. Falling off costs 18 and drops you back in.</p>`}<div class="row" style="margin-top:14px"><button class="main" data-do="${go ? 'helpGo' : 'back'}" autofocus>${go ? 'Start' : 'Back'}</button></div></div>`);
}
function settings() {
  show(`<div class="wrap narrow"><h2>Settings</h2><div class="set panel"><label for="vol">Sound</label><span class="row"><input id="vol" type="range" min="0" max="1" step="0.05" value="${save.sound}" data-ch="volume"><button data-do="mute">${save.mute ? 'Unmute' : 'Mute'}</button></span><label for="sh">Screen shake</label><input id="sh" type="checkbox" data-ch="shake" ${save.shake ? 'checked' : ''}><label for="fo">Camera follows the duel</label><input id="fo" type="checkbox" data-ch="follow" ${save.follow ? 'checked' : ''}><label for="fl">Bright flashes</label><input id="fl" type="checkbox" data-ch="flash" ${save.flash ? 'checked' : ''}></div>
  <h3>Keys</h3><div class="stack">${['mouse', 'keysL', 'keysR'].map(d => `<div class="panel"><b>${inp.DEVICES[d]}</b><div class="row" style="margin-top:8px">${Object.entries(inp.keysOf(d)).map(([a, c]) => `<button data-do="bind" data-v="${d}:${a}" style="padding:6px 11px;font-size:14px">${inp.ACTIONS[a]}: ${inp.keyName(c)}</button>`).join('')}</div></div>`).join('')}</div>
  <div class="row" style="margin-top:16px"><button class="main" data-do="back" autofocus>Back</button><button data-do="resetKeys">Reset keys</button><button data-do="wipe">Erase progress</button></div></div>`);
}
let filter = 'all';
function cards() {
  backTo = home; const seen = Object.keys(save.cards).length;
  show(`<div class="wrap"><div class="row" style="justify-content:space-between"><h2>Card collection</h2><button data-do="home">Back</button></div><p class="dim">You have drafted ${seen} of ${CARDS.length}. Every card is available from the start.</p><div class="row" style="margin:12px 0">${['all', 'shots', 'defence', 'movement', 'arena'].map(k => `<button class="${k === filter ? 'on' : ''}" data-do="filter" data-v="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div><div class="grid">${CARDS.filter(c => filter === 'all' || c.kind === filter).map(c => { const r = save.cards[c.id]; return cardHtml(c.id, { tag: 'div', small: true, unseen: !r, foot: `<span class="dim" style="font-size:12.500px">${r ? `Drafted ${r[0]} times, won ${r[1]} matches` : 'Not drafted yet'}</span>` }); }).join('')}</div></div>`);
}
const lab = { side: 0, b: [[], []], level: 3 };
function labScreen(keep) {
  const y = keep ? screen.scrollTop : 0; backTo = home; if (save.lab) Object.assign(lab, save.lab);
  show(`<div class="wrap"><div class="row" style="justify-content:space-between"><h2>Card lab</h2><button data-do="home">Back</button></div><p class="dim">Give both sides any cards and try the combination. Nothing here counts toward your record.</p><div class="builds">${[0, 1].map(i => `<div class="panel" style="border-color:${lab.side === i ? TEAM[i] : 'var(--line)'}"><div class="row" style="justify-content:space-between"><b style="color:${TEAM[i]}">${i ? 'Opponent' : 'You'}</b><span class="row"><button data-do="labSide" data-v="${i}" class="${lab.side === i ? 'on' : ''}" style="padding:6px 12px">Add here</button><button data-do="labClear" data-v="${i}" style="padding:6px 12px">Clear</button></span></div>${chips(lab.b[i])}</div>`).join('')}</div><div class="row" style="margin:14px 0">${[0, 1, 2, 3, 4, 5].map(l => `<button class="${lab.level === l ? 'on' : ''}" data-do="labLevel" data-v="${l}">${LEVELS[l].name}</button>`).join('')}<button class="main" data-do="labGo">Try it</button></div><div class="grid">${CARDS.map(c => cardHtml(c.id, { small: true, attrs: `data-do="labAdd" data-v="${c.id}"` })).join('')}</div></div>`);
  screen.scrollTop = y;
}

// ------------------------------------------------------------ a match
// cfg: { kind: ladder|quick|two|lab, dev:[device|null,...], level, style, names, looks, target, start, opening, rival }
function begin(cfg, resume) {
  const seed = resume ? resume.seed : (Math.random() * 2 ** 31) | 0;
  if (touchOnly) { cfg = { ...cfg, dev: cfg.dev.map(d => (d === 'mouse' ? 'touch' : d)) }; } else if (!inp.DEVICES.touch) cfg = { ...cfg, dev: cfg.dev.map(d => (d === 'touch' ? 'mouse' : d)) };
  G = { ...cfg, cfg, seed, m: createMatch({ seed, target: cfg.target, start: cfg.start, opening: cfg.opening }) }; if (!resume) for (let k = 0; k < (cfg.extra || 0); k++) G.m.picks.unshift(0);
  if (resume) { Object.assign(G.m, { builds: resume.builds, score: resume.score, round: resume.round, picks: resume.picks, bag: resume.bag.map(id => ARENA[id]) }); G.m.rng = makeRng(seed + resume.round * 97 + resume.picks.length); }
  if (byTouch()) fillScreen(); G.rng = makeRng(seed ^ 991); G.bots = cfg.dev.map(d => (d ? null : makeBot(cfg.level, G.rng))); setLooks(cfg.looks);
  if (!save.help && cfg.dev[0]) { hide(); hud.hidden = true; mode = 'menu'; help(true); return; }
  next();
}
const me = (kind, extra) => ({ kind, dev: [solo(), null], names: ['You', extra.names1], looks: [{ mask: 'plain', color: TEAM[0] }, extra.look], opening: RULES.opening, start: [[], []], target: save.target, ...extra });
function keep() { if (G.kind === 'lab') return; const m = G.m; save.going = m.over ? null : { cfg: G.cfg, seed: G.seed, builds: m.builds, score: m.score, round: m.round, picks: m.picks, bag: m.bag.map(a => a.id) }; store(); }
function next() {
  const m = G.m; keep(); clearTouch();
  if (m.picks.length) return draft(m.picks[0]);
  hide(); inp.clearHeld(); inp.resetAim(); resetDraw(); G.x0 = undefined;
  G.arena = nextArena(m); G.st = createRound({ arena: G.arena, builds: m.builds, seed: G.seed + m.round * 131, swap: swapped(m) });
  setBuilds(G.st, m.builds); G.st.players.forEach((p, i) => { p.bot = !G.dev[i] || (G.dev[0] && G.dev[1]); }); G.bots.forEach(b => b && resetBot(b));
  G.wait = 1.5; G.after = 0; G.freeze = 0; mode = 'intro'; drawHud(); snd.play('card');
}
function drawHud() {
  const m = G.m; hud.hidden = false;
  hud.innerHTML = `<div class="top">${[0, 1].map(i => `${i ? `<div class="score">${m.score[0]} – ${m.score[1]}<small>first to ${m.target}</small></div>` : ''}<div class="side${i}" style="--c:${G.looks[i].color}"><div class="who"><span>${esc(G.names[i])}</span><span class="hp"></span></div><div class="bar"><b></b><i></i></div>${chips(m.builds[i])}</div>`).join('')}</div>`;
  G.bars = [0, 1].map(i => ({ i: hud.querySelector(`.side${i} i`), b: hud.querySelector(`.side${i} b`), t: hud.querySelector(`.side${i} .hp`), v: -1 })); tickHud();
}
function tickHud() { G.st.players.forEach((p, i) => { const b = G.bars[i], v = Math.ceil(p.hp); if (v === b.v) return; b.v = v; const s = `scaleX(${Math.max(0, p.hp / p.maxHp)})`; b.i.style.transform = b.b.style.transform = s; b.t.textContent = v; }); }

function tick() {      // one 60th of a second
  if (mode === 'intro') { G.wait -= DT; if (G.wait <= 0) { mode = 'fight'; snd.play('go'); } return; }
  if (mode === 'after') { G.after -= DT; if (G.after <= 0) endRound(); return; }
  if (mode !== 'fight') return;
  if (G.freeze > 0) { G.freeze--; return; }
  const st = G.st; st.ev.length = 0;
  step(st, [0, 1].map(i => (G.bots[i] ? botThink(G.bots[i], st, i) : inp.read(G.dev[i], st, i))));
  for (const e of st.ev) { snd.play(e.k, e); if (e.k === 'hit') G.freeze = Math.max(G.freeze, e.n > 55 ? 5 : e.n > 30 ? 3 : 1); if (e.k === 'caught') G.freeze = 4; }
  effects(st.ev, st); tickHud(); coach();
  if (st.over) { mode = 'after'; G.after = 1.5; snd.play('clap', { n: 45 }); }
}
// One short prompt at a time during a new player's first fights. Each goes away once they have done it.
const tip = document.createElement('div'); tip.id = 'tip'; tip.setAttribute('role', 'status'); $('#stage').append(tip); let tipKey = '';
function coach() {
  const p = G.st.players[0], d = G.dev[0], L = save.learnt; let t = '';
  if (mode === 'fight' && d && !G.dev[1] && G.kind !== 'lab' && !L.done) {
    if (!L.move && Math.abs(p.x - (G.x0 ??= p.x)) > 160) L.move = 1; if (!L.fire && p.stats.shots >= 3) L.fire = 1; if (!L.parry && p.stats.parries >= 2) L.parry = 1; if (L.move && L.fire && L.parry) { L.done = 1; store(); }
    const pad = d.startsWith('pad'), k = pad || d === 'touch' ? null : inp.keysOf(d), n = inp.keyName;
    if (!L.move) t = d === 'touch' ? 'Drag on the left to move. Tap Jump to jump, and again in the air.' : pad ? 'Left stick moves. A jumps, and again in the air.' : `${n(k.left)} and ${n(k.right)} move. ${n(k.jump)} jumps, and again in the air.`;
    else if (!L.fire) t = d === 'touch' ? 'Hold Fire to shoot.' : pad ? 'Right stick aims. RT fires.' : d === 'mouse' ? 'Aim with the mouse. Hold left click to fire.' : `Hold ${n(k.fire)} to fire.`;
    else if (!L.parry) t = (d === 'touch' ? 'Tap Parry' : pad ? 'Press LT' : d === 'mouse' ? 'Right click' : `Press ${n(k.parry)}`) + ' just before a shot reaches you to send it back.';
  }
  if (t !== tipKey) { tipKey = t; if (t) tip.textContent = t; tip.className = t ? 'on' : ''; }
}
function endRound() {
  const m = G.m, w = G.st.winner; roundDone(m, w, { arena: G.arena.id, t: G.st.t });
  if (w < 0) toast('Dead even. Play it again.');
  if (m.over) return finish();
  next();
}
function draft(who) {
  mode = 'draft'; const m = G.m, bot = G.bots[who], offer = offerFor(m, who); G.offer = offer; G.sel = 0; G.who = who; snd.play('card');
  const first = m.round === 0, both = `<div class="builds">${[0, 1].map(i => `<div class="panel"><b style="color:${G.looks[i].color}">${esc(G.names[i])}</b> <span class="dim">${m.score[i]} won</span>${m.builds[i].length ? chips(m.builds[i]) : '<p class="dim">No cards yet</p>'}</div>`).join('')}</div>`;
  if (bot) {
    const id = choose(offer, m.builds[who], m.builds[1 - who], G.rng, LEVELS[G.level].draft, G.style); G.botPick = id;
    show(`<div class="wrap" style="text-align:center"><h2>${esc(G.names[who])} drafts ${CARD[id].name}</h2><p class="dim" style="margin:0 auto">${first ? 'Opening card' : 'Chosen from ' + offer.length}</p><div class="cards deal">${cardHtml(id, { tag: 'div', build: m.builds[who], attrs: fly.firstChild ? 'style="--i:4"' : '' })}</div><button class="main" data-do="botOk" autofocus>Fight</button></div>`, true); return;
  }
  const human2 = G.dev[0] && G.dev[1];
  show(`<div class="wrap" style="text-align:center"><h2 style="color:${G.looks[who].color}">${human2 ? esc(G.names[who]) + ', pick' : 'Pick'} ${first ? 'your opening card' : 'an upgrade'}</h2><p class="dim" style="margin:0 auto">${m.picks.length > 2 && first ? 'A little help after last time: you get an extra card. ' : first ? 'After this, only the loser of a round drafts. ' : `Score ${m.score[0]}–${m.score[1]}. ${offer.length > RULES.offer ? 'Behind, so one extra choice. ' : ''}`}${G.dev[who] === 'touch' ? 'Tap a card.' : `Click a card or press 1–${offer.length}.`}</p><div class="cards deal">${offer.map((id, i) => cardHtml(id, { key: G.dev[who] === 'touch' ? '' : i + 1, build: m.builds[who], attrs: `data-do="take" data-v="${i}" style="--i:${i}"` })).join('')}</div>${both}</div>`, true);
  G.ready = performance.now() + (G.dev[who] === 'touch' ? 600 : 250);   // thumbs may still be tapping Fire
}
// The picked card flies up to its owner's build; the others drop away. Decoration only: the match has already moved on.
const fly = document.createElement('div'); fly.id = 'fly'; fly.setAttribute('aria-hidden', 'true'); $('#stage').append(fly);
function flyCards(i, side) {
  const all = [...screen.querySelectorAll('.cards.deal .card')]; fly.textContent = ''; if (!all.length || calm.matches || !fly.animate) return; const box = fly.getBoundingClientRect(), port = innerHeight > innerWidth;
  const items = all.map((el, n) => ({ n, el, r: el.getBoundingClientRect() })).filter(q => q.r.bottom > 0 && q.r.top < innerHeight);
  for (const { n, el, r } of items) {
    const d = document.createElement('div'); d.className = el.className.replace('sel', '') + ' flying'; d.append(...el.childNodes); d.style.cssText = `left:${r.left - box.left}px;top:${r.top - box.top}px;width:${r.width}px;height:${r.height}px`; fly.append(d); let a;
    if (n === i) { const tx = (side ? box.width * 0.86 : box.width * 0.14) - (r.left - box.left + r.width / 2), ty = box.height * (port ? 0.05 : 0.1) - (r.top - box.top + r.height / 2); d.classList.add('won'); a = d.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-14px) scale(1.13)', opacity: 1, offset: 0.3, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: `translate(${tx}px,${ty}px) scale(.1) rotate(${side ? 9 : -9}deg)`, opacity: 0.7 }], { duration: 640, easing: 'cubic-bezier(.2,.9,.3,1)' }); }
    else a = d.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${60 + n * 12}px) rotate(${(n - i) * 7}deg) scale(.9)`, opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' });
    a.onfinish = () => { d.remove(); if (n === i) { const c = [...hud.querySelectorAll(`.side${side} .chip`)].at(-1); c?.animate([{ transform: 'scale(2.1)', filter: 'brightness(2.2)' }, { transform: 'none', filter: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' }); } };
  }
}
function take(i) {
  if (mode !== 'draft' || !G.offer || performance.now() < (G.ready || 0)) return; const m = G.m, id = G.bots[G.who] ? G.botPick : G.offer[i]; if (!id) return;
  pick(m, G.who, id); m.picks.shift(); if (!G.bots[G.who] && G.kind !== 'lab') { const r = save.cards[id] ||= [0, 0]; r[0]++; }
  G.offer = null; snd.play('pick'); flyCards(G.bots[G.who] ? 0 : i, G.who); next();
}
function finish() {
  mode = 'end'; const m = G.m, w = m.winner, human2 = G.dev[0] && G.dev[1], won = !human2 && w === 0;
  if (G.kind !== 'lab') { for (const i of [0, 1]) if (!G.bots[i] && w === i) for (const id of new Set(m.builds[i])) (save.cards[id] ||= [1, 0])[1]++; if (!human2) save.record[won ? 'won' : 'lost']++; if (G.kind === 'ladder' && G.rival === save.ladder) { if (won) save.ladder++; else save.tries[G.rival] = (save.tries[G.rival] || 0) + 1; } }
  keep(); snd.play('clap', { n: 110 }); hud.hidden = true; resetDraw(); G.st.shots.length = 0; paint(DT);
  const nextR = G.kind === 'ladder' && won && RIVALS[G.rival + 1];
  show(`<div class="wrap" style="text-align:center"><h1 style="color:${G.looks[w].color}">${human2 || !won ? esc(G.names[w]) + ' wins' : 'You win'}</h1><p style="margin:0 auto">${m.score[0]}–${m.score[1]} over ${m.round} rounds${G.kind === 'ladder' && won && !nextR ? '. That is the whole ladder.' : ''}</p><div class="builds" style="text-align:left">${[0, 1].map(i => `<div class="panel"><b style="color:${G.looks[i].color}">${G.names[i] === 'You' ? 'Your' : esc(G.names[i]) + '’s'} build</b>${chips(m.builds[i])}<div class="lines" style="margin-top:8px">${count(m.builds[i]).map(([id, n]) => `<span>${CARD[id].name}${n > 1 ? ' ×' + n : ''}</span>`).join('') || '<span class="dim">No cards</span>'}</div></div>`).join('')}</div><div class="row" style="justify-content:center;margin-top:20px">${nextR ? `<button class="main" data-do="rival" data-v="${G.rival + 1}" autofocus>Face ${nextR.name}</button>` : ''}<button class="${nextR ? '' : 'main'}" data-do="again" ${nextR ? '' : 'autofocus'}>Rematch</button><button data-do="leave">${G.kind === 'lab' ? 'Card lab' : G.kind === 'ladder' ? 'Ladder' : 'Menu'}</button></div></div>`, true);
}
function pause() {
  if (!['fight', 'intro', 'after'].includes(mode)) return; G.was = mode; mode = 'paused'; inp.clearHeld(); clearTouch(); if (G.st) draw(G.st, 0, { quiet: true }); /* the same picture without its big words */ backTo = pauseScreen; pauseScreen(); snd.sleep();
}
function pauseScreen() {
  if (byTouch() && upright()) { show(`<div class="wrap narrow turn"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 8h20a4 4 0 0 1 4 4v40a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4zM29 50h6M54 24c4 5 4 12 0 17M54 41l1-6M54 41l-6-1"/></svg><h2>Turn your phone sideways</h2><p class="dim">The duel is paused. If the picture does not turn, switch off your phone's rotation lock.</p><div class="row"><button data-do="quit">Leave duel</button></div></div>`, true); return; }
  show(`<div class="wrap narrow"><h2>Paused</h2><div class="builds">${[0, 1].map(i => `<div class="panel"><b style="color:${G.looks[i].color}">${esc(G.names[i])}</b>${count(G.m.builds[i]).map(([id, n]) => { const l = cardLines(CARD[id]); return `<p style="font-size:14px"><b>${CARD[id].name}${n > 1 ? ' ×' + n : ''}</b> <span class="dim">${[said(CARD[id]), [...l.good, ...l.bad].join(', ')].filter(Boolean).join(' ')}</span></p>`; }).join('') || '<p class="dim">No cards yet</p>'}</div>`).join('')}</div><div class="row" style="margin-top:18px"><button class="main" data-do="unpause" autofocus>Resume</button><button data-do="help">How to play</button><button data-do="settings">Settings</button><button data-do="mute">${save.mute ? 'Unmute' : 'Mute'}</button><button data-do="quit">Leave duel</button></div><p class="dim" style="font-size:14px">Leaving keeps the match as it stood before this round.</p></div>`, true);
}
let binding = null;
const acts = {
  home, ladder, quick, two, cards, help: () => help(), settings, back: () => backTo(),
  resume: () => begin(save.going.cfg, save.going),
  rival: v => { const i = +v, r = RIVALS[i]; begin(me('ladder', { rival: i, level: r.level, style: r.style, names1: r.name, look: { mask: r.mask, color: r.color }, start: [[], r.start.slice()], target: r.target || RULES.target, extra: Math.min(2, i === save.ladder ? save.tries[i] || 0 : 0) })); },
  level: v => { save.quick.level = +v; store(); quick(); },
  startQuick: () => { const l = save.quick.level; begin(me('quick', { level: l, style: 'combos', names1: LEVELS[l].name, look: { mask: BOT_LOOK[l], color: TEAM[1] } })); },
  startTwo: () => { const two = pair(); if (two[0] === two[1]) return toast('Each player needs different controls.'); if (touchOnly && two.some(d => d.startsWith('pad') && inp.padCount() <= +d.slice(3))) return toast('Press a button on the gamepad to wake it first.'); begin({ kind: 'two', dev: two.slice(), level: 3, style: 'combos', names: ['Red', 'Blue'], looks: [{ mask: 'plain', color: TEAM[0] }, { mask: 'moon', color: TEAM[1] }], opening: RULES.opening, start: [[], []], target: save.target }); },
  quickDevice: v => { save.quick.device = v; store(); }, target: v => { save.target = +v; store(); }, dev: (v, el) => { save.two = pair().slice(); save.two[+el.dataset.v] = v; store(); two(); },
  volume: v => { save.sound = +v; snd.level(); store(); }, follow: v => { save.follow = v; store(); }, shake: v => { save.shake = v; store(); }, flash: v => { save.flash = v; store(); },
  mute: (v, b) => { save.mute = !save.mute; snd.level(); store(); b.textContent = save.mute ? 'Unmute' : 'Mute'; },
  bind: (v, b) => { binding = v.split(':'); b.textContent = 'Press a key…'; b.classList.add('on'); }, resetKeys: () => { save.keys = {}; store(); settings(); },
  wipe: (v, b) => { if (b.dataset.sure) { wipe(); toast('Progress erased.'); home(); } else { b.dataset.sure = 1; b.textContent = 'Erase everything? Click again'; } },
  filter: v => { filter = v; cards(); }, helpGo: () => { save.help = true; store(); next(); },
  take: v => take(+v), botOk: () => take(0), again: () => (G.kind === 'ladder' ? acts.rival(G.rival) : begin(G.cfg)), leave: () => (G.kind === 'lab' ? (G = null, mode = 'menu', labScreen()) : G.kind === 'ladder' ? (G = null, mode = 'menu', ladder()) : home()),
  unpause: () => { mode = G.was; hide(); snd.wake(); last = 0; }, quit: () => (G.kind === 'lab' ? acts.leave() : home()),
  lab: () => labScreen(), labSide: v => { lab.side = +v; labSave(); }, labClear: v => { lab.b[+v] = []; labSave(); }, labLevel: v => { lab.level = +v; labSave(); },
  labAdd: v => { const b = lab.b[lab.side]; if (b.length >= 14) return toast('14 cards is the limit here.'); if (b.filter(x => x === v).length >= CARD[v].max) return toast(`${CARD[v].max} copies at most.`); b.push(v); labSave(); toast(`${CARD[v].name} added`); },
  labGo: () => begin(me('lab', { level: lab.level, style: 'combos', names1: LEVELS[lab.level].name, look: { mask: BOT_LOOK[lab.level], color: TEAM[1] }, start: [lab.b[0].slice(), lab.b[1].slice()], opening: 0, target: 3 })),
};
function labSave() { save.lab = { side: lab.side, b: lab.b, level: lab.level }; store(); labScreen(true); }

inp.setKeyHandler(e => {
  snd.wake();
  if (binding) { if (e.code === 'KeyM' || e.code === 'KeyP') { toast('M mutes and P pauses. Pick another key.'); return true; } if (e.code !== 'Escape') { const [d, a] = binding; save.keys[d] = { ...(save.keys[d] || {}), [a]: e.code }; store(); } binding = null; settings(); return true; }
  if (e.repeat) return false;
  if (e.code === 'KeyM' && mode !== 'draft') { save.mute = !save.mute; snd.level(); store(); toast(save.mute ? 'Muted' : 'Sound on'); return true; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'paused') acts.unpause(); else if (mode === 'menu' && screen.className) (G ? home : backTo)(); else pause(); return true; }
  if (mode === 'draft' && G.offer) { const n = /^(Digit|Numpad)([1-9])$/.exec(e.code); if (n && !G.bots[G.who]) { take(+n[2] - 1); return true; } if (!G.bots[G.who]) { const d = G.dev[G.who], k = d.startsWith('pad') ? null : inp.keysOf(d); if (e.code === 'ArrowLeft' || (k && e.code === k.left)) return sel(-1); if (e.code === 'ArrowRight' || (k && e.code === k.right)) return sel(1); if (k && k.fire && e.code === k.fire) { take(G.sel); return true; } } }
  return false;
});
function sel(d) { const c = [...screen.querySelectorAll('.card')]; G.sel = (G.sel + d + c.length) % c.length; c[G.sel].focus({ preventScroll: true }); c.forEach((x, i) => x.classList.toggle('sel', i === G.sel)); return true; }
function padUi() { for (const { n, k } of inp.padMenu()) { snd.wake(); if (k === 'start') mode === 'paused' ? acts.unpause() : pause(); else if (mode === 'draft' && G.offer) { if (G.bots[G.who]) { if (k === 'ok') take(0); } else { const d = G.dev[G.who]; if (d.startsWith('pad') && +d.slice(3) !== n) continue; k === 'ok' ? take(G.sel) : sel(k === 'left' ? -1 : 1); } } else if (screen.className) { const b = [...screen.querySelectorAll('button:not(:disabled)')], i = b.indexOf(document.activeElement); if (k === 'ok') document.activeElement?.click?.(); else if (b.length) b[(i + (k === 'left' ? -1 : 1) + b.length) % b.length].focus(); } } }

// ------------------------------------------------------------ the clock: rules at 60 a second, drawing at most once per step
let last = 0, acc = 0, idleT = 0, duoT = 0;
function frame(now) {
  if (document.hidden) { requestAnimationFrame(frame); return; }
  if (mode === 'fight' && last) pace(now - last); const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; padUi(); const fighting = ['intro', 'fight', 'after'].includes(mode);
  if (fighting && byTouch() && upright()) pause(); showTouch(fighting && byTouch() && !upright(), fighting && touchOnly);
  if (mode === 'lost') { requestAnimationFrame(frame); return; }
  if (G && G.st && mode !== 'paused' && mode !== 'menu') {
    acc += dt; let n = 0; while (acc >= DT - 0.001 && n < 5) { acc -= DT; n++; tick(); } if (n === 5) acc = 0;
    if (n && G && G.st && mode !== 'menu') paint(n * DT);
  } else if (mode !== 'paused' && now - idleT > 100) { idleT = now; drawIdle(idleArena, 0.1); }
  if (mode === 'menu' && !G && now - duoT > 30) { duoT = now; paintDuo(now); }
  requestAnimationFrame(frame);
}
function paint(dt) {
  const st = G.st, x = {};
  if (mode === 'intro') { x.banner = G.wait > 0.45 ? G.arena.name : 'Duel!'; x.sub = G.wait > 0.45 ? G.arena.note : ''; }
  if (mode === 'after') { const w = st.winner; x.banner = w < 0 ? 'Dead even' : `${G.names[w]} ${G.names[w] === 'You' ? 'take' : 'takes'} the round`; }
  draw(st, mode === 'after' ? dt * 0.5 : dt, x);
}
addEventListener('visibilitychange', () => { if (document.hidden) { pause(); snd.sleep(); } last = 0; });
addEventListener('blur', () => { if (G && G.dev && !testing) pause(); });
let lostFrom = null, testing = false;
initTouch(document.body, snd.wake, pause); addEventListener('resize', () => { if (mode === 'paused' && byTouch() && (screen.querySelector('.turn') || upright())) pauseScreen(); });
inp.attach($('#view')); inp.setView(toWorld);
initDraw($('#view'), () => { lostFrom = mode; if (['fight', 'intro', 'after'].includes(mode)) { pause(); lostFrom = 'paused'; } mode = 'lost'; toast('The picture was lost. Getting it back…'); }, () => { mode = lostFrom || 'menu'; toast('Picture restored.'); });
home(); requestAnimationFrame(frame);

// Test hook: lets a script play or skip through a duel without drawing.
window.__duel = { get G() { return G; }, get mode() { return mode; }, acts, take, save, begin, setTesting(v) { testing = v; },
  arena(id) { G.m.picks.length = 0; G.m.bag = [ARENA[id]]; next(); },
  auto(level = 4) { G.bots = G.bots.map(b => b || makeBot(level, G.rng)); },
  skip(max = 7200) { let n = 0; while (n++ < max && ['intro', 'fight', 'after'].includes(mode)) { G.freeze = 0; tick(); } return mode; } };
