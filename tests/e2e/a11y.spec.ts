import AxeBuilder from "@axe-core/playwright";
import { expect, hasDatabase, NEEDS_DATABASE, PAGES, scrollThrough, test } from "./support";

// WCAG 2.2 A and AA, the bar public sites are held to.
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const { path, db } of PAGES) {
  test.describe(`${path} accessibility`, () => {
    test.skip(db && !hasDatabase, NEEDS_DATABASE);

    test("has no WCAG 2.2 AA violations", async ({ page }) => {
      await page.goto(path);
      await scrollThrough(page);
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      const summary = violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
      expect(summary).toEqual([]);
    });
  });
}
