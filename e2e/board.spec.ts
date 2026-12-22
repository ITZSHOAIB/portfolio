import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The page zoomed out to one board: every section whole and on screen, nothing left behind
// when it zooms back in, and the sidebar following what is selected.

const zoom = (page: Page) => page.locator(".zoom:visible");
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
  { name: "small phone", width: 320, height: 568 },
  { name: "phone", width: 390, height: 844 },
  { name: "phone landscape", width: 667, height: 375 },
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

test("a card on the board: described on hover, flown to and selected on click", async ({ page }) => {
  await start(page);
  await zoom(page).click();
  await expect(board(page)).toBeVisible();
  const card = page.locator("#projects [data-card]").nth(1);
  const name = (await card.getAttribute("data-card"))!.slice("project:".length);
  const b = (await card.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.locator(".inspector .title")).toHaveText(name);
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await settled(page);
  await expect(card).toBeInViewport({ ratio: 0.9 });
  await expect(page.locator(".inspector .title")).toHaveText(name);
  await page.waitForTimeout(250);
  const { violations } = await new AxeBuilder({ page }).include(".panel").analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.locator(".inspector")).toHaveCount(0);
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

test("the inspector is one press from a card, and its links lead somewhere", async ({ page }) => {
  await start(page);
  const inspect = page.locator("#work .inspect").nth(1);
  await inspect.focus();
  await page.keyboard.press("Enter");
  await expect(inspect).toHaveAttribute("aria-pressed", "true");
  const link = page.locator(".inspector button.go").first();
  test.skip((await link.count()) === 0, "nothing connects to this card");
  await link.click();
  await expect(page.locator(".agent-caption")).toBeVisible();
  await expect(page.locator(".inspector")).toBeVisible();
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
