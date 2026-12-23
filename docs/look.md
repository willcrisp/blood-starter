# The look

Cut paper in black, with blood red showing through. It follows [blood-lang.org](https://blood-lang.org/): its black, reds and grays, its rough stamps, and Anton with a mono. All of it is in
`web/style.css`, and the drawing in `web/hold.js` keeps to the same rules.

## In short

- **Black dominates.** Red is what shows through, in edges, titles and the one button that matters. When in doubt, more black and less red.
- **It is paper.** Sheets lie on each other. Light comes from above, so each has a lit upper edge and a shadow below.
- **Cut by hand.** Large titles and red sheets have rough edges. Text to read, boxes and buttons are straight.
- **Few words.** No titles, descriptions or explanations over the game. One hint, that goes away once you have moved.
- **The game has the whole screen.** What lies over it is small and in a corner.

## Colors

| | | For |
|---|---|---|
| `--black` | `#090909` | The ground |
| `--ink` | `#f2f2f2` | Text |
| `--quiet` | `#a2a2a2` | Text that matters less |
| `--wine` `--rose` `--scarlet` `--ember` | `#7d0f3c` `#d92b5c` `#dc1f3a` `#d9431f` | The reds, from cold to hot. Use them in gradients, rarely flat |
| `--red`, `--bright` | `#dc1f3a`, `#ff4258` | The title, and red text that has to be read on black |
| `--bone` | `#eadccb` | The name of the game, and the ring around what has the focus |

People have one of eight colors (`COLORS` in `web/lobby.js`). They are lighter than the reds of the page, so that nobody disappears in it. Never let a color be the only sign: there is a
name next to it.

## Type

- **Anton**, in capitals, for the room's code and what has to shout. With `filter: url(#cut)`. Not below about 20 pixels.
- **IBM Plex Mono**, 400 and 600, for everything else.

Both are in `web/`, so the page asks no other server for anything. Their license is in `web/fonts-license.txt`.

## Pieces

| | |
|---|---|
| `--raised` | The shadow of a sheet or a button |
| `--hole` | The shadow of something cut into a sheet, such as a box to type in |
| `--grain` | The grain of the paper. Always the first of the backgrounds |
| `.card` | A sheet with something to read or do |
| `button`, `button.main`, `button.link` | A button, the one that most people came for, and one that hardly shows. One `.main` on a screen |
| `url(#cut)` | A rough edge. It is slow, so never on something that moves |

## Moving

- Cameras and zoom **glide**. They never snap.
- What moves is drawn on a canvas. Pictures that don't change are drawn once for each size, such as the sheet in `drawSheet`.
- `prefers-reduced-motion` turns the page's own transitions off.
- `W` goes up the screen and `S` down, however the world is turned.

## Phones

A finger that is held down steers. The world is never drawn smaller than one can see, so the camera goes along instead. Buttons are at least 40 pixels high, and boxes to type in have 16 pixel
letters, or iPhones zoom in.

## The name of the game

WFTL in bone, slanted, with streaks of blood left behind, and "Way Faster Than Light" in Anton below. It is above the first two screens, and never over the game. [art/title.js](../art/title.js) makes it, and the icon of the tab too.

## The ship and the crew

They are not paper: a worn, armored battlecruiser in dark steel and red, with its roof off, and small mechs in the colors of the people. Both are pictures from straight above. What is drawn on top of them (rings, names, holes, shells) stays
flat and bright, so that one sees at once what matters. Mechs run on their legs and turn to what they do.

Each post has a view of its own: the crew sees the deck, who steers sees the space around the ship, and who shoots sees far, but only along the gun. What someone else would need to know, they have to be told.

## Models and pictures

Trees, tiles, ships and such are made of the same paper, in 3D, with one camera and one light for all of them. [art/README.md](../art/README.md) says how.
