import { around, color, cut } from '../iso.js';

/** A tree of stars cut from paper, each smaller than the one below it. */
export const tree = {
  make: () => {
    const hues = [color.wine, color.wine, color.rose, color.scarlet, color.ember, color.bone];
    const star = (r, turn) => around(18, (i) => (i % 2 ? r * 0.72 : r), turn);
    return [
      cut('trunk', around(8, () => 0.06), { thick: 0.3, hex: color.black }),
      ...hues.map((hex, i) => cut(`star${i}`, star(0.42 - i * 0.068, i * 0.3), { z: 0.26 + i * 0.17, thick: 0.05, hex })),
      ...hues.slice(1).map((_, i) => cut(`stem${i}`, around(8, () => 0.045), { z: 0.31 + i * 0.17, thick: 0.12, hex: color.black })),
    ];
  },
};
