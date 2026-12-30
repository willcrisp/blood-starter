# For whoever works on this, people and programs alike

**Before you write or change a `.blood` file, read `skills/blood/SKILL.md`.** Blood is young, and most of what you know about it may be out of date. `docs/blood.md` has what cost
time here.

**Before you make a picture, a model, a mission or any words for the screen, read `docs/world.md` and `docs/look.md`.** For pictures and models, also `art/README.md`. Baku's own guide is `skills/baku/SKILL.md`.

Before you touch roles, talents, XP, maps or the lobby, read `docs/progress.md`.

Read `README.md` first, then `docs/survival.md`, which says who owns which file and how to add a field, then `docs/architecture.md`, and `docs/movement.md` before you touch anything that moves.

- `live/` has no sockets, clock or files. Keep it that way: it is what lets the tests play out whole rooms with slow connections, different for
  each seed.
- The page and the server run the same `live/` code. Raise `VERSION` in `live/wire.blood` when a message changes. Open pages then
  reload themselves.
- `step` in `live/battle.blood`, and all it calls, must give the same on both sides: no dice and no clock in it. What it goes by has to be in `Space` and `Body`, and those in
  `push_space` and `read_space` in `live/sight.blood`. Change them together.
- A new field in `Space`, or in anything in it, needs a default (`pub foam: u64 = 0`), so that runs that an older version saved can go on. `live/save.blood` says more.
- `live/beat.blood` is the only clock, replay and smoothing there is. Don't write another one. If something is missing, add it there, and keep
  it free of what your game is about.
- Never apply what someone did when the message comes. `Orders.take` it, so that it happens in the same moment as on their page.
- Draw for the time that `requestAnimationFrame` gives, never for `performance.now()`, or everything trembles.
- All damage goes through one function for each kind of thing: `Space.hurt` for the small ones, `Space.wound` for bosses, `Space.harm` for our ship.
- Little and slow things go in `ToPage.Room`, all of it whenever some of it changes (set `is_new`). Many and fast things go in `Room.sight`.
- Nothing in the server's loop may wait. It is one thread for everyone.
- In `web/live.js`, take an answer (`#take`) before calling the module again. All answers share one buffer.
- Some numbers are in Blood and on the page, so change both: the rooms, posts, guns, rack, stairs, `half_of_hull` and shields of `live/ship.blood` in `web/ship.js` (the rooms, posts and stairs also in `art/ember/layout.json`: then render `SHIP=ember scripts/ship.sh` again), `WAYS`, `LOOK`, `LOOKS`, `SPRAY_REACH`, how far and wide foam flies (`live/fire.blood`, `FOAM` in `web/crates.js`) and how far hands reach in `web/hold.js` and `web/crates.js`, `BLOCKS` and `BLAZE` of `live/fire.blood` in `web/fire.js`, the makes and the order of `Flash` of `live/guns.blood`, which guns are good against which bosses (`through` of `live/armor.blood`) in `GOOD` in `web/suits.js`, `FURNACE` in `web/guns.js`, what each upgrade gives in `web/gun-cards.js` and, for the ship and the crew (`live/fit.blood`, `live/health.blood`), in `web/upgrades.js`, `HOLE_LASTS` in `web/hole.js`, the order of the systems and `DARK` (`live/power.blood`) in `web/power.js`, how far a pulse goes (`PULSE_FLIES` times `PULSE_STEP` of `live/bosses.blood`) in `PULSE` in `web/bosses.js`, the raider's tubes (`TUBES`, `APART` and `FANS`) there too, `Breed` and its hull in `web/swarm.js`, `Kind`, `build_of`, the places, the lanes, the beam, the sacs, the launchers, `BEHIND_IT` and the leviathan's body of `live/bosses.blood` in `web/bosses.js`, `COMING` and `END` in `web/clock.js` (the music goes by it too), `RADAR` of `live/radar.blood`, and `CALM` and `END` of `live/storm.blood` (as `FAR` and `CLOSES`) in `web/map.js`, the width of `.top` of `web/style.css` in `drawSmall` in `web/map.js`, what bosses add to the multiplier (`TIMED_EXTRA` and `GUARD_EXTRA` of `live/score.blood`) in `STAKES` in `web/score.js`, what breaks a shield (`Boss.armor` of `live/armor.blood`) in `SOFT` in `web/bosses.js`, `COLORS` and `PEOPLE` in `web/lobby.js`, the order of `Lift` of `live/boosts.blood` in `LIFTS` in `web/boosts.js`, the numbers of the relics of `live/relics.blood` in `RELICS` in `web/relics.js` and what living foam adds to the shields in `web/ship.js`, the order of `UPGRADES` in `web/upgrades.js`, `VOTING`, `READY` and `VOTES` in `web/cards.js`, `THROWN` and `FLIGHT` in `web/crates.js`, how long the wave and the afterburner last in `web/powers.js`, what `pick` says for the sidestep, the autobrake and the wormhole and the bits of the talents (`live/helm.blood`, also `JUMP_FAR` as `FAR`) in `web/helm.js`, what each talent gives, and which hang on which (`Talents` in `live/stoker.blood`), in `web/talents.js` (from `live/talents.blood`, and the pilot's), `MOST_LEVEL` of `live/stoker.blood` (as `MOST`) there too, the order of the maps of `live/maps.blood` in `web/maps.js`, and `VERSION` in `a full room` in `tests/browser.mjs`.
- People upstairs are at the same places as those below, so whatever looks for what is near has to ask for `is_up` too.
- Nothing ever gets inside the ship but fire. There is one health bar: no air, no holes, no power cells.
- Only real people: no pretend players to fill a screen.
- Whatever can be used gets a ring and a sign from `web/use.js`, and decoration never does. Everything has to work with the stick and the one button too.
- Keep to `docs/look.md` for anything that shows, and to few words on the page.
- Art is code in `art/pieces`, rendered with `scripts/art.sh`, and in `art/page.js` for the screens around the game, with `scripts/page-art.sh`. Never change a file in `art/out` by hand, and look at each picture you make.
- It's OK to auto-merge a pull request if it has no conflicts.
- `skills/` has unchanged copies. What is special here goes into this file or `docs/`.

Checking: `blood check --all-errors` and `blood test` take seconds. `scripts/test.sh` is everything. GitHub only runs the quick ones (`scripts/test.sh quick`) by itself, on main too, and then it goes live. Merge when those pass. Don't run all the browser tests before a merge: they take minutes, and Will starts them now and then (Actions > Full test). When you change something that a browser test does, change that test too and run only that one: `scripts/build.sh`, then `node tests/browser.mjs WORDS`. More random cases: `blood test live --seeds 0:48`. A
failed one prints a token: `blood test --replay TOKEN`.

Hosting: `docs/hosting.md`. A push to `main` also goes to `wftl.crispydoes.dev` by itself; the last part of that file says how.
