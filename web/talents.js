// The talent trees: what one can pick in each role, with the points that its levels gave. The lobby opens this, and nothing here counts before a run starts.
//
// One starts at the top and works down. Each branch forks, comes together again at its small capstone, and forks once more to two capstones. Between two branches, next to their small capstones, is a mixed talent that needs both. Each takes one point.
// Whoever clicks one further down gets the way there too, and whoever clicks one that is lit gets its point back, and those of all that hung on it. The rules are `Talents` in `live/stoker.blood`. What the gunner's and the engineer's do is in
// `live/talents.blood` and `live/power.blood`, and the pilot's in `live/helm.blood`: change the lines here with the numbers there.

import { count as withCommas, el } from "./kit.js";
import { drip, play } from "./sound.js";
import { suit } from "./suits.js";

/** The talents of a branch, as bits in Blood: `ROOT`, `LEFT`, `RIGHT`, `MINI`, `LOW_LEFT`, `LOW_RIGHT`, `CAP_LEFT` and `CAP_RIGHT`. For each, from which ones one gets there: any of them is enough. */
const FROM = [[], [0], [0], [1, 2], [3], [3], [4], [5]], MINI = 3, CAPSTONES = 6, WHOLE = 255;
/** Where each is: which quarter of the branch, and which row from the top. */
const PLACES = [[2, 0], [1, 1], [3, 1], [2, 2], [1, 3], [3, 3], [1, 4], [3, 4]], ROWS = 5, IN_ROW = 0.2;
/** The notes that talents drip in, by row: what is further down is lower, and a capstone the lowest. What is taken back is lower than all of them. */
const NOTES = [12, 10, 7, 5, 0], BACK = -5;
/** So long, in milliseconds, what we picked is shown before the server has to agree. */
const TRUSTS = 1500;

