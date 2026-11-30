import { expect, hasDatabase, NAV_LINKS, NEEDS_DATABASE, test } from "./support";

test.describe("navbar on desktop", () => {
  test("lists every link in order and hides the menu button", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("banner").getByRole("navigation", { name: "Main" }).first();
    await expect(nav.getByRole("link")).toHaveText(NAV_LINKS.map((link) => link.name));
    for (const { name, href } of NAV_LINKS) {
      await expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
    }
    await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();
  });

  test("GitHub opens in a new tab", async ({ page }) => {
    await page.goto("/");
    const github = page.getByRole("banner").getByRole("link", { name: "GitHub" });
    await expect(github).toHaveAttribute("target", "_blank");
    await expect(github).toHaveAttribute("rel", /noopener/);
  });

  for (const { name, href, db } of NAV_LINKS.filter((link) => link.href.startsWith("/") && !link.zone)) {
    test(`${name} navigates and is marked current`, async ({ page }) => {
      test.skip(db && !hasDatabase, NEEDS_DATABASE);
      await page.goto("/recruitment");
      const link = page.getByRole("banner").getByRole("link", { name, exact: true });
      await link.click();
      await expect(page).toHaveURL(href);
      await expect(link).toHaveAttribute("aria-current", "page");
      await expect(page.getByRole("banner").locator('[aria-current="page"]:visible')).toHaveCount(1);
    });
  }

  test("Apply goes to the recruitment form and the logo goes home", async ({ page }) => {
    await page.goto("/placements");
    await page.getByRole("banner").getByRole("link", { name: "Apply", exact: true }).click();
    await expect(page).toHaveURL("/recruitment");
    await page.getByRole("banner").getByRole("link", { name: "Logo - Point Blank" }).click();
    await expect(page).toHaveURL("/");
  });

  test("the navbar stays in view while scrolling", async ({ page }) => {
    await page.goto("/");
    await page.mouse.wheel(0, 3000);
    await expect(page.getByRole("banner")).toBeInViewport();
  });

  test("no admin controls are shown to a logged out visitor", async ({ page }) => {
    test.skip(!hasDatabase, NEEDS_DATABASE);
    await page.goto("/members");
    await expect(page.getByRole("button", { name: "Admin panel", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Add Member/ })).toHaveCount(0);
  });
});
