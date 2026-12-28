# The survival game: how its parts fit together

One ship in the middle of a storm that closes in. For 30 minutes, more and more comes at it, and at 5, 10, 15, 20 and 25 minutes a boss. Whoever beats the last one, the leviathan, has made it. The only thing that ends a run early is the one health bar at 0.

`step` in `live/battle.blood` is the whole game in 40 lines: read it first. `Space`, above it, is everything there is in a run.

## Who owns what

Each part has a file in `live/` for its rules and one in `web/` for how it looks. Work in your own two, and touch the others only where they call you.

| Part | Rules | Page | Where to start |
|---|---|---|---|
| The ship's rooms and sizes | `live/ship.blood` | `web/ship.js` | The same places are in `art/ember/layout.json`, which the pictures are rendered from (`SHIP=ember scripts/ship.sh`). If a wall or a post moves, change all three and render again. |
| What moves on board, and how the ship flies | `live/space.blood` | `web/crew.js`, `web/spring.js` | `run`, `fly` |
| Storm and clock | `live/storm.blood` | `web/storm.js`, `web/clock.js` | `storm_at`: how far away the storm is at each moment |
| Health and repair | `live/health.blood` | `web/clock.js`, `web/damage.js` | All damage to our ship goes through `Space.harm`, all repair through `Space.mend` |
| The reactors | `live/power.blood` | `web/power.js` | `Space.blackout` turns off guns, engines or shields for a while, when an EMP gets through. Whoever depends on one asks `Space.much`, in percent, or `Power.is_on`. The rest is an engineer's: `docs/progress.md`. |
| Armor | `live/armor.blood` | `web/suits.js`, `drawGlance` in `web/guns.js` | `through` says how much of what a gun does gets through light, medium and heavy armor. Every gun hits with `Space.hurt_by` and `Space.wound_by`, which ask it, and what does next to nothing leaves a `.Glance`: a cold streak that bounces off. A new enemy needs its armor in `armor_of`, and a new way to hurt one a `By` |
| Side guns | `live/guns.blood` | `web/guns.js` | `Space.work_gun`. `Stats` are what every gun can have, a `GunPath` is how far one make has come, with its `Stats`, and all guns of that make share it (`Space.set_paths`). Whoever is at a gun changes its make with `pick`, 1 to 4 (`web/swap.js`). It forgets nothing and stays as hot as it was, but can't shoot for 3 seconds (`SWAPS`). What just happened and is only there to be seen is a `Spark` (`Flash`) |
| Cannon | `live/cannon.blood` | `web/guns.js` | `Space.work_cannon`, `Space.go_off` for a shell that blows up, `Cannon.is_right` for the timed reload |
| Black hole | `live/hole.blood` | `web/hole.js` | `Space.open_hole`, `Space.move_holes`. Whatever is loose in space asks `Space.tug` |
| Fire, shocks and cracks on enemies | `live/woe.blood` | `web/woe.js` | A `Woe` is in each small one and each boss. `weakness` is in all damage, and whoever moves someone multiplies by `speed` |
| Shells and hits | `live/shells.blood` | `web/guns.js` | `Space.throw`, `Space.throw_at`, `Space.land`, and `Space.fire` for one that can do more |
| Swarm | `live/swarm.blood` | `web/swarm.js` | `traits_of` has what each kind is like, `COMES_AT` when it joins, and `wanted_at` how many there are. A new `Breed` also needs a row in `number_of_breed`, `breed_of`, and `BREEDS` on the page. All damage to them goes through `Space.hurt`, or `Space.hurt_through` for what armor doesn't stop, and `Space.sear` for fire. A tick first hangs around beside the hull for `LINGERS`, where every gun can hit it, and begins again when we leave it behind. Then it holds on (`is_clasped`), moves with the ship and drinks, and only `sear` hurts it: flames, the burning trail, and the pilot's jets and afterburner. The shield wave throws them off. A missile (`Space.launch`, `Space.home_in`) is one of them only so that every gun, blast and flame can hit it: raiders shoot them, they turn after us, and they give no points and no scrap. No more than `CLASPED_EACH` for each of the crew hold on. A spitter stays `SPITTER_WIDE` off our side and shoots. What they do when they die is in `Space.sweep_swarm`. `Space.hatch` lets some out anywhere. They fly on their own and not with the ship, so a ship that is faster than `flies` and `HASTE` together leaves them behind, but no further than `TOWED`. While it is that fast, new ones come from ahead |
| Scrap and levels | `live/scrap.blood` | `web/scrap.js` | `Space.leave_scrap` and `Space.scatter` leave some in space, `Space.gather` takes it in. Each full bar is a level for the whole ship, and brings a free crate (`LEVEL_CRATES`): `Space.gun_strength`, by which every gun multiplies its damage, and `Fit.most_hull` |
| Power-ups | `live/boosts.blood` | `web/boosts.js` | One floats up every 32 seconds (`BOOST_EVERY`), and whoever steers flies through it. `Space.lift` is what each kind does. How long one still works is in `Fit` (`fast`, `hot`, `pull`), and the engines, the guns and the scrap ask there. A new kind is a row in `Lift`, `lift_at`, `number_of_lift`, and `LIFTS` on the page |
| Bosses | `live/bosses.blood` | `web/bosses.js` | `Space.bring` puts one in space, timed or waiting at a place. `COMING` is when, `build_of` what each is like. All damage to them goes through `Space.wound`, or `Space.wound_at` when one knows where it hit. More below. |
| Relics | `live/relics.blood` | `web/relics.js`, `web/saws.js` | Each beaten guard of a place leaves one of six, never one that is there already, and they stay until someone takes them. Only the saw ring wears out, after 2 minutes on board (`SAW_LASTS`), and can then come again. The ship has one (`Space.relic`), and flying through another swaps them. Each is asked for where it matters, with `s.bears(MIRROR)`, or does its work in `Space.use_relic`. A new one needs a number, raise `RELICS`, a row in `RELICS` on the page, and a picture (`relic` in `art/npcs/pieces.js`) |
| Fire and foam | `live/fire.blood` | `web/fire.js`, `web/crates.js` | `Space.ignite` for whatever hits the hull, `Space.kindle` for a fire at one place, `Space.burn`. A post that burns can't be worked (`Space.clear_posts`), and extinguishers fill up in the rack in 5 seconds (`Space.refill`). Hits light no more while there is one fire for each of the crew and one more (`LIT_AT_ONCE`) |
| Crates and stations | `live/crates.blood` | `web/crates.js` | `Space.load` brings some on board. `haul` is lifting, throwing, catching and putting down, `Space.deliver` a crate that comes to a station. `Body.load` says which one is on whose shoulder. |
| The vote | `live/vote.blood` | `web/cards.js`, `web/card-*.webp` | `Space.open` stops everything and lays out three cards, `Space.hold_vote` counts, and `Space.still` counts down the vote, and then a blink in which one sees what won. Votes are `Push.pick`, from `VOTES` + 1 on. |
| Ship and crew upgrades | `live/fit.blood`, `live/powers.blood` | `web/upgrades.js`, `web/powers.js` | Others ask `Fit` how strong something is. A new one is a row in `UPGRADES`, in `PATHS`, and in `web/upgrades.js` at the same place, and a picture (`art/cards/cards.js`). The last of each path comes after `FULL_AFTER` steps in it. |
| Cards for the guns | `live/gun_cards.blood` | `web/gun-cards.js` | `Space.gun_cards` offers three, for three of the four makes and the cannon, one of them for a make that is mounted now, `Space.take_gun_card` does what one says, `gunCard` is its words and sign, and what it makes of what: that is worked out on the page from the steps, so a number that changes in `live/guns.blood` or `live/cannon.blood` has to change there too |
| What a pilot can do | `live/helm.blood` | `web/helm.js` | `Space.man_helm` comes first in each moment, as the wormhole moves the ship. `Fit.pilot` is how deep whoever steers is in each branch, so others ask `s.fit.pilot[ENGINES] >= RAM`. `Space.is_slipping` is whether nothing can hit us now. The autobrake, which needs no talent, is here too |
| Points and score | `live/score.blood`, `live/board.blood` | `web/score.js`, `web/ending.js`, `web/best.js` | `Score.points` for kills, `Score.times` for the multiplier, and `Score.worth` for what is left at the end. `Space.credit` counts what one person did. Whoever damages small ones for a gun has that gunner in `s.score.hand`. Only what the page shows is sent during a run: `Room.sum_up` makes the scoreboard at its end |
| Maps | `live/maps.blood` | `web/maps.js` | `twist_of` is how much harder each one is, in percent, and `twisted` which small ones come sooner on it. Whatever depends on the map asks these with `Space.map`: `hull_at`, `wanted_at`, `for_crew`, `place_at`, `storm_at`, and `Space.harm` for all that hurts us. A new one is a row in both files, and `MAPS` |
| Map and radar | `live/radar.blood` | `web/map.js` | `Space.look` remembers where the radar has been (`trail`) and which places it has found (`known`). `marksOf` in `web/hold.js` gives both maps, the large one and the small one at the helm, `{ x, y, name, color, size, isUrgent }` for each thing, or `isHidden` for what nobody has found yet |

