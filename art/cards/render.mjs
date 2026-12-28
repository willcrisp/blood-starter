// Draws the cards in a browser and saves them as WebP in web/. `scripts/cards.sh` runs it.
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { createRequire } from "node:module";

const root = join(import.meta.dirname, "../.."), wanted = process.argv.slice(2), out = process.env.OUT ?? join(root, "web");
const { chromium } = createRequire(process.env.PLAYWRIGHT ?? join(root, "tests/"))("playwright");
const types = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp" };
const server = createServer(async ({ url }, response) => {
  try {
    const file = join(root, normalize(new URL(url, "http://x").pathname));
    response.writeHead(200, { "content-type": types[extname(file)] ?? "text/plain" }).end(await readFile(file));
  } catch {
    response.writeHead(404).end();
  }
}).listen(0, "127.0.0.1");
await new Promise((done) => server.once("listening", done));
const browser = await chromium.launch(), page = await browser.newPage();
page.on("pageerror", (error) => console.error(error.stack));
await page.goto(`http://127.0.0.1:${server.address().port}/art/cards/page.html`);
await page.waitForFunction(() => window.isReady);
for (const name of wanted.length ? wanted : await page.evaluate(() => names)) {
  const data = await page.evaluate((name) => card(name).toDataURL("image/webp", 0.7), name);
  await writeFile(join(out, `card-${name}.webp`), Buffer.from(data.split(",")[1], "base64"));
}
await browser.close();
server.close();
