# Duel Draft

A one-against-one platform duel for the browser. Fight a short round with pistols and parries; whoever loses drafts an upgrade; fight again. Cards stack, so the last rounds look nothing like the first.

**Play:** https://zach-shirley.github.io/duel-draft/

![A duel on the carousel](sheets/duel.jpg)

**Status:** finished and playable. Desktop with a mouse and keyboard, or gamepads; phones by touch, held sideways. Balance is measured with computer players only: every card wins between 41% and 59%, and every themed build between 35% and 66%. Coming back in a short match is harder than planned. A simulated weak player used to win 28% of the first two ladder duels and now wins about 90%. [All targets and results](BALANCE.md).

## What is in it

- 69 cards that change shots, defence, movement or the arena. Most cost you something. Each has its own picture.
- Shots look like their build. Size follows damage, every shot card changes the shot, and stacks look stronger. What you see is what hits.
- Duelists look like their build too: armour, skates, wings, a parasol, a lantern, a glass bell, and a pistol that grows a part for every shot card.
- 14 arenas with lifts, a carousel, a breakable bridge, a falling weight and more. Spotlights follow the duelists, lamps swing when a shot passes, and blasts leave marks. Sides swap every round.
- Six computer levels, a ten-rival solo ladder that starts gently and helps after a loss, quick duels, two players on one keyboard or gamepads.
- A card collection, and a card lab for trying any combination of cards on either side.
- Pause, mute, key rebinding, and progress that survives a reload, including a match in progress.

[All card pictures](sheets/cards.jpg) · [every shot](sheets/shots.jpg) · [every duelist](sheets/fighters.jpg)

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

`tests/browser.mjs` and `tests/touch.mjs` play the page in a real browser, and `tests/sheet.mjs` paints the picture sheets. They need Playwright; set `PLAYWRIGHT` to its folder.

## How it is built

- `src/rules/` holds the whole game with no page code: `engine.js` (movement, shots, damage), `cards.js`, `arenas.js`, `bot.js`, `match.js`. The browser and the simulator run the same files.
- `src/page/` draws it, plays sound, reads input and saves. `shots.js`, `fighters.js`, `props.js` (living scenery), `scenery.js` and `art.js` (card pictures) all draw from the same build, so a card looks the same everywhere.
- `tools/` runs simulated matches. Bots see the duel 0.18 to 0.6 seconds late, depending on level, and never read inputs.

Balance history: [BALANCE.md](BALANCE.md). Raw results are in `results/`.

## Tested, and not

Balance was measured again after shot sizes changed, over 3,600 simulated rounds; see [BALANCE.md](BALANCE.md). On a laptop with built-in Intel graphics at 1920x1080, an ordinary or late fight takes about 7 ms a frame. The most crowded fight that could be built, 18 cards each and over 130 shots, takes about 21 ms. Since then the rings around hits and portals are drawn from ready-made pictures, which took about a third off a frame full of portals and did not change one full of explosions (old and new drawn in turns on a busy laptop). Explosion light, small glows and debris chips were made lighter next: fights full of explosions take about a tenth to a sixth less time per frame at 1920x1080 (for example 18.0 to 15.2 ms), with no gain at phone size or in quiet fights. Rule tests and a scripted run through the page in Chromium pass. Not tested yet: real gamepads, a real phone (touch is tested in Chromium with simulated fingers), Safari and Firefox, the sound by ear, and how hard it feels to a person.

## Credits

Designed and written with Claude (Anthropic) for Zach Shirley. All art is drawn in code and all sounds are generated in code; there are no outside assets or libraries.

All rights reserved; source is public to read.
