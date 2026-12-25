// Every card and the one rule for combining them:
//   final value = (base + all additions) x all multipliers, then clamped to LIMITS.
// Copies simply count again. Nothing else is special-cased here.

export const BASE = {
  hp: 100, speed: 330, accel: 1, jump: 740, airJumps: 1, size: 1, fall: 1,
  dmg: 26, shotSpeed: 950, shotGrav: 1, shotSize: 7.5, ammo: 4, reload: 1.35, fireGap: 0.27,
  count: 1, spread: 0.012, knock: 1, range: 1,
  parryCd: 2.6, parryWin: 0.2,
  // effects: zero means "does not have it"
  bounce: 0, bank: 0, phase: 0, explode: 0, split: 0, homing: 0, grow: 0, near: 0, far: 0,
  chill: 0, burn: 0, hook: 0, boomerang: 0, mine: 0, weave: 0, leech: 0, lastWord: 0, opener: 0, finisher: 0,
  patient: 0, copycat: 0, sandbag: 0, rear: 0, recoil: 0,
  riposte: 0, shove: 0, breath: 0, sleight: 0, firm: 0, bell: 0, mend: 0, barbs: 0, understudy: 0, cornered: 0,
  vanish: 0, thickAir: 0, lantern: 0,
  glide: 0, exit: 0, slam: 0, cling: 0, running: 0, swap: 0,
  moon: 0, wind: 0, hot: 0, crates: 0, turret: 0, early: 0, brittle: 0,
};

export const LIMITS = {
  hp: [40, 380], speed: [190, 640], accel: [0.2, 2], jump: [600, 1050], airJumps: [0, 6], size: [0.55, 1.7],
  dmg: [3, 170], shotSpeed: [380, 2100], shotGrav: [0, 5], shotSize: [3, 30], ammo: [1, 24], reload: [0.35, 4],
  fireGap: [0.08, 1.2], count: [1, 10], spread: [0, 0.6], knock: [0.2, 6], range: [0.22, 2],
  parryCd: [0.9, 6], parryWin: [0.1, 0.45], bounce: [0, 12], phase: [0, 6], explode: [0, 170], split: [0, 3], homing: [0, 4],
  leech: [0, 0.6], firm: [0, 0.6], barbs: [0, 0.7], lantern: [0, 4], copycat: [0, 3], sandbag: [0, 3], rear: [0, 3], turret: [0, 3],
  crates: [0, 3], early: [0, 2], moon: [0, 2], brittle: [0, 2], hot: [0, 3], thickAir: [0, 0.65], understudy: [0, 2],
};

// kind: shots | defence | movement | arena.   rare: 1 common, 2 uncommon, 3 rare
// text: what the player will see or feel. but: the real downside, read after the word "But". Exact numbers are made from the rules further down.
const C = (id, name, kind, rare, text, m) => ({ id, name, kind, rare, text, but: m.but || '', add: m.add || {}, mul: m.mul || {}, max: m.max || 9 });

