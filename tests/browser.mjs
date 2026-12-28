// Runs the real server with real browsers: several people in one room, and what can go wrong between them. Needs a build
// (scripts/build.sh) and Playwright. `node tests/browser.mjs WORDS` only runs the tests with those words in their name (put more words in quotes), and with another PORT
// several of them can run at once. PART=2/4 runs the second of four parts, which GitHub does on four machines.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const ADDRESS = `127.0.0.1:${process.env.PORT ?? 7791}`, SITE = `http://${ADDRESS}`, only = process.argv.slice(2);
const root = path.join(import.meta.dirname, "..");
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

let server;
/** Where it saves runs. */
const data = mkdtempSync(path.join(os.tmpdir(), "runs-"));
process.on("exit", () => {
  server?.kill("SIGKILL");
  rmSync(data, { recursive: true });
});

async function start() {
  server = spawn(path.join(root, "build/server"), { env: { ...process.env, ADDRESS, WEB: path.join(root, "build/web"), DATA: data }, stdio: ["ignore", "ignore", "pipe"] });
  server.log = "";
  server.stderr.on("data", (data) => (server.log += data));
  await until("the server to start", () => server.log.includes("Open http"));
}

async function stop(signal) {
  server.kill(signal);
  const [code] = await once(server, "exit");
  return code;
}

async function until(what, check, ms = 15_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return;
    await wait(20);
  }
  throw new Error(`Waited too long for ${what}\n${server?.log}`);
}

function get(url, headers = {}, method = "GET") {
  return new Promise((done, fail) => {
    const request = http.request(SITE + url, { method, headers, agent: false }, async (response) => {
      const parts = [];
      for await (const part of response) parts.push(part);
      done({ status: response.statusCode, headers: response.headers, body: Buffer.concat(parts) });
    });
    request.on("error", fail);
    request.on("upgrade", (response, socket) => done({ status: 101, socket }));
    request.end();
  });
}

const handshake = { Connection: "Upgrade", Upgrade: "websocket", "Sec-WebSocket-Version": "13", "Sec-WebSocket-Key": "dGhlIHNhbXBsZSBub25jZQ==" };
const browser = await chromium.launch();
const pages = [];

async function open(url, size = { width: 900, height: 700 }, more = {}) {
  const context = await browser.newContext({ viewport: size, ...more }), page = await context.newPage();
  page.problems = [];
  page.on("pageerror", (error) => page.problems.push(error.message));
  pages.push(page);
  await page.goto(SITE + url);
  return page;
}

async function person(room, name, more = "") {
  const page = await open(`/?name=${name}${more}#${room}`);
  await until(`${name} to connect`, () => page.evaluate(() => window.room?.online));
  return page;
}

const names = (page) => page.evaluate(() => room.people.map((one) => one.name + (one.here ? "" : "?")).join());
/** Everyone in the lobby of that page says that they are ready, and with the last one the run starts. */
async function begin(page) {
  const lobby = new URL(page.url()).hash;
  await page.waitForSelector("button.ready");
  for (const one of pages) if (!one.isClosed() && new URL(one.url()).hash === lobby && (await one.isVisible("button.ready"))) await one.click("button.ready");
}
const isStarted = (page) => page.evaluate(() => room.isStarted);
/** Where the page has everyone, by name. */
const places = (page) => page.evaluate(() => Object.fromEntries(room.draw(performance.now()).map((one) => [room.people.find((who) => who.id === one.id)?.name, one])));

/** Someone or something on board or in space, by its number. */
const thing = (page, id) => page.evaluate((id) => room.draw(performance.now()).find((one) => one.id === id), id);

/** How often a page has played one of the sounds in `web/sound.js`. */
const sounds = (page, name) => page.evaluate(async (name) => (await import("./sound.js")).played[name] ?? 0, name);

/** Walks to a place with the keys, as a person would. */
async function go(page, x, y) {
  const held = new Set();
  await until(`someone to get to ${x}, ${y}`, async () => {
    const me = await page.evaluate(() => room.draw(performance.now()).find((one) => one.id === room.you) ?? null);
    if (!me) return false;
    // Where they come to a stop once they let go, which takes more than a step. Without it, they run to and fro over the place.
    const rest = (at, speed) => at + (speed * Math.abs(speed)) / 104, dx = x - rest(me.x, me.vx), dy = y - rest(me.y, me.vy);
    const want = { KeyD: dx > 0.4, KeyA: dx < -0.4, KeyS: dy > 0.4, KeyW: dy < -0.4 };
    for (const [code, is] of Object.entries(want)) {
      if (is === held.has(code)) continue;
      await page.keyboard[is ? "down" : "up"](code);
      held[is ? "add" : "delete"](code);
    }
    return !held.size && Math.hypot(me.vx, me.vy) < 1;
  });
}

/** Around the stairs. */
async function toHelm(page) {
  await go(page, 38, 14.2);
  await go(page, 52, 13.5);
  await go(page, 60, 11);
  await go(page, 68.5, 11);
}
/** To the extinguishers, below the one on the left. */
async function toRack(page) {
  await go(page, 34, 8);
  await go(page, 45, 6);
  await go(page, 49, 3.2);
}
/** To the gun on the lower side. */
async function toGun(page) {
  await go(page, 36, 14.5);
  await go(page, 42, 18.5);
}
const CAN = 65_100, CRATE = 65_200;

/** The run as a page has it now. */
const run = (page) => page.evaluate(() => (room.draw(performance.now()), room.space));

/** Whether a thing is as near to whoever has that page as arms reach. */
const hasIt = (page, id) => page.evaluate((id) => {
  const all = room.draw(performance.now()), me = all.find((one) => one.id === room.you), it = all.find((one) => one.id === id);
  return Boolean(it) && Math.hypot(me.x - it.x, me.y - it.y) < 2.4;
}, id);

/** Changes their run while the server is replaced, to get to something that would take minutes: `edit` gets the run as `live/save.blood` wrote it. Everyone is back after that. */
async function change(crew, edit) {
  for (const page of crew) await until("the start", () => isStarted(page));
  // Runs of earlier tests wait there too.
  const file = path.join(data, `${new URL(crew[0].url()).hash.slice(1)}.json`);
  assert.equal(await stop("SIGTERM"), 0);
  const saved = JSON.parse(readFileSync(file));
  edit(saved.space, (who) => saved.space.bodies.find((one) => one.id === saved.crew.find(({ name }) => name === who).id));
  writeFileSync(file, JSON.stringify(saved));
  await start();
  for (const page of crew) await until("everyone to be back", () => page.evaluate(() => room.online && room.people.every((one) => one.here)));
  await wait(500);
}

/** Someone in the ship with a phone: `finger` is one that touches the screen, `walk` goes to a place with the stick, and `press` taps a button. */
async function phone(code) {
  const page = await open(`/?name=Ann#${code}`, { width: 390, height: 780 }, { hasTouch: true, isMobile: true });
  await page.waitForSelector(".lobby");
  await begin(page);
  await until("Ann to be there", () => page.evaluate(() => room.isStarted));
  await wait(300);
  const touch = await page.context().newCDPSession(page), points = new Map();
  const finger = (type, id, x, y) => {
    if (type === "touchEnd") points.delete(id);
    else points.set(id, { x, y, id });
    return touch.send("Input.dispatchTouchEvent", { type, touchPoints: [...points.values()] });
  };
  /** The thumb all the way out, less near the end, and then off. */
  async function walk(x, y) {
    await finger("touchStart", 1, 100, 600);
    await until(`Ann to get to ${x}, ${y}`, async () => {
      const at = (await places(page)).Ann, dx = x - at.x, dy = y - at.y, far = Math.hypot(dx, dy);
      const long = far < 0.35 ? 0 : 52 * Math.min(1, 0.25 + far / 4);
      await finger("touchMove", 1, 100 + (dx / far) * long, 600 + (dy / far) * long);
      return !long && Math.hypot(at.vx, at.vy) < 1;
    }, 25_000);
    await finger("touchEnd", 1);
  }
  async function press(what = ".use") {
    const { x, y, width, height } = await page.locator(what).boundingBox();
    await finger("touchStart", 2, x + width / 2, y + height / 2);
    await wait(80);
    await finger("touchEnd", 2);
  }
  return { page, finger, walk, press };
}

