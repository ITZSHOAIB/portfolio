import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The page as a canvas: every section whole and on screen when it opens, dragged and zoomed
// by hand, nothing left behind back on the page, and the sidebar previewing what is pointed at.

const zoom = (page: Page) => page.locator(".view:visible");
const board = (page: Page) => page.locator(".board.ready");
const settled = (page: Page) => expect(page.locator("html.boarding")).toHaveCount(0);

async function start(page: Page) {
  await page.goto("/");
  await page.waitForLoadState("load");
  await page.evaluate(() => document.fonts.ready);
}

// Sections cut off, under the bar at the top, or overlapping.
const problems = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    const bar = Math.max(...[...document.querySelectorAll("[data-page-bar]")].map((e) => e.getBoundingClientRect().bottom));
    const boxes = [...document.querySelectorAll<HTMLElement>(".canvas section[id]")].map((el) => ({ id: el.id, r: el.getBoundingClientRect() }));
    boxes.forEach(({ id, r }, i) => {
      if (r.left < 0 || r.right > innerWidth || r.top < bar || r.bottom > innerHeight) out.push(`${id} is cut off`);
      const tile = document.querySelectorAll(".tile")[i]?.getBoundingClientRect();
      if (!tile || Math.abs(tile.top - r.top) > 1.5 || Math.abs(tile.bottom - r.bottom) > 1.5) out.push(`${id} is not in its frame`);
      for (const other of boxes.slice(i + 1)) {
        const o = other.r;
        if (r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top) out.push(`${id} overlaps ${other.id}`);
      }
    });
    if (document.documentElement.scrollWidth > innerWidth) out.push("the page scrolls sideways");
    return out;
  });
const leftovers = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".canvas section[id]")].filter((el) => el.style.transform || el.inert || el.getAnimations().length).map((el) => el.id));

for (const s of [
  { name: "tablet", width: 768, height: 1024 },
  { name: "laptop", width: 1280, height: 720 },
  { name: "desktop", width: 1440, height: 900 },
]) {
  test(`the board is whole on ${s.name} (${s.width}×${s.height}), and leaves nothing behind`, async ({ page }) => {
    await page.setViewportSize({ width: s.width, height: s.height });
    await start(page);
    await page.evaluate(() => scrollTo({ top: 1500, behavior: "instant" }));
    const before = await page.evaluate(() => scrollY);
    const width = await page.evaluate(() => document.querySelector(".canvas")!.clientWidth);
    await zoom(page).click();
    await expect(board(page)).toBeVisible();
    expect(await problems(page)).toEqual([]);
    expect(await page.evaluate(() => document.querySelector(".canvas")!.clientWidth), "the page keeps its width").toBe(width);
    await page.waitForTimeout(250);
    const { violations } = await new AxeBuilder({ page }).include(".board").include(".home").analyze();
    expect(violations.map((v) => v.id).filter((id) => id !== "nested-interactive")).toEqual([]);
    await page.keyboard.press("Escape");
    await settled(page);
    expect(await page.evaluate(() => scrollY), "back where the reader was").toBe(before);
    expect(await leftovers(page)).toEqual([]);
  });
}

async function openBoard(page: Page) {
  await start(page);
  await zoom(page).click();
  await expect(board(page)).toBeVisible();
}
// A section's place on screen, once the canvas has stopped moving.
async function place(page: Page, id: string) {
  const read = () => page.evaluate((i) => { const r = document.getElementById(i)!.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width }; }, id);
  let last = await read();
  for (;;) {
    await page.waitForTimeout(120);
    const now = await read();
    if (Math.abs(now.x - last.x) + Math.abs(now.y - last.y) + Math.abs(now.w - last.w) < 0.05) return now;
    last = now;
  }
}

test("a card on the canvas: previewed on hover, flown to on click", async ({ page }) => {
  await openBoard(page);
  const card = page.locator("#projects [data-card]").nth(1);
  const name = (await card.getAttribute("data-card"))!.slice("project:".length);
  const b = (await card.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.locator(".inspector .title")).toHaveText(name);
  await page.waitForTimeout(250);
  const { violations } = await new AxeBuilder({ page }).include(".panel").analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await settled(page);
  await expect(card).toBeInViewport({ ratio: 0.9 });
  await expect(page.locator(".inspector")).toHaveCount(0);
});

test("dragging moves the canvas and opens nothing", async ({ page }) => {
  await openBoard(page);
  // The dots stay behind the canvas, off the sidebar.
  expect(await page.evaluate(() => document.querySelector(".board-dots")!.getBoundingClientRect().left - document.querySelector(".panel")!.getBoundingClientRect().right)).toBeGreaterThanOrEqual(0);
  const before = await place(page, "projects");
  const at = { x: before.x + 60, y: before.y + 90 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x - 60, at.y + 30, { steps: 4 });
  await page.mouse.move(at.x - 120, at.y + 70, { steps: 4 });
  await page.waitForTimeout(120); // held still, so it doesn't slide on
  await page.mouse.up();
  const after = await place(page, "projects");
  expect(after.x - before.x).toBeCloseTo(-120, 0);
  expect(after.y - before.y).toBeCloseTo(70, 0);
  await expect(board(page)).toBeVisible();
  // Far off the edge, some of it stays in view, and Fit brings all of it back.
  await page.mouse.move(700, 450);
  for (let i = 0; i < 12; i++) await page.mouse.wheel(60, 60);
  await place(page, "projects");
  expect(await page.evaluate(() => [...document.querySelectorAll(".tile")].some((t) => { const r = t.getBoundingClientRect(); return r.right > 440 && r.bottom > 70 && r.left < innerWidth && r.top < innerHeight; }))).toBe(true);
  await page.getByRole("button", { name: "Fit" }).click();
  await place(page, "projects");
  expect(await problems(page)).toEqual([]);
});