`web/hold.js` has the keys, the camera and the order in which all is drawn, and no more. What stays at its place in space, such as scrap or a wreck, is drawn from `drawSpace` there.

## Not built yet

This has a place to go, and nothing in it: the 5-player ship. Numbers for how hard it is are a first guess.

**Everything can stand still.** While `Space.still` is above 0, `step` only counts it down: no clock, no shells, nobody walks. The page has it as `space.still`, in seconds. What people push still arrives, and that is how they vote: `Space.hold_vote` reads `pick` before the `return` at the top of `step`.

## Bosses

Each of the timed ones has one big attack. `Boss.act` is 0 while it only shoots, 1 while it gets ready, which everyone can see, and 2 while it goes on. They always follow, and whoever gets `GETS_AWAY` far off has escaped the attack.

| At | Who | Its attack | What helps |
|---|---|---|---|
| 5:00 | Raider | Six missiles from the tubes along its side | Shoot them, or burn away. Its engine is warm |
| 10:00 | Sentinel | A beam that sweeps over us from the stern | Fly on ahead of it. Meanwhile its warm back is open |
| 15:00 | Nest | Ticks without an end, one for each sac now and then | Break the glowing sacs. After the last one its middle is bare |
| 20:00 | Maw | Pulls us in and bites | Burn away. A cannon shell in the open mouth hurts a lot and shuts it |
| 25:00 | Leviathan | Lies around us and closes the ring | Break one of its glowing pieces, and it lets go for a while. Beating it wins |

