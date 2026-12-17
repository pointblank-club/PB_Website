import { expect, hasDatabase, NEEDS_DATABASE, test } from "./support";

const GROUPS = {
  Community: [
    ["Members", "/members"],
    ["Events", "/events"],
    ["Lore", "/lore"],
    ["Talks", "/talks"],
  ],
  Work: [
    ["OSS", "/oss"],
    ["Achievements", "/achievements"],
    ["Placements", "/placements"],
    ["Hustle Results", "/hustle"],
  ],
  Elsewhere: [
    ["Blog", "https://blog.pointblank.club"],
    ["GitHub", "https://github.com/pointblank-club"],
  ],
  Social: [
    ["Instagram", "https://instagram.com/pointblank_club_"],
    ["X", "https://x.com/pointblank_club"],
    ["LinkedIn", "https://linkedin.com/company/pointblank-club"],
  ],
};

test.describe("footer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/placements");
  });

  for (const [group, links] of Object.entries(GROUPS)) {
    test(`${group} links are correct`, async ({ page }) => {
      const nav = page
        .getByRole("contentinfo")
        .getByRole("navigation", { name: group });
      await expect(nav.getByRole("link")).toHaveText(
        links.map(([name]) => name),
      );
      for (const [name, href] of links) {
        const link = nav.getByRole("link", { name, exact: true });
        await expect(link).toHaveAttribute("href", href);
        if (href.startsWith("http")) {
          await expect(link).toHaveAttribute("target", "_blank");
          await expect(link).toHaveAttribute("rel", /noopener/);
        } else {
          await expect(link).not.toHaveAttribute("target", "_blank");
        }
      }
    });
  }

  test("every internal footer link resolves", async ({ page, request }) => {
    test.skip(!hasDatabase, NEEDS_DATABASE);
    const hrefs = await page
      .getByRole("contentinfo")
      .locator('a[href^="/"]')
      .evaluateAll((els) => [
        ...new Set(els.map((el) => el.getAttribute("href")!)),
      ]);
    expect(hrefs.length).toBeGreaterThanOrEqual(9);
    for (const href of hrefs)
      expect((await request.get(href)).status(), href).toBe(200);
  });

  test("a footer link navigates", async ({ page }) => {
    await page.goto("/recruitment");
    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Placements" })
      .click();
    await expect(page).toHaveURL("/placements");
  });

  test("sits at the bottom of a short page", async ({ page }) => {
    await page.goto("/recruitment");
    const gap = await page.evaluate(() => {
      const footer = document.querySelector("footer")!.getBoundingClientRect();
      return (
        document.documentElement.scrollHeight - (footer.bottom + window.scrollY)
      );
    });
    expect(Math.abs(gap)).toBeLessThanOrEqual(1);
  });
});
