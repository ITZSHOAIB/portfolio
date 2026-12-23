import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The keyboard shortcuts: search on every page, single keys that stay out of the way of
// typing, and the list that explains them and turns them off.

const bar = (page: Page) => page.locator("dialog.bar[open]");
const help = (page: Page) => page.locator("dialog.keys[open]");

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}
async function openPost(page: Page) {
  await open(page, "/blog");
  await page.keyboard.press("j");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/blog\/.+/);
}

for (const path of ["/", "/blog", "/tags/ai-agents"]) {
  test(`search opens on ${path}`, async ({ page }) => {
    const res = await page.goto(path);
    test.skip(res?.status() === 404, "not on this site");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Control+k");
    await expect(bar(page)).toBeVisible();
    await page.keyboard.press("Control+k");
    await expect(bar(page)).toHaveCount(0);
    await page.keyboard.press("/");
    await expect(bar(page)).toBeVisible();
    await expect(page.locator(".bar input")).toHaveValue("");
  });
}

test("what is typed while the search loads is kept", async ({ page }) => {
  await open(page, "/blog");
  await page.route("**/_app/**", async (route) => {
    await new Promise((r) => setTimeout(r, 600));
    await route.continue();
  });
  await page.keyboard.press("/");
  await page.keyboard.type("typex");
  await page.keyboard.press("Backspace");
  await expect(bar(page)).toHaveCount(0);
  await expect(page.locator(".bar input")).toHaveValue("type");
  await page.keyboard.type("script");
  await expect(page.locator('.bar-row[id^="bar-hit"]').first()).toBeVisible();
});

test("a Mac uses ⌘, and says so", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "platform", { get: () => "MacIntel" }));
  await open(page, "/");
  await expect(page.locator(".agent-launch kbd")).toHaveText(["⌘", "K"]);
  await page.keyboard.press("Control+k");
  await expect(bar(page)).toHaveCount(0);
  await page.keyboard.press("Meta+k");
  await expect(bar(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await open(page, "/blog");
  await expect(page.locator(".site-search kbd")).toHaveText(["⌘", "K"]);
});

test("from the blog, a result is shown on the home page and a post opens", async ({ page }) => {
  await open(page, "/blog");
  await page.keyboard.press("Control+k");
  await page.keyboard.type("typescript");
  const { violations } = await new AxeBuilder({ page }).include("dialog.bar").analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.locator('.bar-row[id^="bar-hit"]').first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(".agent-caption")).toBeVisible();
  await expect(page.locator(".agent-marquee").first()).toBeInViewport();

  await open(page, "/blog");
  await page.keyboard.press("/");
  await page.locator(".bar-row").first().click();
  await expect(page.locator(".agent-caption")).toBeVisible();
});

test("numbers go to sections, on the page, the canvas and from the blog", async ({ page }) => {
  await open(page, "/");
  await page.keyboard.press("3");
  await expect(page.locator("#projects")).toBeFocused();
  await expect(page.locator("#projects h2")).toBeInViewport();
  await page.keyboard.press("c");
  await expect(page.locator(".board.ready")).toBeVisible();
  await page.keyboard.press("4");
  await expect(page.locator("html.boarding")).toHaveCount(0);
  await expect(page.locator("#skills")).toBeFocused();
  await expect(page.locator("#skills h2")).toBeInViewport();
  await open(page, "/blog");
  await page.keyboard.press("2");
  await expect(page).toHaveURL(/\/#experience$/);
  await expect(page.locator("#experience h2")).toBeInViewport();
});

test("J and K go through the posts, then from post to post", async ({ page }) => {
  await open(page, "/blog");
  const at = () => page.evaluate(() => document.activeElement?.getAttribute("href"));
  await page.keyboard.press("j");
  const first = await at();
  await page.keyboard.press("j");
  const second = await at();
  expect(second).not.toBe(first);
  await page.keyboard.press("k");
  expect(await at()).toBe(first);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`${first}$`));
  await page.keyboard.press("j");
  await expect(page).toHaveURL(new RegExp(`${second}$`));
  await page.keyboard.press("k");
  await expect(page).toHaveURL(new RegExp(`${first}$`));
});

test("the keys are shown on what they do, until they are turned off", async ({ page }) => {
  await open(page, "/");
  await expect(page.locator(".view:visible kbd")).toHaveText("C");
  const layers = page.locator(".panel nav a");
  await expect(layers.locator("kbd")).toHaveText(["1", "2", "3", "4", "5"].slice(0, await layers.count()));
  const { violations } = await new AxeBuilder({ page }).include(".panel").analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: "Press ? for shortcuts" }).click();
  await page.getByRole("switch").click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".panel kbd, .hint")).toHaveCount(0);
});

test.describe("by touch", () => {
  test.use({ viewport: { width: 1180, height: 820 }, isMobile: true, hasTouch: true });
  test("no keys are shown", async ({ page }) => {
    await open(page, "/");
    await expect(page.locator(".view:visible")).toHaveCount(1);
    await expect(page.locator(".panel kbd:visible, .hint:visible")).toHaveCount(0);
  });
});

test("typing is just typing", async ({ page }) => {
  await open(page, "/");
  await page.keyboard.press("/");
  await page.keyboard.type("c1?/");
  await expect(page.locator(".bar input")).toHaveValue("c1?/");
  await expect(help(page)).toHaveCount(0);
  await open(page, "/blog");
  const field = page.locator("main input").first();
  await field.focus();
  await page.keyboard.type("j/2?");
  await expect(field).toHaveValue("j/2?");
  await expect(page).toHaveURL(/\/blog/);
});

for (const scheme of ["dark", "light"] as const) {
  test(`the list explains the keys and turns them off (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page, "/");
    await page.keyboard.press("?");
    await expect(help(page)).toBeVisible();
    await page.waitForTimeout(250);
    const axe = async () => (await new AxeBuilder({ page }).include("dialog.keys").analyze()).violations.map((v) => v.id);
    expect(await axe()).toEqual([]);
    await page.getByRole("switch", { name: "Single-key shortcuts" }).click();
    await page.waitForTimeout(250);
    expect(await axe()).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(help(page)).toHaveCount(0);

    // Remembered, and Ctrl + K still leads back to the switch.
    await page.reload();
    await page.waitForLoadState("networkidle");
    for (const key of ["c", "3", "/", "?"]) await page.keyboard.press(key);
    await expect(page.locator("html.boarding, dialog[open]")).toHaveCount(0);
    await page.keyboard.press("Control+k");
    await page.keyboard.type("shortcuts");
    await page.keyboard.press("Enter");
    await expect(help(page)).toBeVisible();
    await expect(page.getByRole("switch")).not.toBeChecked();
  });
}

test("a post's header fits a small phone", async ({ page }) => {
  await openPost(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(page.locator(".site-search")).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("the search says what Enter will do, and never denies a place it found", async ({ page }) => {
  await page.goto("/");
  await page.locator(".agent.docked").waitFor({ state: "attached" });
  await page.keyboard.press("ControlOrMeta+k");
  const field = page.getByRole("combobox");
  await expect(page.locator(".bar-foot")).toContainText("ask");
  await field.fill("skills");
  await expect(page.getByRole("group", { name: "Go to" }).getByRole("option")).toContainText("Skills");
  await expect(page.locator(".bar-note")).toHaveCount(0);
  await field.fill("typescript");
  await expect(page.getByRole("group", { name: "Results" }).getByRole("option").first()).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".bar-count")).toContainText("result");
});