Six places are on the map (`place_at`, other ones in each run), each with one of these, smaller and without its big attack. It sleeps until we are `WAKE` near, gives up when we are `HUNT` far from its home, heals there, and leaves a crate. The longer it is left alone, the more it takes. Two to five minutes after it is beaten (`RETURNS`, `RETURNS_WITHIN`), it comes back to the same place, but never where we can see it. Each time (`Boss.rank`, and `Den` counts them) it has half its first hull more, hurts a quarter more and is a little larger, and its name gets a Roman number. A crew of one or two meets bosses with less hull (`Space.for_crew`).

**Shields.** The hull of a timed one has three sections (`SECTIONS`). When one is empty, whatever else would have hit it is lost. It raises a shield (`Boss.shut_up`), throws an EMP, and takes nothing until the crew has done one thing (`Boss.wound_shut`, `Space.choke`). So no gun, however strong, skips the fight. Then it is dazed and takes half as much again for 8 seconds (`WEAK_FOR`, `WEAK_TAKES`). A shield that nobody breaks is gone after 90 seconds (`SHUT_FOR`), without that. Behind it, all but the leviathan come nearer. Guards of places have none.

| Who | Behind its shield | What breaks it |
|---|---|---|
| Raider | Missiles, one after another | All four launchers on its back. Every gun is good for that |
| Sentinel | Its beam goes all the way around | Its warm back, but only while we are behind it. Gatling, rail gun or cannon |
| Nest | It turns, and ticks pour out | All five sacs, which are whole again. Every gun |
| Maw | It sucks again and again | One cannon shell in the open mouth, which draws in those that come near and lets them past small ones |
| Leviathan | It closes the ring | Three glowing pieces, one shown at a time. Each lets the ring go for a moment |

