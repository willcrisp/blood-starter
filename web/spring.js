// The camera at the helm hangs on a spring, as in Will's earlier game Space-time-space. It chases a point ahead of the ship, on the way it really flies, so one sees more of what comes. It keeps to its place in space and not on the ship:
// when only the bow turns, it stays calm, and only when the ship flies another way does it swing round. The ship leans into a turn, but only a little and at once: what one sees first has to be the ship that turns, and not the camera. All of that is only for the eye.

/** How hard the spring pulls, per second squared, how much of its speed the camera loses in a second, and how many seconds ahead of the ship it wants to be. It gets there in half a second, and swings a little past. */
const PULL = 40, DRAG = 6, SOONER = 0.3;
/** Our ship has no top speed, so the camera goes by one that has: never more than `TOP`, in smaller sides of the screen a second, and half of that at `FAST`. */
const TOP = 2, FAST = 45;
/** How hard the springs of its lean pull, and how much they swing: with 1 not at all. It has to be there as soon as the ship turns. */
const LEAN_PULL = 150, LEAN_CALM = 1;
/** How much more it leans for each radian a second that it turns. */
const LEAN = 0.07;
/** How far the ship gets from the middle at most, as a part of the smaller side of the screen, and how far it leans. */
const MOST = 0.4, MOST_LEAN = 0.1;

const within = (x, most) => Math.max(-most, Math.min(most, x));

/** How much more of space one sees at the helm than at a gun: the faster it flies, the more. */
export const spread = ({ vx, vy }) => 1 + 2 * (1 - Math.exp(-Math.hypot(vx, vy) / FAST));

export function springs() {
  /** Where the ship is from the middle of the screen, and how fast the camera flies, both as in space, however the ship is turned. */
  const at = { x: 0, y: 0 }, flies = { x: 0, y: 0 }, lean = { at: 0, speed: 0 };
  let last = null;
  return {
    /** Call it for every frame. Says how far the ship is from the middle, as parts of the smaller side of the screen, and how far it leans, in radians. */
    move({ vx, vy }, heading, seconds) {
      if (seconds > 0) {
        const part = TOP / (Math.hypot(vx, vy) + FAST), ship = { x: vx * part, y: vy * part }, turned = last ? Math.atan2(Math.sin(heading - last.heading), Math.cos(heading - last.heading)) : 0;
        // A new run begins at rest, and that is no push.
        if (!last || Math.hypot(vx - last.vx, vy - last.vy) >= 5) Object.assign(flies, ship);
        last = { vx, vy, heading };
        const tilt = within((turned / seconds) * LEAN, MOST_LEAN);
        // In small steps, so that it swings the same on every screen
        const steps = Math.ceil(seconds / 0.008), step = seconds / steps;
        for (let i = 0; i < steps; i++) {
          for (const way of ["x", "y"]) {
            flies[way] += ((at[way] + ship[way] * SOONER) * PULL - flies[way] * DRAG) * step;
            at[way] += (ship[way] - flies[way]) * step;
          }
          lean.speed += ((tilt - lean.at) * LEAN_PULL - lean.speed * 2 * LEAN_CALM * Math.sqrt(LEAN_PULL)) * step;
          lean.at += lean.speed * step;
        }
        const far = Math.hypot(at.x, at.y);
        if (far > MOST) for (const way of ["x", "y"]) at[way] *= MOST / far;
      }
      // The screen turns with the ship.
      const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
      return { x: at.x * cos + at.y * sin, y: at.y * cos - at.x * sin, lean: lean.at };
    },
  };
}
