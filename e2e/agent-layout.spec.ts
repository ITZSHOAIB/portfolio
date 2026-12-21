import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The agent's bubbles (greeting, menu, answers, collapsed pill) and the selection labels
// must stay whole on every screen: inside the viewport, not under the phone's sticky
// header or the floating dock, and never making the page scroll sideways. The questions
// come from content/agent.ts, so this walks whatever the menu offers.

const screens = [
  { name: "small phone", width: 320, height: 568, mobile: true },
  { name: "phone", width: 360, height: 740, mobile: true },
  { name: "iPhone SE", width: 375, height: 667, mobile: true },
  { name: "iPhone", width: 390, height: 844, mobile: true },
  { name: "large phone", width: 414, height: 896, mobile: true },
  { name: "phone landscape", width: 667, height: 375, mobile: true },
  { name: "tablet", width: 768, height: 1024, mobile: true },
  { name: "desktop", width: 1440, height: 900, mobile: false },
];

const AGENT = 'aside[aria-label$="agent"]';

// Everything of the agent's that is showing and cut off, covered, or overflowing.
async function problems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const vw = document.documentElement.clientWidth;
    const vh = innerHeight;
    const name = (el: Element) => el.className.toString().split(" ")[0];
    const showing = (el: Element) =>
      el.getBoundingClientRect().width > 0 &&
      el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const overlaps = (a: DOMRect, b: DOMRect | null | undefined) =>
      !!b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

    const header = document.querySelector("header.sticky");
    const headerBox = header && getComputedStyle(header).display !== "none" ? header.getBoundingClientRect() : null;
    const dockBox = document.querySelector(".agent-launch")?.getBoundingClientRect();

    for (const el of document.querySelectorAll(".agent-tag, .agent-card, .agent-menu, .agent-caption, .agent-pill, .agent-launch, .agent-steps, .sel-label")) {
      if (!showing(el)) continue;
      const b = el.getBoundingClientRect();
      // Selection labels belong to the page and may scroll out vertically; bubbles may not.
      const label = el.classList.contains("sel-label");
      if (b.left < -0.5 || b.right > vw + 0.5) out.push(`${name(el)} is cut off sideways (${Math.round(b.left)}–${Math.round(b.right)} of ${vw})`);
      if (!label && (b.top < -0.5 || b.bottom > vh + 0.5)) out.push(`${name(el)} is cut off vertically (${Math.round(b.top)}–${Math.round(b.bottom)} of ${vh})`);
      const onScreen = b.bottom > 0 && b.top < vh;
      if (onScreen && el.matches(".agent-caption, .agent-pill, .agent-card, .agent-menu, .sel-label")) {
        if (overlaps(b, headerBox)) out.push(`${name(el)} is under the header`);
        if (!el.closest(".agent-dock, .agent.docked") && overlaps(b, dockBox)) out.push(`${name(el)} is under the dock button`);
      }
    }
    if (document.documentElement.scrollWidth > vw + 1) {
      out.push(`the page scrolls sideways (${document.documentElement.scrollWidth} > ${vw})`);
    }
    return out;
  });
}

// Narrow screens show the sticky header, and the agent's dock lives in it.
const inHeader = (page: Page) =>
  page.evaluate(() => {
    const header = document.querySelector("header.sticky");
    return !!header && getComputedStyle(header).display !== "none";
  });

for (const screen of screens) {
  test.describe(`agent on ${screen.name} (${screen.width}×${screen.height})`, () => {
    test.use({
      viewport: { width: screen.width, height: screen.height },
      isMobile: screen.mobile,
      hasTouch: screen.mobile,
    });

    test.beforeEach(async ({ page }) => {
      await page.goto("/");
      test.skip((await page.locator(".agent-launch").count()) === 0, "the agent is turned off");
      // It flies in to the dock: on wide screens it greets from there; on narrow ones the
      // dock is in the header and it lands without a word.
      if (await inHeader(page)) await expect(page.locator(".agent.docked")).toBeAttached();
      else await expect(page.locator(".agent-card")).toBeVisible();
      await page.waitForTimeout(400);
    });

    test("greeting and menu stay whole", async ({ page }) => {
      if (await inHeader(page)) {
        // Nothing pops up over the page, and the dock sits inside the header.
        await page.waitForTimeout(1_500);
        await expect(page.locator(".agent-card")).toHaveCount(0);
        const [dock, header] = await Promise.all([
          page.locator(".agent-launch").boundingBox(),
          page.locator("header.sticky").boundingBox(),
        ]);
        expect(dock!.y).toBeGreaterThanOrEqual(header!.y);
        expect(dock!.y + dock!.height).toBeLessThanOrEqual(header!.y + header!.height);
      }
      expect(await problems(page), "greeting").toEqual([]);
      await page.keyboard.press("Escape");
      await page.locator(".agent-launch").click();
      await expect(page.locator(".agent-menu")).toBeVisible();
      expect(await problems(page), "menu").toEqual([]);
      const axe = await new AxeBuilder({ page }).include(AGENT).analyze();
      expect(axe.violations.map((v) => v.id)).toEqual([]);
    });

    test("every answer stays whole, open and collapsed", async ({ page }) => {
      test.setTimeout(120_000); // each answer plays out its steps in real time
      await page.keyboard.press("Escape");
      await page.locator(".agent-launch").click();
      const questions = page.locator(".agent-menu button:not(.quiet, .handoff)");
      const count = await questions.count();
      expect(count).toBeGreaterThan(0);
      await page.keyboard.press("Escape");

      for (let i = 0; i < count; i++) {
        await page.locator(".agent-launch").click();
        const question = questions.nth(i);
        const ask = await question.innerText();
        await question.click();
        const caption = page.locator(".agent-caption");
        await expect(caption, ask).toBeVisible({ timeout: 15_000 });
        // Let it finish typing and settle where it keeps the answer in view.
        await expect(caption.locator(".agent-caption-foot")).toBeVisible();
        await page.waitForTimeout(2_500);
        expect(await problems(page), `answer: ${ask}`).toEqual([]);
        const axe = await new AxeBuilder({ page }).include(AGENT).analyze();
        expect(axe.violations.map((v) => v.id), `axe: ${ask}`).toEqual([]);

        await page.getByRole("button", { name: "Collapse the answer" }).click();
        await expect(page.locator(".agent-pill")).toBeVisible();
        expect(await problems(page), `collapsed: ${ask}`).toEqual([]);

        await page.keyboard.press("Escape");
        await expect(page.locator(".agent-pill, .agent-caption")).toHaveCount(0);
        await page.waitForTimeout(1_300); // glides home to the dock
        expect(await problems(page), `after closing: ${ask}`).toEqual([]);
      }
    });
  });
}
