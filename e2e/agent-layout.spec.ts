import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The agent's command bar, answers, collapsed pill and selection labels must stay whole on
// every screen: inside the viewport, not under the bar at the top, and never making the page
// scroll sideways. The questions come from content/agent.ts, so this walks whatever is there.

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

    const headerBox = [...document.querySelectorAll("[data-page-bar]")].find(showing)?.getBoundingClientRect();

    for (const el of document.querySelectorAll(".agent-tag, .agent-caption, .agent-pill, .agent-launch, .agent-steps, .sel-label, .spot-panel")) {
      if (!showing(el)) continue;
      const b = el.getBoundingClientRect();
      // Selection labels belong to the page and may scroll out vertically; bubbles may not.
      const label = el.classList.contains("sel-label");
      if (b.left < -0.5 || b.right > vw + 0.5) out.push(`${name(el)} is cut off sideways (${Math.round(b.left)}–${Math.round(b.right)} of ${vw})`);
      if (!label && (b.top < -0.5 || b.bottom > vh + 0.5)) out.push(`${name(el)} is cut off vertically (${Math.round(b.top)}–${Math.round(b.bottom)} of ${vh})`);
      const onScreen = b.bottom > 0 && b.top < vh;
      if (onScreen && el.matches(".agent-caption, .agent-pill, .sel-label")) {
        if (overlaps(b, headerBox)) out.push(`${name(el)} is under the header`);
      }
    }
    if (document.documentElement.scrollWidth > vw + 1) {
      out.push(`the page scrolls sideways (${document.documentElement.scrollWidth} > ${vw})`);
    }
    return out;
  });
}

const launch = (page: Page) => page.locator(".agent-launch:visible");
const field = (page: Page) => page.getByRole("combobox");
const rows = (page: Page) => page.locator(".bar-row");

async function start(page: Page) {
  await page.goto("/");
  test.skip((await page.locator(".agent-launch").count()) === 0, "the agent is turned off");
  await expect(page.locator(".agent.docked")).toBeAttached(); // ready
}

async function axe(page: Page, include: string, what: string) {
  const { violations } = await new AxeBuilder({ page }).include(include).analyze();
  expect(violations.map((v) => v.id), `axe: ${what}`).toEqual([]);
}

for (const screen of screens) {
  test.describe(`agent on ${screen.name} (${screen.width}×${screen.height})`, () => {
    test.use({
      viewport: { width: screen.width, height: screen.height },
      isMobile: screen.mobile,
      hasTouch: screen.mobile,
    });
    test.beforeEach(({ page }) => start(page));

    test("the command bar stays whole", async ({ page }) => {
      expect(await problems(page), "at rest").toEqual([]);
      await launch(page).click();
      await expect(field(page)).toBeFocused();
      await page.waitForTimeout(250);
      expect(await problems(page), "empty").toEqual([]);
      await axe(page, "dialog.bar", "empty");

      await field(page).fill("typescript");
      await expect(rows(page).first()).toBeVisible();
      expect(await problems(page), "results").toEqual([]);
      await axe(page, "dialog.bar", "results");

      await field(page).fill("zzyzx quux");
      await expect(page.locator(".bar-note")).toBeVisible();
      expect(await problems(page), "nothing found").toEqual([]);

      // The same question, handed to an outside assistant in the same place.
      const outside = page.locator("#bar-outside");
      if (!(await outside.count())) return;
      await outside.click();
      const ask = page.locator("dialog.ask");
      await expect(ask.locator("textarea")).toHaveValue("zzyzx quux");
      await expect(ask.getByRole("link", { name: /zzyzx.*opens Claude/ })).toHaveAttribute("href", /claude\.ai.*zzyzx/);
      // Every ready question opens the chosen assistant in one click.
      await ask.getByText("ChatGPT", { exact: true }).click();
      await expect(ask.getByRole("link", { name: /Quick summary/ })).toHaveAttribute("href", /chatgpt\.com.*llms-full/);
      expect(await problems(page), "ask an assistant").toEqual([]);
      await axe(page, "dialog.ask", "ask an assistant");
      await ask.getByText("Fit for a role").click();
      await expect(ask.locator("textarea")).toHaveValue("");
      await expect(ask.locator("textarea")).toBeFocused();
      await ask.locator("summary").click();
      expect(await problems(page), "fit for a role, developer notes open").toEqual([]);
      await axe(page, "dialog.ask", "fit for a role");
      await ask.locator("textarea").fill("Senior engineer, remote");
      await expect(ask.getByRole("link", { name: /Check the fit/ })).toHaveAttribute("href", /Senior%20engineer/);
      await ask.getByRole("button", { name: "Back to questions" }).click();
      await ask.getByRole("button", { name: "Back to search" }).click();
      await expect(field(page)).toBeFocused();
    });

    test("every answer stays whole, open and collapsed", async ({ page }) => {
      test.setTimeout(120_000);
      await launch(page).click();
      const questions = page.locator('.bar-row[id^="bar-q"]');
      const count = await questions.count();
      expect(count).toBeGreaterThan(0);
      await page.keyboard.press("Escape");

      // Every suggested question, then a search.
      for (let i = 0; i <= count; i++) {
        await launch(page).click();
        if (i === count) await field(page).fill("typescript");
        const row = i === count ? rows(page).first() : questions.nth(i);
        const ask = await row.innerText();
        await row.click();
        const caption = page.locator(".agent-caption");
        await expect(caption, ask).toBeVisible({ timeout: 15_000 });
        // Let the cursor land and the answer settle in view.
        await expect(caption.locator(".agent-caption-foot")).toBeVisible();
        await page.waitForTimeout(900);
        expect(await problems(page), `answer: ${ask}`).toEqual([]);
        await axe(page, AGENT, ask);

        await page.getByRole("button", { name: "Collapse the answer" }).click();
        await expect(page.locator(".agent-pill")).toBeVisible();
        expect(await problems(page), `collapsed: ${ask}`).toEqual([]);

        await page.keyboard.press("Escape");
        await expect(page.locator(".agent-pill, .agent-caption")).toHaveCount(0);
        await page.waitForTimeout(700); // glides home to the search field
        expect(await problems(page), `after closing: ${ask}`).toEqual([]);
      }
    });
  });
}