test("zooming keeps the point under the pointer where it is", async ({ page }) => {
  await openBoard(page);
  const before = await place(page, "projects");
  const at = { x: before.x + before.w * 0.4, y: before.y + 100 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.wheel(0, -120);
  await page.mouse.wheel(0, -120);
  const after = await place(page, "projects");
  expect(after.w).toBeGreaterThan(before.w * 1.3);
  expect((at.x - after.x) / after.w).toBeCloseTo(0.4, 2);
  await page.keyboard.press("0");
  expect((await place(page, "projects")).w).toBeCloseTo(before.w, 0);
  await page.getByRole("button", { name: "Zoom in" }).click();
  expect((await place(page, "projects")).w).toBeCloseTo(before.w * 1.4, 0);
  // Zoomed in, a click still lands on the page.
  await page.mouse.click(at.x, at.y);
  await settled(page);
  expect(await leftovers(page)).toEqual([]);
});

test.describe("by touch", () => {
  test.use({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true });
  test("pinching zooms, one finger moves, a tap opens", async ({ page }) => {
    await openBoard(page);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: string, points: [number, number][]) =>
      cdp.send("Input.dispatchTouchEvent", { type: type as "touchStart", touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
    const before = await place(page, "projects");
    await touch("touchStart", [[180, 400], [220, 400]]);
    for (const d of [30, 40, 50, 60]) await touch("touchMove", [[200 - d, 400], [200 + d, 400]]);
    await touch("touchEnd", []);
    const zoomed = await place(page, "projects");
    expect(zoomed.w / before.w).toBeCloseTo(3, 0);
    await touch("touchStart", [[200, 500]]);
    for (const d of [20, 40, 60]) await touch("touchMove", [[200 + d, 500]]);
    await page.waitForTimeout(120);
    await touch("touchEnd", []);
    expect((await place(page, "projects")).x - zoomed.x).toBeCloseTo(60, -1);
    await expect(board(page)).toBeVisible();
    // The middle of what can be seen of some section.
    const at = await page.evaluate(() => {
      const top = document.querySelector(".board")!.getBoundingClientRect().top;
      const seen = [...document.querySelectorAll(".tile")].map((t) => {
        const r = t.getBoundingClientRect();
        const [l, t0, right, b] = [Math.max(r.left, 0), Math.max(r.top, top), Math.min(r.right, innerWidth), Math.min(r.bottom, innerHeight - 80)];
        return { x: (l + right) / 2, y: (t0 + b) / 2, size: Math.max(0, right - l) * Math.max(0, b - t0) };
      });
      return seen.sort((a, b) => b.size - a.size)[0];
    });
    await page.touchscreen.tap(at.x, at.y);
    await settled(page);
    expect(await leftovers(page)).toEqual([]);
  });
});

for (const [width, height] of [[390, 844], [844, 390]]) {
  test(`phones keep to the page (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/?board");
    await page.waitForLoadState("load");
    await page.keyboard.press("c");
    await page.waitForTimeout(400);
    await expect(page.locator(".view:visible, .board")).toHaveCount(0);
    await expect(page.locator("html.boarding")).toHaveCount(0);
  });
}

test("a ?board link opens on the canvas", async ({ page }) => {
  await page.goto("/?board");
  await expect(board(page)).toBeVisible();
  expect(await problems(page)).toEqual([]);
});

test("by keyboard: frames open their section and take focus", async ({ page }) => {
  await start(page);
  await zoom(page).focus();
  await page.keyboard.press("Enter");
  await expect(board(page)).toBeVisible();
  await page.locator(".tile").nth(3).focus();
  await page.keyboard.press("Enter");
  await settled(page);
  await expect(page.locator(".canvas section[id]").nth(3)).toBeFocused();
  await expect(page.locator(".canvas section[id] h2").nth(3)).toBeInViewport();
});

test("zooming straight back out of a zoom, and reduced motion, both end cleanly", async ({ page }) => {
  await start(page);
  await zoom(page).click();
  await zoom(page).click();
  await settled(page);
  expect(await leftovers(page)).toEqual([]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await zoom(page).click();
  await expect(board(page)).toBeVisible();
  expect(await problems(page)).toEqual([]);
  await page.locator('.panel a[href="#skills"]').click();
  await settled(page);
  await expect(page.locator("#skills h2")).toBeInViewport();
});
