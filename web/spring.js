// The camera at the helm hangs on springs behind the ship. When the engines fire, the ship gets ahead of it first, and then it swings out to where the ship flies,
// so that one sees more of what comes. In a turn, the ship leans into it, but only a little and at once: what one sees first has to be the ship that turns, and not the camera. All of that is only for the eye.

/** How hard the springs pull, per second squared, and how much they swing: with 1 not at all, and with 0 forever. */
const PULL = 14, CALM = 0.8;
/** The same for how the ship leans, which has to be there as soon as it turns. */
const LEAN_PULL = 150, LEAN_CALM = 1;
/** How far ahead the camera looks at high speed, as a part of the screen, and at which speed it is most of the way there. */
const AHEAD = 0.2, FAST = 45;
/** How far the ship gets ahead of it for each unit of speed that it gains, and how much more it turns for each radian a second. */
const KICK = 0.12, LEAN = 0.07;
/** How far the ship gets from the middle at most, as a part of the screen, and how far it leans. */
const MOST = 0.3, MOST_LEAN = 0.1;

const within = (x, most) => Math.max(-most, Math.min(most, x));

/** How much more of space one sees at the helm than at a gun: the faster it flies, the more. */
export const spread = ({ vx, vy }) => 1 + 2 * (1 - Math.exp(-Math.hypot(vx, vy) / FAST));

export function springs() {
  const all = { x: { at: 0, speed: 0 }, y: { at: 0, speed: 0 }, lean: { at: 0, speed: 0 } };
  let last = null;
  return {
    /** Call it for every frame. Says how far the ship is from the middle, as parts of the screen, and how far it leans, in radians. */
    move({ vx, vy }, heading, seconds) {
      if (!(seconds > 0)) return { x: all.x.at, y: all.y.at, lean: all.lean.at };
      const [sin, cos] = [Math.sin(heading), Math.cos(heading)], speed = Math.hypot(vx, vy), far = speed / (speed + FAST), aboard = (x, y) => [x * cos + y * sin, y * cos - x * sin];
      const [along, aside] = aboard(vx, vy).map((v) => (speed > 0 ? (-v / speed) * AHEAD * far : 0));
      const [gainX, gainY] = last ? aboard(vx - last.vx, vy - last.vy) : [0, 0], turned = last ? Math.atan2(Math.sin(heading - last.heading), Math.cos(heading - last.heading)) : 0;
      last = { vx, vy, heading };
      // A new run begins at rest, and that is no push.
      if (Math.hypot(gainX, gainY) < 5) {
        all.x.speed += gainX * KICK;
        all.y.speed += gainY * KICK;
      }
      const goals = [[all.x, along, MOST, PULL, CALM], [all.y, aside, MOST, PULL, CALM], [all.lean, within((turned / seconds) * LEAN, MOST_LEAN), MOST_LEAN, LEAN_PULL, LEAN_CALM]];
      // In small steps, so that it swings the same on every screen
      const steps = Math.ceil(seconds / 0.008), part = seconds / steps;
      for (const [it, to, most, pull, calm] of goals) {
        for (let i = 0; i < steps; i++) {
          it.speed += ((to - it.at) * pull - it.speed * 2 * calm * Math.sqrt(pull)) * part;
          it.at += it.speed * part;
        }
        if (Math.abs(it.at) > most) [it.at, it.speed] = [within(it.at, most), 0];
      }
      return { x: all.x.at, y: all.y.at, lean: all.lean.at };
    },
  };
}
