# Blood starter

A small, clean start for apps and games that several people are in at the same time, written in
[Blood](https://blood-lang.org/). You pick a nickname, meet in a lobby, and board a ship together. There, everyone
runs around on foot, the moment you press a key, also on a slow connection. The guns on each side, the air pump, the helm, the star map and the shields need power, and there are only three
power cells to drag between them, with E to take one and E to let go, or with the left mouse button held down. Everything else is done with E too: once to begin, and once more, or walking away, to stop. At the wheel, one
steers by a compass and the speed below it. The ship has no top speed: it gets faster for as long as the engines burn, flies on when they don't, wherever the bow points, and has to brake in time. At the star map, one finds the way and where the ship would come to rest if it braked now, and tells the one at the wheel, and at one of the six guns, the left button shoots until it is too hot. A staircase in the hall goes up to the main cannon, which needs no cell, points anywhere and hits much harder, but turns slowly. It has three shots, one for each click or all of them with the button held, and then takes 9 seconds to load, which R starts early. Up there one is far from everything else. What can be used has a pale ring around it, and shows its key when one is near. On a phone, there is a stick, and one button that comes up next to those things.

**The ship gets better during a run.** Whoever beats a guard gets its cargo: the hatch of the airlock opens, and crates come in. Someone has to drag them to the workshop and onto the belt, which takes them into the ship. At the console next to it, each crate buys one step: engines, turning, brakes, foam that puts out fires by itself, or shields, which stop a shell for each step and need a cell. Or it goes into one of the six guns, and only that one: it stays a Gatling or becomes a rail gun, lightning or a flamethrower, and each of those has three things to make better, with the numbers next to them. All of it lasts one run. A crew of one or two starts with three crates, a larger one with one.

**A run** takes about 10 minutes, or less for the few who make it along the straight way. Three cores have to get to the Gate. There are seven out there, which the star map only knows as faint signals until the ship's radar reaches them. The first is easy for everyone. Then there is a straight way, which is short, with two signals that burn hot: their guards take far more than others, shoot nearly twice as often, and have little on board. The two ways around it are longer, with weaker guards that have three crates each, barges with crates and nobody there, and a yard for repairs. Most cores have a guard, whose name and strength everyone on board sees at the top of the screen, with NPC next to it, and whose shells make holes that let the air out, until someone patches them, and fires, until someone comes with an extinguisher. There are three in the supplies. E takes one, holding the left button sprays foam to where the mouse points, for 5 seconds in all, and then it is empty and thrown out. More of them come in with the crates: two from a wreck, one from a barge or from salvage, up to six on board. To take a core, the ship has to stop next to it. A
star has blown up behind the ship, and its blast breaks the hull of who is too slow. Between the places drifts salvage, with a swarm around it: ticks that bite holes, or mines that go off at the hull. Whoever shoots all of them gets some air, and a crate for the workshop. They have no name on the screen, and nobody has to go there. With three cores on board, the Gate wakes up, and its light shows the way. The ship has to stop inside of it, where its outline is, and the crew has to hold out for half a minute until light has gone once around the ring. Then they are through.

> **Before you write any Blood, read [skills/blood/SKILL.md](skills/blood/SKILL.md).** The language is young and changes fast, so what you or your AI remember of it is probably wrong.

## Run it

You need Blood 0.0.19, Clang 19 or newer, and `wasm-ld` (the `lld` package). Clang 18 builds the server but not the page.

```sh
curl -fsSLO https://github.com/anomalyco/blood/raw/v0.0.19/tools/install/install.sh
sh install.sh --version 0.0.19

scripts/dev.sh     # http://127.0.0.1:7777
scripts/test.sh    # every test, also with real browsers ("quick" leaves those out)
                   # (first: npm install --prefix tests && npx --prefix tests playwright install chromium)
```

To have company, open the link in another window. `?name=Ann` in front of the `#` makes you someone else in the same browser, and `?lag=80` gives
you a slow connection, with 80 ms more each way: `http://127.0.0.1:7777/?name=Ann&lag=80#kestrel`.

## What you get

- **Joining by link or code.** The six letters after the `#` are the room, and the lobby has a box to type them in. A name is asked for once, and nobody signs in.
- **A lobby.** Anyone can press Start, and that takes everyone along. Who comes later goes right in.
- **Movement that feels good.** You move at once, bump into others where they really are, and nothing jumps when a guess was wrong.
- **Coming back.** A run goes on when someone drops out, and they can always come back to it: by themselves after a reload or a lost connection, with the link, or with Rejoin in the lobby. When everyone is gone, it stands still, and waits for a day.
- **One world.** Old warships in the dark, chipped red paint, and warm light where something is alive.

What it doesn't have, on purpose: a database, accounts, and anything that is kept for long. Lobbies are only in memory. Runs are also saved in the folder `DATA`, so that an update doesn't end them, and forgotten once they are over.

## The guides

| | |
|---|---|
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
| `live/space.blood` | What moves, and how. **The first file to change.** |
| `live/mission.blood` | What a run is about: the map, the cores, the blast of the star and the Gate, and how long all of that takes |
| `live/battle.blood` | The fight: our guns, the other ship, shells, holes, fires and air. How hard it is, is in the numbers at its top. |
| `live/swarm.blood` | The swarms: where they are, how many, how they fly and come at the hull. `Space.hurt` is all damage to them. |
| `live/cannon.blood` | The main cannon, and the stairs up to it |
| `live/guns.blood` | Our guns: the four makes, what each step gives them, and how they shoot |
| `live/fit.blood` | What the workshop has made of the ship: each step, what it does, and what it costs |
| `live/sight.blood` | How all of that is packed, 20 times a second |
| `live/beat.blood` | The timing that makes movement feel good. It knows nothing about your game. |
| `live/room.blood`, `live/view.blood` | A room on the server, and what one page knows of it |
| `live/save.blood` | A run as text, so that it goes on after an update of the server |
| `live/wire.blood` | The messages. Raise `VERSION` when you change one. |
| `server/` | `main.blood` is the loop and the connections, `web.blood` plain HTTP |
| `page/` | What the page can call, built as WebAssembly |
| `web/` | The page: `app.js` picks the screen, `lobby.js`, `hold.js` and `ending.js` are the screens, `mission.js` says what to do, `starmap.js` is the star map, `blast.js` is the blast of the star, `damage.js` what hits do to the ship, `workshop.js` is the console in the workshop, `sound.js` makes the sounds and plays the recordings in `sound-*.mp3`, `volume.js` says how loud, `fire.js` are the fires on board, `swarm.js` draws the swarms, `use.js` has the signs and the thumb controls, `live.js` moves bytes, `style.css` is the look |
| `tests/browser.mjs` | Several browsers against the real server, which is also killed and restarted |
| `art/` | The game's art, as code: `pieces/` are the things, `iso.js` is the camera, light and paper, `out/` what comes out |
| `skills/` | What Blood and Baku say themselves about using them, for AI tools. Copies, so change nothing in them. |

## Make it yours

1. Copy this repository, and change the title in `web/index.html` and the name in `compose.yaml`.
2. Change `live/space.blood`: what someone does, what moves, and how. [docs/movement.md](docs/movement.md) says what to watch out for.
3. Draw it in `web/hold.js`.

Settings are environment variables: `ADDRESS` (`127.0.0.1:7777`), `WEB` (`build/web`), `DATA` (a folder for runs that are going on; without it, none are saved), and `DEV=1` to read the files in `WEB` again at every request.
