import { color, cut } from '../iso.js';

const square = (s) => [[-s, -s], [s, -s], [s, s], [-s, s]];

/** A piece of floor: black, with the red below it showing at the edge. */
export const tile = {
  shadow: false, // its neighbors would have it on them
  make: () => [
    cut('deep', square(0.5), { z: -0.16, thick: 0.1, hex: color.wine }),
    cut('red', square(0.5), { z: -0.06, thick: 0.03, hex: color.scarlet }),
    cut('top', square(0.475), { z: -0.03, thick: 0.03, hex: color.black }),
  ],
};