`Boss.stage` counts its shields, `shut` and `weak` are the moments left, `links` the pieces to go, and `parts` what is left of the launchers, the back, the sacs or the pieces. A test that wants to beat one at once sets `stage` to 2.

`parts` are the sacs and the pieces. The leviathan is a ring: `x`, `y` is its head, `way` where on the ring that is, `ring` how wide. Everything else is counted from there, so ask `Boss.part_at`, `Boss.is_on` and `Space.far_to_boss`, never its `x` and `y`.

## How many small ones there can be

At most `SMALLS`, 160. Each takes about 15 bytes in every message, so that is 2.4 KB, 20 times a second, for each page. Without a graphics card, a page of 1280 x 720 needs 3 ms of its own time for a frame with 160 of them, and draws 60 frames a second with up to 100, and 30 with 160. Nobody has measured it on a phone. More of them only makes sense if they also get easier to send.

## How hard it is

The numbers come from scripted crews of three that played whole runs, as fast as the computer can. Of 32 careful ones, 12 won, and half of them got past minute 15. With shakier hands, 6 of 16 won. The same crews do a little worse in real browsers. About five minutes of a whole run are votes, in which the clock stands still.

- The small ones: `FEW`, `MORE`, `STEEPENS`, `CROWDS`, `EVERY` and `SOONEST` for each stage of five minutes, `DIGESTS`, `toughness` and `bite_at` in `live/swarm.blood`. Bites are what takes the most from the hull, so that is where to begin.
- How well they keep up: `HASTE` and `HURRIES` in `live/swarm.blood`. Until they flew on their own, a crew of three with shaky hands won 21 of 32 runs, and now 17. It flies a lot and leaves many behind, so it has a fifth fewer kills by minute 9, and a tenth fewer by minute 24. A ship that does nothing but fly in circles at 60 got much safer: it won 10 of 12 runs, and none of 12 before, with 130 to 630 kills. The script goes around every mine, which people can't do as well.
- What we get: `FIRST`, `STEEPER` and `LEVEL_DAMAGE` in `live/scrap.blood`, and `GUARD_CRATES` in `live/bosses.blood`. Also `BOOST_EVERY`, and what power-ups give, in `live/boosts.blood`. With them, a scripted crew that flies through them won 13 of 32 runs, and 9 of 32 without.
- Relics, in `live/relics.blood`: with one given at minute 3, which is sooner than anyone gets it, the crew won 6 to 8 of 12 runs, and 4 without. With storm glass it won 3, as it never goes into the storm on purpose. `FLAK` counts the most: at 160 the scrap gun won 12 of 16, at 110 it wins 8, and 5 without a relic.
- The large ones: `hull` in `build_of`, and `BOSS_HURTS`, `SALVO_HURTS` and `BEAM_HURTS`. For the missiles of raiders, `FUEL`, `LEADS` and the row of `.Missile` in `traits_of` in `live/swarm.blood`.
- On board: `MENDS` in `live/health.blood`, `BURNS_HULL` in `live/fire.blood`, `FIERY` and `SKIFF_FIERY` in `live/shells.blood`.

