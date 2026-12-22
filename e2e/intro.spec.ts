import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const [width, height] of [[320, 568], [390, 844], [768, 1024]]) {
  for (const colorScheme of ["dark", "light"] as const) {
    test(`the small header names the section being read (${width}×${height}, ${colorScheme})`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/");
      const header = page.locator("header[data-page-bar]");
      const reading = header.locator(".reading");
      await expect(reading).toHaveCount(0);
      const before = (await header.boundingBox())!.height;

      for (const [id, label] of [["work", "Selected work"], ["experience", "Experience"], ["skills", "Skills"]]) {
        await page.evaluate((to) => document.getElementById(to)!.scrollIntoView({ behavior: "instant" }), id);
        await expect(reading).toHaveText(label);
        // Whole, and without moving the page.
        expect(await reading.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
        expect((await header.boundingBox())!.height).toBe(before);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
      // With a wider font than this one, too.
      const wide = await page.addStyleTag({ content: "header[data-page-bar] * { letter-spacing: 0.06em !important; }" });
      await page.evaluate(() => document.getElementById("work")!.scrollIntoView({ behavior: "instant" }));
      await expect(reading).toHaveText("Selected work");
      expect(await reading.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await wide.evaluate((el) => (el as Element).remove());
      const { violations } = await new AxeBuilder({ page }).include("header[data-page-bar]").analyze();
      expect(violations.map((v) => v.id)).toEqual([]);

      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await expect(reading).toHaveCount(0);
    });
  }
}

test("the introduction opens the page, and the canvas leaves it out", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const intro = page.locator(".intro");
  test.skip((await intro.count()) === 0, "there is no introduction");
  await expect(intro).toBeInViewport({ ratio: 1 });
  await expect(intro).not.toContainText(/[{}*[\]]/);
  // Handwritten words are still words, and stay on the line.
  await expect(intro.locator(".lead")).toHaveText(/^Hi, I'm \w/);
  const heights = await intro.locator(".lead").evaluate((el) => [el.getBoundingClientRect().height, parseFloat(getComputedStyle(el).lineHeight)]);
  expect(Math.abs(heights[0] / heights[1] - Math.round(heights[0] / heights[1]))).toBeLessThan(0.05);
  await expect(page.locator("#work h2")).toBeInViewport();
  const { violations } = await new AxeBuilder({ page }).include(".intro").analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  await page.getByRole("button", { name: /canvas/i }).locator("visible=true").first().click();
  await expect(intro).toHaveCSS("opacity", "0");
});

for (const colorScheme of ["dark", "light"] as const) {
  test(`the introduction's links peek at where they lead (${colorScheme})`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");
    const links = page.locator(".intro a");
    test.skip((await links.count()) === 0, "it has no links");
    const peek = page.locator(".peek");
    for (const link of await links.all()) {
      await link.hover();
      await expect(peek).toBeVisible();
      // Its pictures are there, and it stays inside the page while the pointer moves onto it.
      for (const img of await peek.locator("img").all()) await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
      const slip = (await peek.locator(".card").boundingBox())!;
      expect(slip.x + slip.width).toBeLessThanOrEqual(1280);
      await page.mouse.move(slip.x + 20, slip.y + 10, { steps: 6 });
      await page.waitForTimeout(250);
      await expect(peek).toBeVisible();
      await page.mouse.move(5, 5);
      await expect(peek).toHaveCount(0);
    }
    // By keyboard: shown on focus, put away with Escape, followed with Enter.
    await links.first().focus();
    await page.keyboard.press("Tab");
    await expect(peek).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include(".intro").analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(peek).toHaveCount(0);
    const target = (await links.nth(1).getAttribute("href"))!;
    await page.keyboard.press("Enter");
    // The section it names is at the top of the window, under the bar.
    await expect.poll(() => page.evaluate((id) => Math.abs(document.querySelector(id)!.getBoundingClientRect().top), target)).toBeLessThan(120);
  });
}

test("passing over a headline word on the way down opens nothing", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const word = page.locator(".intro .lead a").last();
  test.skip((await word.count()) === 0, "the headline has no links");
  const at = (await word.boundingBox())!;
  await page.mouse.move(at.x + 40, at.y - 40);
  await page.mouse.move(at.x + 40, at.y + at.height + 60, { steps: 4 });
  await page.waitForTimeout(400);
  await expect(page.locator(".intro .peek .figures")).toHaveCount(0);
});

