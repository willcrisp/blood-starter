# What players keep between runs

Agreed with Will on 2026-12-26. A run starts from nothing, as before, but whoever plays gets better at what they do on board. This page says how, and which file has which part.

## In short

- **A stoker** is what one player keeps: a level and talents in each role, and the highest map they have opened. There is no logon and no password. The browser holds a secret key, and people only see the name.
- **Three roles**: pilot, gunner, engineer. One is picked in the lobby and stays for the run. Two people can have the same one. A role never locks a console: anyone can work anywhere, but talents only help who has the role.
- **Talents**: each role has branches, to specialize. A branch has 8, each takes one point, and there are no ranks. One starts at the top and works down: the branch forks, comes together at its small capstone, and forks again to two capstones. So a capstone takes 5 points, both of a branch 7, and a role has 8 at the most. Between two branches is a **mixed talent**, for whoever has the small capstones on both sides. In the lobby, all points can be taken back at any time, for free.
- **Points**: every kill gives some, for the whole crew. Each boss and mini boss that is beaten raises a multiplier, which everyone sees at the top. It only counts when the run is won: with the ship, it is lost. What is left at the end is the score for the leaderboard and also the experience (XP) that everyone gets, in the role that they played. A win gives at least 42,000 XP (`WIN_XP`).
- **About three wins reach the first capstone**, as Will asked on 2026-12-28, also for who plays alone. The first win is 3 levels, the second brings the fourth and the third the fifth. A level takes 1,000 XP times its cube, all in all: 1,000, 8,000, 27,000, 64,000, 125,000, and 512,000 for all eight. A lost run gives its points: nothing much early on, and two levels to a new crew of two that got to minute 24.
- **Levels that people had before that stay.** `Stoker.rule` says by which rule a file was saved, and `read_stoker` gives older ones the XP that their level takes now.
- **Maps**: who wins one opens the next, harder one, for everyone on board. A crew can play each map that *any one* of them has opened. Each has a leaderboard of its own.
- **Before a run**, everyone meets in the lobby: who is here, with which role, whether they are ready, and which map it is. It starts when all are ready. Whoever changes something isn't ready any more, and after a new map or when someone leaves, nobody is. Alone, the button says Start.

## Who owns what

| Part | Files | What is in there |
|---|---|---|
| The stoker | `live/stoker.blood`, `server/stokers.blood`, `web/stoker.js` | `Role`, `Talents`, `Career`, `Stoker`: XP, levels, what may be picked, saving, the key, and the link to another device. All shared fields in `Space`, `Person` and the messages. |
| Points and multiplier | `live/score.blood`, `web/score.js` | `Score.points`, the multiplier, `LEVEL_POINTS`, `xp_for` and `xp_of` (how much XP a level takes and a run gives, in `live/stoker.blood`) |
| Lobby, maps | `web/lobby.js`, `live/maps.blood`, `live/board.blood` | Role, map and ready, how a map is harder, a leaderboard for each |
| Talent trees | `web/talents.js`, `live/talents.blood` | The screen, the words, and what the gunner's and the engineer's do |
| Pilot | `live/helm.blood`, `web/helm.js` | Sidestep, wormhole, engines |
| Power | `live/power.blood`, `web/power.js` | What an EMP turns off, and the engineer's Power branch |

## The names that everyone uses

In `live/`:

- `Role`: `.Pilot`, `.Gunner`, `.Engineer`, as numbers 0, 1, 2 (`number_of_role`, `role_of`).
- Branches are numbers from 0, in each role:

  | Role | 0 | 1 | 2 | 3 |
  |---|---|---|---|---|
  | Pilot | `THRUSTERS` | `WORMHOLE` | `ENGINES` | |
  | Gunner | Gatling | Rail gun | Lightning | Flames (the same numbers as `number_of_make`) |
  | Engineer | `BIG_GUN` | `MENDER` | `REACTOR` | |

- `Talents`: what someone has of each branch (`one` to `four`), a bit for each talent, and `mixed`, where bit 0 is the one between the first two branches. The bits of a branch are the same everywhere:

  ```
          ROOT 1
     LEFT 2    RIGHT 4
          MINI 8              needs LEFT or RIGHT, and a mixed one needs the MINI on both sides
  LOW_LEFT 16  LOW_RIGHT 32
  CAP_LEFT 64  CAP_RIGHT 128
  ```

- **`knows(s.picks(who, role, branch), LEFT)`** is what every rule asks, and `s.mixes(who, role, n)` for the mixed ones. `picks` is 0 if they don't play that role now. `who` is the `id` of a body. It works in `step`, and gives the same on the page.
- `Space.mates`: everyone's role and talents in this run. They can't change while it goes on.
- `Space.map`: which map it is, from 1 to `MAPS`.
- `Person` has `role`, `level`, `talents`, `is_ready`, and `maps`, the highest that they opened. `Room.map` is the one that is chosen.

On the page:

