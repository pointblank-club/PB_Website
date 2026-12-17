import type { Page } from "@playwright/test";
import { expect, hasDatabase, NEEDS_DATABASE, test } from "./support";

const cards = (page: Page) => page.locator("#talks article");

test.describe("talks", () => {
  test.skip(!hasDatabase, NEEDS_DATABASE);

  test.beforeEach(async ({ page }) => {
    await page.goto("/talks");
    await expect(cards(page).first()).toBeVisible();
  });

  test("shows nine talks first and more on request", async ({ page }) => {
    await expect(page.getByRole("tab")).toHaveText([
      "All",
      "Conference",
      "Talks",
      "Other",
    ]);
    await expect(cards(page)).toHaveCount(9);
    await page.getByRole("button", { name: "View More" }).click();
    expect(await cards(page).count()).toBeGreaterThan(9);
    expect(await cards(page).count()).toBeLessThanOrEqual(18);
  });

  test("View More goes away once everything is shown", async ({ page }) => {
    const more = page.getByRole("button", { name: "View More" });
    // The button is removed by the click that reveals the last talks, so a click may find it gone.
    for (let i = 0; i < 20 && (await more.isVisible()); i++)
      await more.click({ timeout: 2000 }).catch(() => {});
    await expect(more).toBeHidden();
    const ids = await cards(page).getByRole("heading").allInnerTexts();
    expect(ids.length).toBeGreaterThan(9);
  });

  test("the page stays short enough to browse", async ({ page }) => {
    const height = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    const viewport = page.viewportSize()!.height;
    expect(height / viewport).toBeLessThan(10);
  });

  test("each card has a title, event and date, speakers and a photo", async ({
    page,
  }) => {
    for (const card of await cards(page).all()) {
      await expect(card.getByRole("heading")).toHaveText(/\S/);
      await expect(card.locator("h2 + p")).toHaveText(/, [A-Z][a-z]{2} \d{4}$/);
      await expect(card.locator("h2 + p + p")).toHaveText(/\S/);
      await expect(card.locator("img").first()).toBeAttached();
    }
  });

  test("talks are newest first", async ({ page }) => {
    const dates = (await cards(page).locator("h2 + p").allInnerTexts()).map(
      (line) => Date.parse(`1 ${line.split(", ").at(-1)}`),
    );
    expect(dates.every((time, i) => i === 0 || dates[i - 1] >= time)).toBe(
      true,
    );
  });

  test("type tabs filter the list and reset paging", async ({ page }) => {
    await page.getByRole("button", { name: "View More" }).click();
    const all = await cards(page).count();
    for (const tab of ["Conference", "Talks", "Other"]) {
      await page.getByRole("tab", { name: tab, exact: true }).click();
      await expect(page.getByRole("tab", { selected: true })).toHaveText(tab);
      expect(await cards(page).count()).toBeLessThanOrEqual(9);
    }
    await page.getByRole("tab", { name: "All" }).click();
    await expect(cards(page)).toHaveCount(Math.min(9, all));
  });

  test("search filters, is kept in the URL and can be cleared", async ({
    page,
  }) => {
    const title = (
      await cards(page).first().getByRole("heading").innerText()
    ).trim();
    const word =
      title.split(/\s+/).find((part) => /^[A-Za-z]{5,}$/.test(part)) ??
      title.slice(0, 5);
    const search = page.getByRole("searchbox");

    await search.fill(word);
    await expect(page).toHaveURL(
      new RegExp(`/talks\\?${encodeURIComponent(word)}$`),
    );
    await expect(
      cards(page).getByRole("heading").filter({ hasText: title }),
    ).toHaveCount(1);

    await search.fill("");
    await expect(page).toHaveURL(/\/talks$/);
    await expect(cards(page)).toHaveCount(9);
  });

  test("a search link opens already filtered", async ({ page }) => {
    await page.goto("/talks?zzzz-no-such-talk");
    await expect(page.getByRole("searchbox")).toHaveValue("zzzz-no-such-talk");
    await expect(cards(page)).toHaveCount(0);
    await expect(page.getByText("No talks found.")).toBeVisible();
    await expect(page.getByRole("button", { name: "View More" })).toBeHidden();
  });

  test("search also matches a speaker's name", async ({ page }) => {
    const speaker = (
      await cards(page).first().locator("h2 + p + p").innerText()
    )
      .split(",")[0]
      .trim();
    await page.getByRole("searchbox").fill(speaker);
    await expect(cards(page).first().locator("h2 + p + p")).toContainText(
      speaker,
    );
  });

  test("Read More reveals the description of one talk at a time", async ({
    page,
  }) => {
    const first = cards(page).first();
    const second = cards(page).nth(1);
    const paragraphs = await first.locator("p").count();

    await first.getByRole("button", { name: "Read More" }).click();
    await expect(first.locator("p")).toHaveCount(paragraphs + 1);
    await second.getByRole("button", { name: "Read More" }).click();
    await expect(first.locator("p")).toHaveCount(paragraphs);
    await expect(
      second.getByRole("button", { name: "Read Less" }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  test("recordings and speaker profiles open in a new tab", async ({
    page,
  }) => {
    for (const link of await cards(page).getByRole("link").all()) {
      await expect(link).toHaveAttribute("href", /^https?:\/\//);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
    }
  });

  test("cards are not tilted or faded by scrolling", async ({ page }) => {
    await page.evaluate(() => window.scrollBy(0, 600));
    await page.waitForTimeout(300);
    const altered = await cards(page).evaluateAll(
      (els) =>
        els.filter(
          (el) =>
            getComputedStyle(el).transform !== "none" ||
            getComputedStyle(el).opacity !== "1",
        ).length,
    );
    expect(altered).toBe(0);
  });

  test("admin controls are hidden from visitors", async ({ page }) => {
    await expect(
      page.getByRole("button", { name: /Add Talk|Edit|Delete/ }),
    ).toHaveCount(0);
  });
});
