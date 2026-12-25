// What comes out of a crate: three cards over the ship, while everything stands still. Everyone picks one, with a click, a tap or its number, and sees who is for what. The rules are in `live/vote.blood`.

import { gunCard } from "./gun-cards.js";
import { el } from "./kit.js";
import { COLORS } from "./lobby.js";
import { FULL_AFTER, fitCard } from "./upgrades.js";

/** As in live/vote.blood: seconds to vote and to get ready, what a vote for the first card is after, and the station of the guns. */
const VOTING = 20, READY = 3, VOTES = 120, GUNS = 1;
const TITLES = ["For the ship", "For the guns", "For the crew"], RANKS = ["", "rare", "full"];
/** So long, in milliseconds, nobody can pick yet, because they were still busy with something else. */
const SETTLES = 450;

/** What `put_vote` in Blood says: which station, which card was chosen, counted from 1, and the cards. */
export const readVote = (next) => ({ station: next(), chosen: next(), cards: Array.from({ length: next() }, next) });

function drawSign(lines) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  path.setAttribute("d", lines);
  svg.append(path);
  return svg;
}

/** `ontick` is called for each of the last three seconds before it goes on. */
export function cards(main, room, { onopen, onchoose, ontick }) {
  let node = null, all = [], left = null, count = null, shown = "", mine = 0, at = 0, wasChosen = 0, second = 0;

  function open({ vote, ...space }) {
    [mine, wasChosen, second, at] = [0, vote.chosen, 0, performance.now()];
    all = vote.cards.map((card, i) => {
      const { name, line, rank, sign, place, steps, more, times } = (vote.station === GUNS ? gunCard : fitCard)(card, space), votes = el("span", { class: "votes" });
      // How far this path is, and how far it would be then. When all of them are lit, what is at its end can turn up.
      const path = steps === undefined ? "" : el("span", { class: "path", ariaHidden: "true" }, ...Array.from({ length: FULL_AFTER }, (_, k) => el("i", { class: k < steps ? "on" : k < steps + more ? "new" : "" })));
      const button = el("button", { class: `card ${RANKS[rank]}`, onclick: () => pick(i + 1) }, el("kbd", { ariaHidden: "true" }, String(i + 1)), drawSign(sign), el("small", {}, place), el("b", {}, name, times > 1 ? el("em", {}, ` ×${times}`) : ""), el("span", { class: "line" }, line), path, votes);
      button.style.animationDelay = `${i * 70}ms`;
      return { button, votes };
    });
    left = el("i", {});
    count = el("b", { class: "count" });
    node = el("section", { class: "cards", role: "dialog", ariaLabel: `${TITLES[vote.station]}: pick one` }, el("h2", { class: "shout" }, TITLES[vote.station]), el("div", { class: "left", ariaHidden: "true" }, left), el("div", { class: "row" }, ...all.map(({ button }) => button)), count);
    main.append(node);
    if (!vote.chosen) onopen();
  }
  function close() {
    node?.remove();
    node = null;
    mine = 0;
    shown = "";
  }
  function pick(n) {
    if (node && n <= all.length && !wasChosen && performance.now() - at > SETTLES) mine = n;
  }

  return {
    pick,
    /** What `pick` in `room.push` has to say while the cards are up, or 0. */
    get vote() {
      return mine ? VOTES + mine : 0;
    },
    get isOpen() {
      return node !== null;
    },
    /** Call it for every frame. `people` are those on board, with what they push. */
    update(space, people) {
      const { vote, still, opened } = space, isUp = still > 0 && vote.cards.length > 0;
      if (!isUp) return void (node && close());
      const key = `${opened} ${vote.station} ${vote.cards}`;
      if (key !== shown) {
        close();
        open(space);
        shown = key;
      }
      const { chosen } = vote;
      left.style.transform = `scaleX(${Math.max(0, Math.min(1, (still - READY) / VOTING))})`;
      node.classList.toggle("late", !chosen && still - READY < 5);
      node.classList.toggle("done", chosen > 0);
      all.forEach(({ button, votes }, i) => {
        button.classList.toggle("mine", (chosen || mine) === i + 1);
        button.classList.toggle("lost", chosen > 0 && chosen !== i + 1);
        if (chosen) return;
        // Our own at once, and those of the others as they come.
        const fans = room.people.filter(({ id }) => (id === room.you ? mine : (people.find((one) => one.id === id)?.pick ?? 0) - VOTES) === i + 1), key = fans.map(({ id, name }) => id + name).join();
        if (votes.dataset.key === key) return;
        votes.dataset.key = key;
        votes.replaceChildren(...fans.map(({ name, color }) => el("span", { "--color": COLORS[color] }, name)));
      });
      if (chosen && !wasChosen) {
        wasChosen = chosen;
        onchoose();
      }
      const now = chosen ? Math.ceil(still) : 0;
      if (now === second) return;
      second = now;
      count.textContent = now ? String(now) : "";
      if (now) ontick(now);
    },
  };
}
