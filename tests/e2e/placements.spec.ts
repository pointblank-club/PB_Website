import { expect, test } from "./support";
import {
  HEADLINER_COMPANIES,
  OTHER_COMPANIES,
  PLACEMENT_BATCH,
} from "../../lib/placements-data";

test.describe("placements", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/placements");
  });

  test("the header summarises the batch", async ({ page }) => {
    const share = Math.round(
      (PLACEMENT_BATCH.offCampusOffers / PLACEMENT_BATCH.totalOffers) * 100,
    );
    await expect(
      page.getByRole("banner").or(page.locator("header")).last(),
    ).toContainText(
      `${PLACEMENT_BATCH.totalOffers} offers across ${PLACEMENT_BATCH.companies} companies. ${share}% off-campus.`,
    );
  });

  test("the three figures match the data", async ({ page }) => {
    const stats = page.locator("#placements-stats");
    await expect(stats.locator("dt")).toHaveText([
      "Total offers",
      "Companies",
      "Off-campus",
    ]);
    await expect(stats.locator("dt + dd")).toHaveText([
      String(PLACEMENT_BATCH.totalOffers),
      String(PLACEMENT_BATCH.companies),
      String(PLACEMENT_BATCH.offCampusOffers),
    ]);
    await expect(stats).toContainText(
      `on-campus ${PLACEMENT_BATCH.onCampusOffers}`,
    );
    await expect(stats).toContainText(
      `off-campus ${PLACEMENT_BATCH.offCampusOffers}`,
    );
  });

  test("the bar is split in proportion to the offers", async ({ page }) => {
    const [onCampus, offCampus] = await page
      .locator("#placements-stats [aria-hidden] > div")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
    expect(onCampus / (onCampus + offCampus)).toBeCloseTo(
      PLACEMENT_BATCH.onCampusOffers / PLACEMENT_BATCH.totalOffers,
      2,
    );
  });

  test("headline companies are listed with their offer counts", async ({
    page,
  }) => {
    const rows = page.locator("#placements-companies").getByRole("listitem");
    await expect(rows).toHaveCount(HEADLINER_COMPANIES.length);
    for (const [index, company] of HEADLINER_COMPANIES.entries()) {
      await expect(rows.nth(index)).toContainText(company.name);
      await expect(rows.nth(index)).toContainText(
        `${company.offers} ${company.offers === 1 ? "offer" : "offers"}`,
      );
    }
  });

  test("the remaining companies are named in a sentence", async ({ page }) => {
    await expect(page.locator("#placements-companies")).toContainText(
      OTHER_COMPANIES.map((company) => company.name).join(", "),
    );
  });

  test("every offer is accounted for", () => {
    const listed = [...HEADLINER_COMPANIES, ...OTHER_COMPANIES].reduce(
      (sum, company) => sum + company.offers,
      0,
    );
    expect(listed).toBe(PLACEMENT_BATCH.totalOffers);
  });

  test("the closing section links to careers and members", async ({ page }) => {
    const closing = page.locator("#placements-closing");
    await expect(closing.getByRole("heading")).toHaveText(
      "Hire from this list next year.",
    );
    const hire = closing.getByRole("link", { name: "Hire from PB" });
    await expect(hire).toHaveAttribute(
      "href",
      "https://careers.pointblank.club/",
    );
    await expect(hire).toHaveAttribute("target", "_blank");
    await expect(
      closing.getByRole("link", { name: "Meet the members" }),
    ).toHaveAttribute("href", "/members");
  });
});
