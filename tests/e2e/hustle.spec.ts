import type { Page } from "@playwright/test";
import { expect, hasDatabase, NEEDS_DATABASE, test } from "./support";

const rows = (page: Page) =>
  page
    .getByRole("table", { name: "Results" })
    .getByRole("row")
    .filter({ has: page.getByRole("cell") });
const ranks = async (page: Page) =>
  (await rows(page).getByRole("cell").first().count()) &&
  (await rows(page).evaluateAll((els) =>
    els.map((el) => Number(el.children[0].textContent)),
  ));

test.describe("PB Hustle results", () => {
  test.skip(!hasDatabase, NEEDS_DATABASE);

  test.beforeEach(async ({ page }) => {
    await page.goto("/hustle");
    await expect(rows(page).first()).toBeVisible();
  });

  test("opens on the overall leaderboard with a full first page", async ({
    page,
  }) => {
    await expect(
      page.getByRole("tab", { name: "Overall Leaderboard" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("columnheader")).toHaveText([
      "Rank",
      "User",
      "Score",
    ]);
    await expect(rows(page)).toHaveCount(20);
    await expect(page.getByText(/^Last updated: /)).toBeVisible();
  });

  test("rows run from rank 1 in order", async ({ page }) => {
    const list = (await ranks(page)) as number[];
    expect(list[0]).toBe(1);
    expect(list).toEqual([...list].sort((a, b) => a - b));
  });

  test("scores never increase down the table", async ({ page }) => {
    const scores = await rows(page).evaluateAll((els) =>
      els.map((el) => Number(el.children[2].textContent)),
    );
    expect(scores.every((score, i) => i === 0 || scores[i - 1] >= score)).toBe(
      true,
    );
  });

  test("paging moves through the table", async ({ page }) => {
    const pages = page.getByRole("navigation", { name: "Pages" });
    await expect(
      pages.getByRole("button", { name: "Previous page" }),
    ).toBeHidden();
    await expect(pages.locator('[aria-current="page"]')).toHaveText("1");

    await pages.getByRole("button", { name: "Next page" }).click();
    await expect(pages.locator('[aria-current="page"]')).toHaveText("2");
    expect(((await ranks(page)) as number[])[0]).toBe(21);
    await expect(
      pages.getByRole("button", { name: "Previous page" }),
    ).toBeVisible();

    await pages.getByRole("button", { name: "Previous page" }).click();
    expect(((await ranks(page)) as number[])[0]).toBe(1);

    await pages.getByRole("button", { name: "2", exact: true }).click();
    await expect(pages.locator('[aria-current="page"]')).toHaveText("2");
  });

  test("search filters by name, resets paging and can come up empty", async ({
    page,
  }) => {
    await page
      .getByRole("navigation", { name: "Pages" })
      .getByRole("button", { name: "Next page" })
      .click();
    const name = (
      await rows(page).first().getByRole("cell").nth(1).innerText()
    ).trim();
    const search = page.getByRole("searchbox");

    await search.fill(name.slice(0, 5));
    await expect(
      page
        .getByRole("navigation", { name: "Pages" })
        .locator('[aria-current="page"]'),
    ).toHaveText("1");
    for (const text of await rows(page).evaluateAll((els) =>
      els.map((el) => el.children[1].textContent ?? ""),
    )) {
      expect(text.toLowerCase()).toContain(name.slice(0, 5).toLowerCase());
    }

    await search.fill("zzzz-no-such-coder");
    await expect(rows(page)).toHaveCount(0);
    await expect(page.getByText("No members found.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Next page" })).toBeHidden();
  });

  test("the latest contest tab swaps the data and clears the search", async ({
    page,
  }) => {
    await page.getByRole("searchbox").fill("zzzz-no-such-coder");
    await page.getByRole("tab", { name: "Latest Contest" }).click();
    await expect(
      page.getByRole("tab", { name: "Latest Contest" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("searchbox")).toHaveValue("");
    expect(await rows(page).count()).toBeGreaterThan(0);

    await page.getByRole("searchbox").fill("zzzz-no-such-coder");
    await expect(page.getByText("No results found.")).toBeVisible();
  });

  test("long names are cut off instead of breaking the row", async ({
    page,
  }) => {
    const heights = await rows(page).evaluateAll((els) =>
      els.map((el) => Math.round(el.getBoundingClientRect().height)),
    );
    expect(new Set(heights).size).toBe(1);
  });
});
