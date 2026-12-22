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
  await expect(intro).not.toContainText(/[{}*]/);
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
