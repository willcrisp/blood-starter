// The talent trees: what one can pick in each role, with the points that its levels gave. The lobby opens this, and nothing here counts before a run starts.
//
// A role has branches, and a branch has five tiers from top to bottom. A tier takes one point and needs those above it. The third is a small capstone and the fifth the capstone. Whoever clicks one that is lit gets its point back, and
// those of all below it. What the gunner's and the engineer's do is in `live/talents.blood` and `live/power.blood`, and the pilot's in `live/helm.blood`: change the lines here with the numbers there.

import { el } from "./kit.js";

const SMALL_CAPSTONE = 3, TIERS = 5;
/** So long, in milliseconds, what we picked is shown before the server has to agree. */
const TRUSTS = 1500;

/** Each talent is its name, the one line about it, and a sign in a square of 24 by 24, as in `use.js`. The order is that of the numbers in `docs/progress.md`. */
const ROLES = [
  { name: "Pilot", branches: [
    { name: "Thrusters", picture: "url(ember-roof.webp) 50% 50% / 84% auto", tiers: [
      ["Sidestep", "At the wheel, Space throws the ship aside", "M3 12h13M11 7l5 5-5 5M20 5v14"],
      ["Quick jets", "Ready after 5 seconds, not 8", "M4 5l7 7-7 7M12 5l7 7-7 7"],
      ["Slip", "Nothing hits the ship during a sidestep", "M4 4l3.5 3.5M20 4l-3.5 3.5M4 20l3.5-3.5M20 20l-3.5-3.5M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M9.5 12h5M12.5 10l2 2-2 2"],
      ["Twice", "Two sidesteps in a row", "M3 8h15M14 4l4.5 4L14 12M6 16h15M17 12l4.5 4-4.5 4"],
      ["Backblast", "The jets burn and throw back what is close by", "M3 4v16M7 9c5-5 9 1 14-3M7 12.5h14M7 16c5 5 9-1 14 3"],
    ] },
    { name: "Wormhole", picture: "radial-gradient(closest-side, #050506 34%, #bfe9ff 38%, #7fc0ff70 48%, #7fc0ff18 72%, #0000) 50% 50% / 96px 96px", tiers: [
      ["Scrap pull", "Scrap comes from half as far again", "M5 4v8a7 7 0 0 0 14 0V4h-4v8a3 3 0 0 1-6 0V4zM5 8h4M15 8h4"],
      ["Storm legs", "The storm does half the damage", "M4 7h11a3 3 0 1 0-3-3M3 12h15.5a3 3 0 1 1-3 3M5 17h6a2.5 2.5 0 1 1-2.5 2.5"],
      ["Wormhole", "Click on the map, and the ship jumps there", "M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 4c6 0 9 4 9 8M12 20c-6 0-9-4-9-8M21 12c0 5-4 9-8 9.5M3 12c0-5 4-9 8-9.5"],
      ["Short night", "Ready after 55 seconds, not 90", "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 8v4l3 2"],
      ["Undertow", "Small enemies nearby are dragged along and torn up", "M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M2 2l5.5 5.5M7.5 3.5v4h-4M22 2l-5.5 5.5M16.5 3.5v4h4M2 22l5.5-5.5M7.5 20.5v-4h-4M22 22l-5.5-5.5M16.5 20.5v-4h4"],
    ] },
    { name: "Engines", picture: "url(ember-ship.webp) 4% 50% / 250% auto", tiers: [
      ["Hot engines", "+25% thrust", "M20 6h-7l-3 6 3 6h7zM10 9l-7 3 7 3"],
      ["Nimble", "The ship turns faster", "M5 19V12a6 6 0 0 1 6-6h8M15 2l4 4-4 4"],
      ["Afterburner", "There from the start of each run", "M21 5l-9 7 9 7M14 5l-9 7 9 7M8 9l-6 3 6 3"],
      ["Hard brakes", "Brakes and side jets are twice as strong", "M8.5 3h7L21 8.5v7L15.5 21h-7L3 15.5v-7zM8 12h8"],
      ["Ram", "At speed, the bow crushes small enemies", "M3 5l11 7-11 7zM17 5l3-2M18.5 12H22M17 19l3 2"],
    ] },
  ] },
  { name: "Gunner", branches: [
    { name: "Gatling", picture: "url(gun-barrels.webp) 0 23% / 600% 59%, url(gun-barrels.webp) 0 77% / 600% 59%, url(gun-base-2.webp) 50% 50% / 100% 100%", tiers: [
      ["Heavy rounds", "+25% damage", "M12 2l2.4 6.2L21 6l-3.4 5.6L22 16l-6.4.2L14 22l-3-5.2L5 20l1.6-6.4L2 10l6.6-.8z"],
      ["Water jacket", "Gets hot half as fast", "M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"],
      ["Bouncers", "Rounds bounce to one more enemy", "M2 5l7 13 5-10 4.5 8M19 11.5V17h-5.5"],
      ["Running start", "Shoots at once, and 15% faster", "M4 5l7 7-7 7M12 5l7 7-7 7"],
      ["Frenzy", "Each kill makes it faster, up to 2.5 times", "M3 7h9v10H3zM12 8.5h9M12 12h9M12 15.5h9M5.5 17v3.5M9.5 17v3.5"],
    ] },
    { name: "Rail gun", picture: "url(gun-rail-2.webp) 50% 50% / 100% 100%", tiers: [
      ["Quick charge", "Charges 30% faster", "M13.5 2L5 13.5h6L9.5 22 19 9.5h-6.5z"],
      ["Wide bore", "A 50% wider shot", "M2 7h20M2 17h20M12 10v4M8 12h13"],
      ["Overcharge", "Hold on once it is full, for up to double damage", "M3 20h4v-4h4v-4h4V8h4V4M15 4h4v4"],
      ["Dead aim", "Double damage to weak spots", "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 1v6M12 17v6M1 12h6M17 12h6"],
      ["Clean sweep", "Kill three with one shot, and the next is ready at once", "M2 12h20M18 8.5l4 3.5-4 3.5M7 8a4 4 0 0 0 0 8M13 8a4 4 0 0 0 0 8"],
    ] },
    { name: "Lightning", picture: "url(gun-lightning-2.webp) 50% 50% / 100% 100%", tiers: [
      ["Long arms", "Reaches 30% further", "M3 12h17M15 7l5 5-5 5M3 8v8"],
      ["Branches", "Jumps to two more enemies", "M3 12h6l4-7h8M9 12h12M9 12l4 7h8"],
      ["Paralysis", "Whoever is struck can't move for half a second", "M5 5h14v14H5zM9 9v6M12 9v6M15 9v6"],
      ["Cold coils", "Gets hot half as fast", "M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"],
      ["Thunderclap", "Every tenth strike hits the whole swarm near the ship", "M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19M13 9l-2.5 3.5h3L11 15.5"],
    ] },
    { name: "Flames", picture: "url(gun-flame-2.webp) 50% 50% / 100% 100%", tiers: [
      ["Long tongue", "Flames go 25% further", "M3 12c5-6 9 5 18 0M16 8l5 4-5 4"],
      ["Thick fuel", "Three more flames burn on each enemy", "M8 3c.6 2.5 3.5 3.5 3.5 6.5a3.5 3.5 0 0 1-7 0C4.5 7 7 6 8 3zM16 3c.6 2.5 3.5 3.5 3.5 6.5a3.5 3.5 0 0 1-7 0C12.5 7 15 6 16 3zM12 12c.6 2.5 3.5 3.5 3.5 6a3.5 3.5 0 0 1-7 0c0-2.5 2.5-3.5 3.5-6z"],
      ["Fire wall", "Shells that fly into the flames burn up", "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8c.6 2 3 3 3 5.5a3 3 0 0 1-6 0C9 11 11.5 10 12 8z"],
      ["Hot tar", "Whoever burns is half as fast", "M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M7 16v4M13 17v4M18 16v3"],
      ["Firestorm", "Whoever dies burning sets all around it alight", "M7 9c.7 3 4 4 4 7.5a4 4 0 0 1-8 0C3 13.5 6 12 7 9zM10 7c3-4 7-4 9 0M19.5 2.5V7H15M18 12c.5 2 2.5 2.8 2.5 5a2.5 2.5 0 0 1-5 0c0-2 1.8-3 2.5-5z"],
    ] },
  ] },
  { name: "Engineer", branches: [
    { name: "Big gun", picture: "url(gun-cannon-2.webp) 50% 50% / 100% auto", tiers: [
      ["Greased ring", "The cannon turns 50% faster", "M20 12a8 8 0 1 1-2.6-5.9M18 2v4.5h-4.5M12 12l4-3"],
      ["Steady hands", "The right moment to reload is twice as long", "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 12V6.5M12 12l4.5 2.5"],
      ["Shrapnel", "Each shell bursts into three small blasts", "M12 4a3 3 0 1 0 0 6a3 3 0 1 0 0-6M6 14a3 3 0 1 0 0 6a3 3 0 1 0 0-6M18 14a3 3 0 1 0 0 6a3 3 0 1 0 0-6"],
      ["Fast loader", "Loads 30% faster", "M19.5 12a7.5 7.5 0 1 1-2.4-5.5M17.5 2v5h-5"],
      ["Twin shells", "After a perfect reload, each shot is two shells", "M5 21V9l2.5-5L10 9v12zM14 21V9l2.5-5L19 9v12zM2 21h20"],
    ] },
    { name: "Repair", picture: "url(ember-deck-0.webp) 24% 50% / 640px auto", tiers: [
      ["Quick hands", "Repairs 50% faster", "M14.7 6.3a5 5 0 0 1 6-3.6l-3.2 3.2.6 2 2 .6 3.2-3.2a5 5 0 0 1-6.6 5.7L8 19.7a2.6 2.6 0 0 1-3.7-3.7l8.7-8.7z"],
      ["Braced", "While you repair, the hull takes a quarter less", "M4 4v16M20 4v16M4 6l16 12M4 18L20 6"],
      ["Living hull", "The hull heals 3 each second, wherever you are", "M12 21C6 16 3 13 3 9a4.5 4.5 0 0 1 9-1.5A4.5 4.5 0 0 1 21 9c0 4-3 7-9 12zM12 9.5v6M9 12.5h6"],
      ["Overweld", "Repairing a whole hull makes shields, up to two", "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8v7M8.5 11.5h7"],
      ["Last weld", "Below a quarter, the hull comes back to half. Once every three minutes", "M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9zM12 12.5v5M9.5 15h5"],
    ] },
    { name: "Power", picture: "url(ember-deck-0.webp) 57% 72% / 640px auto", tiers: [
      ["Bigger reactor", "One more bar of power, wherever you are", "M5 5h14v14H5zM12 8.5v7M8.5 12h7"],
      ["Quick switch", "Power arrives at once", "M4 5l7 7-7 7M12 5l7 7-7 7"],
      ["Overcharge", "At the console, Space makes one system twice as strong for 8 seconds", "M13 2L5 13.5h6L10 22l9-12.5h-6.5z"],
      ["Cold coils", "Ready again after 30 seconds, not 45", "M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"],
      ["Full burn", "Overcharge works on guns, engines and shields at once", "M12 2.5c1 4 6 6 6 11.5a6 6 0 0 1-12 0c0-2.5 1.2-4 2.5-5.3c.4 1.6 1.2 2.4 2 2.8c-.6-3.5.2-6.5 1.5-9z"],
    ] },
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
const sum = (all) => all.reduce((a, b) => a + b, 0);
const points = (n) => `${n} point${n === 1 ? "" : "s"}`;

/** The names of what someone has picked in a role, for the lobby: the branch that they are deepest in, or nothing. */
export function specialtyOf(role, talents) {
  const most = Math.max(0, ...talents);
  return most ? ROLES[role].branches[talents.indexOf(most)].name : "";
}

export function talents(main, room, { close }) {
  let role = room.stoker.role ?? 0;
  /** What we picked in each role, and when, until the server has said the same. */
  const ours = [null, null, null], askedAt = [0, 0, 0];
  let checking = 0;
  /** `depths` is how far each branch goes, and `total` how many points there are with those that are spent. */
  function career() {
    const { level, left, next, talents } = room.stoker.careers[role], total = left + sum(talents), depths = ours[role] ?? talents;
    return { level, next, total, depths, left: total - sum(depths) };
  }

  const tabs = ROLES.map(({ name }, i) => {
    const level = el("small"), free = el("i");
    return { level, free, node: el("button", { type: "button", role: "tab", onclick: () => pickTab(i) }, el("b", {}, name), level, free) };
  });
  const level = el("b"), bar = el("i"), left = el("p", { class: "left", role: "status" }), pips = Array.from({ length: 8 }, () => el("i"));
  const reset = el("button", { type: "button", onclick: () => pick(career().depths.map(() => 0)) }, "Reset");
  const tree = el("div", { class: "branches" }), says = el("p", { class: "says", ariaHidden: "true" });
  let branches = [];

  function pick(depths) {
    ours[role] = depths;
    askedAt[role] = performance.now();
    room.pickTalents(role, depths);
    clearTimeout(checking);
    checking = setTimeout(update, TRUSTS + 50);
    update();
  }

  /** One that is lit goes out, with all below it. Another one lights up, with all above it that aren't yet, as long as there are points. */
  function press(branch, tier, node) {
    const { depths, left } = career(), has = depths[branch], needs = tier - has;
    tell(branch, tier);
    if (needs > left) {
      node.classList.remove("no");
      // So that the shake begins anew.
      void node.offsetWidth;
      return node.classList.add("no");
    }
    pick(depths.map((depth, i) => (i !== branch ? depth : needs > 0 ? tier : tier - 1)));
  }

  /** Where there is no room for the lines, the one that was touched last is told below. */
  function tell(branch, tier) {
    const [name, line] = ROLES[role].branches[branch].tiers[tier - 1];
    says.replaceChildren(el("b", {}, name), line);
  }

  function pickTab(to) {
    role = to;
    says.textContent = "Tap a talent to pick it, and again to take it back";
    branches = ROLES[role].branches.map(({ name, picture, tiers }, branch) => {
      const depth = el("span"), nodes = tiers.map(([name, line, sign], i) => {
        const tier = i + 1, node = el("button", { type: "button", class: tier === TIERS ? "talent capstone" : tier === SMALL_CAPSTONE ? "talent small-capstone" : "talent" }, el("i", {}, drawn(sign)), el("span", {}, el("b", {}, name), el("small", {}, line)));
        node.onclick = () => press(branch, tier, node);
        node.onfocus = node.onpointerenter = () => tell(branch, tier);
        return node;
      });
      const picked = el("div", { class: "picture", ariaHidden: "true" });
      picked.style.background = picture.split(/, (?=url|radial)/).map((one) => `${one} no-repeat`).join();
      return { depth, nodes, node: el("section", { class: "branch panel", ariaLabel: name }, picked, el("h3", {}, name, depth), ...nodes) };
    });
    tree.style.setProperty("--branches", branches.length);
    tree.replaceChildren(...branches.map(({ node }) => node));
    update();
  }

  function update() {
    const { careers } = room.stoker, picked = careers[role].talents;
    if (ours[role] && (performance.now() - askedAt[role] > TRUSTS || ours[role].every((depth, i) => depth === picked[i]))) ours[role] = null;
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
    left.replaceChildren(now.total ? (now.left ? `${points(now.left)} to spend` : "All points spent") : "Finish a run for your first point");
    left.classList.toggle("some", now.left > 0);
    pips.forEach((pip, i) => {
      pip.classList.toggle("spent", i < now.total - now.left);
      pip.classList.toggle("free", i >= now.total - now.left && i < now.total);
    });
    reset.disabled = now.left === now.total;
    branches.forEach(({ node, depth, nodes }, i) => {
      const has = now.depths[i] ?? 0;
      node.classList.toggle("full", has === TIERS);
      depth.textContent = `${has}/${TIERS}`;
      nodes.forEach((one, k) => {
        one.classList.toggle("on", k < has);
        one.classList.toggle("next", k === has && now.left > 0);
        one.classList.toggle("far", k >= has + now.left);
        one.ariaPressed = String(k < has);
      });
    });
  }

  main.append(el("section", { class: "talents", ariaLabel: "Talents" },
    el("header", {}, el("div", { class: "roles", role: "tablist" }, ...tabs.map(({ node }) => node)),
      el("div", { class: "spend" }, el("div", { class: "far-along" }, level, el("span", {}, bar)), el("div", { class: "pips", ariaHidden: "true" }, ...pips), left),
      el("div", { class: "row" }, reset, el("button", { type: "button", class: "main", onclick: close }, "Done"))),
    tree, says));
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
