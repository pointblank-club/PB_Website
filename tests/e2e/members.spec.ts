import type { Page } from "@playwright/test";
import { expect, hasDatabase, NEEDS_DATABASE, test } from "./support";

const GROUPS = ["Current Leads", "Alumni Leads", "Alumni", "Fourth Year", "Third Year", "Second Year", "First Year"];
const cards = (page: Page) => page.locator("#members article");

test.describe("members", () => {
  test.skip(!hasDatabase, NEEDS_DATABASE);

  test.beforeEach(async ({ page }) => {
    await page.goto("/members");
    await expect(cards(page).first()).toBeVisible();
  });

  test("opens on current leads with faces showing", async ({ page }) => {
    await expect(page.getByRole("tab")).toHaveText(GROUPS);
    await expect(page.getByRole("tab", { name: "Current Leads" })).toHaveAttribute("aria-selected", "true");
    expect(await cards(page).count()).toBeGreaterThan(0);
    await expect(cards(page).first().getByRole("img")).toBeVisible();
  });

  test("only one group is selected at a time", async ({ page }) => {
    for (const group of GROUPS) {
      await page.getByRole("tab", { name: group, exact: true }).click();
      await expect(page.getByRole("tab", { selected: true })).toHaveText(group);
    }
  });

  for (const group of GROUPS) {
    test(`${group} shows named cards or says it is empty`, async ({ page }) => {
      await page.getByRole("tab", { name: group, exact: true }).click();
      const count = await cards(page).count();
      if (count === 0) {
        await expect(page.getByText("No members here yet.")).toBeVisible();
        return;
      }
      for (const name of await cards(page).getByRole("heading").allInnerTexts()) expect(name.trim()).not.toBe("");
    });
  }

  test("cards in a row are the same height", async ({ page }) => {
    await page.getByRole("tab", { name: "Alumni", exact: true }).click();
    const boxes = await cards(page).evaluateAll((els) =>
      els.slice(0, 12).map((el) => {
        const { top, height } = el.getBoundingClientRect();
        return { top: Math.round(top), height: Math.round(height) };
      }),
    );
    const byRow = Map.groupBy(boxes, (box) => box.top);
    for (const row of byRow.values()) expect(new Set(row.map((box) => box.height)).size).toBe(1);
  });

  test("a member without a photo gets bracketed initials, not a broken image", async ({ page }) => {
    await page.getByRole("tab", { name: "Alumni", exact: true }).click();
    const plain = cards(page).filter({ hasNot: page.getByRole("img") }).first();
    test.skip((await plain.count()) === 0, "every alumnus has a photo");
    await expect(plain.locator("span[aria-hidden]")).toHaveText(/^<[A-Z]{1,2}>$/);
    const heading = (await plain.getByRole("heading").innerText()).trim();
    await expect(plain.locator("span[aria-hidden]")).toContainText(heading[0].toUpperCase());
  });

  test("alumni are listed alphabetically", async ({ page }) => {
    await page.getByRole("tab", { name: "Alumni", exact: true }).click();
    const names = (await cards(page).getByRole("heading").allInnerTexts()).map((name) => name.trim());
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })));
  });

  test("names with a LinkedIn profile open it in a new tab", async ({ page }) => {
    const link = cards(page).getByRole("link").first();
    await expect(link).toHaveAttribute("href", /^https?:\/\//);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);
  });

  test("first years see the recruitment banner", async ({ page }) => {
    await expect(page.getByText("Registrations are open for recruitment!")).toBeHidden();
    await page.getByRole("tab", { name: "First Year" }).click();
    await expect(page.getByText("Registrations are open for recruitment!")).toBeVisible();
    await page.locator("#members").getByRole("link", { name: "Apply Now" }).click();
    await expect(page).toHaveURL("/recruitment");
  });

  test("edit and delete controls are hidden from visitors", async ({ page }) => {
    await expect(page.getByRole("button", { name: /Add Member|Edit|Delete/ })).toHaveCount(0);
  });

  test("the group tabs can be scrolled on a narrow screen", async ({ page }) => {
    const tabs = page.getByRole("tablist");
    await page.getByRole("tab", { name: "First Year" }).scrollIntoViewIfNeeded();
    await expect(page.getByRole("tab", { name: "First Year" })).toBeInViewport();
    expect(await tabs.evaluate((el) => getComputedStyle(el).overflowX)).toBe("auto");
  });
});
