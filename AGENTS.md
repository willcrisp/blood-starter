# For whoever works on this, people and programs alike

**Before you write or change a `.blood` file, read `skills/blood/SKILL.md`.** Blood is young, and most of what you know about it may be out of date. `docs/blood.md` has what cost
time here.

**Before you make a picture, a model, a mission or any words for the screen, read `docs/world.md` and `docs/look.md`.** For pictures and models, also `art/README.md`. Baku's own guide is `skills/baku/SKILL.md`.

Read `README.md` first, then `docs/architecture.md`, and `docs/movement.md` before you touch anything that moves.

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
- All damage to the small ones goes through `Space.hurt` in `live/swarm.blood`, and their numbers there are also in `web/swarm.js`.
- Little and slow things go in `ToPage.Room`, all of it whenever some of it changes (set `is_new`). Many and fast things go in `Room.sight`.
- Nothing in the server's loop may wait. It is one thread for everyone.
- In `web/live.js`, take an answer (`#take`) before calling the module again. All answers share one buffer.
- The sizes, places and numbers in `live/space.blood`, `live/battle.blood` and `live/mission.blood` (`WALLS`, `SOCKETS`, `SEAT`, `BELT`, `SHIELD_LONG` and so on) and `COLORS` are also in `web/hold.js` (`WAYS`, `SPRAY_REACH`, and the doors as `DOORWAYS` too), `web/mission.js` and `web/lobby.js`, `PATCH` and `BITE` (from `live/swarm.blood`) in `web/damage.js`, `RADAR` in `web/starmap.js`, `TOUGH`, `TOUGHER`, `HARDER` and `CORES` in `web/threat.js`, `STOPS`, `Kind` and `NESTS` in `web/live.js` (`PLACES`, `KINDS`, `NESTS`), the order of the bars, their numbers and `STEPS` of `live/fit.blood`, `depth` in `live/battle.blood` (as `depthOf` and `sinks` in `FOES` in `web/hold.js`) and `is_in_hull` there (as `isInHull`), and the tables of `live/guns.blood` (as `MAKES`, where a hit is 10) in `web/workshop.js`, and the order of messages in `a full room` in `tests/browser.mjs`.
- The stairs and the room above are `STAIRS`, `RAILS`, `STEPS_UP`, `CORNER` and `LOFT` in `live/cannon.blood`, `STAIRS`, `CANNON` and `LOFT` in `web/hold.js`, and `stairs` in `art/cinder/layout.json`. Whatever looks for what is near has to ask for `is_up` too: people upstairs are at the same places as those below.
- The ship's walls, piles of boxes, sockets and places to stand are also in `art/cinder/layout.json`, and in the pictures `web/ship.webp` and `web/deck-N.webp`. When one of them moves, change it there too, and render `art/cinder` again.
- Only real people: no pretend players to fill a screen.
- Whatever can be used gets a ring and a sign from `web/use.js`, and decoration never does. Everything has to work with the stick and the one button too.
- Keep to `docs/look.md` for anything that shows, and to few words on the page.
- Art is code in `art/pieces`, rendered with `scripts/art.sh`, and in `art/page.js` for the screens around the game, with `scripts/page-art.sh`. Never change a file in `art/out` by hand, and look at each picture you make.
- It's OK to auto-merge a pull request if it has no conflicts.
- `skills/` has unchanged copies. What is special here goes into this file or `docs/`.

Checking: `blood check --all-errors` and `blood test` take seconds. `scripts/test.sh` is everything. GitHub only runs the quick ones (`scripts/test.sh quick`) by itself, on main too, and then it goes live. Merge when those pass. Don't run all the browser tests before a merge: they take minutes, and Will starts them now and then (Actions > Full test). When you change something that a browser test does, change that test too and run only that one: `scripts/build.sh`, then `node tests/browser.mjs WORDS`. More random cases: `blood test live --seeds 0:48`. A
failed one prints a token: `blood test --replay TOKEN`.
