// Runs the real server with real browsers: several people in one room, and what can go wrong between them. Needs a build
// (scripts/build.sh) and Playwright. `node tests/browser.mjs WORDS` only runs the tests with those words in their name (put more words in quotes), and with another PORT
// several of them can run at once. PART=2/4 runs the second of four parts, which GitHub does on four machines.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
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
const isStarted = (page) => page.evaluate(() => room.isStarted);
/** Where the page has everyone, by name. */
const places = (page) => page.evaluate(() => Object.fromEntries(room.draw(performance.now()).map((one) => [room.people.find((who) => who.id === one.id)?.name, one])));

/** How fast the ship is, as who steers reads it below the compass, such as "1.2 km/s". */
const pace = (page) => page.evaluate(() => new Promise((done) => {
  const canvas = CanvasRenderingContext2D.prototype, write = canvas.fillText;
  let number = "";
  canvas.fillText = function (text, ...where) {
    if (/^k?m\/s$/.test(text)) {
      canvas.fillText = write;
      done(`${number} ${text}`);
    }
    number = text;
    return write.call(this, text, ...where);
  };
}));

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

/** Keeps someone at the helm on the way to a place, with the keys, and stops there. Call it again and again, with the same `held`. */
async function fly(page, held, number) {
  const { x, y, vx, vy, heading, to } = await page.evaluate((number) => {
    const ship = room.draw(performance.now()).find((one) => one.id === 64_000);
    return { ...ship, heading: room.space.heading, to: room.space.places[number] };
  }, number);
  const turn = Math.atan2(to.y - y, to.x - x) - heading, off = Math.atan2(Math.sin(turn), Math.cos(turn)), far = Math.hypot(to.x - x, to.y - y), speed = Math.hypot(vx, vy);
  // Only an engine that burns takes away what is left of another way.
  const ahead = vx * Math.cos(heading) + vy * Math.sin(heading), isAside = Math.abs(vy * Math.cos(heading) - vx * Math.sin(heading)) > 1;
  const want = { KeyD: far > 50 && off > 0.15, KeyA: far > 50 && off < -0.15, KeyW: far > 50 && ahead < (isAside ? 20 : 15), KeyS: far < 40 ? speed > 2 : ahead > 22 };
  for (const [code, is] of Object.entries(want)) {
    if (is === held.has(code)) continue;
    await page.keyboard[is ? "down" : "up"](code);
    held[is ? "add" : "delete"](code);
  }
}

/** To the right side of the cell that gives power to the upper guns. */
async function toCell(page) {
  await go(page, 62.5, 10);
  await go(page, 62.5, 3);
  await go(page, 60.7, 3);
}

/** Around the stairs in the hall. */
const toHelm = async (page) => {
  await go(page, 79.5, 11.8);
  await go(page, 143, 11);
};
async function toMap(page) {
  await go(page, 89.5, 12);
  await go(page, 89.5, 18.6);
  await go(page, 87, 18.6);
}

/** Whether the one from the gun is as near as arms reach. */
const hasCell = (page) => page.evaluate(() => {
  const all = room.draw(performance.now()), me = all.find((one) => one.id === room.you), cell = all.find((one) => one.id === 65_001);
  return Math.hypot(me.x - cell.x, me.y - cell.y) < 2.2;
});
const hasCrate = (page) => page.evaluate(() => {
  const all = room.draw(performance.now()), me = all.find((one) => one.id === room.you);
  return me.grab && all.some((one) => one.id >= 65_200 && Math.hypot(me.x - one.x, me.y - one.y) < 2.4);
});

