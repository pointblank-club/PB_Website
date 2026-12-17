import { expect, hasDatabase, NEEDS_DATABASE, PAGES, test } from "./support";

const SITE_URL = "https://www.pointblank.club";

for (const { path, db } of PAGES) {
  test.describe(`${path} metadata`, () => {
    test.skip(db && !hasDatabase, NEEDS_DATABASE);

    test("has its own canonical URL and a single brand suffix", async ({
      page,
    }) => {
      await page.goto(path);
      const canonical = page.locator('link[rel="canonical"]');
      await expect(canonical).toHaveAttribute(
        "href",
        path === "/" ? SITE_URL : `${SITE_URL}${path}`,
      );
      expect(
        (await page.title()).match(/Point Blank/g)?.length ?? 0,
      ).toBeLessThanOrEqual(1);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        "content",
        /\S/,
      );
    });
  });
}