/** Each talent is its name, the one line about it, and a sign in a square of 24 by 24, as in `use.js`. The order is that of the bits, so the way to the left capstone comes first at each fork. `mixed` has the ones between a branch and the next. */
const ROLES = [
  { name: "Pilot", branches: [
    { name: "Thrusters", picture: "url(ember-roof.webp) 50% 50% / 84% auto", talents: [
      ["Sidestep", "At the wheel, Space throws the ship aside", "M3 12h13M11 7l5 5-5 5M20 5v14"],
      ["Quick jets", "Ready after 5 seconds, not 8", "M4 5l7 7-7 7M12 5l7 7-7 7"],
      ["Long throw", "Sidesteps go half as far again", "M2 12h18M15 6l6 6-6 6M5 7v10M9 9v6"],
      ["Slip", "Nothing hits the ship during a sidestep", "M4 4l3.5 3.5M20 4l-3.5 3.5M4 20l3.5-3.5M20 20l-3.5-3.5M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M9.5 12h5M12.5 10l2 2-2 2"],
      ["Twice", "Two sidesteps in a row", "M3 8h15M14 4l4.5 4L14 12M6 16h15M17 12l4.5 4-4.5 4"],
      ["Hot wake", "A sidestep leaves fire where the ship was", "M8 4c.8 3 4 4 4 8a4 4 0 0 1-8 0c0-3.5 3.2-5 4-8zM15 9h6M15 13h6M15 17h6"],
      ["Dancer", "Each shot dodged brings the next sidestep sooner", "M4 18c0-8 6-4 8-10M12 8l-4 .5M12 8l1.5 4M20 5v4M18 7h4M19 14v4M17 16h4"],
      ["Backblast", "The jets burn and throw back what is close by", "M3 4v16M7 9c5-5 9 1 14-3M7 12.5h14M7 16c5 5 9-1 14 3"],
    ] },
    { name: "Wormhole", picture: "radial-gradient(closest-side, #050506 34%, #bfe9ff 38%, #7fc0ff70 48%, #7fc0ff18 72%, #0000) 50% 50% / 96px 96px", talents: [
      ["Scrap pull", "Scrap comes from half as far again", "M5 4v8a7 7 0 0 0 14 0V4h-4v8a3 3 0 0 1-6 0V4zM5 8h4M15 8h4"],
      ["Storm legs", "The storm does half the damage", "M4 7h11a3 3 0 1 0-3-3M3 12h15.5a3 3 0 1 1-3 3M5 17h6a2.5 2.5 0 1 1-2.5 2.5"],
      ["Far sight", "The radar sees half as far again", "M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6"],
      ["Wormhole", "Click on the map, and the ship jumps there", "M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 4c6 0 9 4 9 8M12 20c-6 0-9-4-9-8M21 12c0 5-4 9-8 9.5M3 12c0-5 4-9 8-9.5"],
      ["Short night", "Ready after 55 seconds, not 90", "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 8v4l3 2"],
      ["Wide mouth", "Scrap and power-ups nearby come through too", "M4 4l5 5M9 5v4H5M20 4l-5 5M15 5v4h4M7 14h10v7H7zM7 17.5h10"],
      ["Way back", "Click on the map again within 10 seconds, and the ship jumps back", "M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-4"],
      ["Undertow", "Small enemies nearby are dragged along and torn up", "M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M2 2l5.5 5.5M7.5 3.5v4h-4M22 2l-5.5 5.5M16.5 3.5v4h4M2 22l5.5-5.5M7.5 20.5v-4h-4M22 22l-5.5-5.5M16.5 20.5v-4h4"],
    ] },
    { name: "Engines", picture: "url(ember-ship.webp) 4% 50% / 250% auto", talents: [
      ["Hot engines", "+25% thrust", "M20 6h-7l-3 6 3 6h7zM10 9l-7 3 7 3"],
      ["Nimble", "The ship turns faster", "M5 19V12a6 6 0 0 1 6-6h8M15 2l4 4-4 4"],
      ["Scorch", "Engine flames burn whatever is behind", "M21 7h-6v10h6M12 8c-3 0-5 2-10 0 2 3 2 5 0 8 5-2 7 0 10 0"],
      ["Afterburner", "There from the start of each run", "M21 5l-9 7 9 7M14 5l-9 7 9 7M8 9l-6 3 6 3"],
      ["Hard brakes", "Brakes and side jets are twice as strong", "M8.5 3h7L21 8.5v7L15.5 21h-7L3 15.5v-7zM8 12h8"],
      ["Thick bow", "Mines, and bosses that bite or press, do half as much", "M4 4h6l10 8-10 8H4zM9 8v8M13 10v4"],
      ["Whip round", "Brake at speed to whip around, and guns hit 50% harder for 5 seconds", "M20 12a8 8 0 1 0-3 6.2M20 5v7h-7"],
      ["Ram", "At speed, the bow crushes small enemies", "M3 5l11 7-11 7zM17 5l3-2M18.5 12H22M17 19l3 2"],
    ] },
  ], mixed: [
    ["Blink", "A sidestep is there at once, goes half as far again, and shakes off what clings to the hull", "M2 12h5M17 12h5M9 5c-3 4-3 10 0 14M15 5c3 4 3 10 0 14M12 10v4"],
    ["Comet", "Come out of a wormhole at speed, and all around burns", "M16 8a5 5 0 1 0 0 10a5 5 0 1 0 0-10M11 9L3 3M9.5 13L2 10M13 7L10 2"],
  ] },
  { name: "Gunner", branches: [
    { name: "Gatling", suit: 0, picture: "url(gun-barrels.webp) 0 23% / 600% 59%, url(gun-barrels.webp) 0 77% / 600% 59%, url(gun-base-2.webp) 50% 50% / 100% 100%", talents: [
      ["Heavy rounds", "+25% damage", "M12 2l2.4 6.2L21 6l-3.4 5.6L22 16l-6.4.2L14 22l-3-5.2L5 20l1.6-6.4L2 10l6.6-.8z"],
      ["Long barrels", "Shoots 25% further", "M2 9.5h9v5H2zM11 12h11M18 8l4 4-4 4"],
      ["Big drum", "Shoots 40% longer before it is too hot", "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v.1M16.5 10v.1M15 15.5v.1M9 15.5v.1M7.5 10v.1"],
      ["Bouncers", "Rounds bounce off what they hit", "M2 5l7 13 5-10 4.5 8M19 11.5V17h-5.5"],
      ["Fast motor", "Shoots 30% faster", "M4 5l7 7-7 7M12 5l7 7-7 7"],
      ["Same spot", "Each hit in a row on one enemy adds damage", "M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 11v2M12 1v4M12 19v4M1 12h4M19 12h4"],
      ["Frenzy", "Each kill makes it faster, up to 2.5 times", "M3 7h9v10H3zM12 8.5h9M12 12h9M12 15.5h9M5.5 17v3.5M9.5 17v3.5"],
      ["Grinder", "Never gets too hot on one enemy, and soon cuts into heavy armor", "M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"],
    ] },
    { name: "Rail gun", suit: 1, picture: "url(gun-rail-2.webp) 50% 50% / 100% 100%", talents: [
      ["Quick charge", "Charges 30% faster", "M13.5 2L5 13.5h6L9.5 22 19 9.5h-6.5z"],
      ["Wide bore", "A 50% wider shot", "M2 7h20M2 17h20M12 10v4M8 12h13"],
      ["Hard core", "Whoever it hits takes 25% more from every gun for 5 seconds", "M2 12h19M16 7l5 5-5 5M9 3v6M9 15v6M13 3v5M13 16v5"],
      ["Overcharge", "Hold on once it is full, for up to double damage", "M3 20h4v-4h4v-4h4V8h4V4M15 4h4v4"],
      ["Splinters", "Each enemy it goes through bursts into splinters", "M2 12h8M12 12l8-8M12 12h10M12 12l8 8M16 3h5v5M21 16v5h-5"],
      ["Dead aim", "Double damage to weak spots", "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 1v6M12 17v6M1 12h6M17 12h6"],
      ["Clean sweep", "Full damage to the light ones too. Kill three, and the next shot is ready", "M2 12h20M18 8.5l4 3.5-4 3.5M7 8a4 4 0 0 0 0 8M13 8a4 4 0 0 0 0 8"],
      ["Kill shot", "A full shot finishes off a boss with less than 10% left", "M12 3a8 8 0 0 0-5 14v4h10v-4a8 8 0 0 0-5-14zM9 11v1M15 11v1M11 21v-3M13 21v-3"],
    ] },
    { name: "Lightning", suit: 2, picture: "url(gun-lightning-2.webp) 50% 50% / 100% 100%", talents: [
      ["Long arms", "Reaches 30% further", "M3 12h17M15 7l5 5-5 5M3 8v8"],
      ["Branches", "Jumps to two more enemies", "M3 12h6l4-7h8M9 12h12M9 12l4 7h8"],
      ["High voltage", "Whoever is struck is held twice as long", "M13 2L5 13.5h6L10 22l9-12.5h-6.5zM2 5h4M4 3v4"],
      ["Paralysis", "Whoever is struck can't move for half a second", "M5 5h14v14H5zM9 9v6M12 9v6M15 9v6"],
      ["Static", "Each strike also hits whoever is right next to it", "M6 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M18 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M10 12l1.5-2 1 4 1.5-2"],
      ["Cold coils", "Gets hot half as fast", "M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"],
      ["Thunderclap", "Every tenth strike stuns the whole swarm near the ship", "M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19M13 9l-2.5 3.5h3L11 15.5"],
      ["Leash", "Stays on one enemy, and holds it longer each strike", "M3 5c5 0 1 7 6 7s2-5 6-3M18 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M3 19h4M3 16v6"],
    ] },
    { name: "Flames", suit: 3, picture: "url(gun-flame-2.webp) 50% 50% / 100% 100%", talents: [
      ["Long tongue", "Flames go 25% further", "M3 12c5-6 9 5 18 0M16 8l5 4-5 4"],
      ["Thick fuel", "Three more flames burn on each enemy", "M8 3c.6 2.5 3.5 3.5 3.5 6.5a3.5 3.5 0 0 1-7 0C4.5 7 7 6 8 3zM16 3c.6 2.5 3.5 3.5 3.5 6.5a3.5 3.5 0 0 1-7 0C12.5 7 15 6 16 3zM12 12c.6 2.5 3.5 3.5 3.5 6a3.5 3.5 0 0 1-7 0c0-2.5 2.5-3.5 3.5-6z"],
      ["Wide nozzle", "The flames are half as wide again", "M2 10h5v4H2zM7 10l14-7M7 14l14 7M12 12h9"],
      ["Fire wall", "Shells that fly into the flames burn up", "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8c.6 2 3 3 3 5.5a3 3 0 0 1-6 0C9 11 11.5 10 12 8z"],
      ["Hot tar", "Whoever burns is half as fast", "M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M7 16v4M13 17v4M18 16v3"],
      ["White heat", "Hotter the closer it is, up to double", "M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-5 5-7 6-12zM12 12c.500 1.5 2 2 2 4a2 2 0 0 1-4 0c0-2 1.5-2.5 2-4z"],
      ["Firestorm", "Whoever dies burning sets all around it alight", "M7 9c.7 3 4 4 4 7.5a4 4 0 0 1-8 0C3 13.5 6 12 7 9zM10 7c3-4 7-4 9 0M19.5 2.5V7H15M18 12c.5 2 2.5 2.8 2.5 5a2.5 2.5 0 0 1-5 0c0-2 1.8-3 2.5-5z"],
      ["Bunsen burner", "Blue flames that narrow into a long jet, which burns through armor", "M2 8.5h4v7H2zM6 9.5C11 9.5 15 11 22 12c-7 1-11 2.5-16 2.5M9 12h5"],
    ] },
  ], mixed: [
    ["Rail rounds", "Every tenth Gatling round is a rail shot, for heavy armor too", "M2 7h6M2 12h20M2 17h6M17 7l5 5-5 5M11 7h2M11 17h2"],
    ["Conductor", "Lightning jumps on from the first three that a rail shot hits", "M2 18h20M4 14l4-8 2 5 4-7 2 6 4-6"],
    ["Plasma", "Lightning makes whoever is burning explode", "M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12 1v3M12 20v3M1 12h3M20 12h3M13 9l-2.5 3h3L11 15"],
  ] },
  { name: "Engineer", branches: [
    { name: "Big gun", suit: 4, picture: "url(gun-cannon-2.webp) 50% 50% / 100% auto", talents: [
      ["Greased ring", "The cannon turns 50% faster", "M20 12a8 8 0 1 1-2.6-5.9M18 2v4.5h-4.5M12 12l4-3"],
      ["Steady hands", "The right moment to reload is twice as long", "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 12V6.5M12 12l4.5 2.5"],
      ["Long barrel", "Shells fly a third further", "M2 15h5v5H2zM7 16L19 5M9 19L21 8M19 5l2 3"],
      ["Shrapnel", "Each shell bursts into three small blasts", "M12 4a3 3 0 1 0 0 6a3 3 0 1 0 0-6M6 14a3 3 0 1 0 0 6a3 3 0 1 0 0-6M18 14a3 3 0 1 0 0 6a3 3 0 1 0 0-6"],
      ["Fast loader", "Loads 30% faster", "M19.5 12a7.5 7.5 0 1 1-2.4-5.5M17.5 2v5h-5"],
      ["Heavy powder", "Blasts are half as wide again", "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 5V1M12 23v-4M5 12H1M23 12h-4M7 7L4 4M20 20l-3-3M17 7l3-3M4 20l3-3"],
      ["Twin shells", "After a perfect reload, each shot is two shells", "M5 21V9l2.5-5L10 9v12zM14 21V9l2.5-5L19 9v12zM2 21h20"],
      ["The big one", "Every fifth shell is a giant", "M6 21V10c0-4 3-7 6-8 3 1 6 4 6 8v11zM6 17h12M6 11h12"],
    ] },
    { name: "Repair", picture: "url(ember-deck-0.webp) 24% 50% / 640px auto", talents: [
      ["Quick hands", "Repairs 50% faster", "M14.7 6.3a5 5 0 0 1 6-3.6l-3.2 3.2.6 2 2 .6 3.2-3.2a5 5 0 0 1-6.6 5.7L8 19.7a2.6 2.6 0 0 1-3.7-3.7l8.7-8.7z"],
      ["Braced", "While you repair, the hull takes a quarter less", "M4 4v16M20 4v16M4 6l16 12M4 18L20 6"],
      ["Foam boots", "Fires go out where you walk", "M7 3v11l-3 3v3h15v-3l-7-3V3zM4 20h15M15 8h.1M19 11h.1M18 6h.1"],
      ["Living hull", "The hull heals 3 each second, wherever you are", "M12 21C6 16 3 13 3 9a4.5 4.5 0 0 1 9-1.5A4.5 4.5 0 0 1 21 9c0 4-3 7-9 12zM12 9.5v6M9 12.5h6"],
      ["Overweld", "Repairing a whole hull makes shields, up to two", "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8v7M8.5 11.5h7"],
      ["Spare plates", "Below half, the hull comes back twice as fast", "M3 3h8v8H3zM13 13h8v8h-8zM17 3v8M13 7h8M3 17h8"],
      ["Bulwark", "A shield that breaks hits everything around the ship", "M12 7l5 2v3c0 3-2 5-5 6-3-1-5-3-5-6V9zM12 1v3M2 6l3 1.5M22 6l-3 1.5M3 19l3-2M21 19l-3-2M12 23v-2"],
      ["Last weld", "Below a quarter, the hull comes back to half. Once every three minutes", "M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9zM12 12.5v5M9.5 15h5"],
    ] },
    { name: "Power", picture: "url(ember-deck-0.webp) 57% 72% / 640px auto", talents: [
      ["Bigger reactor", "Guns, engines and shields are 10% stronger, wherever you are", "M5 5h14v14H5zM12 8.5v7M8.5 12h7"],
      ["Hot cables", "All guns do 10% more", "M3 8h5c5 0 3 8 8 8h5M3 16h5c2 0 3-1 3.5-2.5M12.5 10.5C13 9 14 8 16 8h5"],
      ["Thick cables", "An EMP can't turn the guns off", "M3 8h6v8H3zM15 8h6v8h-6zM9 10h6M9 14h6"],
      ["Overcharge", "Every 45 seconds, all guns do twice as much for 8 seconds", "M13 2L5 13.5h6L10 22l9-12.5h-6.5z"],
      ["Cold coils", "Overcharge comes every 30 seconds, not 45", "M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"],
      ["Battery", "What an EMP turns off is back twice as fast", "M3 7h16v10H3zM19 10h2v4h-2M7 10v4M11 10v4"],
      ["Full burn", "Overcharge also makes the shields twice as strong", "M12 2.5c1 4 6 6 6 11.5a6 6 0 0 1-12 0c0-2.5 1.2-4 2.5-5.3c.4 1.6 1.2 2.4 2 2.8c-.6-3.5.2-6.5 1.5-9z"],
      ["Feedback", "An EMP goes back to the boss, and stuns it for 5 seconds", "M20 7H9a5 5 0 0 0 0 10h11M16 3l4 4-4 4M13 11l-2 3h3l-2 3"],
    ] },
  ], mixed: [
    ["Scrap shells", "Each cannon shell that hits mends 15 hull", "M5 21V9l3-5 3 5v12zM17 8v8M13 12h8"],
    ["Self-welding", "While the shields are on, the hull heals 3 each second", "M4 4h7v16H4zM4 12h7M17 7v10M13.5 12h7"],
  ] },
];

