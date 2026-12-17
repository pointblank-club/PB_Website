import type { Page } from "@playwright/test";
import { expect, hasDatabase, NEEDS_DATABASE, test } from "./support";

const stories = (page: Page) =>
  page.locator("article[data-lore-id], .wrap article");

test.describe("lore", () => {
  test.skip(!hasDatabase, NEEDS_DATABASE);

  test.beforeEach(async ({ page }) => {
    await page.goto("/lore");
    await expect(stories(page).first()).toBeVisible();
  });

  test("the intro and at least one story render", async ({ page }) => {
    await expect(page.locator("header").last()).toContainText(
      "Every line of code tells a story",
    );
    expect(await stories(page).count()).toBeGreaterThan(0);
  });

  test("each story has a title, a date and place, a preview and a photo", async ({
    page,
  }) => {
    for (const story of (await stories(page).all()).slice(0, 6)) {
      await expect(story.getByRole("heading", { level: 2 })).toHaveText(/\S/);
      await expect(story.locator("h2 + p")).toHaveText(
        /^[A-Z][a-z]+ \d{4}\s*, \S/,
      );
      await expect(story.locator("h2 + p + p")).toHaveText(/\S/);
      await expect(story.locator("img").first()).toBeAttached();
    }
  });

  test("stories are newest first", async ({ page }) => {
    const dates = (await stories(page).locator("h2 + p").allInnerTexts()).map(
      (line) => Date.parse(`1 ${line.split(",")[0]}`),
    );
    expect(dates.every((time, i) => i === 0 || dates[i - 1] >= time)).toBe(
      true,
    );
  });

  test("Read More opens the full story for that card only", async ({
    page,
  }) => {
    const first = stories(page).first();
    const toggle = first.getByRole("button", { name: "Read More" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    const before = await first.locator("p").count();

    await toggle.click();
    const less = first.getByRole("button", { name: "Read Less" });
    await expect(less).toHaveAttribute("aria-expanded", "true");
    expect(await first.locator("p").count()).toBeGreaterThan(before);
    await expect(
      stories(page).nth(1).getByRole("button", { name: "Read More" }),
    ).toHaveAttribute("aria-expanded", "false");

    await less.click();
    await expect(first.locator("p")).toHaveCount(before);
  });

  test("the gallery steps forward, back and wraps around", async ({ page }) => {
    const gallery = stories(page)
      .filter({ has: page.getByRole("button", { name: "Next image" }) })
      .first();
    test.skip(
      (await gallery.count()) === 0,
      "no story has more than one photo",
    );
    const counter = gallery.getByText(/^\d+ \/ \d+$/);
    const total = Number((await counter.innerText()).split("/")[1]);
    await expect(counter).toHaveText(`1 / ${total}`);

    await gallery.getByRole("button", { name: "Next image" }).click();
    await expect(counter).toHaveText(`2 / ${total}`);
    await gallery.getByRole("button", { name: "Previous image" }).click();
    await expect(counter).toHaveText(`1 / ${total}`);
    await gallery.getByRole("button", { name: "Previous image" }).click();
    await expect(counter).toHaveText(`${total} / ${total}`);
  });

  test("exactly one photo shows per gallery", async ({ page }) => {
    const gallery = stories(page)
      .filter({ has: page.getByRole("button", { name: "Next image" }) })
      .first();
    test.skip(
      (await gallery.count()) === 0,
      "no story has more than one photo",
    );
    const visible = () =>
      gallery
        .locator("img")
        .evaluateAll(
          (els) =>
            els.filter((el) => getComputedStyle(el).visibility === "visible")
              .length,
        );
    expect(await visible()).toBe(1);
    await gallery.getByRole("button", { name: "Next image" }).click();
    expect(await visible()).toBe(1);
  });

  test("the gallery does not advance on its own", async ({ page }) => {
    const gallery = stories(page)
      .filter({ has: page.getByRole("button", { name: "Next image" }) })
      .first();
    test.skip(
      (await gallery.count()) === 0,
      "no story has more than one photo",
    );
    const counter = gallery.getByText(/^\d+ \/ \d+$/);
    const start = await counter.innerText();
    await gallery.hover();
    await page.waitForTimeout(2500);
    await expect(counter).toHaveText(start);
  });

  test("rows alternate sides on desktop and stack on phones", async ({
    page,
  }) => {
    test.skip((await stories(page).count()) < 2, "needs two stories");
    const lefts = await stories(page).evaluateAll((els) =>
      els
        .slice(0, 2)
        .map((el) =>
          Math.round(el.querySelector("img")!.getBoundingClientRect().left),
        ),
    );
    if ((page.viewportSize()?.width ?? 0) >= 768)
      expect(lefts[1]).toBeGreaterThan(lefts[0]);
    else expect(lefts[1]).toBe(lefts[0]);
  });

  test("admin controls are hidden from visitors", async ({ page }) => {
    await expect(
      page.getByRole("button", { name: /Add Lore|Edit|Delete/ }),
    ).toHaveCount(0);
  });
});