- The side guns, in `live/guns.blood`. With both of them a Gatling from the start, a crew whose hands shake won 12 of 16 runs, and 11 of 16 with lightning. Before the Gatling got faster rounds, a higher rate and 8 seconds until it is too hot, and all guns turned faster, that was 3 of 16 and 7 of 15. The careful crew won 23 of 32 runs with this, and 17 before. The other two makes haven't been measured.
- Since then, a plain Gatling is too hot after 5 seconds, and the raider, the nest and the maw take more: 15,000, 40,000 and 50,000, and before that 9000, 22,000 and 32,000. The same crew with shaky hands won 27 of 64 runs with this, and 26 before. Of those they beat, half of the raiders lasted longer than 21 to 27 seconds (17 to 18 before), of the nests 25 to 39 (17 to 19), and of the maws 58 to 132 (26 to 39). A few more of these crews were lost to the raider or soon after it, 11 instead of 5. Without any upgrades and with a Gatling on each side, those three take about 50 seconds, 2 minutes and 4 minutes.
- The leviathan should take a crew without any upgrades 4 to 8 minutes, as Will asked for, so it has 300,000 and not 190,000 any more. With a Gatling on each side it takes nearly 8 minutes, with two rail guns nearly 5, and with a Gatling and the cannon about 4. Two lightning guns take 12, the cannon alone 9, and flames don't reach it. The crew with shaky hands won 22 of 64 whole runs with this, and 27 before.
- Then Will asked for all bosses to take twice as much, and for more small ones, in stages that begin at 5, 10 and 15 minutes. So the raider takes 30,000, the sentinel 36,000, the nest 80,000, the maw 100,000, the leviathan 600,000 and guards of places twice as much as before, and there are 9 small ones instead of 6 at the start, 21 instead of 16 at minute 5, 43 instead of 28 at minute 10, 76 instead of 42 at minute 15, and 102 instead of 57 at minute 20. The crew with shaky hands and no talents won 4 of 32 runs with this, and 16 before; with only the bosses changed, 11. With 8 talents each, it won 12 of 16, and all 16 before. Without any upgrades, the leviathan now takes about twice the 4 to 8 minutes above, by the numbers and not measured, and the storm closes in 5 minutes after it comes, so it can hardly be beaten like that.
- Fire, in `live/fire.blood`: one that nobody put out ended a run after 2:15, and the raider lit up to 14 in its first minute. Now it takes 3:50, as a large one takes 2 a second and not 3 (`BURNS_HULL`) and spreads after 80 seconds and not 40 (`SPREADS`), and hits light fewer at once. The crew of three with shaky hands won 13 of 24 whole runs with this and the faster rack, and 11 before. Scripted crews of one still end at the raider, by its shells.

The calm got three times as wide after that. The same crew, which flies faster between places since then, won 9 of 16 runs, and 8 of 16 in the old size.

Then each level began to bring a crate, as Will asked for. That is about 50 more in a whole run, so some 70 to 80 votes in all. The crew with shaky hands and no talents won 22 of 32 runs with this, and 4 without. It opens each crate at once and votes at once, so for people it is worth less, and takes longer: 6 seconds for each vote would be 8 minutes.

Then Will asked for all enemies to have twice the health and do twice the damage, for more medium ones from 5 minutes on, for some that shoot, for ticks that only fire gets off, and for guards that come back stronger. The raider has 60,000 now and the leviathan 1,200,000. The crew with shaky hands won 4 of 16 runs with 8 talents each, and none of 16 without talents. Most were lost in minutes 5 to 7, to the raider and what comes with it. Before the crates for each level were real and only copied by the script, the crew with talents won 8 of 16 with everything only doubled, 6 of 16 with the ticks too, and 0 to 4 of 16 when more medium ones came. So `COMES_AT` is about as steep as it can be. Since ticks hang around for 10 seconds before they hold on, about 15 of them get to hold on in the first 5 minutes, and 50 before, and the crew won 6 of 16 with talents, and still none without.

Then Will found the raider's shots too hard to dodge, as they flew along with our ship. Now raiders shoot missiles, which fly on their own, can be shot down, and miss a ship that is fast already and burns away. The crew with shaky hands and 8 talents each won 8 of 16 runs with this, and 2 of the same 16 before. Four of them were lost before minute 8, and 13 before. The script shoots missiles like all else that comes near.

Then came armor, as Will asked for: "when it's weak, it should really be weak". Ticks, mines and missiles are light, all other small ones and the guards of places medium, and bosses that come at their time heavy.

| | Light | Medium | Heavy |
|---|---|---|---|
| Gatling | good | good | a tenth, a quarter with Grinder after a while |
| Rail gun | a third, all of it with Clean sweep | best | best |
| Lightning | stuns | stuns, and knocks a guard out for 2 seconds | a tenth |
| Flames | best | a tenth, all of it as a Bunsen burner | a tenth, almost half as a Bunsen burner |
| Cannon | a third | good | more than half |