function drawn(sign) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", sign);
  svg.append(path);
  return svg;
}
const points = (n) => `${n} point${n === 1 ? "" : "s"}`;
const has = (mask, i) => ((mask >> i) & 1) === 1;
const count = (mask) => Array.from({ length: 8 }, (_, i) => (mask >> i) & 1).reduce((a, b) => a + b, 0);
/** The level that gives the last point, `MOST_LEVEL` in Blood. */
const MOST = 8;
const spent = (picks) => picks.reduce((all, mask) => all + count(mask), 0);

/** A branch with one more talent and all that it needs, on the same side where there are two ways. */
function withOne(mask, i, isRight = i === 2 || i === 5 || i === 7) {
  mask |= 1 << i;
  if (!FROM[i].length || FROM[i].some((from) => has(mask, from))) return mask;
  return withOne(mask, FROM[i][isRight ? FROM[i].length - 1 : 0], isRight);
}
/** A branch without what hangs on nothing any more. */
function pruned(mask) {
  for (let i = 1; i < 8; i++) if (has(mask, i) && !FROM[i].some((from) => has(mask, from))) mask &= ~(1 << i);
  return mask;
}
/** What someone has, `[...the four branches, mixed]`, after a click on the talent `i` of a branch, or on the mixed one after it, when `i` is null. */
function clicked(picks, branch, i) {
  const now = [...picks], isMixed = i === null, isLit = has(now[isMixed ? 4 : branch], isMixed ? branch : i);
  if (isMixed) {
    now[4] ^= 1 << branch;
    if (!isLit) for (const one of [branch, branch + 1]) now[one] = withOne(now[one], MINI);
  } else now[branch] = isLit ? pruned(now[branch] & ~(1 << i)) : withOne(now[branch], i);
  for (let n = 0; n < 3; n++) if (!has(now[n], MINI) || !has(now[n + 1], MINI)) now[4] &= ~(1 << n);
  return now;
}

