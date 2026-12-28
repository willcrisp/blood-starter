# The look

Old warships in the dark: worn steel, chipped red paint, and warm light where something is alive. [world.md](world.md) says who they all are. The models take after the ships and mechs of [MSGDI](https://sketchfab.com/MSGDI), but every design is our
own, and none of that artist's models are used.

The page around the game is in `web/style.css`, and the drawing in `web/hold.js`. Both keep to the same rules.

## In short

- **Black dominates.** Most of the screen is empty space, and it is nearly black. When in doubt, darker and emptier.
- **Paint is dull, light is bright.** Red paint is dark and worn. Only heat, eyes and screens glow, so that whatever glows matters.
- **Warm light burns, pale light looks, violet light ends it all.** There are no other kinds of light.
- **Everything came from the same yard,** or grew in the same dark. A new thing should look as if it could be bolted to an old one, or have bitten it.
- **Few words.** No titles, descriptions or explanations over the game. One hint, that goes away once you have done it.
- **The game has the whole screen.** What lies over it is small. At the top, for everyone: the time, with the points and the multiplier next to it, a line with a mark for each boss, what the ship still takes, and below it the name and bar of who is after it.

## Light

| | | For |
|---|---|---|
| Warm | `#ff4a26`, to `#ffe2b8` when it is hottest | Heat: reactors, engine flames, hot barrels, fire, the bellies of animals that have fed |
| Pale | `#bfe9ff`, `#7fc0ff` | What looks: visors, screens, a sentinel's eye, an animal's eyes |
| Violet | `#a84aff`, to `#ffffff` at its edge | The storm, and the one relic that has caught some of it |
| Window | `#ffd9a0` | Tiny windows, in short rows. They say how large a ship is. Only where there are people |

- **More heat is whiter, never larger.** Dull red, then ember, then nearly white. The same for a gun and a fire.
- **The engines are the exception.** Their flames grow in length and width as they push, and have a blue core, as real rockets do. The only other blue heat is a flamethrower with the Bunsen burner talent: blue from the nozzle on, then a narrow jet, white inside, with bright knots that stand still in it.
- **Without power it is dark.** A room, a wreck or a dead sentinel has no light on at all.
- **What blinks is urgent.** Nothing else on the screen blinks.
- The sun is the same everywhere: from the upper left, a little warm, with a weak cool light from the other side. Whatever turns in the game needs soft light from straight above instead, or its shadows turn with it.

## Paint

Each family has a color of its own, and a shape that can be told from the others in black.

| | Body | Paint | Shape |
|---|---|---|---|
| **The Cinder** | Dark steel `#4b4f5b` `#2e3038` | Red `#6f1a20`, stripes in bone `#d8d0c2` | Long and slim, a split bow |
| **The Ember** | The same steel | The same red and bone | Short and broad, a large engine on each side with a swept fin, thick shoulders around its guns, a bow like a pincer |
| **The crew** | The same steel | One of the eight `COLORS`, brighter than all other paint | Round shoulders, large hands |
| **Raiders** | Rusty steel, plates that don't match | Ochre `#8f6a2a`, with a plate of somebody's red | Lopsided and pointed, something always sticks out |
| **Sentinels** | Clean gray `#74767c` | Bone `#d8d0c2` | The same on both sides, round or in a ring, with one eye |
| **The Hungry** | Hide, nearly black, to violet `#2a2230` `#4a3346` | None | Curved and grown, plates that lie over each other like armor |
| **Places** | The Cinder's steel | What is left of red and bone | Broken off, never whole |

## Shapes and wear

- **Large, then small.** One clear outline, a few big plates, and small things (pipes, hatches, vents) in groups with calm steel between them. Not everywhere.
- **Plates lie on each other,** with cut corners and a thin bright edge where the paint has gone. Animals too, but theirs are round.
- **Worn, not dirty.** Paint chips at edges and corners. Scratches go the way it flies.
- **Seen from straight above.** Look at each picture as small as it is in the game, and in gray. If one can't say what it is, the outline is wrong, and more detail won't help.
- **Each room has a floor of its own,** always dark: rusty for the engine room, brown around the guns, blue for the helm and the airlock. They are worn where people run, and dirty where they don't.
- **The airlock is the one room with a door to the outside.** Its hatch is in the hull, with a lamp on each side. When crates come in, it opens.
- **Where a crate goes** is a square grating in the floor with corners in bone, and what it is for next to it: at the reactors the ship, at the bench the guns, at the helm the crew. It lights up for whoever carries one. Crates are iron with red straps, and never look like the tan boxes along the walls, which are only there to be looked at.
- **Our guns are one family:** the same turret, and one large shape on it that says what it is, also when it is small: a bundle of barrels, two rails, a stack of white rings with a fork, two tanks and a wide nozzle. A rail gun gets whiter between its rails as it charges, and its shot is a line of white heat. Lightning is pale. Flames are ember, white where they come out, and blue with a Bunsen burner.
- **The upgrade cards** are a deck of tarot that the crew has played with for years: paper with worn corners, a Roman number, and a woodcut of one strong sign in few inks. Each has a name from the old decks, or one that could be: The Fool, Strength, The Leech. What it is for hangs over it on a plate. Each weapon is a suit, as Will asked for: one bold symbol next to its name on the plate, and a shape for the pictures, cut corners for the Gatling, a lance's point for the rail gun, a jagged edge for lightning, a flame, and an arch for the cannon. The same symbol is on the gun on the ship, in the row where one changes a gun, over its talents, and next to the name of a boss that it is good against (`web/suits.js`). Below, a few plain words say what it changes, and large numbers from what to what: 7% → 13%. Our own ship, crew, guns and enemies are in the pictures, cut into the same wood. The edge, a band at the top with the word, and a glow say how special it is: green for common, blue for rare, purple for epic, and gold that shines for legendary, which is full power. Will asked for these loud colors, and nothing else on the page has them. This is also the one place with ochre and blue ink, as it is print and not light. `art/cards` draws them.
- **The saw ring** is a chain of dark steel with hooked teeth, now and then a red link, on arms clamped to the hull. At rest it lies close and dark. When the ship spins, the arms push it out, it runs, the tips of its teeth get hot, and sparks fly where it bites. `web/saws.js` draws it.
- **Clutter is along the walls,** low and dull, and tells who lives there. The middle of a room stays free.
- **The room of the main cannon** is the only one upstairs. Whoever is in it sees it over the deck, which gets dark, and from below one sees them only faintly. The turret is just as faint over the hall, and has its roof on for who steers or shoots. Shells as long as a mech stand along its walls.
- **The engine room has the largest warm light on board,** the reactor, whitest in the middle. The game adds its glow, which grows while the engines push. Everything hot in there leads to it.
- **On the Ember,** the engine room has two reactors, one for each large engine, and the station for repairs between them. Its hall is one open room with the stairs in the middle, so that everyone sees who runs where.
- **Doors slide open by themselves** when somebody comes near, to the engine room and to the helm, and never stop anyone. They are heard, *shh*, and louder from nearby.
- **The helm is a bridge** for twenty officers, who are gone. Its screens show curves, circles and lines in pale light, never words or anything that one could use, and they stand still.
- **Floors are darker than walls,** and walls darker than people. People, crates and fires have to stand out.

## Danger

| | |
|---|---|
| Our hull | One bar in bone at the top. What was just lost stays in it for a moment, hot, and then goes |
| Our shells | Bone, with a thin trail. Those of the main cannon are large and nearly white, with a warm glow |
| Theirs | `#ff4258`, with a thicker trail. They always go off on the outside of the hull, where a ring closes in before. Inside, that starts a fire now and then. Nothing else ever gets in |
| A boss | It keeps its distance, so that whoever shoots sees all of it with space around it. Its name and bar are at the top, and when it is off the screen, an arrow at the edge says where it is |
| Its shield | A thin red line close around it, with short pale ones that run along it. Whatever breaks it has a pale ring that turns, and is the only thing worth shooting. Its bar has three sections, and is dull in a bright frame as long as the shield is up. When it breaks, it goes off all around, and the boss glows from inside for as long as it is weak |
| Its big attack | Announced for two seconds or so in `#ff4258`: thin dashed lines where shells will fly, a faint fan where a beam will sweep. A few words below its name say what helps, and nothing else does. The attack itself is ember and nearly white. What can be broken glows, and is dark and torn afterwards. While a boss lives, everyone sees a bit more of space |
| A place on the map | A dim warmth until the radar finds it. Then bone, with its name as long as somebody guards it, and a small pale dot afterwards |
| The small map | Only for whoever steers, round, in the corner below the button for the map. The ship is in the middle and its bow on the right, as on the rest of their screen, so what is up there is also up here. It has no words, and shows nothing that the large one doesn't: the mist, the warmths, the storm, and what the radar has found, at its rim when that is further away |
| A swarm | Many and small, without a name or a bar. Ticks have pale eyes, blink in ember just before they come at the hull, and glow from inside when they have just bitten, and for as long as they hold on to the hull and drink. The mine that comes at the hull blinks in ember. Skiffs are ochre splinters that never stop. A shieldback pushes a grey wall ahead of it, and only its back glows. Clingers are pale and all hooks, and hang at the bow and the stern. The brood is a large sack of glowing eggs. Spitters are long and pale with a hot throat, and stay off our sides |
| Scrap | Bent pieces of plates in a warm glow, larger the more there is. It lies still until the ship is near, and then rushes in. It fills a thin ember bar below the one in bone, with the ship's level next to it |
| A hit | White for a moment, then a torn cloud of fire that cools to ember and dark smoke. It flies off, away from the hull, with sparks, and pieces of plates that tumble on into space. The ship gets one knock the other way. The hull stays black there for a while, and glows in its cracks at first. `web/damage.js` draws it, and all else that blows up |
| The multiplier | Quiet at 1, then ember, and whiter the higher it is. It jumps when a boss is beaten, and trembles while the hull is low. When the run is won, it goes into the points. With the ship, it breaks into pieces that fall. `web/score.js` draws it |
| A gun too hot | Barrels from red to white, then blinking until it has cooled |
| Fire | Tongues of flame that lick up and away, whitest at their root, with sparks and thin dark smoke, and it lights the floor around it. It starts as a few embers, and creeps on to the floor next to it. Where it was, the floor stays black for a while, with cracks that still glow. Foam turns its smoke white |
| A post that burns | Its ring is gone, and a flame in ember blinks there. Whoever is at a post and sees the ship from far away gets that flame for one fire in each room. The end of the ship's bar glows and blinks as long as anything burns |
| Foam | White and soft. It lies on the floor for a while. A thin white line around an extinguisher shows how much is left, red when that is little. Free places in the rack have a drop in them, brighter for whoever carries one |
| What an EMP turned off | A red sign with one word below the ship's level, such as Guns off, and its line runs out. An overcharge is the same in ember, a little smaller. While neither is so, there is nothing |
| A pulse | Red rings fall in on whoever is about to throw it, and a dashed one says how far it will get. Then one torn, pale ring goes out, as lightning is pale. When it goes through the ship, the lights on board jerk, and small bolts run over the hull |
| Repair | White-hot sparks at the station in the engine room, and outside at the oldest mark on the hull, which goes sooner. The end of the bar is white meanwhile |
| The autobrake | Flames on the side that the ship flies to, small at the end. Its sign at the wheel is lit, with a full ring, while it is on |
| A sidestep | The jets on one side flare in ember, and then those across as it stops. At the wheel, one sees the ship slide over the screen. When nothing can hit it meanwhile, it leaves faint pictures of itself behind |
| The wormhole | Pale, as it is a thing to look through, and never violet. A torn ring opens around the ship, with stars in it that fall to the middle, then the screen lights up, and the ring closes at the other end. On the map, a small pale ring says where it would go |
| The bow that rams | A thin arc of white heat in front of it |
| What a pilot can do | Small round signs at the bottom, only for whoever steers, with the key below and a ring around them that fills up until it is ready |
| The storm | See below |

**The storm** is beautiful and far too large, and the ship is in the calm in its middle. It is the only violet light in the game, so that nobody takes it for a weak spot. `web/storm.js` draws it.

- **Outside:** a wall of burning gas all around. Its edge is thin, torn and white, right behind it are violet and pink clouds with bright threads, and then it gets dark, without stars.
- **Near it,** violet light comes in from its side of the screen, stronger the nearer it is, and one hears it roll through the hull.
- **In it,** the light comes from all edges and flickers.
- **On the map:** the same edge, seen whole enough to be round.

## The crew and their posts

The ship has its roof off. The ship and the mechs are pictures from straight above, and what is drawn on top of them (rings, names, shells) stays flat and bright, so that one sees at once what matters. Mechs run on their legs and turn to what they do.

**What can be used has a ring in bone around it, and nothing else has.** Consoles, screens, boxes and the reactor are only there to be looked at, so they never get one. The ring is brighter when hands reach it. In it is a sign: a wheel, crosshairs, a wrench. On a computer, the key for it is above, with one word. The signs are `SIGNS` in `web/use.js`.

Each post has a view of its own: on foot one sees the deck, and at the wheel and the guns the whole ship with much space around it, more the faster it flies. Nothing is ever hidden from who shoots. A thin line with a mark at its end says where a gun points and how far it reaches, and it gets warmer as the gun does.

**A crate is on a shoulder**, beside the head, so that one still sees who it is. Whoever has it sees a thin dashed line to where it would land. In the air it is larger, turns, and its shadow falls further away.

**The vote** is three dark steel cards with a sign, a name and one line. The picture behind them stands still and gets darker. Who voted for what is on that card with a name and a dot in their color, a bar gets shorter for the time, and what won grows for a blink before it goes on. A card worth twice as much has a warm border and ×2, and the last one of a path glows red.

## The map

`web/map.js` draws it over the whole screen, for whoever presses M, and one can go on with what one does. It is dark: the storm, our ship, and a mark with a name for each thing worth knowing. What is after us is red, and what waits is bone.

- **Unknown space is mist,** gray and nearly without stars. What the radar has passed over is clear and stays so: black, with many stars and thin threads of dust.
- **The radar** is a very thin pale circle around the ship, with a mark for every 30 degrees and a weak light that goes round. Where it goes, it uncovers.
- **Warmth is felt from afar,** but not what it is: each place is the same dull red smudge without a name, a bit off from where it really is, and clearer as we come near.
- **What the radar finds** gets its mark and its name, and one pale ring that spreads and fades.
- **The storm** and whoever is after us are always shown. Nobody should lose the ship to what they couldn't know.

## Sound

`web/sound.js` plays all of it. The guns, the engines, the engine room, the steps and the drops are recordings, which [sounds.md](sounds.md) lists, and the rest is made of noise and plain waves, without files.

- **A touch, not a show.** One should miss a sound when it is gone, and not notice when it comes. Only a hit on the hull may startle.
- **Small feet.** Each mech is heard as it runs, one foot of the two, on steel, very softly, and lower when it carries something. Those of others are heard only from nearby.
- **Clean recordings.** One shot alone, without wind, voices or an echo of a place, cut short and as soft as everything else. Only what nobody has to be credited for (CC0).
- **From where it is.** Everything gets quieter with distance and comes from its side.
- **Steel, air and heat.** Thuds and clicks of metal, hissing air, a hum from the reactor that grows as the engines push. No beeps, and nothing from outside but what hits the hull, and the engines, which are heard through it.
- **The engines are a rocket, dull from far away.** They get louder and clearer as they burn, nearer to the stern, and for whoever steers.
- **Mixed for the middle** of the three sliders, for sounds, for all weapons and for music (`web/volume.js`), where they start. Whoever wants more or less has room both ways.
- **Drops for picking.** A button outside of a run answers with one soft drop, and a talent with a note: lower the further down it is, and one after another for a whole way.
- **Music builds up, and then leaves room.** `web/music.js` plays it. Before a run and while flying it is soft, with silence between two pieces. Each of the large ones has a track of its own, which begins before it comes and breaks loose as it does, and nobody else gets that one. The smaller ones at places share one. The leviathan comes out of five seconds of silence.

| Sound | When |
|---|---|
| `step`, `take`, `drop` | Feet, and hands that close or let go. An extinguisher rings a bit, as it is hollow |
| `burst`, `dry` | The valve of an extinguisher opens, and it spits because it is empty, or only clicks |
| `door` | A door slides |
| `rail`, `bolt`, `boom`, `echo`, `hit` | A shot of the rail gun, a strike of lightning like that of a Tesla coil, the main cannon, a Gatling that stops, and something that hits the hull |
| `blast`, `hole`, `collapse` | What the cannon shot goes off, and its black hole opens and falls in |
| `drip` | A button or a talent was picked |
| `charged` | The rail gun or the main cannon is ready. Only whoever stands at it hears it |
| `shell` | Each of the three shells that go into the main cannon |
| `lift` | The ship flew through a power-up |
| `jet` | The ship is thrown aside: two dull pushes, one to go and one to stop |
| `built`, `held` | An upgrade was chosen, and the shields stopped a shell |
| `cards`, `tick`, `toss`, `wave` | Three cards come out of a crate, a vote or one of the last seconds, someone throws a crate, and the shields break with a shockwave |
| `hum`, `engine`, `fire`, `spray`, `gatling`, `charge`, `flame`, `roar`, `thrust`, `weld` | As long as they last: the ship, the engine room, which swells and falls and is only heard from nearby, a fire, an extinguisher, a Gatling with the long roar of a CIWS, a rail gun that charges and rises until it is full, a flamethrower, the storm once it is near, the engines as they burn, and someone who repairs |

## Colors of the page

| | | For |
|---|---|---|
| `--black` | `#090909` | The ground |
| `--ink` | `#f2f2f2` | Text |
| `--quiet` | `#a2a2a2` | Text that matters less |
| `--bone` | `#eadccb` | Large letters, as the paint on the hull |
| `--hot`, `--hottest` | `#ff4a26`, `#ffe2b8` | Heat: the one button that most people came for, and the light at the end |
| `--pale` | `#bfe9ff` | What has the focus |
| `--blast` | `#dcb4ff` | Words about the storm, and nothing else |
| `--plate`, `--edge` | Steel, `#2b2e36` to `#15161b` | A plate, and the bright edge around it |

People have one of eight colors (`COLORS` in `web/lobby.js`). They are lighter than all other paint, so that nobody disappears in it. Never let a color be the only sign: there is a
name next to it.

## Type

- **Anton**, in capitals, for the room's code and what has to shout: `.shout`. Its paint is chipped by `url(#worn)`. Not below about 20 pixels.
- **IBM Plex Mono**, 400 and 600, for everything else.

Both are in `web/`, so the page asks no other server for anything. Their license is in `web/fonts-license.txt`.

## Pieces

| | |
|---|---|
| `.panel` | A plate with something to read or do. `--corner` says how much of its corners is cut off |
| `button`, `button.main`, `button.link` | A button, the warm one, and one that hardly shows. One `.main` on a screen |
| `.shout` | Large letters in worn paint. The filter is slow, so never on something that moves |
| `.maps`, `.scene`, `.route` | The lobby lies in the chosen map: the calm from far above fills the dark at the top, with the storm around it and who makes it hard, and gets dark before the crew. Below its name is a line with a stop for each map, like the bosses on the line of a run: filled once it is open, lit where we go |
| `.crew` | Everyone in the lobby, as their mech with their name, role and level below. Who is new drops in, and who is ready has a warm light and a check mark |
| `.picks`, `.tree` | What we pick, on plates, or nobody finds it: our three roles, each with the sign of its post and our level, and ours in bone. Below them, the talents of that role, with the whole tree very small and what is picked lit. Its edge is warm while there are points to spend. Until somebody has picked a role once, a line above says to |
| `.back` | The way back to a run that is still there, below the crew in the lobby. While it shows, Rejoin is the warm button, and Ready isn't |
| `.stand`, `.invite` | The crew, and next to them a free place: a dashed ring on the floor with a plus. It opens `.ways`, the one plate over the lobby, with the code, the link and a box for another code |
| `ending()` in `web/ending.js` | How a run ended, over the whole screen: a title, and one short line if it needs one |
| `scoreboard()` there | Comes after it, over the same picture, darker, and stays until one goes on: the points, how the multiplier made them or was lost, four numbers for the run, and a line for each of the crew. The most of each thing is bright |
| `.talents` in `web/talents.js` | The talent trees: one plate, the branches side by side, each with what it is about at its top, and wires from there down to the capstones. The small capstone is a diamond, the capstones are the largest, and a mixed one between two branches is a pale hexagon. The line about each is below it, or, where there is no room, at the bottom for the one that was touched last. What is picked glows, as if the points ran down the wire as heat, a bright edge is what can be picked next, and what the points don't reach is dim. Whatever lacks only a point has the level that brings it on its sign, and whoever points at or picks a dim one is told how many points it takes, and what to do |
| `.best-runs` in `web/best.js` | The leaderboard. The run that one comes from has a bright edge. Each map has its own. The lobby's button for it has the points to beat on the chosen one |
| `--stars` | A few stars, as a background |

What is outside of a plate's outline is cut off, so shadows and outlines don't show there. The focus is a pale edge instead.

## Moving

- Cameras and zoom **glide**. They never snap.
- **At the helm, the camera hangs on a spring** (`web/spring.js`), as in Will's earlier game Space-time-space. It flies ahead of the ship, to where the ship really goes, and swings a little past. It keeps to its place in space: when only the bow turns, it stays calm. The ship leans into a turn at once, but only by 4 degrees: the bow has to come round first, and never the camera. The faster it flies, the more of space one sees, up to 3 times as much. Hundreds of stars, most of them dim, show which way it turns, and the near ones draw longer lines the faster it is. With `prefers-reduced-motion`, only the zoom is left.
- What moves is drawn on a canvas. Pictures that don't change are drawn once for each size, such as the sheet in `drawSheet`.
- `prefers-reduced-motion` turns the page's own transitions off.
- `W` goes up the screen and `S` down, however the world is turned.

## Phones

A stick on the left, that jumps to the thumb, and one large button on the right. The button is only there next to something that one can use, and says what it does in one word (`web/use.js`). At a post there is a small one next to it, to leave. At the helm, the bow follows the thumb: up and down turn the ship, right is faster and left is slower. The world is never drawn smaller than one can see, so the camera goes along instead. Buttons are at least 44 pixels high, and boxes to type in have 16 pixel
letters, or iPhones zoom in.

## The name of the game

WFTL in worn bone paint on dark steel, cut from the same plates as the ship, and "Way Faster Than Light" in Anton below. It is above the first two screens, and never over the game. [art/page.js](../art/page.js) makes it, and the icon of the tab too.

## Models and pictures

Made with Baku. [art/README.md](../art/README.md) says how.
