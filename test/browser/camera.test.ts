/** The camera in the real app: entering only ever goes in, and a click never moves it. */

import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { createServer, type ViteDevServer } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../..");
let server: ViteDevServer;
let browser: Browser;
let url: string;

beforeAll(async () => {
  server = await createServer({ configFile: join(ROOT, "apps/web/vite.config.ts"),
                                root: join(ROOT, "apps/web"), logLevel: "error",
                                server: { port: 0 } });
  await server.listen();
  url = server.resolvedUrls!.local[0]!;
  browser = await chromium.launch(process.env["BROWSER"] ? { executablePath: process.env["BROWSER"] }
    : { channel: "msedge" });
}, 60_000);

afterAll(async () => { await browser?.close(); await server?.close(); });

/** Opens the app on the models' map. */
async function opened(): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForSelector('.react-flow__node[data-id="yaml.overview:customer"]');
  await page.waitForTimeout(800);
  return page;
}

const node = (page: Page, id: string) => page.locator(`.react-flow__node[data-id="${id}"]`);
const zoom_of = (page: Page) => page.evaluate(() =>
  new DOMMatrix(getComputedStyle(document.querySelector(".react-flow__viewport")!).transform).a);

/** The zoom at every frame of the next `ms`, each with whether the crumbs had left the map. */
const film = (page: Page, ms: number) => page.evaluate((ms) => new Promise<[number, boolean][]>((done) => {
  const seen: [number, boolean][] = [];
  const end = performance.now() + ms;
  const tick = () => {
    const at = getComputedStyle(document.querySelector(".react-flow__viewport")!).transform;
    seen.push([new DOMMatrix(at).a, document.querySelectorAll(".crumbs button").length > 1]);
    if (performance.now() < end) requestAnimationFrame(tick); else done(seen);
  };
  tick();
}), ms);

describe("the camera", () => {
  it("enters by a block with no view of its own without flying back out", async () => {
    const page = await opened();
    const filming = film(page, 1500);
    await node(page, "yaml.overview:customer").dblclick({ position: { x: 60, y: 60 } });
    const seen = await filming;
    const before = seen.filter(([, entered]) => !entered).map(([z]) => z);
    const after = seen.filter(([, entered]) => entered).map(([z]) => z);
    expect(before.every((z, i) => !i || z >= before[i - 1]! - 0.001)).toBe(true);
    /** Once the view entered takes over the camera is where it stays: at most the frame of the cut. */
    expect(after.length).toBeGreaterThan(5);
    expect(after.slice(2).every((z) => Math.abs(z - after.at(-1)!) < 0.001)).toBe(true);
    await page.close();
  }, 30_000);

  it("stays where the wheel left it when a block is clicked", async () => {
    const page = await opened();
    const box = (await node(page, "yaml.overview.shop").boundingBox())!;
    await page.mouse.move(box.x + 80, box.y + 60);
    for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -100);
    await page.waitForTimeout(600);
    const at = await zoom_of(page);
    expect(at).toBeGreaterThan(1.5);
    await page.mouse.click(box.x + 80, box.y + 60);
    await page.waitForTimeout(800);
    expect(await zoom_of(page)).toBeCloseTo(at, 3);
    await page.close();
  }, 30_000);
});
