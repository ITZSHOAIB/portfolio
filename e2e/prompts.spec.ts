import AxeBuilder from "@axe-core/playwright";
import { type APIRequestContext, expect, type Page, test } from "@playwright/test";

type Prompt = { slug: string; text: string };

// Prompts as their authors wrote them, from each post's markdown copy.
async function findPrompts(request: APIRequestContext) {
  const res = await request.get("/feed.json");
  if (!res.ok()) return [];
  const { items } = (await res.json()) as { items: { url: string }[] };
  const prompts: Prompt[] = [];
  for (const { url } of items) {
    const slug = new URL(url).pathname.split("/").at(-1)!;
    // A Windows checkout serves `\r\n` too.
    const markdown = (await (await request.get(`/blog/${slug}.md`)).text()).replaceAll("\r\n", "\n");
    // Whole fences, so a prompt shown as an example inside a longer fence isn't taken for one.
    for (const [, , info, text] of markdown.matchAll(/^(`{3,})([^\n]*)\n([\s\S]*?)\n\1$/gm)) {
      if (/^prompt\b/.test(info)) prompts.push({ slug, text });
    }
  }
  return prompts;
}

// The Windows clipboard turns every line break into `\r\n`.
const clipboard = async (page: Page) =>
  (await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r\n", "\n");

test("prompts copy as written and offer every assistant", async ({ page, context, request }) => {
  const prompts = await findPrompts(request);
  test.skip(!prompts.length, "no prompts on this site");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);

  for (const { slug, text } of prompts) {
    await page.goto(`/blog/${slug}`);
    const prompt = page.locator(".prose-post .remark-prompt").filter({ hasText: text.slice(0, 40) });
    await expect(prompt.locator(".remark-prompt-preview")).toBeVisible();
    await expect(prompt.locator(".remark-prompt-service")).toHaveText([
      /Claude/, /ChatGPT/, /Gemini/, /Cursor/, /GitHub Copilot/, /Microsoft Copilot/, /Grok/, /Perplexity/, /Le Chat/,
    ]);
    await prompt.getByRole("button", { name: "Copy", exact: true }).click();
    await expect.poll(() => clipboard(page)).toBe(text);
  }
});

test("a prompt still copies after moving to its post from the blog", async ({ page, context, request }) => {
  const [first] = await findPrompts(request);
  test.skip(!first, "no prompts on this site");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/blog");
  await page.evaluate(() => Object.assign(window, { samePage: true }));
  await page.locator(`a[href="/blog/${first.slug}"]`).first().click();
  await page.locator(".remark-prompt").first().getByRole("button", { name: "Copy", exact: true }).click();
  await expect.poll(() => clipboard(page)).toBe(first.text);
  expect(await page.evaluate(() => "samePage" in window)).toBe(true);
});

test("feeds show a prompt as text, without buttons", async ({ request }) => {
  const [first] = await findPrompts(request);
  test.skip(!first, "no prompts on this site");
  const { items } = (await (await request.get("/feed.json")).json()) as {
    items: { url: string; content_html: string }[];
  };
  const html = items.find(({ url }) => url.endsWith(`/${first.slug}`))!.content_html;
  expect(html).toContain(first.text.slice(0, 40));
  // The class names, not the words: a post may write about remark-prompt.
  expect(html).not.toMatch(/<button|<form|class="[^"]*(remark|language)-prompt/);
});

for (const theme of ["dark", "light"] as const) {
  for (const width of [320, 390, 1440]) {
    test(`a prompt fits and reads well (${width}, ${theme})`, async ({ page, request }) => {
      const [first] = await findPrompts(request);
      test.skip(!first, "no prompts on this site");
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/blog/${first.slug}`);
      const menu = page.locator(".remark-prompt").first().locator("button.remark-prompt-menu");
      await menu.scrollIntoViewIfNeeded();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      await menu.click();
      await expect(page.locator(".remark-prompt-menu-list").first()).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).include(".remark-prompt").analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
    });
  }
}
