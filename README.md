# Blood starter

A small, clean start for apps and games that several people are in at the same time, written in
[Blood](https://blood-lang.org/). You pick a nickname, meet in a lobby, and board a small ship together, in the middle of a storm. For 30 minutes, more and more comes at it, and the crew has to hold out.

**On board,** everyone runs around on foot, the moment they press a key, also on a slow connection. There is a wheel at the bow, a gun on each side, a cannon upstairs, and a place to repair in the engine room. E begins and ends all of it, and E takes and puts down what can be carried. The left button shoots, at the cannon R loads, at the other guns 1 to 4 choose what kind they are, which takes 3 seconds, the mouse wheel zooms at all of them, and M shows the map, with what the crew has found so far. On a phone there is a stick, and a button that comes up next to those things. What can be used has a pale ring around it.

**Outside,** there is no top speed: the ship gets faster while the engines burn, flies on when they don't, and turns quickly enough to dodge. The storm around it eats the hull. A swarm comes all the time, larger every minute, and at 5, 10, 15, 20 and 25 minutes someone large. Beating the last one, the leviathan, wins the run. Each has one big attack, and one way to get out of it. Places on the map have guards of their own, who can be outrun, and who leave a crate and a relic. The ship carries one relic at a time, and each changes how something works: the engines leave a burning trail, or the ship cuts what is near while it spins. Flying through another one swaps them. Warm drums float by, and flying through one makes the engines or the guns twice as strong for a while, patches the hull, or pulls in all the scrap around. The one bar at the top is what the ship still takes, and at 0 the run is lost. Kills give points, and every beaten boss raises a multiplier at the top, but only a run that is won gets it.

**The ship gets better during a run.** Beaten bosses leave crates, and each level that the ship gets from scrap brings one. They come in through the airlock. Someone carries each to where it should help: the engine room for the ship, the workstation for the guns, or the helm for the crew, or throws it to someone who is nearer. Then everything stops, three cards of a worn tarot deck come out, and everyone has a vote. Shells start fires now and then, which burn away the hull, spread slowly, and keep everyone from a gun or the helm that burns, until someone comes with an extinguisher. Those fill up again in their rack.

This is being built: [docs/survival.md](docs/survival.md) says what is there and what isn't yet.

> **Before you write any Blood, read [skills/blood/SKILL.md](skills/blood/SKILL.md).** The language is young and changes fast, so what you or your AI remember of it is probably wrong.

## Run it

You need Blood 0.0.25, Clang 19 or newer, and `wasm-ld` (the `lld` package). Clang 18 builds the server but not the page.

```sh
curl -fsSLO https://github.com/anomalyco/blood/raw/v0.0.25/tools/install/install.sh
sh install.sh --version 0.0.25

scripts/dev.sh     # http://127.0.0.1:7777
scripts/test.sh    # every test, also with real browsers ("quick" leaves those out)
                   # (first: npm install --prefix tests && npx --prefix tests playwright install chromium)
```

To have company, open the link in another window. `?name=Ann` in front of the `#` makes you someone else in the same browser, and `?lag=80` gives
you a slow connection, with 80 ms more each way: `http://127.0.0.1:7777/?name=Ann&lag=80#kestrel`.

## What you get

- **Joining by link or code.** The six letters after the `#` are the room, and the lobby has a box to type them in. A name is asked for once, and nobody signs in.
- **A lobby.** Everyone sees who is there, and with which role and talents. Anyone can choose the map. The run starts with the last one who is ready, and who comes later goes right in.
- **Movement that feels good.** You move at once, bump into others where they really are, and nothing jumps when a guess was wrong.
- **Coming back.** A run goes on when someone drops out, and they can always come back to it: by themselves after a reload or a lost connection, with the link, or with Rejoin in the lobby. When everyone is gone, it stands still, and waits for a day.
- **One world.** Old warships in the dark, chipped red paint, and warm light where something is alive.

What it doesn't have, on purpose: a database, accounts, and anything that is kept for long. Lobbies are only in memory. Runs are also saved in the folder `DATA`, so that an update doesn't end them, and forgotten once they are over.

## The guides

| | |
|---|---|
| [docs/survival.md](docs/survival.md) | The parts of the game, who owns which file, and how to add to them |
| [docs/architecture.md](docs/architecture.md) | How it fits together: one set of rules in Blood that the server and the page both run |
| [docs/movement.md](docs/movement.md) | How movement feels immediate with a server that decides, and how to use that for your own game |
| [docs/blood.md](docs/blood.md) | Working in Blood: the commands, and what cost us time |
| [skills/blood/](skills/blood/SKILL.md) | Blood's own guide to writing Blood |
| [art/README.md](art/README.md) | Making 3D models and isometric pictures with Baku, a Blender without a window |
| [docs/world.md](docs/world.md) | The story: who the crew are, who wants what they have, and the words to use |
| [docs/look.md](docs/look.md) | How that world looks: light, paint, shapes, danger, and the page around it |
| [docs/sounds.md](docs/sounds.md) | Where the recordings of the guns are from, their license, and how to add one |
| [docs/explored.md](docs/explored.md) | What we built and measured before this, and what we would do again |
| [docs/hosting.md](docs/hosting.md) | Putting an app online with Arcane and Traefik |

## What is where

| | |
|---|---|
| `live/` | The rules. No sockets, clocks or files, so all of it can be tested. |
| `live/battle.blood` | `Space`, which is everything in a run, and `step`, which is the whole game in one place. **Read it first.** |
| `live/space.blood`, `live/ship.blood` | What moves on board and how the ship flies, and where its rooms and posts are |
| `live/storm.blood`, `health.blood`, `guns.blood`, `cannon.blood`, `shells.blood`, `swarm.blood`, `boosts.blood`, `bosses.blood`, `relics.blood`, `power.blood`, `fire.blood`, `crates.blood`, `vote.blood`, `fit.blood`, `powers.blood`, `gun_cards.blood`, `score.blood` | One part of the game each |
| `live/sight.blood` | How all of that is packed, 20 times a second |
| `live/beat.blood` | The timing that makes movement feel good. It knows nothing about your game. |
| `live/room.blood`, `live/view.blood` | A room on the server, and what one page knows of it |
| `live/save.blood` | A run as text, so that it goes on after an update of the server |
| `live/wire.blood` | The messages. Raise `VERSION` when you change one. |
| `server/` | `main.blood` is the loop and the connections, `web.blood` plain HTTP |
| `page/` | What the page can call, built as WebAssembly |
| `web/` | The page: `app.js` picks the screen, `lobby.js`, `hold.js` and `ending.js` are the screens, and most parts of the game have a file with their name that draws them. `sound.js` makes the sounds and plays the recordings in `sound-*.mp3`, `music.js` the music, `use.js` has the signs and the thumb controls, `live.js` moves bytes, `style.css` is the look |
| `tests/browser.mjs` | Several browsers against the real server, which is also killed and restarted |
| `art/` | The game's art, as code: `pieces/` are the things, `iso.js` is the camera, light and paper, `out/` what comes out |
| `skills/` | What Blood and Baku say themselves about using them, for AI tools. Copies, so change nothing in them. |

## Make it yours

1. Copy this repository, and change the title in `web/index.html` and the name in `compose.yaml`.
2. Change `live/space.blood` and `step` in `live/battle.blood`: what someone does, what moves, and how. [docs/movement.md](docs/movement.md) says what to watch out for.
3. Draw it in `web/hold.js`.

Settings are environment variables: `ADDRESS` (`127.0.0.1:7777`), `WEB` (`build/web`), `DATA` (a folder for runs that are going on; without it, none are saved), and `DEV=1` to read the files in `WEB` again at every request.
