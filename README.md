# Duel Draft

A one-against-one platform duel for the browser. Fight a short round with pistols and parries; whoever loses drafts an upgrade; fight again. Cards stack, so the last rounds look nothing like the first.

**Play:** https://zach-shirley.github.io/duel-draft/

**Status:** finished and playable. Desktop with a mouse and keyboard, or gamepads. Touch is not supported, and the game says so on phones. Balance is measured with computer players only: every card wins between 41% and 60%, and every themed build between 35% and 64%. Coming back in a short match is harder than planned. [All targets and results](BALANCE.md).

## What is in it

- 69 cards that change shots, defence, movement or the arena. Most cost you something.
- 14 arenas with lifts, a carousel, a breakable bridge, a falling weight and more. Sides swap every round.
- Five bot levels, a ten-rival solo ladder, quick duels, two players on one keyboard or gamepads.
- A card collection, and a card lab for trying any combination of cards on either side.
- Pause, mute, key rebinding, and progress that survives a reload, including a match in progress.

## Controls

| | Mouse + keyboard | Keyboard left | Keyboard right | Gamepad |
|---|---|---|---|---|
| Move | A D | A D | ← → | Left stick |
| Jump, air jump, wall jump | W or Space | W | ↑ | A |
| Drop, fall faster | S | S | ↓ | Stick down |
| Aim | Mouse | Points at the opponent; R / V to tilt | Same; O / I to tilt | Right stick |
| Fire | Left click | F | K | RT / RB |
| Parry | Right click or Left Shift | G | L | LT / LB |

Esc or P pauses. M mutes.

## Rules worth knowing

- A parry lasts a fifth of a second. Catch a shot and it flies where you aim. Miss and you cannot fire for a moment.
- Cards combine by one rule: base value plus all additions, times all percentages, then limits. Draft order never matters.
- No burst can take more than 60% of your maximum health within 0.45 seconds.
- After 28 seconds the curtain closes and healing stops, so every round ends.
- Pieces that split off a shot cannot split, copy themselves or become mines again, so effects cannot loop.

## Run it

No build step and no dependencies. Needs Node 22 or newer.

```
npm start            # http://localhost:4178
npm test             # rule tests, about 20 seconds
npm run lab 1000     # card and card-pair win rates
npm run matches 100  # match length, comebacks, drafting styles
npm run levels 100   # does each bot level beat the one below
npm run ladder 20    # simulated players against each rival
bash tools/measure.sh my-tag cards   # a 3,600-round measurement from a frozen copy
```

`tests/browser.mjs` plays the page in a real browser. It needs Playwright; set `PLAYWRIGHT` to its folder.

## How it is built

- `src/rules/` holds the whole game with no page code: `engine.js` (movement, shots, damage), `cards.js`, `arenas.js`, `bot.js`, `match.js`. The browser and the simulator run the same files.
- `src/page/` draws it, plays sound, reads input and saves.
- `tools/` runs simulated matches. Bots see the duel 0.19 to 0.42 seconds late, depending on level, and never read inputs.

Balance history: [BALANCE.md](BALANCE.md). Raw results are in `results/`.

## Tested, and not

Four rounds of measure-and-change are done, about 3,600 simulated rounds each; see [BALANCE.md](BALANCE.md). A last measurement of the current rules is running. Rule tests and a scripted run through the page in Chromium pass. Not tested yet: real gamepads, Safari and Firefox, the sound by ear, and how hard it feels to a person.

## Credits

Designed and written with Claude (Anthropic) for Zach Shirley. All art is drawn in code and all sounds are generated in code; there are no outside assets or libraries.

All rights reserved; source is public to read.