/** What the branches of a role are about, for the lobby. */
export const branchesOf = (role) => ROLES[role].branches.map(({ name }) => name).join(", ");

/** The whole tree of a role, very small, with what is picked lit, for the lobby. */
export function smallTree(role, picks) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), { branches } = ROLES[role];
  svg.setAttribute("viewBox", `0 0 ${branches.length * 4} ${ROWS}`);
  svg.setAttribute("aria-hidden", "true");
  const draw = (d, isOn) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    if (isOn) path.setAttribute("class", "on");
    svg.append(path);
  };
  branches.forEach((_, branch) => {
    const at = (i) => `${branch * 4 + PLACES[i][0]} ${PLACES[i][1] + 0.5}`, on = (i) => has(picks[branch], i);
    FROM.forEach((from, i) => from.forEach((one) => draw(`M${at(one)}L${at(i)}`, on(one) && on(i))));
    // A line without a length is a dot, as its ends are round.
    PLACES.forEach((_, i) => draw(`M${at(i)}h0`, on(i)));
  });
  return svg;
}

export function talents(main, room, { close }) {
  let role = room.stoker.role ?? 0;
  /** What we picked in each role, and when, until the server has said the same. */
  const ours = [null, null, null], askedAt = [0, 0, 0];
  let checking = 0;
  /** `picks` is what we have, and `total` how many points there are with those that are spent. */
  function career() {
    const { level, left, next, needs, talents } = room.stoker.careers[role], total = left + spent(talents), picks = ours[role] ?? talents;
    return { level, next, needs, total, picks, left: total - spent(picks) };
  }

  const tabs = ROLES.map(({ name }, i) => {
    const level = el("small"), free = el("i");
    return { level, free, node: el("button", { type: "button", role: "tab", onclick: () => pickTab(i) }, el("b", {}, name), level, free) };
  });
  const level = el("b"), bar = el("i"), left = el("p", { class: "left", role: "status" }), pips = Array.from({ length: 8 }, () => el("i"));
  const reset = el("button", { type: "button", onclick: () => pick([0, 0, 0, 0, 0]) }, "Reset");
  const heads = el("div", { class: "heads" }), tree = el("div", { class: "tree-of" }), says = el("p", { class: "says", ariaHidden: "true" });
  /** The branches' names with how much of them we have, all talents, and the wires between them: `ends` are two of them, as `[branch, i]`. */
  let names = [], nodes = [], wires = [];
  /** The one that is told about below the tree, or null before there is one. */
  let told = null;

  function pick(picks) {
    ours[role] = picks;
    askedAt[role] = performance.now();
    room.pickTalents(role, picks);
    clearTimeout(checking);
    checking = setTimeout(update, TRUSTS + 50);
    update();
  }

  function press(one) {
    const { branch, i, node } = one;
    tell(one);
    const { picks, total } = career(), wish = clicked(picks, branch, i);
    if (spent(wish) > total) {
      // The points shake too, as they are what is missing.
      for (const one of [node, left]) {
        one.classList.remove("no");
        // So that the shake begins anew.
        void one.offsetWidth;
        one.classList.add("no");
      }
      return;
    }
    // The whole way there, from the top down
    const rows = wish.flatMap((mask, n) => Array.from({ length: 8 }, (_, bit) => bit).filter((bit) => has(mask, bit) && !has(picks[n], bit)).map((bit) => (n === 4 ? PLACES[MINI][1] : PLACES[bit][1])));
    play(drip, 1, 0, rows.length ? rows.sort((a, b) => a - b).map((row) => NOTES[row]) : [BACK]);
    pick(wish);
  }

  /** Where there is no room for the lines, the one that was touched last is told below. */
  function tell(one) {
    told = one;
    const [name, line] = one.talent, why = one.why.textContent;
    says.replaceChildren(el("b", {}, name), line, ...(why ? [el("em", {}, why)] : []));
  }

  /** Why the points don't reach a talent, when it would take `costs` more, in a few words. Taking others back only helps while there are some that aren't on the way to it. */
  function whyNot({ branch, i }, costs, { total, left }) {
    const lacks = costs - left, needs = spent(clicked([0, 0, 0, 0, 0], branch, i)), spare = total + lacks - needs;
    if (lacks <= 0) return "";
    if (needs > total) return `Takes ${points(needs)}, you have ${total}. Reach level ${needs}${spare ? ` and take ${spare} back` : ""}`;
    return `${points(lacks)} short. Take ${lacks} back${total + lacks > MOST ? "" : `, or reach level ${total + lacks}`}`;
  }

  function pickTab(to) {
    role = to;
    told = null;
    says.textContent = "Tap a talent to pick it, and again to take it back";
    const { branches, mixed } = ROLES[role], wide = branches.length * 4;
    names = branches.map(({ name, picture, suit: n }) => {
      const much = el("span"), picked = el("div", { class: "picture", ariaHidden: "true" });
      picked.style.background = picture.split(/, (?=url|radial)/).map((one) => `${one} no-repeat`).join();
      return { much, node: el("h3", {}, picked, n === undefined ? "" : suit(n), name, much) };
    });
    const made = (branch, i, talent, x, y, kind) => {
      const [name, line, sign] = talent, why = el("em"), at = el("u", { ariaHidden: "true" }), node = el("button", { type: "button", class: `talent ${kind}` }, el("i", {}, drawn(sign)), at, el("span", {}, el("b", {}, name), el("small", {}, line), why)), one = { branch, i, talent, node, why, at, x, y: y + IN_ROW };
      Object.assign(node.style, { left: `${(100 * x) / wide}%`, top: `${(100 * one.y) / ROWS}%` });
      node.onclick = () => press(one);
      node.onfocus = node.onpointerenter = () => tell(one);
      return one;
    };
    // In the order in which one reads them: a branch from top to bottom, and then what lies between it and the next.
    nodes = branches.flatMap(({ talents }, branch) => [
      ...talents.map((talent, i) => made(branch, i, talent, branch * 4 + PLACES[i][0], PLACES[i][1], i >= CAPSTONES ? "capstone" : i === MINI ? "small-capstone" : "")),
      ...(mixed[branch] ? [made(branch, null, mixed[branch], branch * 4 + 4, PLACES[MINI][1], "mixed")] : []),
    ]);
    const at = (branch, i) => nodes.find((one) => one.branch === branch && one.i === i);
    const pairs = branches.flatMap((_, branch) => [
      ...FROM.flatMap((from, i) => from.map((one) => [at(branch, one), at(branch, i)])),
      ...(mixed[branch] ? [[at(branch, MINI), at(branch, null)], [at(branch, null), at(branch + 1, MINI)]] : []),
    ]);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${wide} ${ROWS}`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    const drawnWire = ([a, b], kind) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path"), half = (a.y + b.y) / 2;
      path.setAttribute("d", `M${a.x} ${a.y}C${a.x} ${half} ${b.x} ${half} ${b.x} ${b.y}`);
      path.setAttribute("class", kind);
      svg.append(path);
      return path;
    };
    // The dark edge of all of them is below all of them.
    for (const pair of pairs) drawnWire(pair, "under");
    wires = pairs.map((ends) => ({ ends, path: drawnWire(ends, "") }));
    for (const one of [heads, tree]) one.style.setProperty("--branches", branches.length);
    heads.replaceChildren(...names.map(({ node }) => node));
    tree.replaceChildren(svg, ...nodes.map(({ node }) => node));
    update();
  }

  function update() {
    const { careers } = room.stoker, picked = careers[role].talents;
    if (ours[role] && (performance.now() - askedAt[role] > TRUSTS || ours[role].every((mask, i) => mask === picked[i]))) ours[role] = null;
    const now = career();
    tabs.forEach(({ node, level, free }, i) => {
      node.ariaSelected = String(i === role);
      level.textContent = `Level ${careers[i].level}`;
      const spare = i === role ? now.left : careers[i].left;
      free.textContent = spare || "";
      free.hidden = !spare;
    });
    level.textContent = `Level ${now.level}`;
    bar.style.width = `${100 * now.next}%`;
    left.replaceChildren(now.total ? (now.left ? `${points(now.left)} to spend` : now.total < MOST ? `No points left, the next at level ${now.total + 1}` : "All points spent") : `${withCommas(now.needs)} XP to your first point`);
    left.classList.toggle("some", now.left > 0);
    pips.forEach((pip, i) => {
      pip.classList.toggle("spent", i < now.total - now.left);
      pip.classList.toggle("free", i >= now.total - now.left && i < now.total);
    });
    reset.disabled = now.left === now.total;
    names.forEach(({ node, much }, i) => {
      node.classList.toggle("full", now.picks[i] === WHOLE);
      much.textContent = `${count(now.picks[i])}/8`;
    });
    const isOn = ({ branch, i }) => (i === null ? has(now.picks[4], branch) : has(now.picks[branch], i));
    for (const one of nodes) {
      const on = isOn(one), costs = on ? 0 : spent(clicked(now.picks, one.branch, one.i)) - spent(now.picks);
      one.node.classList.toggle("on", on);
      one.node.classList.toggle("next", costs === 1 && now.left > 0);
      one.node.classList.toggle("far", costs > now.left);
      one.why.textContent = whyNot(one, costs, now);
      // Only a point is missing, and nothing on the way there: the level that brings it is on its sign.
      one.at.textContent = costs === 1 && !now.left && now.total < MOST ? `Level ${now.total + 1}` : "";
      one.node.ariaPressed = String(on);
    }
    for (const { ends, path } of wires) path.classList.toggle("on", ends.every(isOn));
    if (told) tell(told);
  }

  main.append(el("section", { class: "talents", ariaLabel: "Talents" },
    el("header", {}, el("div", { class: "roles", role: "tablist" }, ...tabs.map(({ node }) => node)),
      el("div", { class: "spend" }, el("div", { class: "far-along" }, level, el("span", {}, bar)), el("div", { class: "pips", ariaHidden: "true" }, ...pips), left),
      el("div", { class: "row" }, reset, el("button", { type: "button", class: "main", onclick: close }, "Done"))),
    el("div", { class: "whole panel" }, heads, tree), says));
  pickTab(role);
  const leave = (event) => event.key === "Escape" && close();
  addEventListener("keydown", leave);
  return {
    update,
    stop() {
      clearTimeout(checking);
      removeEventListener("keydown", leave);
    },
  };
}
