# Movement that feels good

## The problem

A server has to decide what happens, or two people see two different games. But it is far away. If a page waited for it, you would press a key and
see nothing for as long as a message takes there and back. If a page doesn't wait, it guesses, and when the guess was wrong, things snap back.

So the goal is a page that never waits **and** is hardly ever wrong.

## How it works

Time is cut into **moments** of 50 ms, and both sides number them the same way. Both run the same physics.

**1. You move at once.** The page plays each moment with what you do in it, without asking anybody.

**2. The page is ahead.** The server is at moment 100. Your page is already at 103, just as far ahead as a message takes to get there. What you do in moment 103
arrives before the server gets to 103.

```
moment          100     101     102     103     104
server          ▲ now
your page                               ▲ now
your key                                └─ "from 103 on, push right"
                                           arrives while the server is at 102,
                                           waits, and is done in 103. Same as here.
```

**3. What you do happens in the moment you did it in.** The server doesn't do it on arrival. It waits for its moment (`Orders`). So the server gets exactly what your
page already showed. This was the step that ended the snapping.

**4. The page plays again from the truth.** Each message says where everyone was at moment 100. The page puts everyone there, and plays 100 to 103 again with
what you did in them. If nobody surprised you, the result is what was on the screen already.

**5. What is left glides.** When somebody else did something you couldn't know, things are not where they were drawn. They then go on from the place **and speed** they
were drawn with, and drift to the right place like on a damped spring. After 0.3 seconds, hardly anything is left (`Drift`). Our ship's turn glides the same way, and
the deck and everything out in space are drawn from that same smoothed hull pose.

**6. The page finds its own distance.** Each message says how early your last key press came in. If that is too close, the page's clock runs up to 6% faster for a while, and if it is too
early, slower. Nobody sees it, and it follows the connection.

All of that is in `live/beat.blood`, which knows nothing about what moves. `live/room.blood` is the server's side and `live/view.blood` the page's.

## Rules

Break one of these and it still seems to work, until somebody has a slow connection.

- **The same physics on both sides.** No dice and no clock in `step`. Everything it goes by is in the message or follows from the number of the moment.
- **Never do something when its message comes.** Always `Orders.take`.
- **Draw for the time the frame shows.** `requestAnimationFrame` says it. With `performance.now()`, each frame is off by however long the browser took to get to it, and everything
  trembles. Changing this alone took a car from 4 pixels off an even motion to 0.3.
- **Correct the speed, not just the place.** A correction that only fixes the place gives things a visible kick.
- **Measure speed in seconds, not frames.** For cameras too: `1 - Math.exp(-7 * seconds)` of the way takes as long on every screen.
- **Send what someone does, not where they are.** Three bytes, and nobody can cheat their way through a wall.
- **Count a pause once.** A hidden tab gets messages but no frames. Whatever moves the page's clock on for one of them has to tell the other (`Beat.pass`), or the page ends up as far ahead as it was away, and
  the ship does everything seconds late.
- **Say it every now and then even when nothing changes.** That is how the page learns how early it is, and how the server notices a hidden tab.

## Using it for your own

In `live/space.blood`:

1. **`Push`**, what someone does: a few small whole numbers. Whole, so that both sides have exactly the same. For a ship that could be `{ gas, turn }`.
2. **`Body`**, what moves. If you add something that `step` goes by, such as an angle, add it in `live/sight.blood` as well. `Drift` has a third
   direction for it. Send speeds exactly enough: they are played on for several moments.
3. **`run`**, one moment. Take fast things in parts (`PARTS`), or they go through each other.

Then draw it in `web/hold.js`, and raise `VERSION`.

**How it feels** is mostly in two numbers: `SPEED`, and `GRIP`, how much feet can change it in a second. People start, turn and stop with the same grip, 1 g, so a stop from
full speed takes a third of a second and a bit over a meter for real. More grip is snappier, less is ice. A ship over empty space has no grip at all, and only a push: that is a different `go`, not a different `beat`.

**A ship without a top speed** (`fly`): the engines give it the same push for as long as they burn, and nothing else ever changes its speed. While they or the brakes burn, small ones at the sides bring its way round to where the bow points, so that turning
is easy for whoever has never flown one. With hands off, it turns freely and flies on as it did, so one can turn around and burn to stop. Whoever steers sees the way it really flies as marks at the edge, when that is not where the bow points. `Sight` sends its speed exactly, and that of the swarm counted from it, so that both can be as high as they like.

**The autobrake** (`Helm.is_auto`, X at the helm): while it is on and nobody pushes the ship ahead or back, it loses speed as fast as with the brakes, whichever way it flies, in a straight line to rest. Turning alone doesn't stop that. It waits for the afterburner and for a sidestep. It belongs to the ship, so it also works with nobody at the helm.

**A ship that people walk around in**: places on board count from the ship's corner, so when it flies, nobody's place changes. What they feel is that they get faster the other way, by as much as the ship does (`fly`), and
feet make up for it. Extinguishers and crates share the ship's speed and turn, so flying never moves them. For real they would slide aft, but then nothing stays where somebody put it. Only a hit, the kick of a gun or a person moves them. The ship is a body like the others, so it gets the same prediction and smoothing, but is sent exactly, as it can be anywhere. In `live/view.blood`, `Frame.at` carries the hull's
smoothed place and heading to everything that is drawn from it, so a correction while another player flies turns the world with the hull instead of snapping.

**Things that people hold** need no owner that somebody has to decide about. Whoever grabs and is near enough pulls an extinguisher with their arms (`hold`). `Body.can` says which one that is, so that nobody collects
more of them on the way (`grip`). A page works it out as soon as the server does, and two can hold the same one, so a tug of war needs no rule of its own.
Arms are a short rope (`keep`): when a wall stops the extinguisher, whoever drags it is stopped too, and swings around it, but never loses it. Only somebody who bumps into them, or a blast, knocks it loose.

**Things on a shoulder**, the crates, have an owner instead (`haul`, in `live/crates.blood`), so nothing knocks them loose, and whoever has one runs as fast as without it. They are at the same place as that person, and the page only draws them beside the head. In the air, nothing but a wall stops them.

**NPCs** should not be a surprise either. Two ways worked: let both sides work out what they do as part of `step`, as the swarm and the bosses do here (they go by the number of the moment and their own, see `pick`), or let the server decide half a second ahead and send it
along.

**Things that start or end**, such as a countdown, go by the number of a moment. Then they are over on the page when you can move.

**Hundreds of people**: tell each one only about what is near them, a bit more than fits on the screen. Send at 10 instead of 20 times a second. Cut the
world into squares, and let things only look for others in the squares around. `Beat` doesn't change.

## When you don't need it

Steps from tile to tile, turns, and things that never touch each other. There it is enough that the page shows your own step at once and puts you back if the
server says no.

## Checking it

- `?lag=80` in the address gives you 80 ms more each way. Try 40, 80 and 150. Always look at it with a second person who bumps into you.
- `room.stats()` in the browser's console: `trip` is the time there and back, `misses` of `checks` is how many messages corrected your own body by enough to see (more than
  0.15 units, a twelfth of a body).
- `a page shows itself where the server will have it, and nobody jumps` in `live/live_tests.blood` plays 40 seconds with four people and up to 180 ms each way. When nobody is near to surprise
  you, the page has to be right about you at least 95% of the time. Write one like it for your own physics.
- `tests/browser.mjs` does it with real browsers.
