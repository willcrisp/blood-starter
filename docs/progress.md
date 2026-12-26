# What players keep between runs

Agreed with Will on 2026-12-26. A run starts from nothing, as before, but whoever plays gets better at what they do on board. This page says how, and which file has which part.

**All of it is built on the branch `claude/project-thread-1a0xs5`, and goes to `main` once Will has seen pictures of it.**

## In short

- **A stoker** is what one player keeps: a level and talents in each role, and the highest map they have opened. There is no logon and no password. The browser holds a secret key, and people only see the name.
- **Three roles**: pilot, gunner, engineer. One is picked in the lobby and stays for the run. Two people can have the same one. A role never locks a console: anyone can work anywhere, but talents only help who has the role.
- **Talents**: each role has branches, to specialize. Each branch has 5 tiers, one point opens the next tier, and there are no ranks. Tier 3 is a small capstone and tier 5 the capstone. A role has 8 points at the most: one whole branch and the small capstone of another. In the lobby, all points can be taken back at any time, for free.
- **Points**: every kill gives some, for the whole crew. Each boss and mini boss that is beaten raises a multiplier, which everyone sees at the top. It only counts when the run is won: with the ship, it is lost. What is left at the end is the score for the leaderboard and also the experience (XP) that everyone gets, in the role that they played.
- **A good win is about 3 levels, and a loss that got far about 1**, so that a lot can be tried. Later, it gets slower.
- **Maps**: who wins one opens the next, harder one, for everyone on board. A crew can play each map that *any one* of them has opened. Each has a leaderboard of its own.
- **Before a run**, everyone meets in the lobby: who is here, with which role, whether they are ready, and which map it is. It starts when all are ready.

## Who owns what

| Part | Files | What is in there |
|---|---|---|
| The stoker | `live/stoker.blood`, `server/stokers.blood`, `web/stoker.js` | `Role`, `Talents`, `Career`, `Stoker`: XP, levels, what may be picked, saving, the key, and the link to another device. All shared fields in `Space`, `Person` and the messages. |
| Points and multiplier | `live/score.blood`, `web/clock.js` | `Score.points`, the multiplier, `LEVEL_POINTS` (how much XP a level takes, in `live/stoker.blood`) |
| Lobby, maps | `web/lobby.js`, `live/maps.blood`, `live/board.blood` | Role, map and ready, how a map is harder, a leaderboard for each |
| Talent trees | `web/talents.js`, `live/talents.blood` | The screen, the words, and what the gunner's and the engineer's do |
| Pilot | `live/helm.blood`, `web/helm.js` | Sidestep, wormhole, engines |

## The names that everyone uses

In `live/`:

- `Role`: `.Pilot`, `.Gunner`, `.Engineer`, as numbers 0, 1, 2 (`number_of_role`, `role_of`).
- Branches are numbers from 0, in each role:

  | Role | 0 | 1 | 2 | 3 |
  |---|---|---|---|---|
  | Pilot | `THRUSTERS` | `WORMHOLE` | `ENGINES` | |
  | Gunner | Gatling | Rail gun | Lightning | Flames (the same numbers as `number_of_make`) |
  | Engineer | `BIG_GUN` | `MENDER` | `FIRE_CREW` | |

- `Talents`: how deep someone is in each branch, from 0 to `TIERS` (5). `SMALL_CAPSTONE` is 3.
- **`Space.depth(who, role, branch)`** is what every rule asks: how many tiers this person has there, and 0 if they don't play that role now. `who` is the `id` of a body. It works in `step`, and gives the same on the page.
- `Space.mates`: everyone's role and talents in this run. They can't change while it goes on.
- `Space.map`: which map it is, from 1 to `MAPS`.
- `Person` has `role`, `level`, `talents`, `is_ready`, and `maps`, the highest that they opened. `Room.map` is the one that is chosen.

On the page:

- `room.stoker`: ours, `{ role, maps, careers: [{ xp, level, left, next, talents: [0, 0, 0, 0] }, …] }`, one career for each role. `left` is how many points aren't used, and `next` how far it is to the next level, from 0 to 1.
- `room.people[…]`: also `role`, `level`, `talents`, `isReady`, `maps`. `room.map` is the chosen one, and `room.mostMaps` the highest that this crew may play.
- `room.pickRole(role)`, `room.pickTalents(role, talents)`, with all four depths at once, `room.pickMap(map)`, `room.ready(true)`. They only do something in the lobby. The server checks each, and what it says comes back in `onchange`.

After a run, `tally.points` is what everyone got as XP. Who came late gets the part for which they were there.

## How it is kept

- The page makes up a key of 24 letters at the first visit, and keeps it in `localStorage`. It goes to the server in `Hello`, and never to anybody else. Whoever has the key is that stoker, so the private link (`#stoker=KEY`) is for oneself only.
- The server has a file for each stoker in `DATA/stokers`, named after a hash of the key. It is written when something changes, and there is none before the first XP.
- Only the server counts XP and levels. A page can ask for talents, and gets no more than its level allows.
- Two tabs of the same browser are the same stoker, who gets XP once.

## The gunner's and the engineer's talents

`live/talents.blood` has all their numbers, and `web/talents.js` the words. Nobody has balanced them yet.

- **A gunner's** count while they are at a gun at the side that is the make of the branch. `Space.tuned` gives that gun with their steps on it, for one moment, and the gun itself stays as the crates made it. So talents never bring a gun closer to its change or to full power.
- **The first crate at the workstation** always offers the make that a gunner on board has gone deepest into (`Space.is_wanted`).
- **An engineer's** count at the cannon, at the repair station, and with an extinguisher in hand. Living hull, Last weld and Fireproof work wherever they are on board.
- What had to be remembered is in the gun (`over`, `is_ready`, `strikes`), in the cannon (`window`), and in `Space.weld`.