/** Someone in the ship with a phone: `finger` is one that touches the screen, `walk` goes to a place with the stick, and `press` taps a button. */
async function phone(code) {
  const page = await open(`/?name=Ann#${code}`, { width: 390, height: 780 }, { hasTouch: true, isMobile: true });
  await page.waitForSelector(".lobby");
  await page.click("text=Start");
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
    await bob.click("text=Change");
    await bob.fill("#name", "<b>Bob</b>");
    await bob.keyboard.press("Enter");
    await until("the new name", async () => (await ann.locator(".lobby li").allTextContents()).join() === "AnnChange,<b>Bob</b>");
    await ann.click("text=Start");
    for (const page of [ann, bob]) await until("everyone to be there", () => page.isVisible("main > canvas"));
    // Who comes later goes right in.
    const cleo = await person(code, "Cleo");
    await until("Cleo to be there", async () => (await cleo.isVisible("main > canvas")) && "Cleo" in (await places(ann)));
    // Who leaves only leaves alone, and finds the way back in the lobby.
    await cleo.click("text=Exit");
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
    for (const page of [ann, bob]) assert.ok(await isWhole(page, ".lobby .main"), "Start can't be seen");
    await bob.setViewportSize({ width: 740, height: 350 });
    assert.ok(await isWhole(bob, ".lobby .main"), "Start can't be seen on a phone on its side");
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
    await bob.click("text=Start");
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

  // The other ship starts to shoot after 12 seconds, and that shoves everything around. So these two are short, and wait for what they want to see.
  async "carrying a power cell with the left button"() {
    const ann = await person("cell", "Ann", "&lag=40"), bob = await person("cell", "Bob");
    await ann.click("text=Start");
    await until("Bob to be there", () => isStarted(bob));
    await toCell(ann);
    await ann.mouse.move(450, 350);
    await ann.mouse.down();
    await go(ann, 64.5, 3);
    assert.ok(await hasCell(ann), "the button didn't hold it");
    await ann.mouse.up();
    await until("both to have the cell in the same place", async () => {
      const [mine, his] = [await thing(ann, 65_001), await thing(bob, 65_001)];
      return his.x > 61.5 && Math.hypot(mine.x - his.x, mine.y - his.y) < 0.1;
    });
    await go(ann, 74, 3);
    assert.ok(!(await hasCell(ann)), "it came along after the button was up");
  },

  async "a wall doesn't take the power cell out of someone's hands"() {
    const ann = await person("wall", "Ann", "&lag=60"), bob = await person("wall", "Bob");
    await bob.click("text=Start");
    for (const page of [ann, bob]) await until("the start", () => isStarted(page));
    await toCell(ann);
    await ann.mouse.move(450, 350);
    await ann.mouse.down();
    await until("Ann to have it", () => hasCell(ann));
    // From now on, for how long it is ever further from her than arms reach, on both pages. That is 2.1, and what is drawn may glide a bit further.
    // When the server hangs for a moment, the picture stretches until it has caught up. A cell that was torn away stays away.
    for (const page of [ann, bob]) await page.evaluate(() => {
      window.longest = 0;
      let near = performance.now();
      const look = (time) => {
        const all = room.draw(time), ann = all.find((one) => one.id === room.people.find((who) => who.name === "Ann").id), cell = all.find((one) => one.id === 65_001);
        if (Math.hypot(ann.x - cell.x, ann.y - cell.y) < 2.6) near = time;
        window.longest = Math.max(window.longest, time - near);
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    // Out through the door, and then to and fro at its posts at full speed, where the cell catches on them.
    for (const keys of ["S", "S", "DW", "AW", "S", "AS", "W", "D", "AS", "W", "A", "DS", "W", "DW", "AS", "D", "W", "AS", "DS", "AW"]) {
      for (const key of keys) await ann.keyboard.down(`Key${key}`);
      await wait(600);
      for (const key of keys) await ann.keyboard.up(`Key${key}`);
    }
    await wait(500);
    assert.ok(await hasCell(ann), "she lost it");
    for (const page of [ann, bob]) {
      const long = await page.evaluate(() => longest);
      assert.ok(long < 400, `it was away for ${long} ms`);
    }
    await ann.mouse.up();
  },

  async "carrying a power cell with E, while Space does nothing"() {
    const ann = await person("toggle", "Ann", "&lag=40");
    await ann.click("text=Start");
    await toCell(ann);
    await ann.keyboard.down("Space");
    await go(ann, 63, 3);
    await ann.keyboard.up("Space");
    assert.ok(!(await hasCell(ann)), "Space took the cell");
    await go(ann, 60.7, 3);
    // Once to take it along, and once more to leave it there.
    await ann.keyboard.press("KeyE");
    await go(ann, 64.5, 3);
    assert.ok(await hasCell(ann), "E didn't hold it");
    await ann.keyboard.press("KeyE");
    await go(ann, 74, 3);
    assert.ok(!(await hasCell(ann)), "E didn't let go");
    // With nothing near, it does nothing, also not later.
    await ann.keyboard.press("KeyE");
    await wait(600);
    assert.equal((await places(ann)).Ann.grab, false);
  },

  async "an extinguisher: E takes it, left click sprays until it is empty"() {
    const ann = await person("foam", "Ann"), bob = await person("foam", "Bob");
    await ann.click("text=Start");
    await until("Bob to be there", () => isStarted(bob));
    // The one in the middle of the rack
    const CAN = 65_101, left = async (page) => (await thing(page, CAN))?.breath;
    await go(ann, 90.5, 11);
    await go(ann, 90, 3);
    await go(ann, 91, 2.2);
    await ann.keyboard.press("KeyE");
    await go(ann, 90, 4);
    await until("Bob to see it come along", async () => (await thing(bob, CAN)).y > 2);
    assert.equal(await left(bob), 1, "foam is gone before anyone sprayed");
    const { width, height } = ann.viewportSize();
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
    // Empty, it is gone once it is out of their hands.
    await ann.mouse.down();
    await until("it to run empty", async () => (await left(bob)) === 0);
    await until("it to click", async () => (await sounds(ann, "dry")) > 0);
    await ann.mouse.up();
    await ann.keyboard.press("KeyE");
    await until("it to be gone", async () => !(await thing(bob, CAN)));
  },

  async "E begins at a gun, the star map and the helm, and E or walking away stops"() {
    const ann = await person("begin", "Ann", "&lag=150");
    await ann.click("text=Start");
    const isAt = async () => (await places(ann)).Ann.work, begin = async () => {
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
    await go(ann, 62.5, 10);
    await go(ann, 62.5, 3);
    await go(ann, 71, 3);
    await ann.keyboard.down("Space");
    await wait(300);
    assert.ok(!(await isAt()), "Space began");
    await ann.keyboard.up("Space");
    await begin();
    await ann.keyboard.press("KeyE");
    await stops();
    // To the side turns the gun, towards the wall does nothing, and away from it is a walk.
    await begin();
    for (const key of ["KeyD", "KeyA", "KeyW"]) await ann.keyboard.press(key, { delay: 100 });
    await wait(400);
    assert.ok(await isAt(), "turning the gun left it");
    await go(ann, 71, 4.8);
    assert.ok(!(await isAt()), "she walked away and is still at it");
    await go(ann, 62.5, 5);
    await go(ann, 62.5, 11.8);
    await toMap(ann);
    await begin();
    await ann.keyboard.press("KeyD");
    await wait(400);
    assert.ok(await isAt(), "choosing a place left the map");
    await go(ann, 87, 16.8);
    assert.ok(!(await isAt()), "she walked away from the map and is still at it");
    // At the helm all the keys fly the ship, so there only E stops.
    await go(ann, 89.5, 12);
    await toHelm(ann);
    await begin();
    for (const key of ["KeyW", "KeyD", "KeyS"]) await ann.keyboard.press(key, { delay: 100 });
    await wait(400);
    assert.ok(await isAt(), "steering left the helm");
    await ann.keyboard.press("KeyE");
    await stops();
    await go(ann, 137, 11);
  },

  async "up the stairs to the main cannon, which shoots, and down again"() {
    const ann = await person("cannon", "Ann", "&lag=40"), bob = await person("cannon", "Bob");
    await ann.click("text=Start");
    await until("Bob to be there", () => isStarted(bob));
    const cannon = (page) => page.evaluate(() => (room.draw(performance.now()), room.space.cannon));
    // Bob waits right below the cannon, and is in nobody's way.
    // Each in a lane of their own at first, as either can start in the other's way.
    let at = {};
    await until("Ann to see both", async () => (at = await places(ann)).Ann && at.Bob);
    await go(bob, at.Bob.x, 10.9);
    await go(ann, at.Ann.x, 13.4);
    await go(ann, 80, 13.4);
    await go(bob, 66, 11);
    await go(ann, 80, 8.55);
    const { x } = (await places(bob)).Bob;
    await go(ann, 69, 8.55);
    await until("both to see her upstairs", async () => (await places(ann)).Ann.isUp && (await places(bob)).Ann.isUp);
    await go(ann, 66, 11);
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
    // Walking away is enough to leave it.
    await go(ann, 68, 8.55);
    await go(ann, 80, 8.55);
    assert.equal((await places(ann)).Ann.isUp, false);
  },

  async "a phone: up to the cannon, which points where the thumb does"() {
    const { page, finger, walk, press } = await phone("cannonphone");
    await walk(80, 11);
    await walk(80, 8.55);
    await walk(68.5, 8.55);
    await walk(66, 11);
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
    assert.equal(await page.locator(".again:not(.gone)").count(), 0);
    await press(".away");
    await walk(68.5, 8.55);
    await walk(80, 8.55);
    assert.equal((await places(page)).Ann.isUp, false);
  },

  async "a crate from the airlock, over the belt, to faster engines and one new gun, which is heard"() {
    const ann = await person("crates", "Ann", "&lag=40"), bob = await person("crates", "Bob");
    await ann.click("text=Start");
    await until("Bob to be there", () => isStarted(bob));
    const fit = (page) => page.evaluate(() => (room.draw(performance.now()), room.space.fit)), panel = ann.locator(".workshop:not(.gone)");
    // Bob would knock it out of her hands if he stood in the way.
    await go(bob, 95, 11);
    // Two people are few, so there are crates in the airlock from the start. Whoever runs into one pushes it away, so go to where it is, and it can take more than one try.
    for (let tries = 0; tries < 5 && (await fit(ann)).crates < 2; tries++) {
      await go(ann, 79.5, 11.5);
      const { x, y } = await ann.evaluate(() => room.draw(performance.now()).filter((one) => one.id >= 65_200).sort((a, b) => Math.abs(a.x - 79.5) - Math.abs(b.x - 79.5))[0]);
      await go(ann, x, y + 1.9);
      await ann.keyboard.press("KeyE");
      await wait(500);
      if (!(await hasCrate(ann))) continue;
      await go(ann, 79.5, 11.5);
      if (!(await hasCrate(ann))) continue;
      await go(ann, 48.5, 11);
      await go(ann, 48.5, 18);
      await go(ann, 53, 18);
      await wait(1500);
      // Back to the hall, around the wall
      await go(ann, 48.5, 18);
      await go(ann, 48.5, 11);
    }
    await go(ann, 48.5, 18);
    await until("the ship to have it, for both", async () => (await fit(ann)).crates > 1 && (await fit(bob)).crates > 1);
    // Whoever takes hold between two of them brings both.
    await wait(1500);
    const { crates } = await fit(ann);
    await until("the sounds of it", async () => (await sounds(ann, "power")) > 0);
    // One press begins, and the next one down is the turning.
    await go(ann, 49, 19);
    await ann.keyboard.press("KeyE");
    await until("the panel", () => panel.count());
    await ann.keyboard.press("KeyS");
    await ann.keyboard.press("KeyW");
    await ann.keyboard.press("Enter");
    await until("faster engines, for both", async () => (await fit(ann)).speed === 1 && (await fit(bob)).speed === 1);
    assert.equal((await fit(ann)).crates, crates - 1);
    // To the side is the first gun, up from there what it is, and to the side again the rail gun. The other five stay as they are.
    for (const key of ["KeyD", "KeyW", "KeyD"]) await ann.keyboard.press(key);
    await until("what it would change", async () => /100.*35.*33%.*100%.*110 m/.test(await panel.locator(".facts").textContent()));
    await ann.keyboard.press("Enter");
    const makes = (page) => page.evaluate(() => (room.draw(performance.now()), room.space.guns.map(({ make }) => make).join("")));
    await until("one rail gun, for both", async () => (await makes(ann)) === "100000" && (await makes(bob)) === "100000");
    // The shields with the mouse, until there is nothing left to spend: the first click only picks them.
    await panel.locator(".whole").click();
    await panel.locator("text=Shields").waitFor();
    for (let i = 0; i < 3; i++) {
      await panel.locator("text=Shields").click({ force: true });
      await wait(500);
    }
    assert.deepEqual([(await fit(bob)).shield, (await fit(bob)).crates], [Math.min(2, crates - 2), Math.max(0, crates - 4)]);
    await ann.keyboard.press("KeyE");
    await until("the panel to go", async () => !(await panel.count()));
    await go(ann, 48.5, 14);
    // One hears it charge for as long as the button is down, and then the shot.
    await go(ann, 48.5, 11);
    await go(ann, 48.5, 4.6);
    await go(ann, 40, 3);
    await ann.keyboard.press("KeyE");
    await wait(400);
    assert.equal(await sounds(ann, "charge"), 0);
    await ann.mouse.move(450, 60);
    await ann.mouse.down();
    await until("it to charge", async () => (await sounds(ann, "charge")) === 1);
    await until("it to be full", async () => (await sounds(ann, "charged")) === 1);
    assert.equal(await sounds(ann, "rail"), 0);
    await ann.mouse.up();
    await until("the shot", async () => (await sounds(ann, "rail")) === 1);
    await ann.keyboard.press("KeyE");
    // The engine room hums, and is not heard from here.
    await go(ann, 48.5, 4.6);
    await go(ann, 48.5, 11);
    assert.equal(await sounds(ann, "engine"), 0);
    await go(ann, 14, 11);
    await until("the hum", async () => (await sounds(ann, "engine")) === 1);
  },

  async "steering the ship, and the star map"() {
    const ann = await person("helm", "Ann", "&lag=40"), bob = await person("helm", "Bob");
    await ann.click("text=Start");
    await until("Bob to be there", () => isStarted(bob));
    // The helm has power from the start.
    await toHelm(bob);
    await bob.keyboard.press("KeyE");
    await wait(1500);
    /** How many pixels are bright red and bright blue around the engines, which are left of the middle. */
    const fire = () => bob.evaluate(() => new Promise((done) => requestAnimationFrame(() => {
      const canvas = document.querySelector("main canvas"), { data } = canvas.getContext("2d").getImageData(canvas.width * 0.2, canvas.height * 0.43, canvas.width * 0.12, canvas.height * 0.14), sum = [0, 0];
      for (let i = 0; i < data.length; i += 4) {
        // The light of the star flickers, but one sees through it.
        if (data[i + 3] < 150) continue;
        if (data[i] > 200) sum[0]++;
        // Not the violet of the blast, which has more red than green in it
        if (data[i + 2] > 150 && data[i + 2] > data[i] + 30 && data[i + 1] > data[i]) sum[1]++;
      }
      done(sum);
    })));
    // The view goes from the room to the whole ship first, and the lights of the room are bright too.
    let dark = await fire();
    await until("the view to be still", async () => {
      await wait(500);
      const before = dark;
      dark = await fire();
      return Math.abs(dark[0] - before[0]) < 20 && Math.abs(dark[1] - before[1]) < 20;
    });
    await bob.keyboard.down("KeyW");
    await bob.keyboard.down("KeyD");
    // They take a moment to grow, and longer where few frames are drawn.
    let lit;
    try {
      await until("the flames to grow, with a blue core", async () => {
        lit = await fire();
        return lit[0] > dark[0] + 100 && lit[1] > dark[1] + 50;
      });
    } catch (error) {
      throw new Error(`Bright red and blue pixels: ${JSON.stringify({ dark, lit })}`, { cause: error });
    }
    await until("it to be too fast to take a core", async () => /^\d+\.\d km\/s$/.test(await pace(bob)));
    // Long enough for the bow to be well ahead of the way it flies
    await wait(1000);
    for (const code of ["KeyW", "KeyD"]) await bob.keyboard.up(code);
    await wait(2000);
    const heading = (page) => page.evaluate(() => (room.draw(performance.now()), room.space.heading));
    const [from, there] = [await thing(ann, 64_000), await thing(bob, 64_000)], [hers, his] = [await heading(ann), await heading(bob)];
    assert.ok(hers > 0.15 && Math.abs(hers - his) < 0.01, JSON.stringify({ hers, his }));
    // It goes on by itself, the way it went when the engines stopped, and not where the bow has turned to since then.
    const way = Math.atan2(from.vy, from.vx);
    assert.ok(from.vx > 3 && way > 0.05 && way < hers - 0.02 && Math.hypot(from.vx - there.vx, from.vy - there.vy) < 0.01, JSON.stringify({ from, there, hers }));
    // Who reads the map stands still, and the keys are for the map.
    await toMap(ann);
    await ann.keyboard.press("KeyE");
    await until("Ann to read the map", async () => (await places(ann)).Ann.work);
    await wait(300);
    const before = (await places(ann)).Ann;
    await ann.keyboard.down("KeyD");
    await wait(500);
    assert.ok(Math.abs((await places(ann)).Ann.x - before.x) < 0.3);
  },

  async "the fight: a gun that hits, and shells that make holes"() {
    const ann = await person("fight", "Ann", "&lag=40"), bob = await person("fight", "Bob");
    await ann.click("text=Start");
    await until("Bob to be there", () => isStarted(bob));
    await go(ann, 62.5, 10);
    await go(ann, 62.5, 3);
    await go(ann, 71, 3);
    // Bob flies to the first place, where someone guards a core, or wakes up when it is gone. That takes most of a minute.
    await toHelm(bob);
    await bob.keyboard.press("KeyE");
    await ann.keyboard.press("KeyE");
    const space = (page) => page.evaluate(() => (room.draw(performance.now()), room.space));
    // Who is after them, as everyone sees it: nobody yet.
    const danger = (page) => page.evaluate(() => (document.querySelector(".threat.gone") ? null : { name: document.querySelector(".threat b").textContent, left: parseFloat(document.querySelector(".threat i").style.width) }));
    assert.equal(await danger(ann), null);
    // The gun turns to the mouse.
    const { aim } = (await space(ann)).guns[1];
    await ann.mouse.move(850, 100);
    await until("the gun to turn", async () => (await space(ann)).guns[1].aim > aim + 0.2);
    await ann.mouse.down();
    // She keeps it on the other ship with the keys, until they hit it and it hits them, and it is too hot.
    const held = new Set(), wheel = new Set();
    let wasJammed = false, wasHit = false, most = 0;
    await until("a hit on both sides", async () => {
      await fly(bob, wheel, 0);
      const foe = await thing(ann, 64_001), { guns: [, { aim, isJammed }], hull, foeHull, holes } = await space(ann), off = Math.atan2(foe.y + 1.5, foe.x - 71) - aim;
      for (const [code, is] of [["KeyD", off > 0.03], ["KeyA", off < -0.03]]) {
        if (is === held.has(code)) continue;
        await ann.keyboard[is ? "down" : "up"](code);
        held[is ? "add" : "delete"](code);
      }
      wasJammed ||= isJammed;
      most = Math.max(most, foeHull);
      wasHit ||= foeHull > 0 && foeHull < most;
      return wasJammed && wasHit && hull < 20 && holes.length > 0;
    }, 150_000);
    await wait(300);
    const [hers, his] = [await space(ann), await space(bob)];
    // On the way, the radar saw who is here, and everyone's map knows, with the way that they came.
    for (const { places, trail } of [hers, his]) assert.ok(places[0].isKnown && !places[4].isKnown && trail.length > 1 && trail[0].x === 0, JSON.stringify({ places, trail }));
    assert.ok(Math.abs(hers.hull - his.hull) <= 1 && Math.abs(hers.foeHull - his.foeHull) <= 5 && his.holes.length > 0, JSON.stringify({ hers, his }));
    for (const page of [ann, bob]) {
      const { name, left } = await danger(page);
      assert.ok(/^(Ticks|Sentinel|Raider|Maw)NPC$/.test(name) && left > 0 && left < 100, JSON.stringify({ name, left }));
    }
  },

  async "the mission: a brief that goes away, and cores that everyone sees"() {
    const ann = await person("mission", "Ann"), bob = await person("mission", "Bob");
    await ann.click("text=Start");
    const isRead = (page) => page.evaluate(() => document.querySelector(".brief")?.classList.contains("gone"));
    for (const page of [ann, bob]) await until("the brief", async () => (await isRead(page)) === false && (await page.isVisible("text=Bring 3 cores to the Gate")));
    // The same map for both of them, with something to get at seven cores and three barges.
    const map = (page) => page.evaluate(() => (room.draw(performance.now()), JSON.stringify(room.space.places)));
    await until("a map", async () => (await map(bob)) === (await map(ann)));
    assert.equal(JSON.parse(await map(ann)).filter(({ kind, isDone }) => !isDone && kind !== "yard" && kind !== "gate").length, 10);
    // Nobody knows yet what is there, only where the Gate is.
    assert.deepEqual(JSON.parse(await map(ann)).filter(({ isKnown }) => isKnown).map(({ kind }) => kind), ["gate"]);
    assert.equal(await ann.locator(".cores i").count(), 3);
    // Whoever is at a post doesn't need it any more, and the other one can still read it.
    await toMap(ann);
    // The way there can take as long as the brief stays by itself, so both of them get it again first.
    for (const page of [ann, bob]) await page.reload();
    for (const page of [ann, bob]) await until("the brief again", async () => (await isRead(page)) === false);
    await ann.keyboard.press("KeyE");
    await until("the brief to go", () => isRead(ann), 4000);
    assert.equal(await isRead(bob), false);
  },

  async "a door slides open for whoever comes, once, and is heard"() {
    const ann = await person("doors", "Ann");
    await ann.click("text=Start");
    await until("Ann to be there", () => isStarted(ann));
    await go(ann, 109, 11);
    await wait(1200);
    const heard = () => sounds(ann, "door");
    const before = await heard();
    await go(ann, 116, 11);
    assert.equal(await heard(), before + 1);
    // It stays open while she is there, and shuts behind her.
    await wait(1000);
    assert.equal(await heard(), before + 1);
    await go(ann, 128, 11);
    await until("the door to shut", async () => (await heard()) === before + 2);
  },

  async "steps, power and hands are heard, and only from nearby"() {
    const ann = await person("sounds", "Ann"), bob = await person("sounds", "Bob");
    await bob.click(".lobby");
    await ann.click("text=Start");
    await until("both to be there", async () => (await isStarted(ann)) && (await isStarted(bob)));
    await toCell(ann);
    const steps = await sounds(ann, "step");
    assert.ok(steps > 3, `${steps} steps`);
    // Who stands still is not heard.
    await wait(300);
    const still = await sounds(ann, "step");
    await wait(500);
    assert.equal(await sounds(ann, "step"), still);
    assert.equal(await sounds(ann, "power"), 0);
    await ann.keyboard.press("KeyE");
    await until("Ann to take the cell", async () => (await sounds(ann, "take")) === 1);
    await go(ann, 63.5, 3);
    await until("the power to go", async () => (await sounds(ann, "power")) === 1);
    await ann.keyboard.press("KeyE");
    await until("Ann to let go", async () => (await sounds(ann, "drop")) === 1);
    // Bob goes far away, and hears himself but not her.
    await go(bob, 100, 11);
    await wait(300);
    const bobs = await sounds(bob, "step");
    assert.ok(bobs > 3, `${bobs} steps`);
    await go(ann, 63.5, 5.5);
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
    const { page } = await phone("volume"), slider = page.locator(".volume input");
    assert.equal(await slider.isVisible(), false);
    await page.tap(".volume button");
    const { x, y, width, height } = await slider.boundingBox();
    await page.touchscreen.tap(x + width - 4, y + height / 2);
    assert.equal(await slider.inputValue(), "100");
    assert.ok((await sounds(page, "take")) > 0);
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
  },

  async "a lost connection, a reload and a copy of the tab"() {
    const ann = await person("lost", "Ann"), bob = await person("lost", "Bob");
    await ann.click("text=Start");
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
      await ann.click("text=Start");
      await until("Bob to be there", () => isStarted(bob));
      await go(ann, 66, 13);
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
    await ann.click("text=Start");
    await until("the ship", () => isStarted(ann));
    await go(ann, 66, 13);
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
    assert.ok((await places(tab)).Ann.x < 68);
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
    await ann.click("text=Start");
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
    for (let i = 0; i < 16; i++) {
      const socket = new WebSocket(SITE.replace("http", "ws") + "/live");
      socket.binaryType = "arraybuffer";
      await once(socket, "open");
      const text = (text) => [text.length, ...Buffer.from(text)];
      const answer = once(socket, "message");
      socket.send(Uint8Array.from([30, 0, ...text("full"), ...text(`p${i}`), ...text(`pass${i}`)]));
      // Welcome, with a number.
      assert.deepEqual([...new Uint8Array((await answer)[0].data)], [30, 0, i + 1]);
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
    // The cell from the upper guns, out of its socket, and back in, where it is let go by itself.
    await walk(62.5, 10);
    assert.equal(await says(), "", "a button with nothing near");
    await walk(62.5, 3);
    await walk(60.7, 3);
    await until("the button to come", async () => (await says()) === "Take");
    await press();
    await until("the button to say Drop", async () => (await says()) === "Drop");
    await walk(65, 3);
    assert.ok(await hasCell(page), "the button didn't hold it");
    const powered = async () => {
      const { x, y } = await thing(page, 65_001);
      return Math.hypot(x - 59, y - 2.5) < 0.4;
    };
    assert.ok(!(await powered()), "it never came out");
    await walk(57, 2.6);
    await until("the cell to be in its socket", powered);
    await until("it to be let go", async () => !(await me()).grab);
    // To the gun in the next room, and it shoots while the button is down.
    await walk(62.5, 4.5);
    await walk(71, 3);
    await until("the gun", async () => (await says()) === "Gun");
    await press();
    await until("Ann to be at the gun", () => page.locator(".away:not(.gone)").count());
    const heat = () => page.evaluate(() => room.space.guns[1].heat);
    const { x, y } = await page.locator(".use").boundingBox();
    await wait(400);
    assert.equal(await heat(), 0, "it shoots by itself");
    await finger("touchStart", 2, x + 50, y + 50);
    await until("the gun to get hot", async () => (await heat()) > 0.1);
    assert.equal(await sounds(page, "echo"), 0);
    await finger("touchEnd", 2);
    await until("it to be heard as it stops", async () => (await sounds(page, "echo")) === 1);
    // With the stick, it turns the way that the thumb goes.
    const aim = () => page.evaluate(() => room.space.guns[1].aim), before = await aim();
    await finger("touchStart", 1, 100, 600);
    await finger("touchMove", 1, 160, 600);
    await until("the gun to turn", async () => (await aim()) > before + 0.2);
    await finger("touchEnd", 1);
    await press(".away");
    await until("Ann to leave", async () => !(await me()).work);
    // Without power, it says so, and does nothing.
    await walk(62.5, 4.5);
    await walk(62.5, 10);
    await walk(75.5, 11);
    await walk(75.5, 18);
    await walk(69, 18.5);
    await until("no power", async () => (await says()) === "No power");
    await press();
    await wait(300);
    assert.equal((await me()).work, false);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  },

  async "a phone with an extinguisher: the large button sprays while it is held, and the small one puts it down"() {
    const { page, finger, walk, press } = await phone("foamy");
    const CAN = 65_101, says = async (which) => ((await page.locator(`${which}:not(.gone)`).count()) ? page.textContent(which) : ""), left = async () => (await thing(page, CAN)).breath;
    await walk(90.5, 11);
    await walk(90.5, 3);
    await walk(91, 2.2);
    await until("the button to say Take", async () => (await says(".use")) === "Take");
    await press();
    await until("both buttons", async () => (await says(".use")) === "Spray" && (await says(".away")) === "Drop");
    await walk(90.5, 4);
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

  async "a phone at the helm: the bow goes where the thumb goes"() {
    const { page, finger, walk, press } = await phone("wheel");
    await walk(143, 11);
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
    assert.equal(await pace(page), "0 m/s");
    await finger("touchMove", 1, 160, 600);
    await until("the ship to fly", async () => Math.hypot((await ship()).vx, (await ship()).vy) > 5);
    // There is no top speed.
    await until("it to get faster and faster", async () => /^[5-9]\.\d km\/s$/.test(await pace(page)));
    await finger("touchMove", 1, 40, 600);
    await until("the ship to go back", async () => /^\u2212\d+ m\/s$/.test(await pace(page)));
    await finger("touchMove", 1, 160, 600);
    await until("the ship to stop", async () => Math.hypot((await ship()).vx, (await ship()).vy) < 1);
    await finger("touchEnd", 1);
  },

  async "a phone in the workshop: a crate on the belt, and the stick to choose"() {
    const { page, finger, walk, press } = await phone("bench");
    const button = page.locator(".use:not(.gone)"), says = async (word) => (await button.count()) && (await button.textContent()) === word;
    const fit = () => page.evaluate(() => room.space.fit);
    await walk(79.5, 11.5);
    await walk(79.5, 4);
    await until("the button to take a crate", () => says("Take"));
    await press();
    await until("Ann to have it", () => hasCrate(page));
    for (const [x, y] of [[79.5, 11.5], [48.5, 11.5], [48.5, 18], [53, 18]]) await walk(x, y);
    await until("the ship to have it", async () => (await fit()).crates > 0);
    await walk(49, 19);
    await until("the button to build", () => says("Build"));
    await press();
    await until("the panel", () => page.locator(".workshop:not(.gone)").count());
    // Down once is the turning.
    await finger("touchStart", 1, 100, 600);
    await finger("touchMove", 1, 100, 650);
    await wait(200);
    await finger("touchEnd", 1);
    await press();
    await until("the ship to turn faster", async () => (await fit()).turning === 1);
    await press(".away");
    await until("the panel to go", async () => !(await page.locator(".workshop:not(.gone)").count()));
  },

  async "the server restarts"() {
    const ann = await person("again", "Ann"), bob = await person("again", "Bob");
    await stop("SIGKILL");
    await until("Ann to notice", () => ann.isVisible("text=Connecting…"));
    await start();
    // Lobbies aren't saved, so this is a new one.
    for (const page of [ann, bob]) await until("everyone to be back", async () => (await page.isVisible(".lobby")) && (await names(page)).split(",").sort().join() === "Ann,Bob");
    await bob.click("text=Start");
    await until("Ann to be on the ship", async () => (await isStarted(ann)) && "Bob" in (await places(ann)));
    assert.equal(await stop("SIGTERM"), 0);
    await start();
  },

  async "a run goes on after the server was replaced, and after it was killed"() {
    const ann = await person("saved", "Ann"), bob = await person("saved", "Bob");
    const seconds = (page) => page.evaluate(() => (room.draw(performance.now()), room.space?.seconds ?? 0));
    const areBack = async () => {
      for (const page of [ann, bob]) await until("everyone to be back", async () => (await isStarted(page)) && (await page.evaluate(() => room.online)) && (await names(page)) === "Ann,Bob");
      await until("the ship", () => seconds(ann));
    };
    await ann.click("text=Start");
    await until("Bob to be there", () => isStarted(bob));
    await go(ann, 66, 13);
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