export const CARDS = [
  // ---- shots
  C('heavy_slug', 'Heavy Slug', 'shots', 1, 'Each shot hits much harder.', { but: 'you fire slower, and shots fly slower.', mul: { dmg: 1.45, shotSpeed: 0.9, fireGap: 1.2 } }),
  C('hair_trigger', 'Hair Trigger', 'shots', 1, 'You fire almost twice as fast.', { but: 'shots are weaker and less accurate.', mul: { fireGap: 0.55, dmg: 0.85 }, add: { spread: 0.05, ammo: 1 } }),
  C('twin_barrel', 'Twin Barrel', 'shots', 2, 'Every trigger pull fires one more shot.', { but: 'each shot is much weaker and less accurate.', add: { count: 1, spread: 0.02 }, mul: { dmg: 0.63 } }),
  C('grapeshot', 'Grapeshot', 'shots', 2, 'Every trigger pull fires three more shots.', { but: 'they are weak, wild and short range, and you reload slower.', add: { count: 3, spread: 0.1 }, mul: { dmg: 0.4, range: 0.55, reload: 1.34 }, max: 1 }),
  C('deep_pockets', 'Deep Pockets', 'shots', 1, 'Fire four more shots before you reload.', { but: 'reloading takes longer.', add: { ammo: 4 }, mul: { reload: 1.2 } }),
  C('quick_hands', 'Quick Hands', 'shots', 1, 'You reload almost twice as fast.', { but: 'you fire fewer shots before each reload.', add: { ammo: -1 }, mul: { reload: 0.55 } }),
  C('one_good_shot', 'One Good Shot', 'shots', 2, 'Each shot hits much harder and flies faster.', { but: 'you fire fewer shots before each reload.', add: { ammo: -2 }, mul: { dmg: 1.6, shotSpeed: 1.15 } }),
  C('rubber_rounds', 'Rubber Rounds', 'shots', 1, 'Shots bounce off walls two more times.', { but: 'shots are slightly weaker.', add: { bounce: 2 }, mul: { dmg: 0.95 } }),
  C('trick_angle', 'Trick Angle', 'shots', 2, 'Shots bounce once more. Every bounce makes them hit harder.', { but: 'they start slightly weaker.', add: { bounce: 1, bank: 0.4 }, mul: { dmg: 0.92 } }),
  C('stage_door', 'Stage Door', 'shots', 2, 'Shots pass through one more wall.', { but: 'they fade out slightly sooner.', add: { phase: 1 }, mul: { shotSpeed: 1.12, range: 0.9 } }),
  C('firecracker', 'Firecracker', 'shots', 2, 'Shots explode when they hit.', { but: 'the blast can hurt you too, and you fire slightly slower.', add: { explode: 75 }, mul: { dmg: 1.12, fireGap: 1.1 } }),
  C('powder_keg', 'Powder Keg', 'shots', 3, 'Shots end in a huge explosion.', { but: 'the blast can hurt you too, and you reload slower.', add: { explode: 115 }, mul: { dmg: 1.2, shotSpeed: 0.92, reload: 1.12 } }),
  C('splinter', 'Splinter', 'shots', 2, 'Shots break into flying pieces when they hit a wall.', { but: 'shots are slightly weaker.', add: { split: 1 }, mul: { dmg: 0.95 } }),
  C('bloodhound', 'Bloodhound', 'shots', 2, 'Shots curve toward your rival.', { but: 'shots are slower and weaker.', add: { homing: 1 }, mul: { shotSpeed: 0.7, dmg: 0.71 }, max: 1 }),
  C('mortar', 'Mortar', 'shots', 2, 'Shots hit harder and explode.', { but: 'they drop fast, and the blast can hurt you too.', add: { explode: 50 }, mul: { shotGrav: 2, dmg: 1.3 } }),
  C('dead_level', 'Dead Level', 'shots', 1, 'Shots fly fast and never drop.', { but: 'shots are slightly weaker.', mul: { shotGrav: 0, shotSpeed: 1.25, dmg: 0.92 } }),
  C('snowball', 'Snowball', 'shots', 2, 'Shots grow and hit harder the further they fly.', { but: 'they fly slower.', add: { grow: 0.75 }, mul: { shotSpeed: 0.86 } }),
  C('close_quarters', 'Close Quarters', 'shots', 1, 'Shots hit much harder up close.', { but: 'they are slightly weaker from far away.', add: { near: 0.85 }, mul: { dmg: 0.95 } }),
  C('long_view', 'Long View', 'shots', 1, 'Shots hit harder from far away.', { but: 'they are slightly weaker up close.', add: { far: 0.6 }, mul: { dmg: 0.92 } }),
  C('cold_snap', 'Cold Snap', 'shots', 1, 'Your hits slow down their moving and reloading.', { add: { chill: 1 }, mul: { shotSpeed: 0.96 } }),
  C('slow_burn', 'Slow Burn', 'shots', 2, 'Your hits set them on fire for 3 seconds.', { but: 'the hit itself is weaker.', add: { burn: 0.55 }, mul: { dmg: 0.85 } }),
  C('fish_hook', 'Fish Hook', 'shots', 1, 'Your hits yank them toward you.', { add: { hook: 1 }, mul: { dmg: 1.1 } }),
  C('battering_round', 'Battering Round', 'shots', 1, 'Your hits knock them much further back.', { but: 'firing kicks you backward.', add: { recoil: 1 }, mul: { knock: 2.4, dmg: 1.15 } }),
  C('return_ticket', 'Return Ticket', 'shots', 2, 'Missed shots fly back to you through walls.', { but: 'they turn back early, and all shots are weaker.', add: { boomerang: 1 }, mul: { dmg: 0.85 } }),
  C('sleeper_mines', 'Sleeper Mines', 'shots', 2, 'Shots stick to walls and explode when your rival comes near.', { but: 'the blast can hurt you too, and you fire slower.', add: { mine: 1 }, mul: { fireGap: 1.2 } }),
  C('corkscrew', 'Corkscrew', 'shots', 1, 'Bigger shots that weave as they fly.', { add: { weave: 1 }, mul: { shotSize: 1.5, dmg: 1.03 } }),
  C('blood_price', 'Blood Price', 'shots', 2, 'Your shots heal you when they hit.', { but: 'you have slightly less health.', add: { leech: 0.4 }, mul: { hp: 0.9 } }),
  C('last_word', 'Last Word', 'shots', 2, 'Your last shot before a reload hits twice as hard.', { but: 'reloading takes longer.', add: { lastWord: 1 }, mul: { reload: 1.12 } }),
  C('first_impression', 'First Impression', 'shots', 1, 'Shots hit harder while your rival is nearly unhurt.', { add: { opener: 0.5 } , mul: { dmg: 0.96 } }),
  C('finishing_move', 'Finishing Move', 'shots', 1, 'Shots hit much harder once your rival is badly hurt.', { add: { finisher: 0.9 }, mul: { dmg: 0.96 } }),
  C('patient_shot', 'Patient Shot', 'shots', 2, 'Wait a second and your next shot hits twice as hard.', { but: 'you fire slower.', add: { patient: 1 }, mul: { fireGap: 1.12 } }),
  C('copycat', 'Copycat', 'shots', 3, 'Half a second later, every shot fires again.', { but: 'shots are weaker.', add: { copycat: 1 }, mul: { dmg: 0.87 } }),
  C('cannonball', 'Cannonball', 'shots', 2, 'Huge shots that hit harder.', { but: 'they fly much slower.', mul: { shotSize: 2.4, dmg: 1.32, shotSpeed: 0.76 } }),
  C('falling_props', 'Falling Props', 'shots', 3, 'Your hits drop a sandbag on them from above.', { but: 'reloading takes slightly longer.', add: { sandbag: 1 }, mul: { reload: 1.05 } }),
  C('rear_guard', 'Rear Guard', 'shots', 1, 'Every shot also fires one behind you.', { add: { rear: 1, ammo: 1 } }),
  // ---- defence
  C('thick_coat', 'Thick Coat', 'defence', 1, 'You have more health.', { but: 'you move slightly slower.', add: { hp: 25 }, mul: { speed: 0.93 } }),
  C('small_target', 'Small Target', 'defence', 2, 'You are smaller and harder to hit.', { but: 'you have less health.', mul: { size: 0.76, hp: 0.88 } }),
  C('big_presence', 'Big Presence', 'defence', 2, 'You have much more health.', { but: 'you are bigger and easier to hit.', mul: { hp: 1.55, size: 1.25, jump: 0.95 } }),
  C('quick_wrist', 'Quick Wrist', 'defence', 1, 'You can parry almost twice as often.', { but: 'your timing must be slightly better.', mul: { parryCd: 0.52, parryWin: 0.92 } }),
  C('long_guard', 'Long Guard', 'defence', 1, 'Each parry protects you for longer.', { mul: { parryWin: 1.7 } }),
  C('riposte', 'Riposte', 'defence', 2, 'Shots you parry fly back much stronger.', { but: 'your timing must be slightly better.', add: { riposte: 0.8 }, mul: { parryWin: 0.92 } }),
  C('shove_off', 'Shove Off', 'defence', 1, 'Parrying hurts a nearby rival and throws them back.', { add: { shove: 1 }, mul: { parryCd: 0.92 } }),
  C('deep_breath', 'Deep Breath', 'defence', 1, 'Parrying a shot heals you.', { add: { breath: 22, hp: 8 } }),
  C('sleight_of_hand', 'Sleight of Hand', 'defence', 1, 'Parrying refills your shots at once.', { but: 'reloading takes slightly longer.', add: { sleight: 1 }, mul: { reload: 1.05, parryCd: 0.82 } }),
  C('stand_firm', 'Stand Firm', 'defence', 1, 'Stand still on the ground and hits hurt you less.', { add: { firm: 0.35, hp: 10 } }),
  C('glass_bell', 'Glass Bell', 'defence', 3, 'A glass bell blocks one hit completely, then grows back.', { but: 'you have less health.', add: { bell: 1 }, mul: { hp: 0.8 } }),
  C('stitches', 'Stitches', 'defence', 2, 'You slowly heal when nothing has hit you for a while.', { but: 'shots are slightly weaker.', add: { mend: 5 }, mul: { dmg: 0.94 } }),
  C('barbed_cloak', 'Barbed Cloak', 'defence', 2, 'Shots that hit you also hurt the shooter.', { add: { barbs: 0.18 }, mul: { speed: 0.96 } }),
  C('understudy', 'Understudy', 'defence', 3, 'You survive one deadly hit each round.', { but: 'you have much less health.', add: { understudy: 1 }, mul: { hp: 0.77 }, max: 2 }),
  C('cornered', 'Cornered', 'defence', 1, 'When badly hurt, you run faster and hit harder.', { add: { cornered: 0.5 } }),
  C('vanishing_act', 'Vanishing Act', 'defence', 2, 'Parrying makes you invisible for a moment.', { add: { vanish: 1.7 }, mul: { parryCd: 0.88 } }),
  C('thick_air', 'Thick Air', 'defence', 2, 'Shots slow down near you and hurt less.', { but: 'your own shots fly slightly slower.', add: { thickAir: 0.26 }, mul: { shotSpeed: 0.94 } }),
  C('watch_lantern', 'Watch Lantern', 'defence', 3, 'A lantern circles you and burns up a shot that comes close.', { but: 'you move slightly slower.', add: { lantern: 1 }, mul: { speed: 0.95 } }),
  // ---- movement
  C('spring_heels', 'Spring Heels', 'movement', 1, 'Jump higher, and once more in the air.', { but: 'shots are slightly weaker.', add: { airJumps: 1 }, mul: { jump: 1.1, dmg: 0.92 } }),
  C('light_feet', 'Light Feet', 'movement', 1, 'You run and reload faster.', { mul: { speed: 1.28, reload: 0.85, hp: 0.98 } }),
  C('parasol', 'Parasol', 'movement', 1, 'Hold jump to float down. Your shots hit harder in the air.', { but: 'you have slightly less health.', add: { glide: 0.4 }, mul: { hp: 0.95 } }),
  C('quick_exit', 'Quick Exit', 'movement', 2, 'Parrying also dashes you out of the way.', { add: { exit: 1 }, mul: { parryCd: 0.88 } }),
  C('trapdoor_drop', 'Trapdoor Drop', 'movement', 2, 'Press down in the air to slam and hurt anyone near.', { add: { slam: 1, hp: 10 } }),
  C('wall_lizard', 'Wall Lizard', 'movement', 1, 'Hold on to walls without sliding, and reload faster there.', { add: { cling: 1 }, mul: { reload: 0.88 } }),
  C('running_shot', 'Running Shot', 'movement', 1, 'You run faster, and shots hit harder while you run.', { but: 'reloading takes slightly longer.', add: { running: 0.45 }, mul: { speed: 1.1, reload: 1.08 } }),
  C('switcheroo', 'Switcheroo', 'movement', 3, 'Each hit swaps your place with your rival’s.', { add: { swap: 1 }, mul: { dmg: 1.18 }, max: 2 }),
  C('roller_skates', 'Roller Skates', 'movement', 2, 'You move much faster and hit harder.', { but: 'you are slow to turn and stop.', mul: { speed: 1.5, accel: 0.62, dmg: 1.18 } }),
  // ---- arena
  C('moon_set', 'Moon Set', 'arena', 2, 'Everyone jumps higher and falls slower. You get one more air jump.', { add: { moon: 1, airJumps: 1 }, max: 2 }),
  C('wind_machine', 'Wind Machine', 'arena', 2, 'Wind blows shots and people away from your starting side.', { but: 'it pushes you too.', add: { wind: 1 }, mul: { shotSpeed: 1.08 }, max: 3 }),
  C('hot_stage', 'Hot Stage', 'arena', 3, 'Staying on the ground burns your rival.', { but: 'it burns you a little too.', add: { hot: 1, hp: 15 }, max: 3 }),
  C('prop_crates', 'Prop Crates', 'arena', 1, 'You start each round behind crates that block shots.', { add: { crates: 1, hp: 12 }, max: 3 }),
  C('stagehand', 'Stagehand', 'arena', 3, 'A turret stands by your start and shoots at your rival.', { add: { turret: 1 }, mul: { dmg: 0.97 }, max: 3 }),
  C('early_curtain', 'Early Curtain', 'arena', 1, 'The curtain closes sooner, and hurts you less.', { add: { early: 1, hp: 15 }, max: 2 }),
  C('cheap_scenery', 'Cheap Scenery', 'arena', 2, 'Your shots hit harder and smash the walls and floors.', { but: 'your rival can smash them too.', add: { brittle: 1 }, mul: { dmg: 1.16 }, max: 2 }),
];