test.describe("asking by keyboard", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test.beforeEach(({ page }) => start(page));

  test("shortcut, arrows, Enter, next match, Escape", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await expect(field(page)).toBeFocused();
    await page.keyboard.press("Control+k");
    await expect(field(page)).toBeHidden();

    await page.keyboard.press("Control+k");
    await page.keyboard.type("typescript");
    expect(await rows(page).count()).toBeGreaterThan(1);
    await page.keyboard.press("ArrowDown");
    await expect(rows(page).nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(field(page)).toHaveAttribute("aria-activedescendant", (await rows(page).nth(1).getAttribute("id"))!);
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await expect(field(page)).toBeHidden();
    await expect(page.locator(".agent-caption")).toBeVisible({ timeout: 15_000 });
    // The matched words are lit on the page.
    expect(await page.evaluate(() => CSS.highlights.get("agent-match")?.size ?? 0)).toBeGreaterThan(0);

    const next = page.getByRole("button", { name: "Next match" });
    await next.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".agent-caption")).toContainText("Match 2 of", { timeout: 15_000 });
    await expect(next).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator(".agent-caption")).toHaveCount(0);
    await expect(launch(page)).toBeFocused();
    expect(await page.evaluate(() => CSS.highlights.has("agent-match"))).toBe(false);
  });

  test("the answer arrives within two seconds of Enter", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.keyboard.type("typescript");
    const ms = await page.evaluate(async () => {
      const started = performance.now();
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      const lit = () => {
        const range = [...((CSS.highlights.get("agent-match") as Iterable<Range> | undefined) ?? [])][0];
        const box = range?.getBoundingClientRect();
        return !!box && box.top > 0 && box.bottom < innerHeight && !!document.querySelector(".agent-caption");
      };
      while (!lit() && performance.now() - started < 5_000) await new Promise(requestAnimationFrame);
      return performance.now() - started;
    });
    expect(ms).toBeLessThan(2_000);
  });

  test("says so when the page has no answer", async ({ page }) => {
    await launch(page).click();
    await field(page).fill("zzyzx");
    await expect(page.locator(".bar-note")).toContainText("zzyzx");
    await expect(page.locator('.bar-row[id^="bar-hit"]')).toHaveCount(0);
  });

  test("a pasted job posting goes to the assistant dialog", async ({ page }) => {
    await launch(page).click();
    await field(page).fill("We are hiring an engineer who knows TypeScript. ".repeat(12));
    await expect(rows(page)).toHaveCount(1);
    await page.keyboard.press("Enter");
    await expect(page.locator("dialog[open] textarea")).toHaveValue(/We are hiring/);
  });
});
