# Balance

All numbers come from computer players, not people. Unless it says otherwise, both sides play at level 4 of 5.

**How cards are measured.** Both sides get the same number of random cards (one to six) and play one round. Nobody earned their cards by losing, so a card's win rate is unbiased; 50% is neutral. With 3,600 rounds each card appears about 330 times, so a single rate can be off by about 5 points. Card pairs in those rounds appear only about 20 times, which is too few to act on. Pairs worth watching, and twelve themed six-card builds, are played 120 times each instead (about 9 points either way).

## Before and after

| | Before | Now |
|---|---|---|
| Strongest card | Bloodhound 85.0% | Grapeshot 60.4% |
| Weakest card | Powder Keg 30.9% | Long View 41.1% |
| Themed builds (first tested after change 3) | 24.2% to 64.2% | 35.0% to 64.2% |
| Each bot level against the one below, whole matches | 56.7 / 73.3 / 76.7 / 60.0% | 93.3 / 96.7 / 76.7 / 80.0% |
| Match to 5 wins | 7.7 rounds, 1.8 min of fighting | 8.1 rounds, 1.8 min |
| Winner of round 1 wins the match | 55.6% | 55.6% |
| Comes back from 2 or more behind | 20.0% | 27.2% |
| Goes to the deciding round | 27.5% | 45.0% |
| Health from 90% to nothing in under a second | 0.5% of rounds | 0.9% of rounds |

## Targets

| Target | Result |
|---|---|
| Every card between 40% and 60% | Met, within the margin: 41.1% to 60.4% |
| Every themed build between 35% and 65% | Met: 35.0% to 64.2% |
| Every tested pair between 35% and 65% | Nearly: three of 65 are outside, all by less than the margin. Bloodhound + Stage Door 68.3%, Grapeshot + Deep Pockets 66.7%, Sleeper Mines + Rubber Rounds 32.5% |
| Every bot level beats the one below | Met |
| No round or match that never ends | Met |
| Neither side of the stage favoured | Met, within the margin: the left side wins 44% to 56% depending on the arena, and sides swap every round |
| Losing a round still leaves a way back | Partly: 27% from two behind and 13% from three behind in a match to 5. In a match to 3 it is only 9% |
| Every way of drafting can win | Mostly: in matches to 5, themed drafting wins 45% to 67%. Drafting at random wins 34%, as it should |

Grapeshot + Deep Pockets has been between 66% and 70% in five separate measurements, so that one is a real, small edge.

**Strongest combinations now:** Bloodhound + Stage Door, Grapeshot + Deep Pockets, Cornered + Understudy, Bloodhound + Slow Burn, and the Homing Swarm build.

## Ladder

How often a computer player beats each rival on the first try, 30 matches each (60 for the old ladder), so read these as rough. The newcomer is a stand-in for a weak player: half a second to react, wide aim, almost no parries, random cards. It is still a computer, not a person.

| Rival | Newcomer, old ladder | Newcomer now | Level 1 | Level 2 | Level 3 | Level 4 |
|---|---|---|---|---|---|---|
| 1. Pim | 28% | 97% | 100% | 100% | 100% | 100% |
| 2. Dorrit | 28% | 87% | 97% | 100% | 100% | 100% |
| 3. Old Bram | 5% | 33% | 57% | 93% | 100% | 100% |
| 4. Vesper | 3% | 17% | 33% | 73% | 97% | 97% |
| 5. The Usher | 0% | 0% | 27% | 63% | 87% | 97% |
| 6. Marrow | not run | 0% | 3% | 47% | 90% | 90% |
| 7. Fennel | not run | 0% | 0% | 13% | 47% | 80% |
| 8. Baroness Quill | not run | 0% | 0% | 0% | 17% | 43% |
| 9. Jester Null | not run | 0% | 0% | 0% | 30% | 37% |
| 10. The Director | not run | 0% | 0% | 0% | 7% | 23% |

The first two duels are now played to 3 against a new Beginner level, which holds fire for about the first 2.5 seconds. Most later rivals dropped one level. After a loss to the rival you are on, your next try starts with an extra card (two after a second loss). With one extra card the newcomer beats The Usher 22% of the time instead of 0%, and Marrow 10%.

## What changed

1. Bloodhound turns less and only for a second. Powder Keg, Firecracker, Thick Air, Patient Shot, Stage Door and a dozen others were raised; Barbed Cloak, Grapeshot, Return Ticket and Thick Coat were lowered. Bot levels were spread further apart.
2. Bots had been firing near misses with explosive cards as if they burst in mid-air. Fixed. Stagehand, Hot Stage, Vanishing Act, Parasol and Trapdoor Drop raised; Understudy and Twin Barrel lowered.
3. Cold Snap, the explosive cards, Falling Props and the speed cards raised; Corkscrew, Understudy, Spring Heels and Riposte lowered.
4. Cold Snap also slows reloading. Parasol falls faster. Snowball and Close Quarters raised. Bots draft from the measured card ratings.
5. Bloodhound, Snowball, Thick Coat, Grapeshot, Copycat and Cannonball lowered; Powder Keg and Long Guard raised. Two ladder rivals, Marrow and The Director, were too steep a step and were softened.
6. Aimed at pairs and builds that were outside the range in more than one measurement:
   - Bloodhound + Snowball won 76%. Snowball now grows with distance flown, not time, so slow homing shots no longer get full size for free: 61%.
   - A second Grapeshot *lowered* total damage by 40%, and a second Bloodhound by 30%. Both are now one to a player. The Shotgun Rush and Homing Swarm builds were rewritten to match, so their earlier numbers are for a different build.
   - Rubber Rounds bounced mines away from the wall they should stick to. Mines now stick at once.
   - Thick Air softens hits a little less, which brought Fortress from 67% to 57%. Close Quarters, Running Shot and Roller Skates raised.

7. Shots are now drawn and hit at a size that follows their damage, so everything was measured again. No card numbers were changed. Cards now win 40.7% (Long View) to 58.9% (Copycat), builds 35.0% to 65.8% (Homing Swarm, inside the margin), and an average round takes 12.4 s, down from 13.0. The tables above are from before this change.
8. The ladder was made easier at the start, as shown above.

Raw tables are in `results/`, numbered in order.