The nest has 300,000 since then, the maw 500,000 and the leviathan 4,000,000, as a rail gun with many upgrades beat them in 10 to 30 seconds. A crew with 8 talents each that changes to rail guns for these bosses won 7 of 16 runs. In half of the fights it needed more than 55 seconds for the raider, 80 for the sentinel, 55 for the nest, 75 for the maw and 30 for the leviathan. With Gatlings only, which leaves these bosses to the cannon, the raider took two to four times as long.

Then the timed ones got their shields, and other hulls: raider 45,000, sentinel 60,000, nest 260,000, maw 450,000 and leviathan 5,000,000. Will wants 2 to 3 minutes with a good crew, and longer for the last one. A crew with 8 talents each that changes guns won 17 of 48 runs. In half of the fights it won, it needed more than 1:49 for the raider, 2:50 for the sentinel, 1:59 for the nest, 1:24 for the maw and 2:51 for the leviathan. The same crew without shields won 16 of 48, in 1:25, 1:41, 0:42, 1:37 and 0:32. Crews of one or two were not measured, and the leviathan is still shorter than it should be.

A crew of one or two is not measured well: the script leaves one of the two guns empty, and never got further than minute 15.

## What a run is worth

Each kill gives the crew 10 points (`KILL_POINTS`), and nothing else gives any. Each beaten boss raises a multiplier, which starts at 1: by 0.2 for one that came at its time (`TIMED_EXTRA`), and by 0.1 for one at a place on the map (`GUARD_EXTRA`). It is at the top, and next to each boss's name is what it would add. **Only a run that is won gets it.** So whoever goes after one more mini boss risks all of it. What is left at the end is the number on the leaderboard, and everyone's XP, but a win gives at least 42,000.

Of 32 runs of a scripted crew of three, 20 were won, with 2300 to 3400 kills and a multiplier of 2.9 to 4.8: 73,000 to 160,000 points. They clear nearly every place on the map, and people probably won't. Those that were lost after minute 20 had 6,000 to 31,000 points, and those before minute 10 2,000 to 5,000.

The first real person to win, alone on the first map, had 279 kills and a multiplier of 2.3: 6,417 points. The first real crew of three to win had 2,166 kills and 2.7: 58,482 points. A crew of two lost after 24 minutes with 23,210, and those who lost alone had 10 to 570. For Will, about three runs should reach a capstone, which takes level 5. So a level takes 1,000 XP times its cube (`xp_for` in `live/stoker.blood`), 125,000 for the fifth, and a win gives at least 42,000 (`WIN_XP`), so that it is as true for one person as for three. A crew like the scripted one, with two or three times the points, still gets there in one or two.

Runs on the leaderboard from before there was a multiplier are counted again when the server reads them (`read_board`).

## Adding a field

1. Put it in the struct, **with a default** (`pub scrap: u64 = 0`), or saved runs end with the update.
2. Pack it in the `push_…` of that file and read it in `read_…`, in the same order. Without it the page guesses wrong, and things jump.
3. If the page draws it, write it in `put_…` and read it at the same place in the reader in `web/`. The order of the parts is `put_space` in `live/sight.blood` and `draw` in `web/live.js`.
4. If it is a new part: a file with these three functions, a line for each in `live/sight.blood`, and a line in `step`.
5. A limit for it in `Space.fits` in `live/save.blood`, if a wrong number could do harm. If it is a list, also give it a most: each message has all of it.
6. Raise `VERSION` in `live/wire.blood`, and the two numbers in `a full room` in `tests/browser.mjs`. When two branches both raised it, take the higher one and add 1.

`what is sent comes out as it was` in `live/survival_tests.blood` finds a mistake in 2. Constants and private functions share one namespace over all files in `live/`, so give yours names that nobody else would take.

## Measures

A moment is 50 ms, `MINUTE` is 1200 of them. Someone on foot is 1.8 units wide. The deck counts from the ship's upper left corner, 76 long and 22 deep, with the bow to the right. Space counts from the middle of the storm. That begins 4320 units away (`CALM`), 2880 in the narrows: 29 seconds of burning from the middle, from rest, with new engines. When that changes, places, `RADAR`, `MARK_STEP`, `JUMP_FAR`, `OUT_THERE` and the map in `web/map.js` have to go along. `to_deck` and `to_space` go between them.
