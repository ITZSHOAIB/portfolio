import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// The blog's pages of cards, and a post, in the home page's style. A site may have one post,
// or none, so each test says what it needs.
for (const theme of ["dark", "light"] as const) {
  for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1440, 900]]) {
    test(`the blog page fits and reads well (${width}×${height}, ${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height });
      const res = await page.goto("/blog");
      test.skip(res?.status() === 404, "no blog on this site");
      const title = page.locator("h1");
      await expect(title).toHaveText(/\w/);
      await expect(title).not.toHaveText(/\*/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
    });
  }
}

test("topics filter the list, and the rarer ones are one click away", async ({ page }) => {
  await page.goto("/blog");
  const topics = page.getByRole("group", { name: "Filter by topic" });
  const chips = topics.getByRole("button");
  test.skip((await page.locator("article").count()) < 2, "one post or none");
  await expect(chips.first()).toBeEnabled();
  const all = await page.locator("article").count();
  const before = await chips.count();
  const more = page.getByRole("button", { name: /^\+\d+ more$/ });
  if (await more.count()) {
    await more.click();
    expect(await chips.count()).toBeGreaterThanOrEqual(before);
  }
  const rare = chips.last();
  await rare.click();
  await expect(rare).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/tag=/);
  expect(await page.locator("article").count()).toBeLessThanOrEqual(all);
  // Folding the list away keeps the topic that is on.
  const fewer = page.getByRole("button", { name: "Fewer" });
  if (await fewer.count()) await fewer.click();
  await expect(topics.locator('[aria-pressed="true"]')).toHaveCount(1);
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.locator("article")).toHaveCount(all);
});

test("on the blog the search lists posts first", async ({ page }) => {
  await page.goto("/blog");
  const post = page.locator("article a[href^='/blog/']").first();
  test.skip((await post.count()) === 0, "no posts");
  const title = (await post.textContent())!.trim();
  await page.locator(".site-search").click();
  await expect(page.getByRole("combobox")).toHaveAttribute("placeholder", "Search posts and work");
  await page.getByRole("combobox").fill(title);
  await expect(page.getByRole("option").first()).toContainText(title.split(/\s+/).slice(0, 2).join(" "));
});

test("a post keeps its topics at the end", async ({ page }) => {
  await page.goto("/blog");
  const post = page.locator("article a[href^='/blog/']").first();
  test.skip((await post.count()) === 0, "no posts");
  await page.goto((await post.getAttribute("href"))!);
  const tags = page.locator("article > .tags");
  test.skip((await tags.count()) === 0, "a post without topics");
  const body = (await page.locator(".prose-post").boundingBox())!;
  expect((await tags.boundingBox())!.y).toBeGreaterThanOrEqual(body.y + body.height);
});

test("animated covers wait for the page, and reduced motion never downloads them", async ({ page }) => {
  let loaded = false;
  const early: string[] = [];
  const motion: string[] = [];
  page.on("load", () => (loaded = true));
  page.on("request", (r) => {
    if (!/\/cover\.(webp|mp4|webm)$/.test(r.url())) return;
    motion.push(r.url());
    if (!loaded) early.push(r.url());
  });
  await page.goto("/blog");
  const covers = page.locator(".cover");
  test.skip((await covers.count()) === 0, "no covers");
  await page.waitForTimeout(1500);
  test.skip(motion.length === 0, "no animated covers near the top");
  expect(early).toEqual([]);
  await expect(page.locator(".cover-motion.is-ready").first()).toBeVisible();

  motion.length = 0;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await covers.last().scrollIntoViewIfNeeded();
  await page.waitForTimeout(1000);
  expect(motion).toEqual([]);
});

test("posts read in Atkinson Hyperlegible, and other pages don't download it", async ({ page }) => {
  const fonts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fonts.push(request.url());
  });
  await page.goto("/blog");
  const post = page.locator("article a[href^='/blog/']").first();
  test.skip(!(await post.count()), "no posts on this site");
  expect(fonts).toEqual([]);

  await page.goto((await post.getAttribute("href"))!);
  await expect
    .poll(() => page.evaluate(() => document.fonts.check('18px "Atkinson Hyperlegible Next Variable"')))
    .toBe(true);
  expect(fonts.some((url) => url.includes("atkinson"))).toBe(true);
  await expect(page.locator(".prose-post > p").first()).toHaveCSS("font-family", /^"Atkinson Hyperlegible/);
});
