import type { Page } from "@playwright/test";
import { expect, hasDatabase, NEEDS_DATABASE, test } from "./support";

const cards = (page: Page) => page.locator("section.wrap article");

test.describe("events", () => {
  test.skip(!hasDatabase, NEEDS_DATABASE);

  test.beforeEach(async ({ page }) => {
    await page.goto("/events");
    await expect(cards(page).first()).toBeVisible();
  });

  test("events are grouped under upcoming or past", async ({ page }) => {
    const sections = await page.locator("section.wrap > h2").allInnerTexts();
    expect(sections.length).toBeGreaterThan(0);
    for (const title of sections)
      expect(["Upcoming Events", "Past Events"]).toContain(title);
    expect(await cards(page).count()).toBeGreaterThan(0);
  });

  test("each card has a title, a date line and a poster slot", async ({
    page,
  }) => {
    for (const card of (await cards(page).all()).slice(0, 9)) {
      await expect(card.getByRole("heading")).toHaveText(/\S/);
      await expect(card.locator("p").first()).toHaveText(
        /^(\d{2} \w+ \d{4}|TBA)/,
      );
      await expect(card.locator("div.aspect-4\\/3")).toBeVisible();
    }
  });

  test("past events are newest first", async ({ page }) => {
    const past = page.locator("section.wrap", {
      has: page.getByRole("heading", { name: "Past Events" }),
    });
    const dates = (
      await past.locator("article > p:first-of-type").allInnerTexts()
    )
      .map((line) => Date.parse(line.split(",")[0]))
      .filter((time) => !Number.isNaN(time));
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });

  test("past events do not offer registration", async ({ page }) => {
    const past = page.locator("section.wrap", {
      has: page.getByRole("heading", { name: "Past Events" }),
    });
    await expect(past.getByRole("link", { name: "Register" })).toHaveCount(0);
  });

  test("Read more expands one card and collapses again", async ({ page }) => {
    const card = cards(page).first();
    const toggle = card.getByRole("button", { name: "Read more" });
    const description = card.locator("p").nth(1);
    await expect(description).toHaveClass(/line-clamp-3/);

    await toggle.click();
    await expect(
      card.getByRole("button", { name: "Show less" }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(description).not.toHaveClass(/line-clamp-3/);
    await expect(
      cards(page).nth(1).getByRole("button", { name: "Read more" }),
    ).toHaveAttribute("aria-expanded", "false");

    await card.getByRole("button", { name: "Show less" }).click();
    await expect(description).toHaveClass(/line-clamp-3/);
  });

  test("the grid is one column on phones and three on desktop", async ({
    page,
  }) => {
    const firstRow = await cards(page).evaluateAll((els) => {
      const top = els[0].getBoundingClientRect().top;
      return els.filter(
        (el) => Math.abs(el.getBoundingClientRect().top - top) < 2,
      ).length;
    });
    expect(firstRow).toBe((page.viewportSize()?.width ?? 0) >= 1024 ? 3 : 1);
  });

  test("the invented reviews are gone", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "Events experience" }),
    ).toHaveCount(0);
    await expect(page.locator("blockquote")).toHaveCount(0);
  });

  test("structured data lists the events", async ({ page }) => {
    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const list = blocks
      .map((block) => JSON.parse(block))
      .find((data) => data["@type"] === "ItemList");
    expect(list.itemListElement.length).toBeGreaterThan(0);
    expect(list.itemListElement[0].item["@type"]).toBe("Event");
  });

  test("admin controls are hidden from visitors", async ({ page }) => {
    await expect(
      page.getByRole("button", { name: /Add Event|Edit|Delete/ }),
    ).toHaveCount(0);
  });
});
