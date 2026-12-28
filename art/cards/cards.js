// The picture of each card, by the name that `web/upgrades.js` and `web/gun-cards.js` call it. Every suit has an ink of its own.

import { BONE, HIGH, HOT, HOTTEST, INK, PALE, RED, WIDE } from "./kit.js";

const ENGINES = "#d9502c", SHIELDS = "#4f7fa8", HULL = "#b98a36", CREW = "#a8323a", GUNS = "#8e1f26", CANNON = "#7a4a2a", GATLING = "#a63a22", RAIL = "#9a8f80", LIGHTNING = "#4a86a8", FLAMES = "#c8421c";
const TURN = Math.PI * 2, X = WIDE / 2;
const around = (n, r, draw, x = X, y = 150, turn = 0) => {
  for (let i = 0; i < n; i++) draw(x + Math.sin((i / n + turn) * TURN) * r, y - Math.cos((i / n + turn) * TURN) * r, i / n + turn, i);
};

export const CARDS = {
  // ---- Engines ----
  wheel: [ENGINES, (g) => {
    g.sky().stars().rays(X, 150, 96, 220, { n: 24, fill: "#d9502c40" });
    g.ring(X, 150, 92, INK, 16).ring(X, 150, 92, BONE, 9).ring(X, 150, 76, BONE, 2);
    around(8, 92, (x, y, turn) => g.at(x, y, () => g.path("M-4-4H4V-20A5 5 0 0 1-4-20Z", BONE), { turn }).disc(x, y, 5, HOT));
    g.ship(X, 150, 176, { turn: 0.09 });
    for (const side of [0, 0.5]) g.at(X, 150, () => g.path("M-30-118A122 122 0 0 1 40-115L38-126 62-108 34-96 37-106A113 113 0 0 0-28-108Z", HOTTEST), { turn: side + 0.1 });
  }],
  chariot: [ENGINES, (g) => {
    g.sky(X, 250, "#ff5a30", 0.8).stars();
    for (let i = 0; i < 26; i++) g.path((c) => { const x = g.random() * WIDE, y = g.random() * 300; c.moveTo(x, y); c.lineTo(x, y + 18 + g.random() * 40); }, null, "#eadccb70", 1.2);
    g.wing(108, 150, 1.25, { flip: true, turn: -0.03 }).wing(132, 150, 1.25, { turn: 0.03 });
    g.ship(X, 122, 196, { flames: 90 });
    g.star(X, 20, 9, HOTTEST, 8);
  }],
  lodestone: [ENGINES, (g) => {
    g.sky(X, 120).stars();
    for (const r of [60, 84, 108, 132]) g.path((c) => c.arc(X, 214, r, 0.58 * TURN, 0.92 * TURN), null, "#ff5a3090", 2);
    [[60, 62, 1, 44], [122, 40, 2, 50], [184, 70, 3, 44], [92, 100, 3, 36], [156, 112, 1, 34]].forEach(([x, y, n, w]) => g.print(`scrap-${n}`, x, y, w, { light: 2, turn: x / 90 }));
    g.at(X, 214, () => {
      g.path("M-58-58V8A58 58 0 0 0 58 8V-58H24V6A24 24 0 0 1-24 6V-58Z", RED, INK, 3);
      g.path("M-58-58H-24V-34H-58ZM24-58H58V-34H24Z", BONE, INK, 2);
      g.path("M-46-24V8A46 46 0 0 0-20 48", null, "#e0605a", 4);
    });
  }],
  comet: [ENGINES, (g) => {
    g.sky(150, 90, "#ff5a30", 0.75).stars(34);
    for (let i = 0; i < 9; i++) g.path((c) => { const o = (i - 4) * 13; c.moveTo(166 + o * 0.5, 96 + o * 0.5); c.quadraticCurveTo(100 + o, 190 + o * 0.4, -30 + o * 2.4, 300 + o * 1.4); c.quadraticCurveTo(108 + o, 200 + o * 0.5, 166 + o * 0.6, 100 + o * 0.6); }, i % 2 ? HOT : HOTTEST, INK, 0.8);
    g.star(164, 92, 72, HOT, 12, 0.6, 0.04).star(164, 92, 58, HOTTEST, 12, 0.62);
    g.ship(160, 98, 104, { turn: 0.125 });
    g.ground(286, INK);
  }],
  // ---- Shields ----
  warden: [SHIELDS, (g) => {
    g.sky(X, 150, "#7fc0ff", 0.4).stars();
    g.path("M120 28L212 62V150C212 216 170 262 120 290 70 262 28 216 28 150V62Z", "#1b2a38", BONE, 4);
    g.path("M120 42L200 71V150C200 208 163 249 120 274 77 249 40 208 40 150V71Z", null, PALE, 2);
    g.rays(X, 150, 60, 100, { n: 20, fill: "#7fc0ff50" });
    g.ship(X, 156, 176);
    around(3, 150, (x, y) => g.star(x, y, 9, PALE, 4, 0.3), X, 150, 0.5);
  }],
  halo: [SHIELDS, (g) => {
    g.sky(X, 90, "#7fc0ff", 0.6).stars();
    g.rays(X, 92, 58, 150, { n: 28, fill: PALE, short: 0.6, wide: 0.24 });
    g.ring(X, 92, 52, INK, 12).ring(X, 92, 52, PALE, 6).ring(X, 92, 42, BONE, 1.5);
    g.bolt(48, 200, 0.8, { turn: -0.02 }).bolt(192, 200, 0.8, { turn: 0.06 });
    g.ground(276);
    g.stoker(X, 180, 170, { who: 7 });
  }],
  bell: [SHIELDS, (g) => {
    g.sky(X, 160, "#7fc0ff", 0.45);
    for (const [r, w] of [[84, 5], [108, 4], [132, 3], [158, 2]]) g.ring(X, 160, r, w % 2 ? PALE : BONE, w, r > 100 ? [r / 5, 7] : []);
    around(8, 134, (x, y, turn) => g.print("foe-tick", x, y, 44, { turn: turn - 0.25, light: 2.4 }), X, 160, 0.06);
    g.path("M120 86C98 88 90 110 88 146 86 176 80 188 66 200H174C160 188 154 176 152 146 150 110 142 88 120 86Z", BONE, INK, 3);
    g.path("M84 180H156M90 140H150M104 100C100 110 98 124 97 134", null, INK, 2.5);
    g.disc(X, 210, 13, PALE).ring(X, 78, 9, BONE, 4);
    g.path("M130 200L118 172 132 160 120 138", null, INK, 2.5);
  }],
  // ---- Hull ----
  tower: [HULL, (g) => {
    g.sky(X, 120, "#b98a36", 0.55).stars(16);
    g.rays(X, 70, 20, 190, { n: 20, fill: "#eadccb28" });
    g.path("M64 292L74 112H60V66H80V82H100V66H140V82H160V66H180V112H166L176 292Z", BONE, INK, 3);
    for (let y = 126; y < 290; y += 21) for (let k = 0; k < 5; k++) { const x = 72 + ((y / 21) % 2 < 1 ? 0 : 11) + k * 21; if (x < 158) g.path((c) => c.rect(x, y, 19, 18), (k * 7 + y) % 4 < 1 ? "#a08f7a" : "#cdbba6", INK, 1); }
    g.path("M104 292V244A16 16 0 0 1 136 244V292Z", INK, null).path("M112 146H128V176H112Z", HOT, INK, 2);
    g.ship(X, 40, 74, {});
    for (const [x, y] of [[26, 170], [214, 196], [30, 236]]) g.print("foe-tick", x, y, 50, { turn: x > 100 ? 0.5 : 0, light: 2.4 });
    g.ground(288);
  }],
  surgeon: [HULL, (g) => {
    g.sky(X, 130, "#b98a36", 0.5).stars();
    g.sun(X, 116, 40, { rays: "#d9a34a", to: 104, n: 24 });
    g.path("M120 150C90 124 74 110 74 90 74 66 108 62 120 86 132 62 166 66 166 90 166 110 150 124 120 150Z", RED, INK, 3);
    g.path("M92 78L148 134", null, INK, 4);
    for (const k of [0, 1, 2, 3, 4]) g.path((c) => { const x = 98 + k * 11; c.moveTo(x - 7, x - 1); c.lineTo(x + 7, x - 28); }, null, BONE, 3);
    g.hand(54, 226, 1.1, { turn: 0.05 }).hand(186, 226, 1.1, { turn: -0.05, flip: true });
    g.path("M150 62C190 30 214 60 200 96", null, BONE, 2).path("M203 90L196 118 192 92Z", BONE);
  }],
  leech: [HULL, (g) => {
    g.sky(X, 150, "#8e1f26", 0.7).stars();
    g.moon(196, 46, 24, BONE, 0.45);
    g.print("foe-tick-fed", X, 134, 214, { turn: -0.25, light: 2 });
    for (const [x, y, s] of [[120, 262, 1.3], [92, 284, 0.8], [148, 288, 0.9]]) g.drop(x, y, s, HOT);
  }],
  feast: [HULL, (g) => {
    g.sky(X, 110, "#b98a36", 0.55).stars();
    g.rays(X, 100, 40, 170, { n: 22, fill: "#b98a3660" });
    g.print("foe-leviathan-head", X, 74, 150, { turn: -0.25, light: 2.4 });
    g.path("M54 128H186C186 190 160 214 130 218V256C130 262 160 264 164 280H76C80 264 110 262 110 256V218C80 214 54 190 54 128Z", BONE, INK, 3);
    g.path("M54 128H186C186 136 185 143 184 150H56C55 143 54 136 54 128Z", HOT, INK, 2);
    g.path("M72 162C76 184 88 198 106 204", null, INK, 2.5).star(X, 180, 13, RED, 5);
    for (const [x, turn] of [[34, 0.02], [206, -0.02]]) g.at(x, 250, () => { for (let i = 0; i < 6; i++) for (const side of [-1, 1]) g.path((c) => c.ellipse(side * 9, -i * 19, 11, 5, side * 0.6 * -1, 0, TURN), "#c9a45a", INK, 1); g.path("M0 14V-112", null, BONE, 2); }, { turn });
  }],
  phoenix: [HULL, (g) => {
    g.sky(X, 210, "#ff5a30", 0.9).stars();
    g.wing(106, 130, 1.5, { flip: true, fill: HOTTEST, turn: 0.02 }).wing(134, 130, 1.5, { fill: HOTTEST, turn: -0.02 });
    for (const [x, y, s] of [[36, 280, 1.2], [80, 286, 1.5], [122, 288, 1.7], [166, 284, 1.5], [206, 282, 1.2]]) g.flame(x, y, s);
    g.ship(X, 132, 180, { flames: 40 });
    for (const [x, y, s] of [[58, 312, 1], [104, 316, 1.1], [146, 316, 1.1], [190, 312, 1]]) g.flame(x, y, s, { outer: RED, inner: HOT });
  }],
  // ---- Crew ----
  messenger: [CREW, (g) => {
    g.sky(X, 130, "#a8323a", 0.6).stars();
    for (const y of [120, 150, 184, 216]) g.path((c) => (c.moveTo(6, y), c.lineTo(50 + (y % 40), y)), null, BONE, 2.5);
    g.wing(98, 134, 1.5, { flip: true, turn: 0.04 }).wing(150, 130, 1.45, { turn: -0.04 });
    g.stoker(128, 172, 170, { who: 0, turn: 0.03 });
    g.wing(100, 262, 0.5, { flip: true }).wing(168, 256, 0.5);
    g.ground(286);
  }],
  strength: [CREW, (g) => {
    g.sky(X, 90, "#a8323a", 0.6).stars();
    g.rays(X, 70, 40, 180, { n: 20, fill: "#d9a34a50" });
    g.stoker(X, 198, 184, { who: 4 });
    g.print("crate", X, 70, 112, { light: 1.5, turn: 0.02 });
    g.ground(294);
  }],
  smith: [CREW, (g) => {
    g.sky(X, 210, "#d9502c", 0.6).stars();
    g.stoker(X, 112, 176, { who: 1 });
    g.at(186, 92, () => { g.path("M-5-10H5V96H-5Z", "#8a5a34", INK, 2).path("M-32-34H26L34-22 26-8H-32Z", BONE, INK, 2.5); }, { turn: 0.09 });
    g.path("M56 218H198C196 236 172 242 152 244V262H172V286H76V262H94V246C74 244 58 236 56 218Z", BONE, INK, 3).path("M66 228H186", null, INK, 2);
    g.rays(132, 214, 6, 44, { n: 11, fill: HOTTEST, begin: -0.24, end: 0.24, wide: 0.3 });
    g.path("M96 206H166V216H96Z", HOT, INK, 2);
    g.ground(286);
  }],
  temperance: [CREW, (g) => {
    g.sky(X, 100, "#4f7fa8", 0.5).stars();
    g.sun(X, 42, 18, { rays: BONE, fill: HOTTEST, n: 16 });
    g.stoker(X, 160, 178, { who: 3 });
    g.print("extinguisher", 54, 118, 86, { turn: 0.07, light: 1.4 });
    g.path("M88 138C140 156 172 176 186 222", null, INK, 15).path("M88 138C140 156 172 176 186 222", null, "#fff", 10).path("M92 144C138 160 164 182 178 222", null, PALE, 2);
    g.wave(262, { fill: "#35566f", thick: 90 }).wave(276, { fill: "#243d50", shift: -18, thick: 90 });
    for (const [x, r] of [[166, 13], [186, 17], [208, 12], [180, 9]]) g.disc(x, 250 - r / 3, r, "#fff");
  }],
  rain: [CREW, (g) => {
    g.sky(X, 70, "#4f7fa8", 0.5);
    for (const [x, y, r] of [[60, 58, 30], [100, 42, 38], [146, 46, 40], [186, 62, 28]]) g.disc(x, y, r, BONE);
    g.path("M34 60H212V84H34Z", BONE, null).path("M34 84H212", null, INK, 3);
    for (const [x, y] of [[64, 58], [104, 46], [150, 50]]) g.path((c) => c.arc(x, y, 18, 0.5 * TURN, 0.8 * TURN), null, INK, 2);
    for (let i = 0; i < 24; i++) g.drop(28 + (i % 8) * 27 + (Math.floor(i / 8) % 2) * 12, 112 + Math.floor(i / 8) * 40, 0.62);
    g.ground(290);
    for (const [x, s] of [[58, 0.75], [120, 1], [184, 0.7]]) g.flame(x, 270, s, { outer: RED, inner: "#c8421c" });
    for (const [x, y] of [[58, 226], [120, 212], [184, 230]]) g.path((c) => (c.moveTo(x, y), c.bezierCurveTo(x - 12, y - 10, x + 12, y - 16, x, y - 28)), null, "#eadccbb0", 2.5);
  }],
  // ---- What every gun can have ----
  hammer: [GUNS, (g) => {
    g.sky(X, 210, "#ff5a30", 0.6).stars();
    g.star(X, 226, 92, HOT, 14, 0.55, 0.03).star(X, 226, 64, HOTTEST, 14, 0.55);
    g.at(X, 128, () => { g.path("M-8-10H8V-112H-8Z", "#8a5a34", INK, 3).path("M-14-112H14V-124H-14Z", BONE, INK, 2).path("M-62 0H62L70 14V62L58 76H-58L-70 62V14Z", BONE, INK, 3.5).path("M-62 18H62M-50 58H50", null, INK, 2.5).path("M-20 26H20V50H-20Z", RED, INK, 2); });
    g.skull(X, 244, 1.05).path("M112 208L124 224 114 234", null, INK, 2.5);
  }],
  juggler: [GUNS, (g) => {
    g.sky(X, 110, "#a8323a", 0.6).stars();
    around(9, 92, (x, y, turn, i) => i > 6 || i < 3 || true ? g.at(x, y, () => g.path("M-6 14V-6C-6-14-2-19 0-22 2-19 6-14 6-6V14Z", i % 2 ? HOTTEST : "#d9a34a", INK, 2).path("M-6 9H6", null, INK, 1.5), { turn: turn + 0.12 }) : 0, X, 122);
    g.ring(X, 122, 92, "#eadccb60", 1.5, [3, 7]);
    g.stoker(X, 192, 176, { who: 5 });
    g.ground(288);
  }],
  seer: [GUNS, (g) => {
    g.sky(X, 140, "#d9502c", 0.6).stars();
    g.rays(X, 140, 60, 150, { n: 32, fill: BONE, short: 0.75, wide: 0.22 });
    g.path("M120 36L222 214H18Z", INK, BONE, 3).path("M120 58L204 204H36Z", null, HOT, 2);
    g.eye(X, 158, 52, HOT);
    g.path("M120 120V112M158 130L164 122M82 130L76 122", null, BONE, 3);
    g.hand(54, 268, 0.8, { turn: 0.04 }).hand(186, 268, 0.8, { turn: -0.04, flip: true });
  }],
  executioner: [GUNS, (g) => {
    g.sky(X, 130, "#8e1f26", 0.85).stars();
    g.at(X, 150, () => {
      for (const turn of [-0.1, 0.1]) g.at(0, 0, () => { g.path("M-4 120V-96H4V120Z", "#8a5a34", INK, 2.5).path("M4-92C40-112 66-92 70-62 50-68 30-60 4-42ZM-4-92C-40-112-66-92-70-62-50-68-30-60-4-42Z", BONE, INK, 3).path("M62-68C48-72 28-66 10-54M-62-68C-48-72-28-66-10-54", null, INK, 1.8); }, { turn });
    });
    g.skull(X, 178, 1.5);
    for (const [x, y] of [[72, 262], [120, 276], [168, 262]]) g.drop(x, y, 1, HOT);
  }],
  twins: [GUNS, (g) => {
    g.sky(X, 100, "#a8323a", 0.6).stars();
    g.sun(X, 52, 24, { n: 20 });
    g.stoker(70, 178, 132, { who: 0 }).stoker(170, 178, 132, { who: 7, flip: true });
    g.star(X, 176, 20, HOTTEST, 8, 0.45);
    g.ground(262);
  }],
  needle: [GUNS, (g) => {
    g.sky(X, 160, "#a8323a", 0.6).stars();
    [[176, 76, 0.1], [120, 150, 0.12], [64, 224, 0.09]].forEach(([x, y]) => g.print("foe-tick", x, y, 88, { turn: -0.12, light: 2.4 }));
    g.arrow(16, 290, 224, 18, { width: 6, head: 20 });
    for (const [x, y] of [[176, 78], [122, 150], [66, 224]]) g.star(x, y, 13, HOT, 8, 0.4);
  }],
  bloom: [GUNS, (g) => {
    g.sky(X, 130, "#ff5a30", 0.6).stars();
    for (const [n, r, w, fill] of [[14, 72, 15, RED], [11, 52, 14, HOT], [8, 32, 12, HOTTEST]]) around(n, r, (x, y, turn) => g.at(x, y, () => g.path((c) => c.ellipse(0, 0, w, 26, 0, 0, TURN), fill, INK, 1.8), { turn }), X, 124);
    g.disc(X, 124, 17, INK).star(X, 124, 13, HOTTEST, 8);
    g.path("M120 224V300", null, INK, 9).path("M120 224V300", null, BONE, 4).path("M120 270C92 264 78 246 76 232 100 234 116 248 120 270ZM120 288C148 282 162 264 164 250 140 252 124 266 120 288Z", BONE, INK, 2);
  }],
  // ---- Gatling ----
  choir: [GATLING, (g) => {
    g.sky(X, 60, "#ff5a30", 0.6).stars();
    g.rays(X, 70, 20, 150, { n: 26, fill: "#ff5a3070" });
    g.gun("gatling", X, 178, 320, { light: 2.2 });
    for (const x of [-20, -7, 7, 20]) g.flame(X + x * 1.2, 62, 0.42);
    for (const side of [-1, 1]) for (const [x, y] of [[82, 130], [96, 180], [82, 232]]) g.star(X + side * x, y, 8, HOTTEST, 4, 0.3);
  }],
  hunter: [GATLING, (g) => {
    g.sky(X, 130, "#a63a22", 0.6).stars();
    g.moon(44, 46, 24, BONE, 0);
    for (const r of [94, 68, 42]) g.ring(X, 150, r, INK, 8).ring(X, 150, r, r === 68 ? HOT : BONE, 3.5);
    g.path("M120 30V92M120 208V270M0 150H62M178 150H240", null, INK, 8).path("M120 30V92M120 208V270M0 150H62M178 150H240", null, BONE, 3);
    g.print("foe-skiff", X, 150, 110, { turn: -0.12, light: 1.9 });
    [[-6, -4], [4, 6], [10, -8]].forEach(([x, y]) => g.star(X + x, 150 + y, 8, HOTTEST, 8, 0.4));
  }],
  coals: [GATLING, (g) => {
    g.sky(X, 210, "#ff5a30", 0.9);
    for (let i = 0; i < 40; i++) g.disc(20 + g.random() * 200, 20 + g.random() * 200, 0.8 + g.random() * 1.8, HOT);
    for (const [x, turn] of [[78, -0.05], [120, 0], [162, 0.05]]) g.at(x, 140, () => g.path("M-15 62V-22C-15-52-6-70 0-80 6-70 15-52 15-22V62Z", HOTTEST, INK, 3).path("M-15 40H15M-15 50H15", null, INK, 3).path("M-15-22C-15-52-6-70 0-80 6-70 15-52 15-22Z", HOT, INK, 2), { turn });
    g.path("M30 214H210L192 272H48Z", INK, BONE, 3).path("M60 226L54 262M90 226L88 262M120 226V262M150 226L152 262M180 226L186 262", null, HOT, 5);
    for (const [x, s] of [[56, 0.7], [98, 0.9], [142, 0.9], [184, 0.7]]) g.flame(x, 216, s);
  }],
  fool: [GATLING, (g) => {
    g.sky(66, 70, "#d9a34a", 0.6).stars();
    g.sun(200, 42, 20, { rays: "#d9a34a", n: 16 });
    g.path("M-5 325V246L112 246 128 262 122 325Z", BONE, INK, 3).path("M10 262L30 325M60 250L76 325M100 254L104 325", null, INK, 2);
    g.stoker(72, 156, 156, { who: 1 });
    g.path("M142 24L170 118 192 60 208 176 226 128 236 226", null, INK, 9).path("M142 24L170 118 192 60 208 176 226 128 236 226", null, HOT, 4);
    for (const [x, y] of [[170, 118], [192, 60], [208, 176], [226, 128]]) g.star(x, y, 13, HOTTEST, 8, 0.4);
    g.disc(142, 24, 7, HOTTEST);
  }],
  reaper: [GATLING, (g) => {
    g.sky(X, 110, "#ff5a30", 0.75).stars();
    g.rays(X, 100, 40, 200, { n: 28, fill: "#ff5a3060" });
    g.at(X, 162, () => g.path("M88 140L70-96 78-97 96 140Z", "#8a5a34", INK, 2.5).path("M80-92C30-140-50-130-88-70-50-100 20-100 80-74Z", BONE, INK, 3).path("M-70-88C-30-112 30-110 74-86", null, INK, 2), {});
    g.gun("gatling", X, 214, 230, { light: 2.2 });
    g.skull(X, 122, 1.35);
    g.wing(86, 166, 0.8, { flip: true, fill: "#d8cbb8" });
  }],
  // ---- Rail gun ----
  emperor: [RAIL, (g) => {
    g.sky(X, 90, "#9a8f80", 0.5).stars();
    g.rays(X, 110, 40, 190, { n: 24, fill: "#eadccb38" });
    g.gun("gun-rail-2", X, 160, 290, { light: 1.5 });
    g.path("M74 52L64 10 96 32 120 2 144 32 176 10 166 52Z", HOTTEST, INK, 3).path("M74 46H166", null, INK, 2);
    for (const x of [64, 120, 176]) g.disc(x, x === 120 ? 4 : 11, 5, HOT);
    g.moon(36, 220, 18, BONE, 0.5).sun(204, 220, 13, { n: 12, rays: BONE });
  }],
  skewer: [RAIL, (g) => {
    g.sky(X, 160, "#9a8f80", 0.4).stars();
    g.path("M117 312H123V24L120 4 117 24Z", HOTTEST, INK, 4);
    [["foe-clinger", 74, 92], ["foe-brood", 150, 104], ["foe-tick", 230, 92]].forEach(([name, y, w]) => g.print(name, X, y, w, { turn: -0.25, light: 2.4 }));
    for (const y of [120, 198, 272]) g.path((c) => c.rect(117.5, y - 16, 5, 28), HOTTEST, INK, 2);
    g.path("M120 2L132 34H108Z", HOTTEST, INK, 2);
  }],
  heart: [RAIL, (g) => {
    g.sky(X, 140, "#8e1f26", 0.8).stars();
    g.rays(X, 146, 60, 170, { n: 26, fill: "#eadccb48" });
    g.path("M120 226C62 178 40 148 40 112 40 62 100 54 120 98 140 54 200 62 200 112 200 148 178 178 120 226Z", RED, BONE, 3).path("M58 106C60 88 74 82 86 84", null, "#e0605a", 6);
    g.arrow(120, -10, 120, 160, { width: 7, head: 22, feathers: false }).arrow(18, 262, 112, 160, { width: 6, head: 18 }).arrow(222, 262, 128, 160, { width: 6, head: 18 });
    g.star(X, 158, 15, HOTTEST, 8, 0.4);
  }],
  echo: [RAIL, (g) => {
    g.sky(X, 160, "#9a8f80", 0.45).stars();
    g.moon(X, 48, 26, BONE, 0.25);
    g.path("M0 200H240V325H0Z", "#1c2a34", BONE, 1);
    for (const y of [216, 236, 262, 292]) g.path((c) => (c.moveTo(20, y), c.lineTo(80, y), c.moveTo(160, y + 6), c.lineTo(226, y + 6)), null, "#bfe9ff80", 1.5);
    g.gun("gun-rail-1", X, 142, 170, { light: 2 });
    g.c.save(); g.c.globalAlpha = 0.5; g.gun("gun-rail-1", X, 258, 170, { turn: 0.5, light: 1.4 }); g.c.restore();
    for (const x of [X - 9, X + 9]) g.path((c) => (c.moveTo(x, 66), c.lineTo(x, 6)), null, HOTTEST, 3);
  }],
  judgement: [RAIL, (g) => {
    g.sky(X, 40, "#ffe2b8", 0.6).stars();
    g.path("M104 0H136L128 325H112Z", HOT, null).path("M111 0H129L124 325H116Z", "#fff", null);
    g.rays(X, 60, 20, 170, { n: 30, fill: "#ffe2b870" });
    g.wing(108, 84, 1.35, { flip: true }).wing(132, 84, 1.35);
    g.at(X, 84, () => g.path("M-9-52H9L7 10H-7Z", HOTTEST, INK, 2.5).path("M-7 10H7L30 74C10 84-10 84-30 74Z", HOTTEST, INK, 3).path("M-22 66C-8 72 8 72 22 66", null, INK, 2));
    g.ground(268);
    g.stoker(48, 232, 74, { who: 3 }).stoker(192, 232, 74, { who: 3, flip: true });
    g.print("foe-tick", X, 262, 74, { turn: -0.25, light: 2.4 });
  }],
  // ---- Lightning ----
  magician: [LIGHTNING, (g) => {
    g.sky(X, 60, "#7fc0ff", 0.6).stars();
    g.bolt(58, 74, 0.95, { turn: -0.06 }).bolt(182, 74, 0.95, { turn: 0.1 });
    g.gun("gun-lightning-2", X, 182, 290, { light: 1.6 });
    g.path("M88 26C88 10 112 10 120 26 128 42 152 42 152 26S128 10 120 26 88 42 88 26Z", null, INK, 9).path("M88 26C88 10 112 10 120 26 128 42 152 42 152 26S128 10 120 26 88 42 88 26Z", null, HOTTEST, 4.5);
    for (const side of [-1, 1]) g.star(X + side * 88, 200, 9, PALE, 4, 0.3).star(X + side * 76, 262, 7, BONE, 4, 0.3);
  }],
  tree: [LIGHTNING, (g) => {
    g.sky(X, 110, "#7fc0ff", 0.55).stars();
    const branch = (x, y, way, long, wide, deep, ink) => {
      if (!deep) return;
      const to = [x + Math.sin(way) * long, y - Math.cos(way) * long], mid = [(x + to[0]) / 2 + Math.cos(way) * long * 0.16 * (deep % 2 ? 1 : -1), (y + to[1]) / 2 + Math.sin(way) * long * 0.16];
      g.path((c) => (c.moveTo(x, y), c.lineTo(...mid), c.lineTo(...to)), null, ink, wide + (ink === INK ? 6 : 0));
      branch(...to, way - 0.46, long * 0.76, wide * 0.68, deep - 1, ink);
      branch(...to, way + 0.42, long * 0.8, wide * 0.68, deep - 1, ink);
    };
    branch(X, 292, 0, 88, 11, 6, INK), branch(X, 292, 0, 88, 11, 6, PALE);
    g.ground(286).path("M120 296L92 312M120 296L150 314M120 294V318", null, PALE, 4);
  }],
  crown: [LIGHTNING, (g) => {
    g.sky(X, 130, "#7fc0ff", 0.5).stars();
    g.rays(X, 136, 40, 170, { n: 24, fill: "#bfe9ff40" });
    g.bolt(X, 62, 0.95).skull(X, 214, 2, BONE);
    g.path("M56 168L44 92 82 126 100 78 120 118 140 78 158 126 196 92 184 168Z", "#d9a34a", INK, 3.5).path("M57 156H183", null, INK, 2.5);
    for (const [x, y] of [[44, 90], [100, 76], [140, 76], [196, 90]]) g.disc(x, y, 6, PALE);
    for (const x of [84, 120, 156]) g.star(x, 144, 8, PALE, 4, 0.4);
  }],
  hanged: [LIGHTNING, (g) => {
    g.sky(X, 200, "#7fc0ff", 0.5).stars();
    g.path("M22 26H218V42H22ZM30 42H46V325H30ZM194 42H210V325H194Z", "#8a5a34", INK, 3).path("M60 34H180M38 80V300M202 80V300", null, INK, 1.5);
    g.chain(X, 44, X, 92);
    g.stoker(X, 170, 150, { who: 2, turn: 0.5 });
    g.rays(X + 4, 232, 34, 62, { n: 16, fill: PALE, wide: 0.24, begin: 0.27, end: 0.73 });
    g.bolt(70, 176, 0.5, { turn: 0.08 }).bolt(172, 176, 0.5, { turn: 0.05 });
  }],
  tempest: [LIGHTNING, (g) => {
    g.sky(X, 130, "#7fc0ff", 0.65);
    for (let k = 0; k < 4; k++) g.path((c) => { for (let i = 0; i <= 90; i++) { const a = i / 13 + (k * TURN) / 4, r = 26 + i * 1.75; c.lineTo(X + Math.cos(a) * r, 140 + Math.sin(a) * r * 0.94); } }, null, k % 2 ? PALE : BONE, 3);
    around(5, 104, (x, y, turn) => g.bolt(x, y, 0.95, { turn: turn + 0.5 }), X, 142);
    g.eye(X, 142, 46, "#4a86a8");
  }],
  // ---- Flames ----
  dragon: [FLAMES, (g) => {
    g.sky(X, 60, "#ff5a30", 0.9).stars();
    for (const [x, y, s, turn] of [[78, 74, 1.1, -0.06], [162, 74, 1.1, 0.06], [120, 60, 1.6, 0]]) g.flame(x, y, s, { turn });
    g.gun("gun-flame-2", X, 206, 280, { light: 1.6 });
    g.wing(74, 204, 0.8, { flip: true, fill: RED }).wing(166, 204, 0.8, { fill: RED });
  }],
  candles: [FLAMES, (g) => {
    g.sky(X, 90, "#ff5a30", 0.6).stars();
    for (const [x, y] of [[42, 160], [81, 124], [120, 92], [159, 124], [198, 160]]) {
      g.rays(x, y - 24, 16, 34, { n: 12, fill: "#ffe2b890", wide: 0.2 });
      g.path((c) => c.rect(x - 12, y, 24, 290 - y), BONE, INK, 3).path(`M${x - 12} ${y}C${x - 8} ${y + 22} ${x - 5} ${y + 6} ${x - 1} ${y + 30} ${x + 3} ${y + 8} ${x + 7} ${y + 16} ${x + 12} ${y}Z`, "#c9b9a6", INK, 1.5).flame(x, y - 20, 0.55);
    }
    g.path("M18 284H222V300H18Z", "#d9a34a", INK, 3).ground(302);
  }],
  devil: [FLAMES, (g) => {
    g.sky(X, 130, "#ff5a30", 0.85).stars(12);
    g.at(X, 150, () => g.star(0, 0, 122, null, 5, 0.38, 0.5).path((c) => { for (let i = 0; i <= 5; i++) { const a = ((i * 2) / 5 + 0.25) * TURN; c.lineTo(Math.cos(a) * 118, Math.sin(a) * 118); } }, null, "#eadccb90", 2).ring(0, 0, 118, "#eadccb90", 2));
    g.path("M84 92C56 78 48 48 62 18 68 44 84 58 106 66ZM156 92C184 78 192 48 178 18 172 44 156 58 134 66Z", BONE, INK, 3);
    g.print("foe-maw", X, 140, 170, { light: 2.6 });
    g.flame(X, 60, 0.9);
    for (const [x, s] of [[30, 1.1], [74, 1.3], [120, 1.1], [166, 1.3], [210, 1.1]]) g.flame(x, 282, s);
  }],
  mire: [FLAMES, (g) => {
    g.sky(X, 90, "#c8421c", 0.5).stars();
    g.moon(196, 48, 24, BONE, 0.4);
    g.wave(196, { fill: "#2a1a18", thick: 160 });
    g.print("foe-tick", 112, 192, 150, { turn: -0.31, light: 2.4 });
    g.wave(212, { fill: "#201213", shift: -14, thick: 160, line: HOT }).wave(244, { fill: "#180d0e", shift: -28, thick: 130 }).wave(278, { fill: INK, shift: -6, thick: 90, line: HOT });
    for (const [x, y, s] of [[40, 200, 0.6], [186, 210, 0.75], [214, 246, 0.5]]) g.flame(x, y, s);
    for (const [x, y, r] of [[70, 252, 7], [150, 262, 9], [100, 292, 6]]) g.disc(x, y, r, "#3a2320").ring(x, y, r, BONE, 1);
  }],
  sun: [FLAMES, (g) => {
    g.sky(X, 150, "#ff5a30", 1);
    g.rays(X, 150, 84, 190, { n: 32, fill: HOTTEST, wavy: true }).rays(X, 150, 84, 130, { n: 32, fill: HOT, begin: 0.0156, end: 1.0156 });
    g.disc(X, 150, 88, HOTTEST).ring(X, 150, 78, HOT, 3);
    g.ship(X, 150, 150);
  }],
  // ---- Cannon ----
  carousel: [CANNON, (g) => {
    g.sky(X, 150, "#b98a36", 0.5).stars();
    g.ring(X, 150, 104, INK, 14).ring(X, 150, 104, BONE, 3).ring(X, 150, 92, BONE, 1.5);
    around(24, 98, (x, y, turn, i) => g.at(x, y, () => g.path((c) => (c.moveTo(0, -7), c.lineTo(0, i % 6 ? 3 : 9)), null, i % 6 ? BONE : HOT, 3), { turn }));
    g.print("gun-cannon", X, 150, 236, { turn: -0.13, light: 1.9 });
    for (const turn of [0, 0.5]) g.at(X, 150, () => g.path("M-26-128A130 130 0 0 1 44-122L41-134 68-114 37-102 40-112A120 120 0 0 0-25-118Z", HOTTEST), { turn: turn + 0.02 });
  }],
  whirlpool: [CANNON, (g) => {
    g.sky(X, 160, "#4f7fa8", 0.6).stars(12);
    for (let k = 0; k < 5; k++) g.path((c) => { for (let i = 0; i <= 80; i++) { const a = i / 15 + (k * TURN) / 5, r = 8 + i * 1.8; c.lineTo(X + Math.cos(a) * r, 160 + Math.sin(a) * r * 0.86); } }, null, [BONE, "#4f7fa8", PALE][k % 3], 4);
    [[44, 96, 0.1], [196, 118, 0.35], [172, 232, 0.6], [58, 226, 0.85], [122, 60, 0.2]].forEach(([x, y, turn], i) => g.print(i % 2 ? "foe-tick" : "foe-skiff", x, y, 58, { turn, light: 2.3 }));
    g.disc(X, 160, 19, INK).ring(X, 160, 20, HOT, 3);
  }],
  breaker: [CANNON, (g) => {
    g.sky(X, 130, "#7a4a2a", 0.8).stars();
    g.rays(X, 140, 60, 190, { n: 22, fill: "#ff5a3050" });
    g.print("foe-sentinel", X, 150, 218, { turn: -0.25, light: 1.7 });
    const crack = "M120 40L108 92 134 118 104 156 136 188 112 224 124 274";
    g.path(crack, null, INK, 16).path(crack, null, HOT, 8).path(crack, null, HOTTEST, 3);
    g.path("M134 118L176 104M104 156L58 168M136 188L178 206", null, INK, 8).path("M134 118L176 104M104 156L58 168M136 188L178 206", null, HOT, 3.5);
  }],
  seeds: [CANNON, (g) => {
    g.sky(X, 90, "#ff5a30", 0.55).stars();
    g.star(X, 74, 58, HOT, 12, 0.6).disc(X, 74, 30, BONE).disc(X, 74, 15, HOTTEST);
    for (const [x, y, s] of [[44, 190, 1], [120, 214, 1.2], [196, 190, 1]]) {
      g.path((c) => (c.moveTo(X, 100), c.quadraticCurveTo((X + x) / 2, 110, x, y - 20)), null, "#ffe2b8a0", 2.5);
      g.star(x, y, 36 * s, HOT, 10, 0.6).disc(x, y, 18 * s, BONE).disc(x, y, 8 * s, HOTTEST);
    }
    g.ground(276);
    for (const x of [44, 120, 196]) g.path((c) => (c.moveTo(x, 280), c.quadraticCurveTo(x - 2, 266, x + 1, 258), c.moveTo(x, 270), c.quadraticCurveTo(x - 12, 268, x - 14, 258), c.moveTo(x, 268), c.quadraticCurveTo(x + 12, 266, x + 14, 256)), null, BONE, 3);
  }],
  well: [CANNON, (g) => {
    g.sky(X, 200, "#ff5a30", 0.7).stars();
    g.path("M52 60H64V190H52ZM176 60H188V190H176Z", "#8a5a34", INK, 2.5).path("M36 66L120 20 204 66Z", RED, INK, 3).path("M64 84H176", null, BONE, 5);
    g.path("M120 86V130", null, BONE, 2.5);
    for (const [x, y] of [[92, 178], [120, 162], [148, 178]]) g.at(x, y, () => g.path("M-12 40V-8C-12-26-5-36 0-42 5-36 12-26 12-8V40Z", HOTTEST, INK, 2.5).path("M-12-4H12", null, INK, 2));
    g.path("M36 194H204V214H36Z", BONE, INK, 3).path("M44 214H196V292H44Z", "#cdbba6", INK, 3);
    g.path("M44 240H196M44 266H196M82 214V240M120 214V240M158 214V240M64 240V266M102 240V266M140 240V266M176 240V266M82 266V292M120 266V292M158 266V292", null, INK, 2);
    g.ground(290);
  }],
  world: [CANNON, (g) => {
    g.sky(X, 150, "#7a4a2a", 0.6).stars(40);
    for (let i = 0; i < 5; i++) g.at(X, 150, () => g.path((c) => c.ellipse(0, 0, 112 - i * 11, 40 - i * 5, 0, 0, TURN), null, [HOT, HOTTEST, BONE, HOT, HOTTEST][i], 4), { turn: -0.05 });
    g.disc(X, 150, 52, "#000").ring(X, 150, 53, HOTTEST, 4);
    g.at(X, 150, () => { for (let i = 0; i < 4; i++) g.path((c) => c.ellipse(0, 4, 108 - i * 11, 36 - i * 5, 0, 0.02 * TURN, 0.48 * TURN), null, [HOT, HOTTEST, BONE, HOTTEST][i], 4); }, { turn: -0.05 });
    around(34, 1, (x, y, turn, i) => g.at(X + (x - X) * 100, 160 + (y - 150) * 138, () => g.path((c) => c.ellipse(i % 2 ? 5 : -5, 0, 5, 14, i % 2 ? 0.5 : -0.5, 0, TURN), i % 2 ? BONE : "#c9a45a", INK, 1.5), { turn: turn + 0.25 }));
    for (const [x, y] of [[18, 20], [222, 20], [18, 300], [222, 300]]) g.star(x, y, 11, HOTTEST, 8, 0.4);
  }],
  // ---- The back of all of them ----
  back: ["#8e1f26", (g) => {
    g.sky(X, 160, "#8e1f26", 0.9);
    for (let y = -10; y < HIGH + 20; y += 20) for (let x = (y / 20) % 2 ? 0 : 10; x < WIDE + 20; x += 20) g.path((c) => (c.moveTo(x, y - 8), c.lineTo(x + 8, y), c.lineTo(x, y + 8), c.lineTo(x - 8, y), c.closePath()), null, "#eadccb30", 1);
    g.rays(X, 160, 66, 112, { n: 24, fill: BONE, wavy: true }).disc(X, 160, 68, INK).ring(X, 160, 62, BONE, 2);
    g.flame(X, 170, 1.25);
  }],
};
