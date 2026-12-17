import type { Page } from "@playwright/test";
import { expect, hasDatabase, NEEDS_DATABASE, test } from "./support";

const CATEGORIES = [
  "All",
  "Hackathons",
  "GSoC",
  "LFX",
  "Mitacs",
  "SIH",
  "LIFT",
  "ACM",
  "CP",
  "CTF",
  "GHCI",
  "Certifications",
];
const rows = (page: Page) => page.locator("main article");
const index = (page: Page) =>
  page.getByRole("navigation", { name: "Categories" });
const category = (page: Page, name: string) =>
  index(page).getByRole("button", { name: new RegExp(`^${name}\\s*\\d+$`) });
const highlighted = (page: Page) => rows(page).locator("li:not([data-dimmed])");
const dimmed = (page: Page) => rows(page).locator('li[data-dimmed="true"]');
const countOf = async (page: Page, name: string) =>
  Number(await category(page, name).locator("span").innerText());

async function showAll(page: Page) {
  const more = page.getByRole("button", { name: "View More" });
  for (let i = 0; i < 40 && (await more.isVisible()); i++) await more.click();
}

test.describe("achievements", () => {
  test.skip(!hasDatabase, NEEDS_DATABASE);

  test.beforeEach(async ({ page }) => {
    await page.goto("/achievements");
    await expect(rows(page).first()).toBeVisible();
  });

  test("the index lists every category with a positive count", async ({
    page,
  }) => {
    const labels = await index(page)
      .getByRole("button")
      .evaluateAll((els) =>
        els.map((el) => el.firstChild!.textContent!.trim()),
      );
    expect(labels[0]).toBe("All");
    for (const label of labels) expect(CATEGORIES).toContain(label);
    for (const label of labels)
      expect(await countOf(page, label)).toBeGreaterThan(0);
    await expect(category(page, "All")).toHaveAttribute("aria-pressed", "true");
  });

  test("All equals the sum of the separate categories", async ({ page }) => {
    const labels = await index(page)
      .getByRole("button")
      .evaluateAll((els) =>
        els.map((el) => el.firstChild!.textContent!.trim()),
      );
    let sum = 0;
    // Hackathons already includes SIH, so SIH is not added again.
    for (const label of labels.filter(
      (name) => name !== "All" && name !== "SIH",
    ))
      sum += await countOf(page, label);
    expect(sum).toBe(await countOf(page, "All"));
  });

  test("only one category is pressed at a time", async ({ page }) => {
    for (const name of ["GSoC", "CTF", "All"]) {
      await category(page, name).click();
      await expect(index(page).locator('[aria-pressed="true"]')).toHaveCount(1);
      await expect(category(page, name)).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    }
  });

  for (const name of ["GSoC", "LFX", "CTF", "Hackathons"]) {
    test(`${name}: the entries shown add up to its count`, async ({ page }) => {
      const claimed = await countOf(page, name);
      await category(page, name).click();
      await showAll(page);
      expect(await highlighted(page).count()).toBe(claimed);
      for (const shown of await rows(page).evaluateAll((els) =>
        els.map((el) => el.querySelectorAll("li:not([data-dimmed])").length),
      )) {
        expect(shown).toBeGreaterThan(0);
      }
    });
  }

  test("a category highlights its own entries and dims the rest without hiding them", async ({
    page,
  }) => {
    await category(page, "GSoC").click();
    await expect(category(page, "GSoC")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    for (const entry of (await highlighted(page).allInnerTexts()).slice(
      0,
      30,
    )) {
      expect(entry).toMatch(/gsoc/i);
    }
    await expect(
      rows(page)
        .filter({ has: page.locator('li[data-dimmed="true"]') })
        .first(),
    ).toBeVisible();
    await expect(dimmed(page).first()).toBeVisible();
  });

  test("All dims nothing", async ({ page }) => {
    await expect(dimmed(page)).toHaveCount(0);
    await category(page, "GSoC").click();
    await expect(dimmed(page)).not.toHaveCount(0);
    await category(page, "All").click();
    await expect(dimmed(page)).toHaveCount(0);
  });

  test("dimmed links can still be followed", async ({ page }) => {
    await category(page, "GSoC").click();
    const link = dimmed(page).getByRole("link").first();
    await expect(link).toHaveAttribute("href", /^https?:\/\//);
    await link.focus();
    await expect(link).toBeFocused();
    await link.click({ trial: true });
  });

  test("choosing a category from far down the list returns to its top", async ({
    page,
  }) => {
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(500);

    // Dispatched, because Playwright's own click first scrolls the button into view, which on
    // phones (where the index scrolls away with the page) would do the page's job for it.
    await category(page, "GSoC").dispatchEvent("click");
    await expect(category(page, "GSoC")).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await expect(rows(page).first()).toBeInViewport();
    await expect(page.getByRole("searchbox")).toBeInViewport();
    const navbar = await page.getByRole("banner").boundingBox();
    const search = await page.getByRole("searchbox").boundingBox();
    const first = await rows(page).first().boundingBox();
    expect(search!.y).toBeGreaterThanOrEqual(navbar!.y + navbar!.height);
    expect(first!.y).toBeGreaterThanOrEqual(navbar!.y + navbar!.height);
  });

  test("choosing a category at the top of the page does not scroll it", async ({
    page,
  }) => {
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await category(page, "GSoC").dispatchEvent("click");
    await expect(category(page, "GSoC")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("the list pages 25 at a time and View More goes away at the end", async ({
    page,
  }) => {
    await expect(rows(page)).toHaveCount(25);
    await page.getByRole("button", { name: "View More" }).click();
    expect(await rows(page).count()).toBeGreaterThan(25);
    await showAll(page);
    await expect(page.getByRole("button", { name: "View More" })).toBeHidden();
  });

  test("changing category resets paging", async ({ page }) => {
    await page.getByRole("button", { name: "View More" }).click();
    await category(page, "Hackathons").click();
    expect(await rows(page).count()).toBeLessThanOrEqual(25);
  });

  test("every member row has a name and at least one achievement", async ({
    page,
  }) => {
    for (const row of await rows(page).all()) {
      await expect(row.getByRole("heading")).toHaveText(/\S/);
      expect(await row.getByRole("listitem").count()).toBeGreaterThan(0);
    }
  });

  test("members with more achievements come first", async ({ page }) => {
    const counts = await rows(page).evaluateAll((els) =>
      els.map((el) => el.querySelectorAll("li").length),
    );
    expect(counts.every((count, i) => i === 0 || counts[i - 1] >= count)).toBe(
      true,
    );
  });

  test("search finds a member by name, ignores case and reports misses", async ({
    page,
  }) => {
    const name = (
      await rows(page).first().getByRole("heading").innerText()
    ).trim();
    const search = page.getByRole("searchbox");

    await search.fill(name.toUpperCase());
    await expect(rows(page).first().getByRole("heading")).toHaveText(name);
    for (const found of await rows(page).getByRole("heading").allInnerTexts()) {
      expect(found.toLowerCase()).toContain(name.toLowerCase());
    }

    await search.fill("zzzz nobody");
    await expect(rows(page)).toHaveCount(0);
    await expect(
      page.getByText('No members found for "zzzz nobody".'),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "View More" })).toBeHidden();
  });

  test("search and category combine", async ({ page }) => {
    await category(page, "GSoC").click();
    const name = (
      await rows(page).first().getByRole("heading").innerText()
    ).trim();
    await page.getByRole("searchbox").fill(name);
    await expect(rows(page).first().getByRole("heading")).toHaveText(name);
    await category(page, "All").click();
    await expect(page.getByRole("searchbox")).toHaveValue(name);
  });

  test("linked achievements open the official page in a new tab", async ({
    page,
  }) => {
    const links = rows(page).getByRole("link");
    expect(await links.count()).toBeGreaterThan(0);
    for (const link of (await links.all()).slice(0, 20)) {
      await expect(link).toHaveAttribute("href", /^https?:\/\//);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAccessibleName(/opens official page/);
    }
  });

  test("the index sits beside the list on desktop and scrolls sideways on phones", async ({
    page,
  }) => {
    const nav = await index(page).boundingBox();
    const list = await rows(page).first().boundingBox();
    if ((page.viewportSize()?.width ?? 0) >= 768) {
      expect(nav!.x + nav!.width).toBeLessThanOrEqual(list!.x);
    } else {
      expect(nav!.y + nav!.height).toBeLessThanOrEqual(list!.y);
      expect(
        await index(page).evaluate((el) => getComputedStyle(el).overflowX),
      ).toBe("auto");
    }
  });

  test("the index stays in view while the list scrolls on desktop", async ({
    page,
  }) => {
    test.skip(
      (page.viewportSize()?.width ?? 0) < 768,
      "the index is a horizontal strip on phones",
    );
    await page.evaluate(() => window.scrollTo(0, 1500));
    await expect(category(page, "All")).toBeInViewport();
  });

  test("admin controls are hidden from visitors", async ({ page }) => {
    await expect(
      page.getByRole("button", { name: /Add Achievement|Edit|Delete/ }),
    ).toHaveCount(0);
  });
});