- `room.stoker`: ours, `{ role, maps, careers: [{ xp, level, left, next, needs, talents: [0, 0, 0, 0, 0] }, …] }`, one career for each role. `talents` are the bits of the four branches, and then the mixed ones. `left` is how many points aren't used, `needs` how much XP the next level still takes, and `next` how far it is to the next level, from 0 to 1.
- `room.people[…]`: also `role`, `level`, `talents`, `isReady`, `maps`. `room.map` is the chosen one, and `room.mostMaps` the highest that this crew may play.
- `room.pickRole(role)`, `room.pickTalents(role, talents)`, with all five numbers at once, `room.pickMap(map)`, `room.ready(true)`. They only do something in the lobby. The server checks each, and what it says comes back in `onchange`.

After a run, everyone got `xp_of(tally.points, is_won)` as XP. Who came late gets the part for which they were there.

## How it is kept

- The page makes up a key of 24 letters at the first visit, and keeps it in `localStorage`. It goes to the server in `Hello`, and never to anybody else. Whoever has the key is that stoker, so the private link (`#stoker=KEY`) is for oneself only.
- The server has a file for each stoker in `DATA/stokers`, named after a hash of the key. It is written when something changes, and there is none before the first XP.
- Only the server counts XP and levels. A page can ask for talents, and gets no more than its level allows.
- Before 2026-12-26, a branch was one way with 5 tiers, and `Talents` said how deep. Those are saved without `mixed`, which then is `ONE_WAY`, and `Talents.now` makes them what they are today: as many points, and the same capstone. That works for runs that go on, too.
- Two tabs of the same browser are the same stoker, who gets XP once.

## What a pilot learns

It counts while they are at the helm. The numbers are at the top of `live/helm.blood`, and a first guess.

| | Thrusters | Wormhole | Engines |
|---|---|---|---|
| First | **Sidestep**: Space throws the ship 49 units to one side in 0.7 seconds, and it flies on as before. Ready again after 8 seconds | **Scrap pull**: scrap comes from half as far again | **Hot engines**: a quarter more thrust, also for the brakes |
| Left | **Quick jets**: ready after 5 seconds | **Storm legs**: the storm takes half as much | **Nimble**: turns faster |
| Right | **Long throw**: half as far again | **Far sight**: the radar sees 500 units further, and leaves marks all around | **Scorch**: while the engines push, small ones up to 45 units behind them burn |
| Small capstone | **Slip**: nothing hits the ship during a sidestep | **Wormhole**: M, and a click on the map. It opens for 1.2 seconds, and the ship comes out there, as fast as before. Ready again after 90 seconds | **Afterburner** from the start. With the one from the engine room too, it is ready twice as soon |
| Left | **Twice**: two sidesteps in a row | **Short night**: ready after 55 seconds | **Hard brakes**: brakes and side jets twice as strong |
| Right | **Hot wake**: a sidestep leaves seven flames where the hull was | **Wide mouth**: scrap and power-ups within 260 units come along | **Thick bow**: mines, the maw's bite and the leviathan's coils do half as much |
| Left capstone | **Dancer**: each shell that flies through the ship during a sidestep brings the next one nearer, by 0.4 seconds for each moment that it is there | **Way back**: for 10 seconds after a jump, a click on the map takes the ship back to where it was, wherever one points | **Whip round**: who brakes above 40 units a second turns 1.7 times as fast for 5 seconds, and all guns do half as much again. Again after 20 seconds |
| Right capstone | **Backblast**: the jets burn what is next to the ship and throw it back, first on one side, then on the other | **Undertow**: small ones within 130 units are dragged along and torn up | **Ram**: from 40 units a second on, the bow crushes small ones and mines |

- **Blink** (Thrusters and Wormhole): a sidestep is there at once, half as far again, and what holds on to the hull stays behind.
- **Comet** (Wormhole and Engines): who comes out of a wormhole above 40 units a second burns all within 90 units, bosses too.
- The sidestep goes to where the mouse is, or to the side of A or D while one is held. On a phone, it is a button, and the stick says the side.
- The wormhole never ends in the storm. It leaves behind everyone who is after us, but what holds on to the hull comes along, and bosses follow. It is also a way out of the leviathan's ring.
- On a phone, a finger on the map points, and the jump begins when it goes up.
- The jets and the wormhole are asked for with `Push.pick`, and the point on the map goes in `x` and `y` of the same push, in steps of 19 units.

## The gunner's and the engineer's talents

`live/talents.blood` has nearly all their numbers, and `web/talents.js` a line about each. Nobody has balanced them yet.

| | Gatling | Rail gun | Lightning | Flames | Big gun | Repair | Power |
|---|---|---|---|---|---|---|---|
| First | Heavy rounds | Quick charge | Long arms | Long tongue | Greased ring | Quick hands | Bigger reactor |
| Left | Long barrels | Wide bore | Branches | Thick fuel | Steady hands | Braced | Hot cables |
| Right | Big drum | Hard core | High voltage | Wide nozzle | Long barrel | Foam boots | Thick cables |
| Small capstone | Bouncers | Overcharge | Paralysis | Fire wall | Shrapnel | Living hull | Overcharge |
| Left | Fast motor | Splinters | Static | Hot tar | Fast loader | Overweld | Cold coils |
| Right | Same spot | Dead aim | Cold coils | White heat | Heavy powder | Spare plates | Battery |
| Left capstone | Frenzy | Clean sweep | Thunderclap | Firestorm | Twin shells | Bulwark | Full burn |
| Right capstone | Grinder | Kill shot | Leash | Bunsen burner | The big one | Last weld | Feedback |