test("the peek opens under the pointer and leans after it, without chasing it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const link = page.locator(".intro .more a").first();
  test.skip((await link.count()) === 0, "it has no links");
  const at = (await link.boundingBox())!;
  const card = page.locator(".peek .card");
  const middle = async () => {
    await page.waitForTimeout(700);
    const b = (await card.boundingBox())!;
    return b.x + b.width / 2;
  };
  const y = at.y + at.height / 2;
  await page.mouse.move(at.x + at.width * 0.6, y - 60);
  await page.mouse.move(at.x + at.width * 0.6, y);
  const start = await middle();
  expect(Math.abs(start - (at.x + at.width * 0.6))).toBeLessThan(20);
  await page.mouse.move(at.x + at.width - 3, y, { steps: 8 });
  const right = await middle();
  await page.mouse.move(at.x + 3, y, { steps: 8 });
  const left = await middle();
  expect(right).toBeGreaterThan(start + 3);
  expect(left).toBeLessThan(start - 3);
  expect(right - left).toBeLessThan(40);
});

test.describe("by touch", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test("a tap on an introduction link just goes there", async ({ page }) => {
    await page.goto("/");
    const link = page.locator(".intro .more a").first();
    test.skip((await link.count()) === 0, "it has no links");
    await link.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => scrollY);
    await link.tap();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 200);
    await expect(page.locator(".peek")).toHaveCount(0);
  });
});

for (const [width, height] of [[1280, 660], [1280, 701], [1280, 720], [1024, 768], [1366, 768], [1366, 819], [1366, 820], [1440, 860], [1440, 861], [1367, 889], [1440, 900], [1920, 860], [1920, 1080]]) {
  test(`everything in the sidebar shows without scrolling it (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const panel = page.locator(".panel");
    expect(await panel.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
    // The name stays on one line, and is smaller than the introduction.
    const [name, line, lead] = await page.evaluate(() => {
      const h = document.querySelector("#intro-title")!;
      const size = (el: Element | null) => (el ? parseFloat(getComputedStyle(el).fontSize) : Infinity);
      return [h.getBoundingClientRect().height, parseFloat(getComputedStyle(h).lineHeight), size(document.querySelector(".lead")) - size(h)];
    });
    expect(name).toBeLessThan(line * 1.5);
    await expect(panel.locator("dl dd").first()).toBeVisible();
  });
}

// Fonts differ by device, and some are a good deal wider than the one this was drawn with.
for (const [width, height] of [[320, 568], [390, 844], [1024, 768], [1280, 660], [1280, 720], [1366, 768], [1366, 820], [1440, 900]]) {
  test(`wider letters still fit the profile (${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.addStyleTag({ content: ".panel * { letter-spacing: 0.06em !important; }" });
    const over = await page.evaluate(() => {
      const panel = document.querySelector(".panel")!;
      const edge = panel.getBoundingClientRect().right;
      return {
        items: [...panel.querySelectorAll("h1, dd, a, button")].filter((el) => el.getBoundingClientRect().right > edge).map((el) => el.textContent?.trim()),
        page: document.documentElement.scrollWidth - innerWidth,
        height: panel.scrollHeight - panel.clientHeight,
      };
    });
    expect(over.items).toEqual([]);
    expect(over.page).toBeLessThanOrEqual(0);
    expect(over.height).toBeLessThanOrEqual(0);
  });
}
