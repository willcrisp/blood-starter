// What comes out of a crate: three cards, painted like those of a tarot deck, over the ship, while everything stands still. Everyone picks one, with a click, a tap or its number, and sees who is for what. The rules are in `live/vote.blood`.

import { gunCard, gunTitle } from "./gun-cards.js";
import { el } from "./kit.js";
import { COLORS } from "./lobby.js";
import { FRAMES, suit as symbol } from "./suits.js";
import { FULL_AFTER, fitCard } from "./upgrades.js";

/** As in live/vote.blood: seconds to vote and to see what won, what a vote for the first card is after, and the station of the guns. */
const VOTING = 20, READY = 0.4, VOTES = 120, GUNS = 1;
const TITLES = ["For the ship", "For the guns", "For the crew"], RANKS = ["common", "rare", "epic", "legendary"];
/** So long, in milliseconds, nobody can pick yet, because they were still busy with something else. */
const SETTLES = 450;

/** What `put_vote` in Blood says: which station, which card was chosen, counted from 1, and the cards. */
export const readVote = (next) => ({ station: next(), chosen: next(), cards: Array.from({ length: next() }, next) });

const ROMAN = [[50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
const roman = (n) => ROMAN.reduce((text, [worth, sign]) => {
  for (; n >= worth; n -= worth) text += sign;
  return text;
}, "");
/** They lie face down until their pictures are here, but no longer than this, in milliseconds. */
const WAITS = 500;

export function cards(main, room, { onopen, onchoose }) {
  // Whatever comes up, its back is here already.
  new Image().src = "card-back.webp";
  let node = null, all = [], left = null, shown = "", mine = 0, at = 0, wasChosen = 0;

  function open({ vote, ...space }) {
    [mine, wasChosen, at] = [0, vote.chosen, performance.now()];
    all = vote.cards.map((card, i) => {
      const { name, line, changes, rank, art, number, place, suit, note = "", steps, more, most = FULL_AFTER, times } = (vote.station === GUNS ? gunCard : fitCard)(card, space), votes = el("span", { class: "votes" });
      // How far this path is, and how far it would be then. When all of them are lit, what is at its end can turn up.
      const path = steps === undefined ? "" : el("span", { class: "path", ariaHidden: "true" }, ...Array.from({ length: most }, (_, k) => el("i", { class: k < steps ? "on" : k < steps + more ? "new" : "" })));
      const picture = el("img", { src: `card-${art}.webp`, alt: "", width: 480, height: 640, draggable: false });
      const button = el("button", { class: "card", onclick: () => pick(i + 1) }, el("kbd", { ariaHidden: "true" }, String(i + 1)), el("i", { class: "number", ariaHidden: "true" }, roman(number)), el("span", { class: "tier" }, RANKS[rank]), el("span", { class: "frame" }, picture), el("b", {}, name, times > 1 ? el("em", {}, ` ×${times}`) : ""), el("span", { class: "says" }, line, note && el("small", { class: "note" }, note), ...changes.map(({ of = "", from, to }) => el("span", { class: of ? "change along" : "change" }, of && el("small", {}, `${of} `), el("i", {}, from), " → ", el("strong", {}, to)))), path, votes);
      button.style.setProperty("--after", `${i * 90}ms`);
      Promise.race([picture.decode().catch(() => {}), new Promise((done) => setTimeout(done, WAITS))]).then(() => button.classList.add("up"));
      // What it is for stands over the card, before that turns over: for a weapon, with the symbol of its suit, and its pictures have a shape of their own.
      const over = el("h3", {}, suit === undefined ? "" : symbol(suit), place);
      if (suit !== undefined) button.style.setProperty("--frame", FRAMES[suit]);
      return { slot: el("div", { class: `slot ${RANKS[rank]}`, "data-tier": RANKS[rank] }, over, button), button, votes };
    });
    const title = vote.station === GUNS ? gunTitle(vote.cards) : TITLES[vote.station];
    left = el("i", {});
    node = el("section", { class: "cards", role: "dialog", ariaLabel: `${title}: pick one` }, el("h2", { class: "shout" }, title), el("div", { class: "left", ariaHidden: "true" }, left), el("div", { class: "row" }, ...all.map(({ slot }) => slot)));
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
    },
  };
}