export const CARD = Object.fromEntries(CARDS.map(c => [c.id, c]));

export function buildStats(ids) {
  const s = { ...BASE };
  for (const id of ids) { const a = CARD[id].add; for (const k in a) s[k] += a[k]; }
  for (const id of ids) { const m = CARD[id].mul; for (const k in m) s[k] *= m[k]; }
  for (const k in LIMITS) { const [lo, hi] = LIMITS[k]; s[k] = s[k] < lo ? lo : s[k] > hi ? hi : s[k]; }
  s.ammo = Math.round(s.ammo);
  s.hp = Math.round(s.hp);
  return s;
}

// Two values of one number as text, with extra decimals when rounding would make a real change look like none.
// Null when the card really changes nothing, because the number is already at its limit.
export function beforeAfter(a, b, dp, m = 1) {
  if (Math.abs(a - b) < 1e-9) return null;
  let d = dp; while (d < 6 && (a * m).toFixed(d) === (b * m).toFixed(d)) d++;
  return [(a * m).toFixed(d), (b * m).toFixed(d)];
}

// Plain-language lines made from the real numbers, so the text can never drift from the rules.
const LABEL = {
  hp: ['health', 1], speed: ['move speed', 1], accel: ['acceleration', 1], shotGrav: ['shot drop', -1], jump: ['jump strength', 1], airJumps: ['air jump', 1], size: ['body size', -1],
  dmg: ['damage', 1], shotSpeed: ['shot speed', 1], shotSize: ['shot size', 1], ammo: ['ammo', 1], reload: ['reload time', -1],
  fireGap: ['time between shots', -1], count: ['shot per trigger pull', 1], spread: ['spread', -1], knock: ['knockback', 1],
  range: ['shot flight time', 1], parryCd: ['parry cooldown', -1], parryWin: ['parry window', 1],
};
// What a special effect does, in numbers. [good, bad]
const pc = v => Math.round(v * 100) + '%';
const EFFECT = {
  bounce: v => [`+${v} bounce${v > 1 ? 's' : ''}`], bank: v => [`+${pc(v)} damage per bounce`], phase: v => [`+${v} wall`], explode: v => [`+${v} blast size`, 'Your own blast does 35% to you'], split: () => ['Pieces do 40% damage each'], homing: () => ['Chases for 1 second'],
  grow: v => [`Up to +${pc(v)} damage`], near: v => [`Up to +${pc(v)} damage`], far: v => [`Up to +${pc(v)} damage`], running: v => [`Up to +${pc(v)} damage`], chill: () => ['40% slower for 1.8s'], burn: v => [`+${pc(v)} damage over 3s`], recoil: () => [], boomerang: () => ['Catch it for +1 ammo', 'Half damage on the way back'], mine: () => ['Go off by themselves after a few seconds', 'Your own blast does 35% to you'],
  leech: v => [`Heal ${pc(v)} of damage`], lastWord: v => [`+${pc(v)} damage`], opener: v => [`+${pc(v)} damage above 75% health`], finisher: v => [`+${pc(v)} damage below 40% health`], patient: v => [`+${pc(v)} damage`], copycat: () => ['Repeats at 45% damage'], sandbag: () => ['21 damage, half a second later'], hook: () => [], crates: () => ['2 crates, 50 health each'], rear: () => ['Rear shot at 60% damage'],
  riposte: v => [`+${pc(v)} returned damage`], shove: () => ['18 damage'], breath: v => [`Heal ${v}`], firm: v => [`−${pc(v)} damage taken`], bell: () => ['Back after 7s unhurt', 'Does not stop falls or fire'], mend: v => [`Heal ${v} per second after 2.5s`], barbs: v => [`Returns ${pc(v)} of damage`], understudy: () => ['Left with 20 health'], cornered: v => [`+${pc(v)} damage below 40% health`, 0, '18% faster below 40% health'], vanish: v => [`Up to ${v}s, or until you fire`], thickAir: () => ['−19% damage from shots'], lantern: () => ['One shot every 4.5s'],
  glide: v => [`+${pc(v)} damage in the air`], slam: () => ['30 damage nearby'], cling: () => ['Reload twice as fast there'], swap: () => ['Every 1.5s at most'], turret: () => ['11 damage every 2.1s, 60 health'], moon: () => ['−35% gravity'], hot: () => ['7 damage per second, after 1s', 'You take a third of it'], early: () => ['8s sooner', 0, 'Hurts you half as much'], brittle: () => ['Falling hurts you half as much', 'Thin platforms break only in blasts', 'Walls grow back after 5s'],
};
export function effectLines(card) { const good = [], bad = []; for (const k in card.add) if (EFFECT[k]) { const [a, b, c] = EFFECT[k](card.add[k]); if (a) good.push(a); if (c) good.push(c); if (b) bad.push(b); } return { good, bad }; }
export function cardLines(card) {
  const { good, bad } = effectLines(card);
  for (const [k, v] of Object.entries(card.add)) {
    const L = LABEL[k]; if (!L) continue;
    if (k === 'spread') { bad.push('Less accurate'); continue; }
    const plural = Math.abs(v) > 1 && /(jump|pull)$/.test(L[0]);
    const word = plural ? (k === 'count' ? 'shots per trigger pull' : L[0] + 's') : L[0];
    (v * L[1] > 0 ? good : bad).push(`${v > 0 ? '+' : '−'}${Math.abs(v)} ${word}`);
  }
  for (const [k, v] of Object.entries(card.mul)) {
    const L = LABEL[k]; if (!L) continue;
    const pct = Math.round((v - 1) * 100);
    (pct * L[1] > 0 ? good : bad).push(`${pct > 0 ? '+' : '−'}${Math.abs(pct)}% ${L[0]}`);
  }
  return { good, bad };
}