Mixed: **Rail rounds**, **Conductor** and **Plasma** for the gunner, **Scrap shells** and **Self-welding** for the engineer.

- **A gunner's** count while they are at a gun at the side that is the make of the branch. `Space.tuned` gives that gun with their steps on it, for one moment, and the gun itself stays as the crates made it. So talents never bring a gun closer to its change or to full power.
- **The first crate at the workstation** always offers the make that a gunner on board has most talents for (`Space.is_wanted`).
- **The Bunsen burner** (2026-12-28, Will's idea) took the place of Dragon. Its flames are blue from the start, and in the first second and a half they become a jet: 2.7 times as long, a quarter as wide, with half as much damage again, and the gun then gets hot half as fast. Letting go starts it over.
- **Armor** (`live/armor.blood`): some talents take a gun to armor that it can't get through without them. Grinder and Rail rounds are for heavy armor, at about half of what a rail gun does, a Bunsen burner for medium and heavy, and Clean sweep makes a rail gun good against light ones. Firestorm and Frenzy stay what they were, for swarms. Kill shot finishes off a boss that has less than a tenth left. High voltage, Thunderclap and Leash hold for longer, and do no more damage.
- **An engineer's** count at the cannon and at the repair station. Foam boots, Living hull, Spare plates, Bulwark, Last weld, Self-welding and all of Power work wherever they are on board.
- What had to be remembered is in the gun (`over`, `is_ready`, `strikes`, `streak`, `mark`), in the cannon (`window`, `giant`), in `Helm` (`again`, `back`, `whip`), and in `Space.weld`.

## The EMP, and what an engineer gets out of the reactors

There was a console once, where the crew moved bars of power between guns, engines and shields. Will had it removed on 2026-12-28: "remove the whole concept of routing power, EMP stays". So all three always run, and nobody has to look after them.

- **The EMP** (`Space.pulse`): the Sentinel, the Nest and the Leviathan throw one 20 seconds or so after they came and then about every 45, and all five throw one when they raise a shield. For 3 seconds, one sees it coming and how far it will get. It turns off **one** of the three for 5 seconds, never the same one twice in a row (`Space.blackout`). Flying away helps against the first two, and a shield or Slip against all.
- Without guns, nobody can shoot, and the cannon is a gun too. Without engines, the ship only drifts and can't turn. Without shields, they don't charge, and the hull takes 160 % of each hit.
- How strong a system is: `Space.much`, in percent. Bosses that follow us don't count what an engineer gives our engines.

What the Power branch gives, wherever the engineer is on board:

- **Bigger reactor**: guns, engines and shields are 10 % stronger. For the shields, that is how fast they charge and how little the hull takes.
- **Hot cables**: another 10 % for all guns. **Thick cables**: an EMP never turns the guns off.
- **Overcharge**: every 45 seconds, all guns do twice as much for 8 seconds, by itself. It waits while the guns are off.
- **Cold coils**: every 30 seconds. **Battery**: what an EMP turned off is back after half the time.
- **Full burn**: the shields are overcharged too. Not the engines, as the ship would jump under the pilot's hands. **Feedback**: a boss whose EMP reaches the ship is stunned for 5 seconds: it only drifts, and doesn't attack.
- **Self-welding** (Repair and Power): 3 hull a second while the shields are on.

The places in the branch are those from before, so whoever had points there still has as many. All numbers are a first guess.

## How hard it is

Whole runs of scripted crews of three, played as fast as the computer can. They steer and aim well, use no sidestep and no wormhole, and people will do worse. The build with 8 points each was Engines and Wormhole, Lightning and Gatling, Repair and three of the fire branch that there was before Power. That was before there was a pulse, too.

| Map | Talent points each | Won |
|---|---|---|
| 1 | 0 | 16 of 36 |
| 1 | 3 | 16 of 20 |
| 1 | 8 | 20 of 20 |
| 2 | 4 | 21 of 32 |
| 3 | 6 | 8 of 12 |
| 4 | 8 | 9 of 12 |
| 5 | 8 | 5 of 16 |

That was before all side guns turned faster and the Gatling got better (`docs/survival.md`), so it is easier now. The branches haven't been measured against each other, and nothing at all since they have several ways.

While there was a power console, a crew of three without talents that never touched it still won 12 of 20 on the first map. The same first ten runs, with the bars left one way from the start: 7 won with two each, 5 with 3 guns, 1 engines, 2 shields, 5 with 4, 1, 1, 3 with 1, 1, 4, and none with the engines off (the storm has them in 7 minutes). So no setting is best for a whole run. Nobody has measured a crew that moves the power when it matters, or the Power branch.