const tests = {
  async "files and refusals"() {
    const page = await get("/", { "Accept-Encoding": "gzip" });
    assert.equal(page.status, 200);
    assert.equal(page.headers["content-encoding"], "gzip");
    assert.equal((await get("/", { "If-None-Match": page.headers.etag })).status, 304);
    assert.equal((await get("/", {}, "HEAD")).body.length, 0);
    assert.equal((await get("/health")).body.toString(), "ok\n");
    assert.equal((await get("/../package.lock")).status, 404);
    assert.equal((await get("/", {}, "POST")).status, 405);
    assert.equal((await get("/live")).status, 426);
    assert.equal((await get("/live", { ...handshake, Origin: "https://elsewhere.example" })).status, 403);
    const live = await get("/live", { ...handshake, Origin: SITE });
    assert.equal(live.status, 101);
    // Not a masked message, so not a browser.
    live.socket.write(Buffer.from([0x82, 0x01, 0x07]));
    live.socket.resume();
    await once(live.socket, "close");
  },

  async "joining a lobby by its code"() {
    const ann = await person("codeone", "Ann"), bob = await person("codetwo", "Bob");
    const box = bob.getByPlaceholder("Have a code?");
    await bob.click("text=Invite");
    await box.fill("no/code");
    await box.press("Enter");
    assert.equal(new URL(bob.url()).hash, "#codetwo");
    // As people type it
    await box.fill(" CodeOne ");
    await box.press("Enter");
    // The page starts again in between, which this waits through
    const sees = (page, all) => page.waitForFunction((all) => window.room?.people.map((one) => one.name).join() === all, all, { timeout: 15_000 });
    await sees(bob, "Ann,Bob");
    await sees(ann, "Ann,Bob");
    // And a whole link
    await bob.click("text=Invite");
    await bob.getByPlaceholder("Have a code?").fill(`${SITE}/#codethree`);
    await bob.click('text="Join"');
    await sees(bob, "Bob");
    assert.equal(new URL(bob.url()).hash, "#codethree");
  },

  async "from a name to the lobby to the holding screen, and back"() {
    const ann = await open("/");
    await ann.waitForSelector("#name");
    await ann.keyboard.type("Ann");
    await ann.keyboard.press("Enter");
    await ann.waitForSelector(".lobby");
    // The link in the address bar is enough to come along.
    const code = new URL(ann.url()).hash.slice(1);
    assert.match(code, /^[a-z]{6}$/);
    const bob = await person(code, "Ann");
    await until("both to see each other", async () => (await names(ann)) === "Ann,Ann 2" && (await names(bob)) === "Ann,Ann 2");
    await bob.click("[title='Change name']");
    await bob.fill("#name", "<b>Bob</b>");
    await bob.keyboard.press("Enter");
    await until("the new name", async () => (await ann.locator(".crew .name").allTextContents()).join() === "Ann,<b>Bob</b>");
    await begin(ann);
    for (const page of [ann, bob]) await until("everyone to be there", () => page.isVisible("main > canvas"));
    // Who comes later goes right in.
    const cleo = await person(code, "Cleo");
    await until("Cleo to be there", async () => (await cleo.isVisible("main > canvas")) && "Cleo" in (await places(ann)));
    // Who leaves only leaves alone, and finds the way back in the lobby.
    await cleo.click("text=Menu");
    await cleo.click("text=Exit game");
    await until("Cleo to be in a lobby of her own", () => cleo.isVisible(".lobby"));
    assert.notEqual(new URL(cleo.url()).hash, `#${code}`);
    await until("the others to be without her", async () => (await names(ann)) === "Ann,<b>Bob</b>");
    assert.ok((await isStarted(ann)) && (await isStarted(bob)));
    await cleo.waitForSelector("text=Your game is still going");
    assert.equal(await cleo.textContent(".back span"), "On board: Ann, <b>Bob</b>");
    assert.ok(await cleo.evaluate(() => document.querySelector("main").scrollHeight <= innerHeight), "The lobby doesn't fit");
    await cleo.click("text=Rejoin");
    await until("Cleo to be there again", async () => (await cleo.isVisible("main > canvas").catch(() => false)) && "Cleo" in (await places(ann)));
    const from = await places(ann);
    await ann.keyboard.down("KeyD");
    await until("Bob to see Ann move", async () => (await places(bob)).Ann?.x > from.Ann.x + 1);
    // She isn't asked for a name again.
    await ann.goto(`${SITE}/?again#other`);
    await until("Ann to be in another room", () => ann.evaluate(() => window.room?.name === "Ann"));
  },

  async "Esc leaves the helm and the map first, then opens the menu, and never the game"() {
    const ann = await person("escape", "Ann");
    await begin(ann);
    await until("Ann to be there", async () => "Ann" in (await places(ann)));
    const works = async () => (await places(ann)).Ann.work, isMenu = () => ann.isVisible(".menu"), esc = () => ann.keyboard.press("Escape");
    await toHelm(ann);
    await ann.keyboard.press("KeyE");
    await until("Ann to steer", works);
    await ann.keyboard.press("KeyM");
    await esc();
    assert.equal(await ann.getAttribute("main > .map", "aria-pressed"), "false");
    assert.ok((await works()) && !(await isMenu()), "The map and the helm went at once");
    await esc();
    await until("Ann to leave the helm", async () => !(await works()));
    assert.equal(await isMenu(), false);
    await esc();
    assert.equal(await isMenu(), true);
    if (process.env.SHOT) await ann.screenshot({ path: process.env.SHOT });
    // Keys do nothing behind it.
    await ann.keyboard.press("KeyE");
    await wait(300);
    assert.ok(!(await works()) && (await isMenu()));
    await esc();
    assert.equal(await isMenu(), false);
    // The button opens it from the helm too, and Enter goes on with the game.
    await ann.keyboard.press("KeyE");
    await until("Ann to steer again", works);
    await ann.click("text=Menu");
    assert.equal(await isMenu(), true);
    await ann.keyboard.press("Enter");
    assert.equal(await isMenu(), false);
    assert.ok((await works()) && (await isStarted(ann)));
  },

  async "roles, a locked map, and a run that starts with the last one who is ready"() {
    const ann = await person("gate", "Ann"), bob = await person("gate", "Bob");
    // Whoever is new is told that there is a choice, until they have made one. The talents are those of that role.
    assert.ok(await ann.isVisible("text=Pick your role"));
    await ann.click(".picks button:has-text('Pilot')");
    assert.ok(!(await ann.isVisible("text=Pick your role")));
    await until("her talents to go along", async () => /Pilot talents/.test(await ann.textContent(".tree")));
    await until("Bob to see her role", async () => /Pilot 0/.test(await bob.textContent(".crew")));
    assert.equal(await ann.isDisabled("[aria-label^='The Minefield']"), true);
    await ann.click("button.ready");
    await until("Bob to see that she is ready", () => bob.isVisible(".crew .ready"));
    assert.equal(await bob.textContent(".waits"), "Everyone waits for you");
    // Whoever changes something isn't ready any more.
    await ann.click(".picks button:has-text('Engineer')");
    await until("her not to be ready", async () => !(await bob.isVisible(".crew .ready")));
    await bob.click("button.ready");
    await wait(300);
    assert.ok(!(await isStarted(ann)));
    // The trees open over the lobby, and the way back from there is Esc.
    await ann.click(".tree");
    await ann.waitForSelector(".talents");
    // One that is pressed stays under the mouse.
    const talent = ann.locator(".talent > i").first(), was = await talent.boundingBox();
    await ann.mouse.move(was.x + was.width / 2, was.y + was.height / 2);
    await ann.mouse.down();
    await wait(200);
    const now = await talent.boundingBox();
    await ann.mouse.up();
    assert.ok(Math.abs(now.x + now.width / 2 - was.x - was.width / 2) < 2, "the talent went aside");
    // She has no points yet, and is told what it takes.
    assert.equal(await ann.textContent(".says em"), "Takes 1 point, you have 0. Reach level 1");
    await ann.keyboard.press("Escape");
    await ann.click("button.ready");
    for (const page of [ann, bob]) await until("the ship", () => isStarted(page));
    // On another map, its board is empty.
    const cleo = await person("board", "Cleo");
    await cleo.click("text=Leaderboard");
    await cleo.click(".tabs button:has-text('Feeding Time')");
    await cleo.waitForSelector("text=No runs yet");
  },

  async "the crew in the lobby, and both endings, on a phone too"() {
    const ann = await person("crew", "Ann");
    await ann.evaluate(() => (document.querySelector(".crew li").isFirst = true));
    const bob = await open("/?name=Bob#crew", { width: 390, height: 660 });
    const crew = (page) => page.locator(".crew li");
    for (const page of [ann, bob]) await until("two mechs", async () => (await crew(page).count()) === 2);
    assert.ok(await ann.evaluate(() => document.querySelector(".crew li").isFirst), "Ann's mech was made anew when Bob came");
    const isWhole = (page, what) => page.evaluate((what) => {
      const box = document.querySelector(what).getBoundingClientRect();
      return box.top >= 0 && box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight;
    }, what);
    for (const page of [ann, bob]) assert.ok(await isWhole(page, ".lobby button.ready"), "Start can't be seen");
    await bob.setViewportSize({ width: 740, height: 350 });
    assert.ok(await isWhole(bob, ".lobby button.ready"), "Start can't be seen on a phone on its side");
    await bob.setViewportSize({ width: 390, height: 660 });
    for (const [isWon, words] of [[true, "You're through"], [false, "Burnt out"]]) {
      await bob.evaluate(async (isWon) => {
        const { ending } = await import("./ending.js");
        document.querySelector(".ending")?.remove();
        document.querySelector("main").append(ending({ isWon, line: "A short line" }));
        await document.querySelector(".ending img").decode();
      }, isWon);
      assert.equal(await bob.textContent(".ending h2"), words);
      assert.ok(await isWhole(bob, ".ending h2") && (await isWhole(bob, ".ending p")), "The ending doesn't fit");
    }
    await bob.close();
    await until("Bob's mech to go", async () => (await crew(ann).count()) === 1);
  },

  async "you move at once on a slow connection, and are where the others see you"() {
    // 160 ms there and back.
    const ann = await person("slow", "Ann", "&lag=80"), bob = await person("slow", "Bob");
    await begin(bob);
    await until("Ann to be there", () => isStarted(ann));
    await wait(2500);
    // How long it takes from the key to the first movement on her own screen.
    const delay = await ann.evaluate(() => new Promise((done) => {
      const spot = () => room.draw(performance.now()).find((one) => one.id === room.you);
      const { x } = spot(), began = performance.now();
      dispatchEvent(new KeyboardEvent("keydown", { code: "KeyA" }));
      const look = () => (Math.abs(spot().x - x) > 0.02 ? done(performance.now() - began) : requestAnimationFrame(look));
      look();
    }));
    assert.ok(delay < 130, `it took ${delay} ms`);
    const before = await ann.evaluate(() => room.stats());
    for (const code of ["KeyW", "KeyD", "KeyS", "KeyA", "KeyW"]) {
      await ann.keyboard.down(code);
      await wait(500);
      await ann.keyboard.up(code);
    }
    await ann.evaluate(() => dispatchEvent(new KeyboardEvent("keyup", { code: "KeyA" })));
    await wait(2500);
    const after = await ann.evaluate(() => room.stats()), checks = after.checks - before.checks, misses = after.misses - before.misses;
    console.log(`        ${Math.round(delay)} ms from the key to moving, ${Math.round(after.trip)} ms there and back, ${misses} of ${checks} messages corrected her`);
    assert.ok(after.trip > 150 && checks > 50 && misses <= checks * 0.05, JSON.stringify({ before, after }));
    const [mine, his] = [(await places(ann)).Ann, (await places(bob)).Ann];
    assert.ok(Math.hypot(mine.x - his.x, mine.y - his.y) < 0.1, JSON.stringify({ mine, his }));
  },

  async "carrying an extinguisher with the left button"() {
    const ann = await person("carry", "Ann", "&lag=40"), bob = await person("carry", "Bob");
    await begin(ann);
    await until("Bob to be there", () => isStarted(bob));
    await toRack(ann);
    await ann.mouse.move(450, 350);
    await ann.mouse.down();
    await go(ann, 49, 7);
    assert.ok(await hasIt(ann, CAN), "the button didn't hold it");
    await ann.mouse.up();
    await until("both to have it in the same place", async () => {
      const [mine, his] = [await thing(ann, CAN), await thing(bob, CAN)];
      return his.y > 4 && Math.hypot(mine.x - his.x, mine.y - his.y) < 0.1;
    });
    await go(ann, 40, 7);
    assert.ok(!(await hasIt(ann, CAN)), "it came along after the button was up");
  },

  async "a wall doesn't take an extinguisher out of someone's hands"() {
    const ann = await person("wall", "Ann", "&lag=60"), bob = await person("wall", "Bob");
    await begin(bob);
    await change([ann, bob], (space, who) => {
      space.bodies = space.bodies.filter(({ id }) => id < CRATE);
      Object.assign(space.bodies.find(({ id }) => id === CAN), { x: 21.5, y: 2.2 });
      Object.assign(who("Ann"), { x: 21.5, y: 4.1 });
      Object.assign(who("Bob"), { x: 40, y: 18 });
    });
    await ann.mouse.move(450, 350);
    await ann.mouse.down();
    await until("Ann to have it", () => hasIt(ann, CAN));
    // From now on, for how long it is ever further from her than arms reach, on both pages. That is 2.2, and what is drawn may glide a bit further.
    // When the server hangs for a moment, the picture stretches until it has caught up. One that was torn away stays away.
    for (const page of [ann, bob]) await page.evaluate((id) => {
      window.longest = 0;
      let near = performance.now();
      const look = (time) => {
        const all = room.draw(time), ann = all.find((one) => one.id === room.people.find((who) => who.name === "Ann").id), it = all.find((one) => one.id === id);
        if (Math.hypot(ann.x - it.x, ann.y - it.y) < 2.8) near = time;
        window.longest = Math.max(window.longest, time - near);
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    }, CAN);
    // Out through the door, and then to and fro at its posts at full speed, where it catches on them.
    for (const keys of ["S", "S", "DW", "AW", "S", "AS", "W", "D", "AS", "W", "A", "DS", "W", "DW", "AS", "D", "W", "AS", "DS", "AW"]) {
      for (const key of keys) await ann.keyboard.down(`Key${key}`);
      await wait(600);
      for (const key of keys) await ann.keyboard.up(`Key${key}`);
    }
    await wait(500);
    assert.ok(await hasIt(ann, CAN), "she lost it");
    for (const page of [ann, bob]) {
      const long = await page.evaluate(() => longest);
      assert.ok(long < 400, `it was away for ${long} ms`);
    }
    await ann.mouse.up();
  },

  async "carrying with E, while Space does nothing"() {
    const ann = await person("toggle", "Ann", "&lag=40");
    await begin(ann);
    await toRack(ann);
    await ann.keyboard.down("Space");
    await go(ann, 49, 5.5);
    await ann.keyboard.up("Space");
    assert.ok(!(await hasIt(ann, CAN)), "Space took it");
    await go(ann, 49, 3.2);
    // Once to take it along, and once more to leave it there.
    await ann.keyboard.press("KeyE");
    await go(ann, 49, 7);
    assert.ok(await hasIt(ann, CAN), "E didn't hold it");
    await ann.keyboard.press("KeyE");
    await go(ann, 38, 7);
    assert.ok(!(await hasIt(ann, CAN)), "E didn't let go");
    // With nothing near, it does nothing, also not later.
    await ann.keyboard.press("KeyE");
    await wait(600);
    assert.equal((await places(ann)).Ann.grab, false);
  },

  async "an extinguisher: E takes it, left click sprays until it is empty, and in the rack it fills up again"() {
    const ann = await person("foam", "Ann"), bob = await person("foam", "Bob");
    await begin(ann);
    await until("Bob to be there", () => isStarted(bob));
    const left = async (page) => (await thing(page, CAN))?.breath;
    await toRack(ann);
    await ann.keyboard.press("KeyE");
    await go(ann, 47, 7);
    await until("Bob to see it come along", async () => (await thing(bob, CAN)).y > 4);
    const { width, height } = ann.viewportSize();
    // Ann looks to where the mouse is, and Bob sees that, long before she sprays: `LOOK` and `LOOKS` in live/space.blood.
    for (const [x, y, way] of [[-250, 0, 30], [0, -250, 45], [0, 250, 15]]) {
      await ann.mouse.move(width / 2 + x, height / 2 + y);
      await until("Bob to see where she looks", async () => Math.abs((await places(bob)).Ann.pick - 160 - way) <= 5);
    }
    assert.equal(await left(bob), 1, "foam is gone before anyone sprayed");
    await ann.mouse.move(width / 2 + 150, height / 2);
    await ann.mouse.down();
    await until("Bob to see it spray", async () => (await left(bob)) < 0.8);
    await ann.mouse.up();
    await wait(300);
    const rest = await left(bob), far = Math.hypot((await thing(ann, CAN)).x - (await places(ann)).Ann.x, (await thing(ann, CAN)).y - (await places(ann)).Ann.y);
    assert.ok(far < 2, `it is still in their hands, ${far} away`);
    await wait(500);
    assert.equal(await left(bob), rest, "it goes on after the button is up");
    for (const name of ["take", "burst", "spray"]) assert.ok((await sounds(ann, name)) > 0, `no sound of ${name}`);
    // Empty, it stays empty until somebody hangs it up in the rack.
    await ann.mouse.down();
    await until("it to run empty", async () => (await left(bob)) === 0);
    await until("it to click", async () => (await sounds(ann, "dry")) > 0);
    await ann.mouse.up();
    await ann.keyboard.press("KeyE");
    await until("it to be let go", async () => !(await places(bob)).Ann.grab);
    await wait(700);
    assert.equal(await left(bob), 0);
    await ann.keyboard.press("KeyE");
    if (process.env.SHOT) await wait(400), await ann.screenshot({ path: process.env.SHOT });
    await go(ann, 49, 3.4);
    await ann.keyboard.press("KeyE");
    await until("it to fill up in its place", async () => (await left(bob)) === 1 && (await thing(bob, CAN)).y < 1.9);
  },

  async "a gun that burns can't be used until the fire is out"() {
    const ann = await person("blaze", "Ann", "&lag=60"), bob = await person("blaze", "Bob");
    await begin(ann);
    await until("Bob to be there", () => isStarted(bob));
    const fire = (x, y, size = 200) => (space, who) => {
      Object.assign(space, { swarm: [], fires: [{ x, y, size }], hull: 900 });
      Object.assign(who("Ann"), { x: 42, y: 5.6 });
      Object.assign(who("Bob"), { x: 46, y: 3.2 });
      Object.assign(space.bodies.find(({ id }) => id === CAN), { x: 46, y: 5 });
    };
    await change([ann, bob], fire(42, 3));
    await ann.keyboard.press("KeyE");
    await wait(500);
    assert.equal((await places(bob)).Ann.work, false, "she works at a gun that burns");
    assert.match(await ann.textContent(".hint"), /burns/);
    assert.ok(await ann.isVisible(".health.burning"));
    // Bob puts it out, and then she can.
    await bob.keyboard.press("KeyE");
    await until("Bob to have it", async () => (await places(bob)).Bob.grab);
    const { width, height } = bob.viewportSize();
    // The ship is in the middle of the screen from top to bottom, and Bob above that.
    await bob.mouse.move(width / 2 - 200, height / 2 - 130);
    await bob.mouse.down();
    await until("the fire to be out", async () => !(await run(ann)).fires.length);
    await bob.mouse.up();
    await go(ann, 42, 3.6);
    await ann.keyboard.press("KeyE");
    await until("Ann to be at the gun", async () => (await places(bob)).Ann.work);
    // It starts to burn while she is at it.
    await change([ann, bob], (space, who) => {
      fire(42, 3)(space, who);
      Object.assign(who("Ann"), { x: 42, y: 3.6 });
    });
    await until("her to let go", async () => !(await places(bob)).Ann.work);
  },

  async "E begins at a gun, the repair station and the helm, and E or walking away stops"() {
    const ann = await person("begin", "Ann", "&lag=150");
    await begin(ann);
    const isAt = async () => (await places(ann)).Ann.work, takes = async () => {
      await ann.keyboard.press("KeyE");
      await until("Ann to begin", isAt);
      // Longer than anything waits: nobody has to hold it down.
      await wait(700);
      assert.ok(await isAt(), "it stopped by itself");
    };
    // And then another frame or two, so that the page has seen it too.
    const stops = async () => {
      await until("Ann to stop", async () => !(await isAt()), 1000);
      await wait(200);
    };
    await go(ann, 32, 12);
    await go(ann, 36, 8);
    await go(ann, 42, 3.4);
    await ann.keyboard.down("Space");
    await wait(300);
    assert.ok(!(await isAt()), "Space began");
    await ann.keyboard.up("Space");
    await takes();
    await ann.keyboard.press("KeyE");
    await stops();
    // To the side turns the gun, towards the wall does nothing, and away from it is a walk.
    await takes();
    for (const key of ["KeyD", "KeyA", "KeyW"]) await ann.keyboard.press(key, { delay: 100 });
    await wait(400);
    assert.ok(await isAt(), "turning the gun left it");
    await go(ann, 42, 5.5);
    assert.ok(!(await isAt()), "she walked away and is still at it");
    await go(ann, 36, 8);
    await go(ann, 20, 11);
    await go(ann, 3.4, 11);
    await takes();
    await go(ann, 7, 11);
    assert.ok(!(await isAt()), "she walked away from the repair station and is still at it");
    // At the helm all the keys fly the ship, so there only E stops.
    await toHelm(ann);
    await takes();
    for (const key of ["KeyW", "KeyD", "KeyS"]) await ann.keyboard.press(key, { delay: 100 });
    await wait(400);
    assert.ok(await isAt(), "steering left the helm");
    await ann.keyboard.press("KeyE");
    await stops();
    await go(ann, 63, 11);
  },

  async "up the stairs to the main cannon, which shoots, and down again"() {
    const ann = await person("cannon", "Ann", "&lag=40"), bob = await person("cannon", "Bob");
    await begin(ann);
    await until("Bob to be there", () => isStarted(bob));
    const cannon = (page) => page.evaluate(() => (room.draw(performance.now()), room.space.cannon));
    // Bob waits right below the cannon, and is in nobody's way.
    // Each in a lane of their own at first, as either can start in the other's way.
    let at = {};
    await until("Ann to see both", async () => (at = await places(ann)).Ann && at.Bob);
    const [upper, lower] = at.Ann.y < at.Bob.y ? [ann, bob] : [bob, ann];
    await Promise.all([go(upper, 30, 9), go(lower, 30, 13.5)]);
    await go(ann, 52, ann === upper ? 8 : 14);
    await go(bob, 38, 11);
    await go(ann, 52, 11);
    const { x } = (await places(bob)).Bob;
    await go(ann, 44, 11);
    await until("both to see her upstairs", async () => (await places(ann)).Ann.isUp && (await places(bob)).Ann.isUp);
    await go(ann, 38.3, 11);
    assert.ok(!(await places(ann)).Bob.isUp && Math.abs((await places(bob)).Bob.x - x) < 0.1, "Bob was pushed");
    // The mouse is straight below, and the cannon points ahead.
    await ann.keyboard.press("KeyE");
    await wait(1200);
    await ann.mouse.move(450, 650);
    await until("the cannon to turn there, for both", async () => (await cannon(ann)).aim > 1.4 && (await cannon(bob)).aim > 1.4);
    // One click is one shot, however short it is, and a second one right after it isn't lost.
    const booms = async (count) => (await sounds(ann, "boom")) === count && (await sounds(bob, "boom")) === count;
    await ann.mouse.click(450, 650);
    await until("a shot, for both", () => booms(1));
    await wait(900);
    assert.equal((await cannon(ann)).shots, 2);
    await ann.keyboard.press("KeyR");
    await until("it to load, for both", async () => (await cannon(ann)).load > 0.5 && (await cannon(bob)).load > 0.5);
    await ann.mouse.click(450, 650);
    await until("all three to be back", async () => (await cannon(ann)).shots === 3 && (await cannon(bob)).shots === 3);
    assert.ok(await booms(1), "it shot while it was loading");
    await ann.mouse.click(450, 650);
    await ann.mouse.click(450, 650);
    await until("two more", () => booms(3));
    await wait(900);
    assert.equal((await cannon(ann)).shots, 1);
    await ann.keyboard.press("KeyR");
    await until("all three again", async () => (await cannon(ann)).shots === 3);
    await ann.mouse.down();
    await until("three, one after the other", () => booms(6));
    assert.ok((await cannon(ann)).shots === 0 && (await cannon(ann)).load > 0.8);
    await ann.mouse.up();
    // R in the bright part of the ring has all of them back at once, and stronger.
    const isRight = ({ load, right }) => load > 0 && load < right[0] && load > right[1];
    await until("the right moment", async () => isRight(await cannon(ann)));
    await ann.keyboard.press("KeyR");
    await until("three strong ones, for both", async () => (await cannon(ann)).isStrong && (await cannon(bob)).isStrong && (await cannon(bob)).shots === 3);
    // And too early, one waits for as long as ever.
    await ann.mouse.click(450, 650);
    await until("the shot", () => booms(7));
    await wait(700);
    await ann.keyboard.press("KeyR");
    await until("it to load again", async () => (await cannon(ann)).load > 0);
    await wait(400);
    await ann.keyboard.press("KeyR");
    await until("it to be missed, for both", async () => (await cannon(ann)).isMissed && (await cannon(bob)).isMissed);
    // Walking away is enough to leave it.
    await go(ann, 38.3, 13.5);
    await go(ann, 38.3, 11);
    await go(ann, 52, 11);
    assert.equal((await places(ann)).Ann.isUp, false);
  },

  async "at a gun, 1 to 4 make something else of it, which takes a while and forgets nothing"() {
    const ann = await person("swap", "Ann", "&lag=40"), bob = await person("swap", "Bob");
    await begin(ann);
    await until("Bob to be there", () => isStarted(bob));
    await change([ann, bob], (space, who) => {
      space.swarm = [];
      Object.assign(space.guns[1], { is_chosen: true });
      for (const gun of space.guns) gun.gatling = { ...gun.gatling, one: 2, two: 1, three: 0, is_full: false };
      Object.assign(who("Ann"), { x: 42, y: 18.5 });
      Object.assign(who("Bob"), { x: 21.5, y: 17.5 });
    });
    const makes = async (page) => (await run(page)).guns.map(({ make }) => make).join();
    // At the workstation there is nothing to change any more.
    await bob.keyboard.press("KeyE");
    await wait(400);
    assert.ok(!(await places(bob)).Bob.work && !(await bob.locator(".swap").count()));
    await ann.keyboard.press("KeyE");
    await ann.waitForSelector(".swap");
    await ann.keyboard.press("Digit3");
    await until("the lower gun to change, for both", async () => (await makes(ann)) === "0,2" && (await makes(bob)) === "0,2");
    const { swap } = (await run(ann)).guns[1], at = Date.now();
    assert.ok(swap > 0.5, `${swap} left`);
    await until("it to be ready, for both", async () => !(await run(ann)).guns[1].swap && !(await run(bob)).guns[1].swap);
    assert.ok(Date.now() - at > 1200, "it was ready at once");
    // The mouse goes through the row, so that one can aim and shoot there.
    const { x, y, width, height } = await ann.locator(".swap button").first().boundingBox();
    await ann.mouse.click(x + width / 2, y + height / 2);
    await wait(400);
    assert.equal(await makes(ann), "0,2");
    await ann.keyboard.press("Digit1");
    await until("it to be what it was", async () => (await makes(bob)) === "0,0");
    assert.deepEqual((await run(bob)).arms[0].steps, [2, 1, 0]);
    await ann.keyboard.press("KeyE");
    await until("it to be closed", async () => !(await ann.locator(".swap").count()));
  },

  async "a phone: at a gun, a finger changes what it is"() {
    const { page, finger, press } = await phone("swapphone");
    await change([page], (space, who) => {
      space.swarm = [];
      Object.assign(who("Ann"), { x: 42, y: 18.5 });
    });
    await until("the button", async () => (await page.locator(".use:not(.gone)").textContent()) === "Gun");
    await press();
    await page.waitForSelector(".swap");
    // Also while the other thumb aims
    await finger("touchStart", 1, 100, 600);
    await finger("touchMove", 1, 130, 640);
    await press(".swap button:nth-child(4)");
    await until("flames", async () => (await run(page)).guns[1].make === 3);
    await finger("touchEnd", 1);
    await press(".away");
    await until("it to be closed", async () => !(await page.locator(".swap").count()));
  },

  async "at the console, power moves for everyone, and a pulse of a sentinel takes some of it"() {
    const ann = await person("power", "Ann", "&lag=40"), bob = await person("power", "Bob");
    await begin(ann);
    await until("Bob to be there", () => isStarted(bob));
    await change([ann, bob], (space, who) => {
      space.swarm = [];
      space.mates = [{ id: who("Ann").id, role: "Engineer", talents: { one: 0, two: 0, three: 91, four: 0, mixed: 0 } }];
      Object.assign(who("Ann"), { x: 10.8, y: 17.2 });
      Object.assign(who("Bob"), { x: 34, y: 18 });
    });
    const sets = async (page) => (await run(page)).power.systems.map(({ set }) => set).join();
    await until("the engineer's bar", async () => (await sets(bob)) === "3,2,2");
    await ann.keyboard.press("KeyE");
    await ann.waitForSelector(".console");
    const { x } = (await places(ann)).Ann;
    for (let i = 0; i < 3; i++) await ann.keyboard.press("KeyA");
    await until("the guns to have nothing", async () => (await sets(ann)) === "0,4,3" && (await sets(bob)) === "0,4,3");
    assert.match(await ann.textContent(".console .system.off"), /GunsOff|Guns.*Off/);
    await until("Bob to see that they are off", () => bob.locator(".powers li.off[title=Guns]").count());
    await ann.locator(".console .system").nth(2).locator("button").last().click();
    await until("a bar for the shields", async () => (await sets(bob)) === "0,3,4");
    assert.ok(Math.abs((await places(ann)).Ann.x - x) < 0.1, "the keys moved her");
    // Her talents are those of this run, and not of the room, so the button isn't there. A sentinel comes, who is about to throw a pulse.
    await ann.keyboard.press("KeyE");
    await until("it to be closed", async () => !(await ann.locator(".console").count()));
    await change([ann, bob], (space) => {
      const ship = space.bodies.find(({ id }) => id === 64_000);
      space.swarm = [];
      space.fit.up = 0;
      space.bosses = [{ ...space.bosses[0], id: 90, kind: "Sentinel", is_timed: true, is_awake: true, x: ship.x + 95, y: ship.y, vx: 0, vy: 0, hull: 90_000, most: 90_000, act: 0, left: 220, place: 0, pulse: 91 }];
    });
    const shout = () => bob.evaluate(() => document.querySelector("main").textContent.includes("EMP!"));
    await until("the warning", shout);
    await until("the lights to go out", async () => (await sets(bob)) === "0,2,3" && (await run(bob)).power.dark > 0);
    await until("the bars to be back", async () => (await sets(bob)) === "0,3,4", 25_000);
  },

  async "a phone: up to the cannon, which points where the thumb does"() {
    const { page, finger, walk, press } = await phone("cannonphone");
    await walk(38, 14.5);
    await walk(52, 14);
    await walk(52, 11);
    await walk(38.3, 11);
    await until("the button", async () => (await page.locator(".use:not(.gone)").textContent()) === "Cannon");
    await press();
    await until("the trigger", async () => (await page.locator(".use:not(.gone)").textContent()) === "Shoot");
    const cannon = () => page.evaluate(() => (room.draw(performance.now()), room.space.cannon));
    await finger("touchStart", 1, 100, 600);
    await finger("touchMove", 1, 100, 540);
    await until("the cannon to point up", async () => Math.abs((await cannon()).aim + Math.PI / 2) < 0.05);
    await finger("touchEnd", 1);
    await press();
    await until("a shot", async () => (await cannon()).shots === 2);
    await until("the button to load", () => page.locator(".again:not(.gone)").count());
    await press(".again");
    await until("it to load", async () => (await cannon()).load > 0.5);
    // While it loads, the same button is for the right moment.
    await until("the right moment", () => page.locator(".again.now:not(.gone)").count());
    await press(".again");
    await until("all of them", async () => (await cannon()).isStrong && (await cannon()).shots === 3);
    assert.equal(await page.locator(".again:not(.gone)").count(), 0);
    await press(".away");
    await walk(52, 11);
    assert.equal((await places(page)).Ann.isUp, false);
  },

  async "a crate: lifted, thrown to someone else, carried to the workstation, and voted on, and a rail gun is heard"() {
    const ann = await person("crates", "Ann", "&lag=40"), bob = await person("crates", "Bob");
    await begin(ann);
    await until("the first crates", async () => (await run(bob))?.made === 2);
    await change([ann, bob], (space, who) => {
      space.guns[1].make = "Rail";
      space.bodies = space.bodies.filter(({ id }) => id <= CRATE);
      Object.assign(space.bodies.find(({ id }) => id === CRATE), { x: 21.5, y: 10 });
      Object.assign(who("Ann"), { x: 21.5, y: 11.8 });
      Object.assign(who("Bob"), { x: 32, y: 11.8 });
    });
    await ann.keyboard.press("KeyE");
    await until("her to have it, for both", async () => (await places(ann)).Ann.load === 1 && (await places(bob)).Ann.load === 1);
    // A click throws it to where the mouse is, and whoever has free hands there catches it.
    const [x, y] = await ann.evaluate(() => [innerWidth / 2 + 200, innerHeight / 2]);
    await ann.mouse.move(x, y);
    await ann.mouse.down();
    await ann.mouse.up();
    await until("Bob to catch it", async () => (await places(ann)).Bob.load === 1 && !(await places(ann)).Ann.load);
    // Down and up again
    await bob.keyboard.press("KeyE");
    await until("it to lie there", async () => !(await places(bob)).Bob.load && Boolean(await thing(bob, CRATE)));
    await wait(300);
    await bob.keyboard.press("KeyE");
    await until("him to have it again", async () => (await places(bob)).Bob.load === 1);
    await go(bob, 26, 17.5);
    await bob.keyboard.down("KeyA");
    for (const page of [ann, bob]) await page.waitForSelector(".card");
    await bob.keyboard.up("KeyA");
    assert.ok(!(await thing(bob, CRATE)), "it is still there");
    const { seconds, vote } = await run(ann);
    assert.ok(vote.station === 1 && vote.chosen === 0 && vote.cards.length === (await ann.locator(".card").count()));
    await wait(600);
    await ann.keyboard.press("Digit1");
    await until("Bob to see her vote", async () => (await bob.locator(".card").first().textContent()).includes("Ann"));
    assert.equal((await run(bob)).vote.chosen, 0);
    assert.equal((await run(bob)).seconds, seconds);
    await bob.locator(".card").first().click();
    await until("it to be chosen, for both", async () => (await run(ann)).vote.chosen === 1 && (await run(bob)).vote.chosen === 1);
    await until("it to go on", async () => (await run(ann)).seconds > seconds && !(await ann.locator(".cards").count()));
    // One hears it charge for as long as the button is down, and then the shot.
    await go(bob, 42, 18.5);
    await bob.keyboard.press("KeyE");
    await wait(400);
    assert.equal(await sounds(bob, "charge"), 0);
    await bob.mouse.move(450, 660);
    await bob.mouse.down();
    await until("it to charge", async () => (await sounds(bob, "charge")) > 0);
    await until("it to be full", async () => (await sounds(bob, "charged")) > 0);
    await bob.mouse.up();
    await until("the shot", async () => (await sounds(bob, "rail")) > 0);
  },

  async "steering the ship, and the map"() {
    const ann = await person("helm", "Ann", "&lag=40"), bob = await person("helm", "Bob");
    await begin(ann);
    await until("Bob to be there", () => isStarted(bob));
    await toHelm(bob);
    await bob.keyboard.press("KeyE");
    await until("Bob to steer", async () => (await places(ann)).Bob.work);
    for (const code of ["KeyW", "KeyD"]) await bob.keyboard.down(code);
    await until("it to turn and fly", async () => (await run(bob)).heading > 1 && Math.hypot((await thing(bob, 64_000)).vx, (await thing(bob, 64_000)).vy) > 8);
    for (const code of ["KeyW", "KeyD"]) await bob.keyboard.up(code);
    await wait(2000);
    const [from, there] = [await thing(ann, 64_000), await thing(bob, 64_000)], [hers, his] = [(await run(ann)).heading, (await run(bob)).heading];
    assert.ok(Math.abs(hers - his) < 0.01, JSON.stringify({ hers, his }));
    // It goes on by itself, the way it went when the engines stopped, and not where the bow has turned to since then.
    const way = Math.atan2(from.vy, from.vx);
    assert.ok(Math.hypot(from.vx, from.vy) > 5 && way > 0.05 && way < hers - 0.02 && Math.hypot(from.vx - there.vx, from.vy - there.vy) < 0.05, JSON.stringify({ from, there, hers }));
    // Everyone's map has uncovered the same, and nothing that the radar hasn't reached.
    const [map, hisMap] = await Promise.all([run(ann), run(bob)]);
    assert.ok(map.trail.length > 0 && map.trail.length === hisMap.trail.length && map.places.length === 6 && map.places.every((one) => !one.isKnown), JSON.stringify(map.places));
    // Whoever steers has a small one in the corner, with our ship in its middle, and nobody else does.
    const small = (page) => page.evaluate(() => {
      const canvas = document.querySelector("canvas"), wide = canvas.clientWidth, reach = Math.min(168, canvas.clientHeight * 0.3, (wide - Math.min(440, wide - 190)) / 2 - 16) / 2;
      return Math.min(...canvas.getContext("2d").getImageData((wide - 12 - reach + 1) * devicePixelRatio, (64 + reach) * devicePixelRatio, 1, 1).data);
    });
    assert.ok((await small(bob)) > 200 && (await small(ann)) < 200, "The small map is only at the helm");
    // Anyone can look at the map from anywhere, and still walk.
    const button = ann.locator("main > .map"), isOpen = async () => (await button.getAttribute("aria-pressed")) === "true";
    assert.equal(await isOpen(), false);
    await ann.keyboard.press("KeyM");
    assert.equal(await isOpen(), true);
    const { x } = (await places(ann)).Ann;
    await ann.keyboard.down("KeyA");
    await until("Ann to walk", async () => (await places(ann)).Ann.x < x - 0.5);
    await ann.keyboard.up("KeyA");
    await ann.keyboard.press("Escape");
    assert.equal(await isOpen(), false);
    await button.click();
    assert.equal(await isOpen(), true);
    await ann.keyboard.press("KeyM");
    assert.equal(await isOpen(), false);
  },

  async "the fight: a gun that hits, a boss with its name, a ship that gets hurt, and repair"() {
    const ann = await person("fight", "Ann", "&lag=40"), bob = await person("fight", "Bob");
    await begin(ann);
    // Right before the first boss
    await change([ann, bob], (space, who) => {
      space.time = 5990;
      space.hull = 500;
      Object.assign(who("Ann"), { x: 42, y: 18.5 });
      Object.assign(who("Bob"), { x: 7, y: 11 });
    });
    const bar = (page) => page.evaluate(() => parseFloat(document.querySelector(".health i").style.width));
    for (const page of [ann, bob]) await until("the bar to show it", async () => (await bar(page)) > 20 && (await bar(page)) <= 50);
    assert.match(await ann.textContent(".top b"), /^5:0\d$/);
    for (const page of [ann, bob]) await until("the raider's name", () => page.evaluate(() => /Raider/.test(document.querySelector("main").textContent)));
    await ann.keyboard.press("KeyE");
    await wait(300);
    // Wherever the nearest one on her side is, until some are gone, and it was too hot once.
    let wasJammed = false;
    await ann.mouse.move(450, 640);
    await ann.mouse.down();
    await until("her to kill some and the gun to get too hot", async () => {
      const { guns, swarm, bosses, score } = await run(ann), foe = [...bosses, ...swarm].filter(({ y }) => y > 24).sort((a, b) => Math.hypot(a.x - 42, a.y - 23) - Math.hypot(b.x - 42, b.y - 23))[0];
      if (foe) {
        const way = Math.atan2(foe.y - 23.5, foe.x - 42);
        await ann.mouse.move(450 + Math.cos(way) * 250, 350 + Math.max(0.2, Math.sin(way)) * 250 + 40);
      }
      wasJammed ||= guns[1].isJammed;
      return wasJammed && score.kills > 0;
    }, 60_000);
    await ann.mouse.up();
    assert.ok(Math.abs((await run(bob)).score.kills - (await run(ann)).score.kills) <= 1);
    // And Bob gets back what they lose.
    await go(bob, 3.4, 11);
    const before = await run(bob);
    await bob.keyboard.press("KeyE");
    await until("Bob to repair", async () => (await places(ann)).Bob.work);
    await wait(4000);
    const after = await run(bob);
    assert.ok(after.hull > 0 && before.hull < 1000, JSON.stringify([before.hull, after.hull]));
  },

  async "scrap comes in when the ship is near, and makes it better, and all seven kinds of small ones are drawn"() {
    const ann = await person("scrap", "Ann");
    await begin(ann);
    await change([ann], (space) => {
      const ship = space.bodies.find(({ id }) => id === 64_000);
      space.time = 1200 * 18;
      space.scraps = [{ id: 1, x: ship.x, y: ship.y + 30, worth: 20, left: 60 }, { id: 2, x: ship.x + 500, y: ship.y, worth: 9, left: 60 }];
      space.swarm = ["Tick", "Mine", "Skiff", "Shieldback", "Clinger", "Brood", "Spitter"].map((breed, i) => ({ id: i, breed, x: ship.x - 100 + i * 40, y: ship.y - 90, vx: 0, vy: 0, hull: 900, does: "Fly", left: 90, angle: 0 }));
    });
    await until("the level to go up", async () => (await ann.textContent(".level b")) === "2");
    const { scrap, level, scraps, swarm, fit } = await run(ann);
    assert.ok(scrap >= 20 && level === 1 && fit.mostHull === 1025, JSON.stringify([scrap, level, fit]));
    assert.ok(scraps.some(({ id }) => id === 2), "what is far away came too");
    assert.ok(new Set(swarm.map(({ breed }) => breed)).size >= 6);
    // Off on the map
    await ann.keyboard.press("KeyM");
    await wait(300);
  },

  async "power-ups: whoever steers flies through one, and everyone sees what the ship has, for as long as it works"() {
    const [ann, bob] = [await person("drums", "Ann"), await person("drums", "Bob")];
    await begin(ann);
    await until("Bob to be on board", () => isStarted(bob));
    await change([ann, bob], (space, who) => {
      const ship = space.bodies.find(({ id }) => id === 64_000);
      space.time = 60;
      space.hull = 500;
      Object.assign(ship, { angle: 0, spin: 0, vx: 0, vy: 0 });
      Object.assign(who("Ann"), { x: 69, y: 11 });
      space.boosts = ["Speed", "Damage", "Heal", "Magnet"].map((kind, i) => ({ id: 100 + i, kind, x: ship.x + 95 + (i % 2) * 12, y: ship.y - 6 + i * 4, left: 50 }));
    });
    const chips = (page) => page.evaluate(() => [...document.querySelectorAll(".lifts li:not(.gone)")].map((one) => one.textContent).join());
    assert.equal(await chips(bob), "");
    assert.equal((await run(bob)).boosts.length, 4);
    await ann.keyboard.press("KeyE");
    await until("Ann to steer", async () => (await places(bob)).Ann.work);
    await ann.keyboard.down("KeyW");
    // The ones that work for a while are all there at some moment, and the hull is patched.
    for (const page of [ann, bob]) await until("all of them to show", async () => (await chips(page)) === "Speed,Damage,Repair,Magnet");
    await ann.keyboard.up("KeyW");
    const { boosts, hull, lifts } = await run(bob);
    assert.ok(!boosts.some(({ id }) => id >= 100) && hull >= 600 && lifts[0] > 0 && lifts[1] > 0 && lifts[3] > 0, JSON.stringify([boosts, hull, lifts]));
    // On the map, and at the edge of the screen
    await ann.keyboard.press("KeyM");
    await until("it to be over", async () => (await chips(ann)) === "", 20_000);
  },

  async "a pilot throws the ship aside with Space, and opens a wormhole on the map"() {
    const [ann, bob] = [await person("jets", "Ann", "&lag=40"), await person("jets", "Bob")];
    await begin(ann);
    await until("Bob to be on board", () => isStarted(bob));
    await change([ann, bob], (space, who) => {
      Object.assign(space.bodies.find(({ id }) => id === 64_000), { x: 0, y: 0, angle: 0, spin: 0, vx: 0, vy: 0 });
      Object.assign(who("Ann"), { x: 69, y: 11 });
      Object.assign(space, { time: 60, swarm: [] });
      space.mates = [{ id: who("Ann").id, role: "Pilot", talents: { one: 91, two: 11, three: 0, four: 0, mixed: 0 } }];
    });
    await ann.keyboard.press("KeyE");
    await until("Ann to steer", async () => (await places(bob)).Ann.work);
    // To where the mouse is, and with a key, to that side.
    await ann.mouse.move(400, 60);
    await ann.keyboard.press("Space");
    for (const page of [ann, bob]) await until("the ship to be further up", async () => Math.abs((await thing(page, 64_000)).y + 49) < 1);
    await ann.keyboard.down("KeyD");
    await ann.keyboard.press("Space");
    await ann.keyboard.up("KeyD");
    await until("the ship to be back", async () => Math.abs((await thing(bob, 64_000)).y) < 12);
    // Whoever doesn't steer only looks at the map.
    const { width, height } = await ann.evaluate(() => document.querySelector("canvas").getBoundingClientRect());
    const click = async (page) => { await page.keyboard.press("KeyM"); await page.mouse.click(width / 2 + 100, height / 2 + 45); };
    await click(bob);
    await wait(500);
    assert.equal((await run(bob)).helm.opens, 0);
    await click(ann);
    for (const page of [ann, bob]) await until("the ship to come out somewhere else", async () => (await thing(page, 64_000)).x > 300);
    assert.equal(await ann.locator("main > .map").getAttribute("aria-pressed"), "false");
    const [hers, his] = [await thing(ann, 64_000), await thing(bob, 64_000)];
    assert.ok(Math.hypot(hers.x - his.x, hers.y - his.y) < 0.5 && (await run(ann)).helm.night < 0.5, JSON.stringify({ hers, his }));
  },

  async "the autobrake: X stops the ship for everyone, also when nobody steers, and X again lets it drift"() {
    const [ann, bob] = [await person("autobrake", "Ann", "&lag=40"), await person("autobrake", "Bob")];
    await begin(ann);
    await until("Bob to be on board", () => isStarted(bob));
    const fly = () => change([ann, bob], (space, who) => {
      Object.assign(space.bodies.find(({ id }) => id === 64_000), { x: 0, y: 0, angle: 0, spin: 0, vx: 12, vy: 9 });
      Object.assign(who("Ann"), { x: 69, y: 11 });
      Object.assign(space, { time: 60, swarm: [] });
    });
    const speed = async (page) => { const { vx, vy } = await thing(page, 64_000); return Math.hypot(vx, vy); };
    await fly();
    await ann.keyboard.press("KeyE");
    await until("Ann to steer", async () => (await places(bob)).Ann.work);
    await wait(500);
    assert.ok(Math.abs((await speed(bob)) - 15) < 0.1, "it slowed down by itself");
    await ann.keyboard.press("KeyX");
    await until("the autobrake to be on", async () => (await run(bob)).helm.isAuto);
    // It goes on without her.
    await ann.keyboard.press("KeyE");
    for (const page of [ann, bob]) await until("the ship to stand still", async () => (await speed(page)) < 0.01);
    await ann.keyboard.press("KeyE");
    await until("Ann to steer again", async () => (await places(bob)).Ann.work);
    await ann.keyboard.down("KeyW");
    await until("the ship to fly", async () => (await speed(bob)) > 8);
    await ann.keyboard.press("KeyX");
    await until("the autobrake to be off", async () => !(await run(bob)).helm.isAuto);
    await ann.keyboard.up("KeyW");
    // Until his page has glided to the right speed. In the time after that, the brakes would take 5 of it.
    await wait(800);
    const before = await speed(bob);
    await wait(500);
    const after = await speed(bob);
    assert.ok(before > 8 && Math.abs(after - before) < 0.5, `it went from ${before} to ${after}`);
  },

  async "a phone with a pilot: a button throws the ship aside, and a finger on the map opens the wormhole"() {
    const { page, finger } = await phone("pads");
    await change([page], (space, who) => {
      Object.assign(space.bodies.find(({ id }) => id === 64_000), { x: 0, y: 0, angle: 0, spin: 0, vx: 0, vy: 0 });
      Object.assign(who("Ann"), { x: 69, y: 11 });
      Object.assign(space, { time: 60, swarm: [] });
      space.mates = [{ id: who("Ann").id, role: "Pilot", talents: { one: 1, two: 11, three: 0, four: 0, mixed: 0 } }];
    });
    await page.keyboard.press("KeyE");
    await until("Ann to steer", async () => (await places(page)).Ann.work);
    const ship = () => thing(page, 64_000), middle = async (what) => { const { x, y, width, height } = await page.locator(what).boundingBox(); return [x + width / 2, y + height / 2]; };
    // Any touch tells the page that there is a finger.
    await finger("touchStart", 1, 100, 600);
    await finger("touchEnd", 1);
    await until("the button", () => page.locator(".again:not(.gone)").count());
    await finger("touchStart", 1, ...(await middle(".again")));
    await finger("touchEnd", 1);
    await until("the ship to be thrown aside", async () => Math.abs((await ship()).y) > 45);
    await page.tap(".map");
    const { width, height } = await page.evaluate(() => document.querySelector("canvas").getBoundingClientRect());
    await finger("touchStart", 1, width / 2, height / 2 + 45);
    await finger("touchMove", 1, width / 2 - 70, height / 2 + 45);
    await wait(300);
    assert.equal((await run(page)).helm.opens, 0);
    await finger("touchEnd", 1);
    await until("the ship to come out somewhere else", async () => (await ship()).x < -300);
  },

  async "a lost run and a won one end with a scoreboard, and go on the leaderboard, which a restart keeps"() {
    const ann = await person("ends", "Ann");
    const isEnding = async (isWon, points, sum) => {
      await until("the ending", () => ann.isVisible(`.ending.${isWon ? "won" : "lost"}`));
      assert.match(await ann.textContent(".ending p"), /^\d+:\d\d · \d+ kills? · \d+ boss(es)?$/);
      if (process.env.SHOT) await ann.screenshot({ path: process.env.SHOT.replace(".", isWon ? "-won." : "-lost.") });
      // The scoreboard stays until she goes on.
      await until("the scoreboard", () => ann.isVisible(`.tally.${isWon ? "won" : "lost"}`));
      assert.equal(await ann.textContent(".tally tbody th"), "Ann");
      for (const [where, what] of [[".tally .points", points], [".tally .sum", sum]]) {
        const text = await ann.textContent(where);
        assert.ok(what instanceof RegExp ? what.test(text) : what === text, text);
      }
      await ann.click("text=Leaderboard");
      await until("her run on it", () => ann.isVisible(".best-runs .ours"));
      if (process.env.SHOT) await ann.screenshot({ path: process.env.SHOT.replace(".", "-best.") });
      await ann.keyboard.press("Escape");
      await ann.click("text=To the lobby");
      await until("the lobby", () => ann.isVisible(".lobby"));
    };
    await begin(ann);
    await change([ann], (space) => {
      Object.assign(space, { time: 3000, hull: 1 });
      // Without any points, a run doesn't count.
      Object.assign(space.score, { kills: 7, extra: 3 });
      Object.assign(space.bodies.find(({ id }) => id === 64_000), { x: 1700, y: 0 });
    });
    // The multiplier breaks, and only what the kills gave is left.
    await until("the multiplier to be lost", () => ann.isVisible(".times.lost"));
    await isEnding(false, "70 points", "x1.3 lost with the ship");
    await begin(ann);
    // The last one, nearly beaten, right in front of the gun
    await change([ann], (space) => (space.time = 29_995));
    await until("the leviathan", async () => (await run(ann)).bosses.some(({ kind }) => kind === "leviathan"));
    await change([ann], (space, who) => {
      const ship = space.bodies.find(({ id }) => id === 64_000);
      Object.assign(space.bosses.find(({ kind }) => kind === "Leviathan"), { hull: 1, ring: 100, way: Math.PI / 2, x: ship.x, y: ship.y + 100, vx: -28, vy: 0 });
      Object.assign(ship, { vx: 0, vy: 0, angle: 0, spin: 0 });
      Object.assign(who("Ann"), { x: 42, y: 18.5 });
      space.swarm = [];
      Object.assign(space.score, { kills: 1000, extra: 5 });
    });
    assert.deepEqual([await ann.textContent(".earned"), await ann.textContent(".times strong")], ["10,000", "x1.5"]);
    await ann.keyboard.press("KeyE");
    await ann.mouse.move(450, 660);
    await ann.mouse.down();
    await until("it to be beaten", async () => (await run(ann))?.over > 0, 30_000);
    await until("the multiplier to go into the points", () => ann.isVisible(".times.won"));
    // The leviathan gave 0.2 more. Others may be shot meanwhile.
    await isEnding(true, /^1[78],\d{3} points$/, /^10,\d{3} x1\.7$/);
    const best = async () => JSON.parse((await get("/best")).body).runs.filter(({ crew }) => crew[0] === "Ann").map((run) => [run.is_won, run.points > 1000]);
    assert.deepEqual(await best(), [[true, true], [false, false]]);
    assert.equal(await stop("SIGTERM"), 0);
    await start();
    assert.deepEqual(await best(), [[true, true], [false, false]]);
  },

  async "a stoker keeps levels and talents, over a restart and on another device"() {
    const ann = await person("stoker", "Ann");
    const career = (page) => page.evaluate(() => room.stoker?.careers[2]);
    await ann.evaluate(() => (room.pickRole(2), room.pickTalents(2, [1, 0, 0, 0, 0])));
    await until("her role", () => ann.evaluate(() => room.people[0].role === 2 && room.stoker.role === 2));
    // No points yet
    assert.deepEqual((await career(ann)).talents, [0, 0, 0, 0, 0]);
    assert.ok(!readdirSync(data).includes("stokers"));
    await begin(ann);
    await change([ann], (space) => {
      Object.assign(space, { time: 3000, hull: 1 });
      space.score.kills = 9500;
      Object.assign(space.bodies.find(({ id }) => id === 64_000), { x: 1700, y: 0 });
    });
    await until("her levels", async () => (await career(ann)).level >= 3, 30_000);
    await ann.evaluate(() => room.pickTalents(2, [0, 11, 0, 0, 0]));
    await until("her talents", async () => (await career(ann)).talents[1] === 11);
    const { xp } = await career(ann);
    assert.equal(await stop("SIGKILL"), null);
    await start();
    await until("her to be back", () => ann.evaluate(() => room.online));
    assert.deepEqual([(await career(ann)).xp, (await career(ann)).talents], [xp, [0, 11, 0, 0, 0]]);

    // Someone else has nothing of that, until they open her private link. The one who has got somewhere is asked.
    const phone = await person("stoker", "Phone");
    assert.equal((await career(phone)).xp, 0);
    const key = await ann.evaluate(() => localStorage.getItem("stoker of Ann"));
    await phone.goto(`${SITE}/?name=Phone#stoker=${key}`);
    await until("the same stoker", () => phone.evaluate((xp) => window.room?.stoker?.careers[2].xp === xp, xp).catch(() => false));
    assert.ok(!phone.url().includes(key));
    // What one changes, the other sees.
    await phone.evaluate(() => room.pickTalents(2, [0, 0, 0, 0, 0]));
    await until("Ann to see it", async () => (await career(ann)).talents[1] === 0);
    await ann.goto(`${SITE}/?name=Ann#stoker=${"b".repeat(24)}`);
    await ann.click("text=Keep mine");
    await until("still hers", () => ann.evaluate((xp) => window.room?.stoker?.careers[2].xp === xp, xp).catch(() => false));
  },

  async "a door slides open for whoever comes, once, and is heard"() {
    const ann = await person("doors", "Ann");
    await begin(ann);
    await until("Ann to be there", () => isStarted(ann));
    await go(ann, 38, 14.2);
    await go(ann, 50, 13);
    await wait(1200);
    const heard = () => sounds(ann, "door");
    const before = await heard();
    await go(ann, 55, 11);
    assert.equal(await heard(), before + 1);
    // It stays open while she is there, and shuts behind her.
    await wait(1000);
    assert.equal(await heard(), before + 1);
    await go(ann, 66, 11);
    await until("the door to shut", async () => (await heard()) === before + 2);
  },

  async "steps and hands are heard, and only from nearby"() {
    const ann = await person("sounds", "Ann"), bob = await person("sounds", "Bob");
    await bob.click(".lobby");
    await begin(ann);
    await until("both to be there", async () => (await isStarted(ann)) && (await isStarted(bob)));
    await toRack(ann);
    const steps = await sounds(ann, "step");
    assert.ok(steps > 3, `${steps} steps`);
    // Who stands still is not heard.
    await wait(300);
    const still = await sounds(ann, "step");
    await wait(500);
    assert.equal(await sounds(ann, "step"), still);
    await ann.keyboard.press("KeyE");
    await until("Ann to take it", async () => (await sounds(ann, "take")) === 1);
    await ann.keyboard.press("KeyE");
    await until("Ann to let go", async () => (await sounds(ann, "drop")) === 1);
    // Bob goes far away, and hears himself but not her.
    await go(bob, 20, 11);
    await go(bob, 7, 11);
    await wait(300);
    const bobs = await sounds(bob, "step");
    assert.ok(bobs > 3, `${bobs} steps`);
    await go(ann, 49, 6);
    assert.equal(await sounds(bob, "step"), bobs);
  },

  async "the recordings of the guns are there, and can be played"() {
    const page = await open("/");
    const all = await page.evaluate(async () => {
      const { CLIPS } = await import("./sound.js"), on = new OfflineAudioContext(1, 1, 44100);
      return Promise.all(CLIPS.map(async (name) => {
        const answer = await fetch(`sound-${name}.mp3`), kind = answer.headers.get("Content-Type");
        return { name, kind, long: (await on.decodeAudioData(await answer.arrayBuffer())).duration };
      }));
    });
    assert.ok(all.length > 0);
    for (const { name, kind, long } of all) assert.ok(kind === "audio/mpeg" && long > 0.1, `${name}: ${kind}, ${long} s`);
    // What goes round has to be long enough for it.
    assert.ok(all.find((one) => one.name === "flame").long > 4.2);
    assert.ok(all.find((one) => one.name === "gatling").long > 2.91);
    assert.ok(all.find((one) => one.name === "thrust").long > 9.2);
    assert.ok(all.find((one) => one.name === "charge").long > 1.04);
    assert.ok(all.find((one) => one.name === "engine").long > 10.81);
  },

  async "the volume, with a finger and with keys, is remembered"() {
    const { page } = await phone("volume"), slider = page.getByLabel("Sounds"), music = page.getByLabel("Music"), guns = page.getByRole("slider", { name: "Guns", includeHidden: true });
    assert.equal(await slider.isVisible(), false);
    await page.tap(".volume button");
    const { x, y, width, height } = await slider.boundingBox();
    await page.touchscreen.tap(x + width - 4, y + height / 2);
    assert.equal(await slider.inputValue(), "100");
    assert.ok((await sounds(page, "take")) > 0);
    // The weapons and the music have their own.
    const arms = await guns.boundingBox();
    await page.touchscreen.tap(arms.x + arms.width - 4, arms.y + arms.height / 2);
    assert.equal(await guns.inputValue(), "100");
    assert.ok((await sounds(page, "shell")) > 0);
    assert.equal(await music.inputValue(), "50");
    const other = await music.boundingBox();
    await page.touchscreen.tap(other.x + 4, other.y + other.height / 2);
    assert.equal(await music.inputValue(), "0");
    assert.equal(await slider.inputValue(), "100");
    // The arrow keys are for the slider while it has the focus, and then for the ship again.
    const before = (await places(page)).Ann;
    await slider.focus();
    for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowLeft");
    assert.equal(await slider.inputValue(), "0");
    await wait(200);
    assert.ok(Math.abs((await places(page)).Ann.x - before.x) < 0.1);
    await page.touchscreen.tap(200, 500);
    assert.equal(await slider.isVisible(), false);
    await page.reload();
    await until("the page to be back", () => page.evaluate(() => window.room?.isStarted));
    assert.equal(await slider.inputValue(), "0");
    assert.equal(await music.inputValue(), "0");
    assert.equal(await guns.inputValue(), "100");
  },

  async "each fight has its music, which begins before it, and the lobby has some too"() {
    const ann = await person("music", "Ann"), plays = (name) => until(`the music of ${name}`, () => ann.evaluate(async (name) => (await import("./music.js")).playing()?.name === name, name));
    await ann.click(".lobby");
    await plays("menu");
    await begin(ann);
    await plays("calm");
    // Ten seconds before the raider
    await change([ann], (space) => (space.time = 290 * 20));
    await ann.mouse.click(300, 300);
    await plays("raider");
    assert.ok((await ann.evaluate(() => room.space.seconds)) < 300);
    // What is to be heard at other times
    const scenes = await ann.evaluate(async () => {
      const { sceneOf } = await import("./music.js"), boss = (kind, isTimed, isAwake = true) => ({ kind, isTimed, isAwake, hull: 1 });
      return [[10], [100, [boss("maw", false)]], [103], [120], [280], [290], [310, [boss("raider", true)]], [400, [boss("raider", true), boss("nest", false)]], [595, [boss("raider", true)]], [1497], [1500.2], [1600, [boss("maw", true), boss("leviathan", true)]], [1700, [], 1]]
        .map(([seconds, bosses = [], over = 0]) => sceneOf({ seconds, bosses, over })[0]);
    });
    assert.deepEqual(scenes, ["calm", "guard", "guard", "calm", "calm", "raider", "raider", "raider", "sentinel", null, "leviathan", "leviathan", null]);
    const all = await ann.evaluate(async () => {
      const { TRACKS } = await import("./music.js"), on = new OfflineAudioContext(2, 1, 44100);
      return Promise.all(Object.values(TRACKS).flatMap(({ files, round }) => files.map(async (file) => ({ file, round, long: (await on.decodeAudioData(await (await fetch(`music-${file}.mp3`)).arrayBuffer())).duration }))));
    });
    assert.equal(all.length, 9);
    for (const { file, round, long } of all) assert.ok(round ? long > round[1] + 0.1 && long < round[1] + 0.4 : long > 100, `${file}: ${long} s`);
  },

  async "a lost connection, a reload and a copy of the tab"() {
    const ann = await person("lost", "Ann"), bob = await person("lost", "Bob");
    await begin(ann);
    await until("Bob to be there", () => isStarted(bob));
    await bob.keyboard.down("KeyS");
    await wait(400);
    await bob.keyboard.up("KeyS");
    await wait(2000);
    const { x, y } = (await places(ann)).Bob;
    const isSame = async () => {
      const one = (await places(ann)).Bob;
      return Math.hypot(one.x - x, one.y - y) < 0.1;
    };
    await bob.reload();
    await until("Bob to be back", () => bob.evaluate(() => window.room?.isStarted));
    assert.equal(await names(ann), "Ann,Bob");
    assert.ok(await isSame(), "Bob got another place");
    // Closed for good: the place stays for a while, and nobody is there.
    const pass = await bob.evaluate(() => sessionStorage.getItem("pass"));
    await bob.goto("about:blank");
    await until("Ann to see that Bob is away", async () => (await names(ann)) === "Ann,Bob?");
    const again = await open("/health");
    await again.evaluate((pass) => sessionStorage.setItem("pass", pass), pass);
    await again.goto(`${SITE}/?name=Bob#lost`);
    await until("Bob to be back once more", async () => (await names(ann)) === "Ann,Bob");
    assert.ok(await isSame(), "Bob lost the place");
    // The same tab twice: the last one wins, and the other one says so and doesn't fight for it.
    const copy = await open("/health");
    await copy.evaluate((pass) => sessionStorage.setItem("pass", pass), pass);
    await copy.goto(`${SITE}/?name=Bob#lost`);
    await until("the first one to be told", () => again.isVisible("text=open in another tab"));
    await wait(1000);
    assert.equal(await copy.evaluate(() => room.online), true);
    assert.equal(await names(ann), "Ann,Bob");
  },

  async "everyone's network is gone for a while: the run waits, and everyone gets their place back"() {
    // Something in between that stops passing things on, without closing anything, as when a phone has no signal.
    const wires = new Set();
    let isCut = false;
    const between = net.createServer((near) => {
      const far = net.connect(Number(ADDRESS.split(":")[1]), "127.0.0.1");
      wires.add(near).add(far);
      for (const [from, to] of [[near, far], [far, near]]) {
        from.on("data", (data) => isCut || to.write(data));
        from.on("error", () => {});
        from.on("close", () => isCut || to.destroy());
      }
    });
    between.listen(0, "127.0.0.1");
    await once(between, "listening");
    const site = `http://127.0.0.1:${between.address().port}`, crew = [];
    try {
      for (const name of ["Ann", "Bob"]) {
        const page = await open("/health");
        await page.goto(`${site}/?name=${name}#cut`);
        await until(`${name} to connect`, () => page.evaluate(() => window.room?.online));
        crew.push(page);
      }
      const [ann, bob] = crew, seconds = (page) => page.evaluate(() => (room.draw(performance.now()), room.space?.seconds ?? 0));
      await begin(ann);
      await until("Bob to be there", () => isStarted(bob));
      await go(ann, 34, 13);
      const was = (await places(ann)).Ann, from = await seconds(ann);
      isCut = true;
      const cutAt = Date.now();
      for (const page of crew) await until("them to notice", () => page.isVisible("text=Connecting…"));
      await until("a while to pass", () => Date.now() - cutAt > 14_000);
      isCut = false;
      for (const wire of wires) wire.destroy();
      for (const page of crew) await until("them to be back", () => page.evaluate(() => room.online && room.people.every((one) => one.here)));
      await wait(300);
      assert.equal(await names(ann), "Ann,Bob");
      const took = (await seconds(ann)) - from, now = (await places(ann)).Ann;
      assert.ok(took < 9, `The ship went on for ${took} s without anyone`);
      assert.ok(Math.hypot(now.x - was.x, now.y - was.y) < 1, "Ann got another place");
    } finally {
      isCut = false;
      for (const wire of wires) wire.destroy();
      between.close();
    }
  },

  async "everyone closes the page: the run is paused, and the first screen leads back to it"() {
    const ann = await open("/");
    await ann.fill("#name", "Ann");
    await ann.keyboard.press("Enter");
    await ann.waitForSelector(".lobby");
    assert.equal(await ann.locator(".back").isVisible(), false);
    const code = new URL(ann.url()).hash.slice(1), said = async () => JSON.parse((await get(`/game/${code}`)).body);
    assert.equal(await said(), null);
    await begin(ann);
    await until("the ship", () => isStarted(ann));
    await go(ann, 34, 13);
    assert.deepEqual(await said(), { names: ["Ann"] });
    const you = await ann.evaluate(() => room.you), seconds = (page) => page.evaluate(() => (room.draw(performance.now()), room.space?.seconds ?? 0));
    const from = await seconds(ann);
    await ann.close();
    await until("nobody to be on board", async () => (await said()).names.length === 0);
    await wait(3000);
    // The same browser, in a new tab, without the code
    const tab = await ann.context().newPage();
    pages.push(tab);
    tab.problems = [];
    await tab.goto(SITE);
    await tab.waitForSelector("text=Your game is paused");
    await tab.click("text=Rejoin");
    await until("Ann to be back", () => tab.evaluate(() => window.room?.isStarted).catch(() => false));
    await until("her to see the ship", () => seconds(tab));
    assert.equal(new URL(tab.url()).hash, `#${code}`);
    assert.equal(await tab.evaluate(() => room.you), you);
    assert.ok(Math.abs((await places(tab)).Ann.x - 34) < 1);
    assert.ok((await seconds(tab)) - from < 2.5, "The ship went on without her");
    // The link alone is enough too, and a second tab next to it is somebody else.
    await tab.close();
    const link = await ann.context().newPage();
    pages.push(link);
    link.problems = [];
    await link.goto(`${SITE}/#${code}`);
    await until("Ann to be back by the link", () => link.evaluate(() => window.room?.isStarted));
    assert.equal(await link.evaluate(() => room.you), you);
    const second = await ann.context().newPage();
    pages.push(second);
    second.problems = [];
    await second.goto(`${SITE}/#${code}`);
    await until("a second one", async () => (await names(link)) === "Ann,Ann 2");
  },

  async "a hidden tab doesn't keep pushing"() {
    const ann = await person("hidden", "Ann"), bob = await person("hidden", "Bob");
    await begin(ann);
    await until("Bob to be there", () => isStarted(bob));
    await bob.keyboard.down("KeyD");
    await until("Bob to move", async () => (await places(ann)).Bob?.vx > 1);
    // No more frames, as in a tab that somebody switched away from.
    await bob.evaluate(() => (window.requestAnimationFrame = () => 0));
    await wait(3500);
    assert.ok(Math.abs((await places(ann)).Bob.vx) < 0.05, "Bob is still pushing");
  },

  async "a full room"() {
    const all = [];
    for (let i = 0; i < 6; i++) {
      const socket = new WebSocket(SITE.replace("http", "ws") + "/live");
      socket.binaryType = "arraybuffer";
      await once(socket, "open");
      const text = (text) => [text.length, ...Buffer.from(text)];
      const answer = once(socket, "message");
      socket.send(Uint8Array.from([70, 0, ...text("full"), ...text(`p${i}`), ...text(`pass${i}`), ...text("")]));
      // Welcome, with a number.
      assert.deepEqual([...new Uint8Array((await answer)[0].data)], [70, 0, i + 1]);
      all.push(socket);
    }
    const late = await open("/?name=Late#full");
    await until("Late to be told", () => late.isVisible("text=This room is full"));
    all[0].close();
    await wait(300);
    await late.click("text=Try again");
    await until("Late to get in", () => late.isVisible(".lobby"));
    for (const socket of all) socket.close();
  },

  async "a page from another version loads itself again"() {
    const page = await open("/health");
    // The first time, the page has a module that says another version than the server.
    let loads = 0;
    await page.route("**/live.js", async (route) => {
      const response = await route.fetch(), body = await response.text();
      await route.fulfill({ response, body: loads++ ? body : body.replace("socket.send(bytes)", "socket.send((bytes[0]++, bytes))").replace("new Uint8Array(data)]", "new Uint8Array(data).fill(99, 0, 1)]") });
    });
    await page.goto(`${SITE}/?name=Old#version`);
    await until("the page to load again", () => loads === 2);
    await until("it to connect", () => page.evaluate(() => window.room?.online).catch(() => false));
  },

  async "a phone: a stick to run, and one button for what is near"() {
    const { page, finger, walk, press } = await phone("phone");
    const me = async () => (await places(page)).Ann, button = page.locator(".use:not(.gone)"), says = async () => ((await button.count()) ? button.textContent() : "");
    await walk(36, 8);
    assert.equal(await says(), "", "a button with nothing near");
    // An extinguisher, which the large button takes. Then that sprays, and the small one puts it down.
    await walk(45, 6);
    await walk(49, 3.2);
    await until("the button to come", async () => (await says()) === "Take");
    await press();
    await until("the button to say Spray", async () => (await says()) === "Spray");
    await walk(47, 7);
    assert.ok(await hasIt(page, CAN), "the button didn't hold it");
    await press(".away");
    await until("it to be let go", async () => !(await me()).grab);
    // To the upper gun, and it shoots while the button is down.
    await walk(42, 7);
    await walk(42, 3.4);
    await until("the gun", async () => (await says()) === "Gun");
    await press();
    await until("Ann to be at the gun", () => page.locator(".away:not(.gone)").count());
    const heat = () => page.evaluate(() => room.space.guns[0].heat);
    const { x, y } = await page.locator(".use").boundingBox();
    await wait(400);
    assert.equal(await heat(), 0, "it shoots by itself");
    await finger("touchStart", 2, x + 50, y + 50);
    await until("the gun to get hot", async () => (await heat()) > 0.1);
    assert.equal(await sounds(page, "echo"), 0);
    await finger("touchEnd", 2);
    await until("it to be heard as it stops", async () => (await sounds(page, "echo")) === 1);
    // With the stick, it turns the way that the thumb goes.
    const aim = () => page.evaluate(() => room.space.guns[0].aim), before = await aim();
    await finger("touchStart", 1, 100, 600);
    await finger("touchMove", 1, 160, 600);
    await until("the gun to turn", async () => (await aim()) > before + 0.2);
    await finger("touchEnd", 1);
    await press(".away");
    await until("Ann to leave", async () => !(await me()).work);
    // The map has a button of its own.
    await page.tap("main > .map");
    assert.equal(await page.getAttribute("main > .map", "aria-pressed"), "true");
    await page.tap("main > .map");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  },

  async "a phone with an extinguisher: the large button sprays while it is held, and the small one puts it down"() {
    const { page, finger, walk, press } = await phone("foamy");
    const says = async (which) => ((await page.locator(`${which}:not(.gone)`).count()) ? page.textContent(which) : ""), left = async () => (await thing(page, CAN)).breath;
    await walk(36, 8);
    await walk(45, 6);
    await walk(49, 3.2);
    await until("the button to say Take", async () => (await says(".use")) === "Take");
    await press();
    await until("both buttons", async () => (await says(".use")) === "Spray" && (await says(".away")) === "Drop");
    await walk(47, 6);
    assert.equal(await left(), 1);
    const { x, y, width, height } = await page.locator(".use").boundingBox();
    await finger("touchStart", 2, x + width / 2, y + height / 2);
    await until("foam", async () => (await left()) < 0.8);
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    await finger("touchEnd", 2);
    await wait(300);
    const rest = await left();
    await wait(400);
    assert.equal(await left(), rest, "it goes on without a finger");
    await press(".away");
    await until("it to be down", async () => (await says(".use")) === "Take" && (await says(".away")) === "");
  },

  async "a phone with a crate: the large button throws it into a station, and a tap votes"() {
    const { page, finger, walk, press } = await phone("tossing");
    await change([page], (space, who) => {
      Object.assign(space.bodies.find(({ id }) => id === CRATE), { x: 21.5, y: 9.5 });
      Object.assign(who("Ann"), { x: 21.5, y: 11 });
    });
    const button = page.locator(".use:not(.gone)");
    await until("the button to say Take", async () => (await button.count()) && (await button.textContent()) === "Take");
    await press();
    await until("the button to say Throw", async () => (await button.count()) && (await button.textContent()) === "Throw");
    // The way she ran last is about the way to the engine room.
    await walk(20, 11.2);
    await press();
    await page.waitForSelector(".card");
    assert.equal((await run(page)).vote.station, 0);
    await wait(700);
    await press(".slot:nth-child(3) .card");
    await until("it to be chosen", async () => (await run(page)).vote.chosen === 3);
  },

  async "a phone at the helm: the bow goes where the thumb goes"() {
    const { page, finger, walk, press } = await phone("wheel");
    await walk(38, 14.5);
    await walk(52, 14);
    await walk(60, 11);
    await walk(68.5, 11);
    await until("the wheel", async () => (await page.locator(".use:not(.gone)").count()) && (await page.textContent(".use")) === "Steer");
    await press();
    await until("Ann to steer", () => page.locator(".away:not(.gone)").count());
    const ship = () => page.evaluate(() => ({ ...room.draw(performance.now()).find((one) => one.id === 64_000), heading: room.space.heading }));
    const { heading } = await ship();
    await finger("touchStart", 1, 100, 600);
    await finger("touchMove", 1, 100, 540);
    await until("the bow to go up", async () => (await ship()).heading < heading - 0.1);
    await finger("touchMove", 1, 100, 660);
    await until("the bow to go down", async () => (await ship()).heading > heading + 0.1);
    assert.ok(Math.hypot((await ship()).vx, (await ship()).vy) < 1, "turning made it faster");
    await finger("touchMove", 1, 160, 600);
    await until("the ship to fly", async () => Math.hypot((await ship()).vx, (await ship()).vy) > 5);
    // There is no top speed.
    await until("it to get faster and faster", async () => Math.hypot((await ship()).vx, (await ship()).vy) > 25);
    await finger("touchMove", 1, 40, 600);
/** How fast it goes the way that the bow points. */
    const ahead = async () => {
      const { vx, vy, heading } = await ship();
      return vx * Math.cos(heading) + vy * Math.sin(heading);
    };
    await until("the ship to go back", async () => (await ahead()) < -1);
    await finger("touchMove", 1, 160, 600);
    await until("the ship to stop", async () => Math.hypot((await ship()).vx, (await ship()).vy) < 1);
    await finger("touchEnd", 1);
  },

  async "the server restarts"() {
    const ann = await person("again", "Ann"), bob = await person("again", "Bob");
    await stop("SIGKILL");
    await until("Ann to notice", () => ann.isVisible("text=Connecting…"));
    await start();
    // Lobbies aren't saved, so this is a new one.
    for (const page of [ann, bob]) await until("everyone to be back", async () => (await page.isVisible(".lobby")) && (await names(page)).split(",").sort().join() === "Ann,Bob");
    await begin(bob);
    await until("Ann to be on the ship", async () => (await isStarted(ann)) && "Bob" in (await places(ann)));
    assert.equal(await stop("SIGTERM"), 0);
    await start();
  },

  async "a tab that was hidden goes on as if nothing had been"() {
    const ann = await person("hiding", "Ann"), bob = await person("hiding", "Bob");
    await begin(ann);
    await until("Bob to be there", () => isStarted(bob));
    await go(ann, 30, 13);
    /** How long it takes, in milliseconds, until Bob sees Ann run, and what she sees of herself that Bob doesn't, once she stands still again. */
    async function run(code) {
      const { x } = (await places(bob)).Ann, from = Date.now();
      await ann.keyboard.down(code);
      await until("Ann to run", async () => Math.abs((await places(bob)).Ann.x - x) > 0.5);
      const took = Date.now() - from;
      await ann.keyboard.up(code);
      await wait(700);
      const [here, there] = [(await places(ann)).Ann, (await places(bob)).Ann];
      return { took, off: Math.hypot(here.x - there.x, here.y - there.y) };
    }
    const before = await run("KeyD");
    // A hidden tab gets no frames, and its keys go up elsewhere.
    await ann.evaluate(() => {
      const frame = window.requestAnimationFrame.bind(window), waiting = [];
      window.requestAnimationFrame = (draw) => waiting.push(draw);
      window.show = () => {
        window.requestAnimationFrame = frame;
        waiting.forEach(frame);
      };
    });
    await wait(6000);
    await ann.evaluate(() => window.show());
    await wait(100);
    const after = await run("KeyA");
    console.log(`        ${before.took} ms before, ${after.took} ms after`);
    assert.ok(after.took < before.took + 250, `It took ${after.took} ms, and ${before.took} ms before`);
    assert.ok(after.off < 0.3, `Ann is ${after.off} from where she is for Bob`);
  },

  async "a run goes on after the server was replaced, and after it was killed"() {
    const ann = await person("saved", "Ann"), bob = await person("saved", "Bob");
    const seconds = (page) => page.evaluate(() => (room.draw(performance.now()), room.space?.seconds ?? 0));
    const areBack = async () => {
      for (const page of [ann, bob]) await until("everyone to be back", async () => (await isStarted(page)) && (await page.evaluate(() => room.online)) && (await names(page)) === "Ann,Bob");
      await until("the ship", () => seconds(ann));
    };
    await begin(ann);
    await until("Bob to be there", () => isStarted(bob));
    await go(ann, 34, 13);
    const was = (await places(ann)).Ann, from = await seconds(ann);
    // As with an update
    assert.equal(await stop("SIGTERM"), 0);
    assert.ok(readdirSync(data).includes("saved.json"));
    await start();
    assert.match(server.log, /Runs that wait for their crew/);
    await areBack();
    await wait(300);
    const now = (await places(ann)).Ann, later = await seconds(ann);
    assert.ok(Math.hypot(now.x - was.x, now.y - was.y) < 0.5, "Ann got another place");
    assert.ok(later >= from && later < from + 8, `It was ${from} s, and is ${later} s`);
    // Without a warning, only what was since the last time that it was saved is lost.
    await until("it to be saved", () => readdirSync(data).includes("saved.json"));
    await stop("SIGKILL");
    await start();
    await areBack();
    assert.ok((await seconds(ann)) > later);
  },
};

const [part, parts] = (process.env.PART ?? "1/1").split("/").map(Number);
assert.ok(part >= 1 && part <= parts, "PART is a number of a part and how many there are, such as 2/4");
let failed = 0;
await start();
for (const [index, [name, test]] of Object.entries(tests).entries()) {
  if (index % parts !== part - 1) continue;
  if (only.length && !only.some((words) => name.includes(words))) continue;
  const began = Date.now();
  try {
    await test();
    for (const page of pages) assert.deepEqual(page.problems, []);
    console.log(`ok      ${name} (${Date.now() - began} ms)`);
  } catch (error) {
    failed++;
    console.log(`FAILED  ${name}\n${error.stack}\n${server.log}`);
  }
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
}
await browser.close();
await stop("SIGTERM");
process.exit(failed ? 1 : 0);
