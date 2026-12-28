# Making pictures and models

The game's art is written as code, and [Baku](https://github.com/anomalyco/baku) renders it. Baku is Blender without a window, made for AIs: you write JavaScript, it makes the picture. It works
on a server with no screen and no graphics card.

**What the game shows now is [the ship and the crew](#the-ship-and-the-crew):** steel and chipped paint, seen from straight above. For anything new in the game, start from those two scripts, and go by [docs/world.md](../docs/world.md) and
[docs/look.md](../docs/look.md). They have the materials, the light and the helpers. The isometric pieces of cut paper below came first. They show how to work with Baku, and none of them is in the game.

![A floor of black tiles with trees and ships of cut paper](look.png)

```sh
scripts/get-baku.sh              # once
scripts/art.sh                   # renders every piece into art/out
scripts/art.sh ship              # only this one
SAMPLES=8 scripts/art.sh ship    # rough and quick, while you work on it
python3 -m http.server -d art 8000    # then open http://127.0.0.1:8000/look.html
```

On Windows, in PowerShell, without WSL:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\get-baku.ps1              # once
powershell -ExecutionPolicy Bypass -File scripts\art.ps1                   # every piece
powershell -ExecutionPolicy Bypass -File scripts\art.ps1 ship -Samples 8   # one, rough
```

For each piece you get:

- **Pictures** with nothing behind them, for a 2D or isometric game. A piece that turns has one for each direction. The shadow is in the picture, half see-through.
- **A `.glb`**, the same piece as a 3D model, for three.js or any engine. Up is y in it, as those expect.
- **An entry in `out/pieces.json`** that says how large the picture is and which pixel stands on the ground.

`out/` is in git, so that only who changes the art needs Baku. The page uses none of these yet, only [the pictures around the game](#the-pictures-around-the-game). Copy what you need into `web/`.

## Add a piece

1. Make `pieces/rock.js`. Sizes are in meters, and one tile is one meter. The piece stands on the ground (`z` is 0) around the point 0, 0.

   ```js
   import { around, color, cut } from '../iso.js';

   export const rock = {
     make: () => [
       cut('low', around(7, (i) => 0.3 + (i % 3) * 0.03), { thick: 0.12, hex: color.wine }),
       cut('high', around(6, (i) => 0.2 + (i % 2) * 0.03, 0.4), { z: 0.12, thick: 0.1, hex: color.black }),
     ],
   };
   ```

2. Add `export { rock } from './rock.js';` to `pieces/index.js`.
3. `SAMPLES=8 scripts/art.sh rock`, and **look at the picture**. Then look at it among the others in `look.html`. A piece that is fine by itself can still be too large or too bright there.
4. `scripts/art.sh rock` for the real one.

A piece can also have:

| | |
|---|---|
| `turns: 8` | One picture for each direction, `rock-0.png` to `rock-7.png`. Make it point along x |
| `shadow: false` | No shadow. For floors, which would throw it on their neighbors |

`cut` makes a sheet of paper of any outline, and most things can be stacked from those. For anything else, use Blender itself: `D` is `bpy.data`, `C` is `bpy.context`, and
`bpy.ops` is there. Return every mesh from `make`, or it isn't in the `.glb`, doesn't turn, and may not fit in the picture.

## Put it in the game

The numbers in `pieces.json` are in pixels of the page. The files are twice as large (`scale`), for sharp screens.

```js
// A place on the ground in meters, with x to the lower right and y to the lower left
const spot = (x, y) => [(x - y) * 64, (x + y) * 32];

const { width, height, ax, ay } = pieces.tree;
const [sx, sy] = spot(x, y);
c.drawImage(picture, sx - ax, sy - ay, width, height);
```

- Draw the floor first, and then the rest from back to front, by `x + y`.
- Direction `i` of `n` is for the angle `i / n * 2π`, from x towards y, as `Math.atan2(vy, vx)` gives it.
- `look.html` does all of this in 60 lines.

## The places on the way

`places/places.js` makes the Gate, the station, the yard with its arms, the barge, the wreck, the raiders' camp and the rocks, and `places/pack.py` cuts them out. Copied to `web/` as `place-*.webp` (`raider-camp` as `place-raider`), they have 16 pixels for a unit and the middle of the place in the
middle of the picture. No warm light is in them, because the game draws that and puts it out. For each place, with layer `body`, and for `gate vein`, `yard lamp` and `arm lamp`:

```sh
cd art/places
ba --session places script places.js --root "$PWD" --timeout_ms 1200000 --params '{"out":"'$PWD'/out","place":"gate","layer":"body","scale":16,"samples":40}'
python3 pack.py out .
```

The rocks come from `places/rocks.js` instead, which needs `kit.js` of the dangers beside it and `--module_paths "$PWD"`. They leave room for `web/maw-asleep.webp`, the one that sleeps among them.

## The upgrade cards

`cards/cards.js` has a drawing for each upgrade, and the back of the deck. They are drawn on a canvas and not in Blender, so they take seconds and need no Baku: `scripts/cards.sh` draws all of them into `web/card-*.webp`, and `scripts/cards.sh comet fool` only those two. It needs Playwright (`npm install --prefix tests`).

`cards/kit.js` has the signs (suns, wings, skulls, hands, flames), and `print`, which cuts any of the game's own pictures into the same wood. A card is 240 by 320 there. Draw what matters in the middle, large, as on a phone the picture is only as wide as a thumb, and leave the lowest 20 free, where the name is.

To look at all of them, serve the repository (`python3 -m http.server 8000`) and open `http://127.0.0.1:8000/art/cards/page.html?all`.

## The pictures around the game

`page.js` renders what is on the page before and after the game, from the same two models as in the game: the ship behind the lobby, the crew that waits there (one column of `web/crew.webp` for each of the `COLORS`), both endings, the name of the game
(cut from the ship's own plates), and the icon of the tab. `page.py` cuts them out and saves them. It needs no graphics card.

```sh
SHIP=ship.blend MECH=mech.blend scripts/page-art.sh               # all of them, in about 10 minutes on 4 cores
SHIP=ship.blend MECH=mech.blend scripts/page-art.sh crew title    # only these
```

The ship is the long one, the Cinder, as a `.blend` with its roof on and the mesh called `cinder`. `mech/mech.js` with `save: true` saves the mech. When either one changes, render these again.

## The ship and the crew

These are seen from straight above, so they don't go through `iso.js` or `scripts/art.sh`. They are for Baku 0.7.5 with a graphics card (they were rendered with Eevee on Windows), as `script.run` with `params.out` for where to write.

- `cinder/cinder.js` makes the ship around the deck in `cinder/layout.json`, which is exactly the one in `live/space.blood`: with its roof off (`open: true`), or closed. `cinder/pack-ship.py` cuts it for the page: the whole
  ship as `web/ship.webp`, with 13 pixels for a unit, and the deck as `web/deck-0.webp` to `deck-2.webp`, with 40. `cinder/extinguisher.js` makes the one that people carry. **If a wall, a socket or a place to stand moves, render it again.**
  `scripts/ship.sh loft` makes the room of the main cannon, `web/loft.webp`, which the game puts over the deck for who is up there.
  `scripts/ship.sh door` makes the sliding doors, `web/door.webp`, out of the same steel. `scripts/ship.sh` does all of it, also without a graphics card.
- `ember/ember.js` is the small ship for three: its own hull and rooms, around the deck in `ember/layout.json`. Everything else (materials, light, helpers, things that lie around) comes from `cinder/`. `SHIP=ember scripts/ship.sh` renders it into `build/ember/game` in about 5 minutes, and all its files (`ember-*.webp`) but `ember-ship-closed.webp` go to `web/`, with `ember-ship-open.webp` as `web/ember-ship.webp`.
- `cinder/wear.py` paints the floors: scratches along the ways that people run, dirt, oil, and old paint. `cinder/clutter.js` puts boxes, cables, shells and papers into the rooms. All of that is only decoration. What is tall
  stands in the `piles`, `consoles`, `engines` and `reactor` of `cinder/layout.json`, which are solid in `live/space.blood` too, and the rest is low, because people walk over it. Nothing there may look like something to pick up: no cells, no loose extinguishers, and no warm light.
- `gun/gun.js` makes the Gatling cannon in the materials of the ship, and `gun/pack.py` turns it into the turret, 8 pictures of the barrels, and 8 of how they glow (`web/gun-*.webp`). With `params.make`, the same file makes the rail gun, the lightning gun and the flamethrower on the same turret, as one picture each. `scripts/guns.sh` does those and the main cannon, `web/gun-cannon.webp`, in about five minutes on 4 cores without a graphics card, and `SAMPLES=8 scripts/guns.sh rail` one of them, rough. `rail-1` is how it looks after three upgrades of its own, and `rail-2` at full power (`params.grade`).
- `mech/mech.js` makes the crew's mech and all its moves, and `mech/sheets.py` paints them in each of the `COLORS` and puts them into sheets: `web/mech-body-N.webp` and `web/mech-legs-N.webp`. `glb.py` makes a rigged `.glb` with the same moves.
- The mech is our own design. The numbers that the page needs are in `PICTURES`, `GUN` and `MECH` in `web/hold.js`.

## NPCs and dangers

`npcs/pieces.js` has the raider ship, the sentinel, the mine, the tick, the skiff, the shieldback, the clinger, the brood, three pieces of scrap, the drum of a power-up (`web/drum.webp`), the six relics (`web/relic-1.webp` to `relic-6.webp`), the chain, the teeth and the arms of the saw ring (`web/saw*.webp`), the rock that bites, the leviathan, three plain asteroids, and the salvage that swarms sit around (`pod`, in the game `web/salvage.webp`). `npcs/kit.js` has the paints, the shapes and the light: the machine half is the ship's own, so that they look like one world.

```sh
scripts/npcs.sh                     # all of them, into build/npcs/game
SAMPLES=8 scripts/npcs.sh raider    # one, rough
```

- `npcs.json` says how to place each picture, in units of the deck: the pixel to turn it around, the weak spot (`heat`), the muzzles and the flames.
- **Warm light is the weak spot, pale light is an eye** ([docs/world.md](../docs/world.md)). Plain asteroids have neither, and so has the animal that sleeps among them.
- `web/stone-1.webp` to `stone-3.webp` are the three asteroids, no larger than 400 pixels, for the belt around the rocks.
- The leviathan comes in parts, so that it can bend. Each part follows the path that the head took.
- They are lit from straight above, so that they can turn, and rather dark: with more light the reds go pink.

## What makes the paper pieces fit together

All of it is in `iso.js`. Change it there, never for one piece, and then render everything again.

| | |
|---|---|
| Camera | No perspective, 45 degrees around and 30 down. A tile is a diamond of 128 by 64 pixels |
| Light | One sun from above and from the left of the picture, and soft light from everywhere. It stays there when a piece turns |
| Paper | Matte, in the reds and the black of the page, with a little grain |
| Color | The view transform is `Standard`. With Blender's usual one, reds come out pale |

For another view, change `TILT` and the camera's `rotation_euler` together with `right`, `up` and `back`.

## For AIs: driving Baku

`skills/baku/SKILL.md` is Baku's own guide, and long. This is what you need most, and what we ran into. All of it was tried with 0.7.5 on Linux without a graphics card, and the two scripts also on Windows.

**The shape of it.** `ba --session NAME script FILE --root DIR` runs a script in a Blender that stays open under that name. `ba --session NAME session.shutdown` ends it. `scripts/art.sh` does both. To
try something, write to it directly:

```sh
export PATH="$HOME/.local/bin:$PATH"
ba --session try-rock script --root "$PWD" - <<'END'
await ba.session.reset({ width: 320, height: 240, fps: 24 });
bpy.ops.mesh.primitive_uv_sphere_add({ radius: 0.5, location: [0, 0, 0.5] });
return Array.from(D.objects).map((ob) => ob.name);
END
ba --session try-rock session.shutdown
```

- **Use a name of your own** for the session, and close only that one. `ba daemon list` shows which are open.
- **Ask the tool**: `ba search 'glb'`, `ba describe render.frame --full`, `ba guide`. Its errors say what to do.
- **It is JavaScript, not Python.** Arguments go in one object (`f({ radius: 1 })`), and vectors have methods (`m.matmul(v)`, `v.add(u)`). `skills/baku/references/js.md` has the list.
- **Without a graphics card there is only Cycles.** `workbench`, `wireframe` and `eevee_fast`, which Baku's guide likes for quick looks, are refused. Use `engine: 'CYCLES'`, `device: 'CPU'` and few samples: that takes a
  fraction of a second for a small picture.
- **A script that fails undoes itself**, also the files it wrote with `fs.write`. Pictures and exports stay.
- **Save pictures with `await ba.image.save({ image: image.name, path, raw: true, bit_depth: 8 })`.** `image.save()` is refused in a script, and without `raw` the colors change.
- **Pictures come out with a transparent ground** only with `film_transparent`, and with a shadow only with something that is a shadow catcher (`ground` in `iso.js`). The soft light throws a faint, very wide shadow
  too, which ended in a visible line at the edge of the picture. `clear_edge` takes that out.
- **The `.glb` has the colors but not the grain**, and `scripts/art.sh` prints a warning for each color because of that. It is fine.
- If `~/.baku` can't be written to, set `BAKU_RUNTIME_DIR` to a short path, such as `/tmp/baku`.
- **Look at every picture you make.** That a script went well says nothing about how it looks.

**Which Baku.** `scripts/get-baku.sh` installs 0.7.5 from GitHub, so it also works where `anoma.ly` is blocked. Baku's repository is ahead of that: its newest code has another engine and another skill (`ba run`,
`ba.shape`), which 0.7.5 doesn't have. So go by the guide in `skills/baku/`, and not by the one in their repository. For a newer version, change the version and the hash in `scripts/get-baku.sh` and `scripts/get-baku.ps1`, copy the skill from
`~/.local/share/baku/current/skills/baku`, and render everything again.

There is also `ba mcp`, for tools that speak MCP. We haven't tried that, nor macOS.

Baku and Blender are under the GPL. What you make with them is yours.
