# The look

Worn steel plates in the dark, from the same yard as the ship. All of it is in
`web/style.css`, and the drawing in `web/hold.js` keeps to the same rules.

## In short

- **Black dominates.** Red is what shows through, in edges, titles and the one button that matters. When in doubt, more black and less red.
- **It is steel.** What there is to read or do is on an armor plate: two corners cut off, a thin bright edge, calm in the middle.
- **One warm thing on a screen.** The button that most people came for glows like a hot core. Nothing else does.
- **The pictures are the game's own.** The ship and the mechs around the game are the same models as in it.
- **Few words.** No titles, descriptions or explanations over the game. One hint, that goes away once you have moved.
- **The game has the whole screen.** What lies over it is small and in a corner.

## Colors of the page

| | | For |
|---|---|---|
| `--black` | `#090909` | The ground |
| `--ink` | `#f2f2f2` | Text |
| `--quiet` | `#a2a2a2` | Text that matters less |
| `--bone` | `#eadccb` | Large letters, as the paint on the hull |
| `--hot`, `--hottest` | `#ff4a26`, `#ffe2b8` | Heat: the one button that most people came for, and the light behind the Gate |
| `--pale` | `#bfe9ff` | What has the focus, and what has gone cold |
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
| `.crew` | Everyone in the lobby, as their mech with their name below. Who is new drops in |
| `ending()` in `web/ending.js` | How a run ended, over the whole screen: a title, and one short line if it needs one |
| `--stars` | A few stars, as a background |

What is outside of a plate's outline is cut off, so shadows and outlines don't show there. The focus is a pale edge instead.

## Moving

- Cameras and zoom **glide**. They never snap.
- What moves is drawn on a canvas. Pictures that don't change are drawn once for each size, such as the sheet in `drawSheet`.
- `prefers-reduced-motion` turns the page's own transitions off.
- `W` goes up the screen and `S` down, however the world is turned.

## Phones

A finger that is held down steers. The world is never drawn smaller than one can see, so the camera goes along instead. Buttons are at least 44 pixels high, and boxes to type in have 16 pixel
letters, or iPhones zoom in.

## The name of the game

WFTL in worn bone paint on dark steel, cut from the same plates as the ship, and "Way Faster Than Light" in Anton below. It is above the first two screens, and never over the game. [art/page.js](../art/page.js) makes it, and the icon of the tab too.

## Models and pictures

The trees and tiles in `art/pieces` are examples from before, made of paper, in 3D, with one camera and one light for all of them. [art/README.md](../art/README.md) says how.
