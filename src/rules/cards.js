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
const C = (id, name, kind, rare, text, m) => ({ id, name, kind, rare, text, add: m.add || {}, mul: m.mul || {}, max: m.max || 9 });

export const CARDS = [
  // ---- shots
  C('heavy_slug', 'Heavy Slug', 'shots', 1, '', { mul: { dmg: 1.45, shotSpeed: 0.9, fireGap: 1.2 } }),
  C('hair_trigger', 'Hair Trigger', 'shots', 1, '', { mul: { fireGap: 0.55, dmg: 0.85 }, add: { spread: 0.05, ammo: 1 } }),
  C('twin_barrel', 'Twin Barrel', 'shots', 2, '', { add: { count: 1, spread: 0.02 }, mul: { dmg: 0.63 } }),
  C('grapeshot', 'Grapeshot', 'shots', 2, '', { add: { count: 3, spread: 0.1 }, mul: { dmg: 0.4, range: 0.55, reload: 1.34 }, max: 1 }),
  C('deep_pockets', 'Deep Pockets', 'shots', 1, '', { add: { ammo: 4 }, mul: { reload: 1.2 } }),
  C('quick_hands', 'Quick Hands', 'shots', 1, '', { add: { ammo: -1 }, mul: { reload: 0.55 } }),
  C('one_good_shot', 'One Good Shot', 'shots', 2, '', { add: { ammo: -2 }, mul: { dmg: 1.6, shotSpeed: 1.15 } }),
  C('rubber_rounds', 'Rubber Rounds', 'shots', 1, 'Shots bounce off walls 2 more times.', { add: { bounce: 2 }, mul: { dmg: 0.95 } }),
  C('trick_angle', 'Trick Angle', 'shots', 2, '1 more bounce. Each bounce adds 40% damage.', { add: { bounce: 1, bank: 0.4 }, mul: { dmg: 0.92 } }),
  C('stage_door', 'Stage Door', 'shots', 2, 'Shots pass through the first wall they meet.', { add: { phase: 1 }, mul: { shotSpeed: 1.12, range: 0.9 } }),
  C('firecracker', 'Firecracker', 'shots', 2, 'Shots burst on impact. The burst can hurt you too.', { add: { explode: 75 }, mul: { dmg: 1.12, fireGap: 1.1 } }),
  C('powder_keg', 'Powder Keg', 'shots', 3, 'Shots burst in a wide blast. It can hurt you too.', { add: { explode: 115 }, mul: { dmg: 1.2, shotSpeed: 0.92, reload: 1.12 } }),
  C('splinter', 'Splinter', 'shots', 2, 'Shots that hit a wall break into 3 shards with 40% damage.', { add: { split: 1 }, mul: { dmg: 0.95 } }),
  C('bloodhound', 'Bloodhound', 'shots', 2, 'Shots bend toward the opponent for the first second.', { add: { homing: 1 }, mul: { shotSpeed: 0.7, dmg: 0.71 }, max: 1 }),
  C('mortar', 'Mortar', 'shots', 2, 'Shots drop steeply and burst on landing.', { add: { explode: 50 }, mul: { shotGrav: 2, dmg: 1.3 } }),
  C('dead_level', 'Dead Level', 'shots', 1, 'Shots fly perfectly straight.', { mul: { shotGrav: 0, shotSpeed: 1.25, dmg: 0.92 } }),
  C('snowball', 'Snowball', 'shots', 2, 'Shots grow the farther they fly: up to 75% more damage.', { add: { grow: 0.75 }, mul: { shotSpeed: 0.86 } }),
  C('close_quarters', 'Close Quarters', 'shots', 1, 'Up to 85% more damage up close.', { add: { near: 0.85 }, mul: { dmg: 0.95 } }),
  C('long_view', 'Long View', 'shots', 1, 'Up to 60% more damage from far away.', { add: { far: 0.6 }, mul: { dmg: 0.92 } }),
  C('cold_snap', 'Cold Snap', 'shots', 1, 'Hits slow the opponent’s movement and reload by 40% for 1.8 seconds.', { add: { chill: 1 }, mul: { shotSpeed: 0.96 } }),
  C('slow_burn', 'Slow Burn', 'shots', 2, 'Hits also burn for 55% of their damage over 3 seconds.', { add: { burn: 0.55 }, mul: { dmg: 0.85 } }),
  C('fish_hook', 'Fish Hook', 'shots', 1, 'Hits yank the opponent toward you instead of away.', { add: { hook: 1 }, mul: { dmg: 1.1 } }),
  C('battering_round', 'Battering Round', 'shots', 1, 'Firing kicks you backward.', { add: { recoil: 1 }, mul: { knock: 2.4, dmg: 1.15 } }),
  C('return_ticket', 'Return Ticket', 'shots', 2, 'Missed shots fly back to you through walls. Catch one to regain ammo.', { add: { boomerang: 1 }, mul: { dmg: 0.85 } }),
  C('sleeper_mines', 'Sleeper Mines', 'shots', 2, 'Shots stick to the first wall they touch, as mines that burst when the opponent comes near.', { add: { mine: 1 }, mul: { fireGap: 1.2 } }),
  C('corkscrew', 'Corkscrew', 'shots', 1, 'Shots weave from side to side.', { add: { weave: 1 }, mul: { shotSize: 1.5, dmg: 1.03 } }),
  C('blood_price', 'Blood Price', 'shots', 2, 'Heal for 40% of the damage your shots deal.', { add: { leech: 0.4 }, mul: { hp: 0.9 } }),
  C('last_word', 'Last Word', 'shots', 2, 'The last shot in the magazine deals double damage.', { add: { lastWord: 1 }, mul: { reload: 1.12 } }),
  C('first_impression', 'First Impression', 'shots', 1, '50% more damage to an opponent above 75% health.', { add: { opener: 0.5 } , mul: { dmg: 0.96 } }),
  C('finishing_move', 'Finishing Move', 'shots', 1, '90% more damage to an opponent below 40% health.', { add: { finisher: 0.9 }, mul: { dmg: 0.96 } }),
  C('patient_shot', 'Patient Shot', 'shots', 2, 'Hold fire for a second and the next shot deals double damage.', { add: { patient: 1 }, mul: { fireGap: 1.12 } }),
  C('copycat', 'Copycat', 'shots', 3, 'An afterimage repeats each shot half a second later at 45% damage.', { add: { copycat: 1 }, mul: { dmg: 0.87 } }),
  C('cannonball', 'Cannonball', 'shots', 2, '', { mul: { shotSize: 2.4, dmg: 1.32, shotSpeed: 0.76 } }),
  C('falling_props', 'Falling Props', 'shots', 3, 'Each hit also drops a sandbag on the opponent.', { add: { sandbag: 1 }, mul: { reload: 1.05 } }),
  C('rear_guard', 'Rear Guard', 'shots', 1, 'Each shot also fires one behind you at 60% damage.', { add: { rear: 1, ammo: 1 } }),
  // ---- defence
  C('thick_coat', 'Thick Coat', 'defence', 1, '', { add: { hp: 25 }, mul: { speed: 0.93 } }),
  C('small_target', 'Small Target', 'defence', 2, '', { mul: { size: 0.76, hp: 0.88 } }),
  C('big_presence', 'Big Presence', 'defence', 2, '', { mul: { hp: 1.55, size: 1.25, jump: 0.95 } }),
  C('quick_wrist', 'Quick Wrist', 'defence', 1, '', { mul: { parryCd: 0.52, parryWin: 0.92 } }),
  C('long_guard', 'Long Guard', 'defence', 1, '', { mul: { parryWin: 1.7 } }),
  C('riposte', 'Riposte', 'defence', 2, 'Parried shots go back 80% stronger and faster.', { add: { riposte: 0.8 }, mul: { parryWin: 0.92 } }),
  C('shove_off', 'Shove Off', 'defence', 1, 'Parrying throws nearby opponents back for 18 damage.', { add: { shove: 1 }, mul: { parryCd: 0.92 } }),
  C('deep_breath', 'Deep Breath', 'defence', 1, 'Catching a shot with a parry heals 22.', { add: { breath: 22, hp: 8 } }),
  C('sleight_of_hand', 'Sleight of Hand', 'defence', 1, 'Parrying refills your magazine.', { add: { sleight: 1 }, mul: { reload: 1.05, parryCd: 0.82 } }),
  C('stand_firm', 'Stand Firm', 'defence', 1, 'Take 35% less damage while standing still on the ground.', { add: { firm: 0.35, hp: 10 } }),
  C('glass_bell', 'Glass Bell', 'defence', 3, 'Blocks one hit completely. Returns after 7 seconds without being hit.', { add: { bell: 1 }, mul: { hp: 0.8 } }),
  C('stitches', 'Stitches', 'defence', 2, 'Heal 5 per second after 2.5 seconds without being hit.', { add: { mend: 5 }, mul: { dmg: 0.94 } }),
  C('barbed_cloak', 'Barbed Cloak', 'defence', 2, 'The opponent takes 18% of the damage their hits deal to you.', { add: { barbs: 0.18 }, mul: { speed: 0.96 } }),
  C('understudy', 'Understudy', 'defence', 3, 'Once per round, a deadly hit leaves you with 20 health instead.', { add: { understudy: 1 }, mul: { hp: 0.77 }, max: 2 }),
  C('cornered', 'Cornered', 'defence', 1, 'Below 40% health: 50% more damage and faster movement.', { add: { cornered: 0.5 } }),
  C('vanishing_act', 'Vanishing Act', 'defence', 2, 'Parrying makes you invisible for 1.7 seconds.', { add: { vanish: 1.7 }, mul: { parryCd: 0.88 } }),
  C('thick_air', 'Thick Air', 'defence', 2, 'Opposing shots slow down near you and hit 19% softer.', { add: { thickAir: 0.26 }, mul: { shotSpeed: 0.94 } }),
  C('watch_lantern', 'Watch Lantern', 'defence', 3, 'A circling lantern burns up one incoming shot every 4.5 seconds.', { add: { lantern: 1 }, mul: { speed: 0.95 } }),
  // ---- movement
  C('spring_heels', 'Spring Heels', 'movement', 1, '', { add: { airJumps: 1 }, mul: { jump: 1.1, dmg: 0.92 } }),
  C('light_feet', 'Light Feet', 'movement', 1, '', { mul: { speed: 1.28, reload: 0.85, hp: 0.98 } }),
  C('parasol', 'Parasol', 'movement', 1, 'Hold jump to float. 40% more damage while airborne.', { add: { glide: 0.4 }, mul: { hp: 0.95 } }),
  C('quick_exit', 'Quick Exit', 'movement', 2, 'Parrying also dashes you the way you are moving.', { add: { exit: 1 }, mul: { parryCd: 0.88 } }),
  C('trapdoor_drop', 'Trapdoor Drop', 'movement', 2, 'Press down in the air to slam. Landing hits nearby opponents for 30.', { add: { slam: 1, hp: 10 } }),
  C('wall_lizard', 'Wall Lizard', 'movement', 1, 'Cling to walls. Reload twice as fast while on one.', { add: { cling: 1 }, mul: { reload: 0.88 } }),
  C('running_shot', 'Running Shot', 'movement', 1, 'Up to 45% more damage at full speed.', { add: { running: 0.45 }, mul: { speed: 1.1, reload: 1.08 } }),
  C('switcheroo', 'Switcheroo', 'movement', 3, 'Your hits swap places with the opponent, at most every 1.5 seconds.', { add: { swap: 1 }, mul: { dmg: 1.18 }, max: 2 }),
  C('roller_skates', 'Roller Skates', 'movement', 2, 'Very fast, but slow to turn and stop.', { mul: { speed: 1.5, accel: 0.62, dmg: 1.18 } }),
  // ---- arena
  C('moon_set', 'Moon Set', 'arena', 2, 'Gravity is 35% weaker for everyone and every shot.', { add: { moon: 1, airJumps: 1 }, max: 2 }),
  C('wind_machine', 'Wind Machine', 'arena', 2, 'A steady wind blows from your side, pushing players and shots.', { add: { wind: 1 }, mul: { shotSpeed: 1.08 }, max: 3 }),
  C('hot_stage', 'Hot Stage', 'arena', 3, 'Standing on the ground for a second burns. You take a third.', { add: { hot: 1, hp: 15 }, max: 3 }),
  C('prop_crates', 'Prop Crates', 'arena', 1, 'Start each round behind breakable crates.', { add: { crates: 1, hp: 12 }, max: 3 }),
  C('stagehand', 'Stagehand', 'arena', 3, 'A small turret on your side fires at the opponent until destroyed.', { add: { turret: 1 }, mul: { dmg: 0.97 }, max: 3 }),
  C('early_curtain', 'Early Curtain', 'arena', 1, 'The curtain closes 8 seconds sooner and hurts you half as much.', { add: { early: 1, hp: 15 }, max: 2 }),
  C('cheap_scenery', 'Cheap Scenery', 'arena', 2, 'All scenery can be shot apart for 5 seconds. Falling hurts you half as much.', { add: { brittle: 1 }, mul: { dmg: 1.16 }, max: 2 }),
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

// Plain-language lines made from the real numbers, so the text can never drift from the rules.
const LABEL = {
  hp: ['health', 1], speed: ['move speed', 1], jump: ['jump strength', 1], airJumps: ['air jump', 1], size: ['body size', -1],
  dmg: ['damage', 1], shotSpeed: ['shot speed', 1], shotSize: ['shot size', 1], ammo: ['ammo', 1], reload: ['reload time', -1],
  fireGap: ['time between shots', -1], count: ['shot per trigger pull', 1], spread: ['spread', -1], knock: ['knockback', 1],
  range: ['range', 1], parryCd: ['parry cooldown', -1], parryWin: ['parry window', 1],
};
export function cardLines(card) {
  const good = [], bad = [];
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
