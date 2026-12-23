import { color, cut } from '../iso.js';

const both = (half) => [...half, ...half.toReversed().map(([x, y]) => [x, -y])];
const scaled = (points, s) => points.map(([x, y]) => [x * s, y * s]);

const hull = both([[0.44, -0.03], [0.1, -0.15], [-0.36, -0.34], [-0.28, -0.1]].reverse());

/** A small ship that points along x, in eight directions. */
export const ship = {
  turns: 8,
  make: () => [
    cut('belly', scaled(hull, 0.86), { z: 0.16, thick: 0.06, hex: color.black }),
    cut('wings', hull, { z: 0.22, thick: 0.05, hex: color.wine }),
    cut('back', scaled(hull, 0.74), { z: 0.27, thick: 0.05, hex: color.scarlet }),
    cut('spine', scaled(hull, 0.46), { z: 0.32, thick: 0.05, hex: color.ember }),
    cut('window', both([[-0.02, -0.05], [0.1, -0.045], [0.17, -0.015]]), { z: 0.37, thick: 0.05, hex: color.bone }),
  ],
};
