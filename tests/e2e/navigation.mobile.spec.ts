import { expect, NAV_LINKS, test } from "./support";

test.describe("menu on phones", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/placements");
  });

  test("is closed at first and the inline links are hidden", async ({ page }) => {
    const toggle = page.getByRole("button", { name: "Menu" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#main-navigation-menu")).toBeHidden();
    await expect(page.getByRole("banner").getByRole("link", { name: "Events" })).toBeHidden();
  });

  test("opens with every link and closes again", async ({ page }) => {
    await page.getByRole("button", { name: "Menu" }).tap();
    const menu = page.locator("#main-navigation-menu");
    await expect(menu).toBeVisible();
    await expect(page.getByRole("button", { name: "Close", exact: true })).toHaveAttribute("aria-expanded", "true");
    for (const { name, href } of NAV_LINKS) {
      await expect(menu.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
    }
    await expect(menu.getByRole("link", { name: "Apply to join" })).toHaveAttribute("href", "/recruitment");
    await expect(menu.locator('[aria-current="page"]')).toHaveText("Placements");

    await page.getByRole("button", { name: "Close", exact: true }).tap();
    await expect(menu).toBeHidden();
  });

  test("covers the page below the navbar", async ({ page }) => {
    await page.getByRole("button", { name: "Menu" }).tap();
    const box = await page.locator("#main-navigation-menu").boundingBox();
    const viewport = page.viewportSize()!;
    expect(box!.width).toBe(viewport.width);
    expect(Math.round(box!.y + box!.height)).toBe(viewport.height);
  });

  test("tapping a link navigates and closes the menu", async ({ page }) => {
    await page.getByRole("button", { name: "Menu" }).tap();
    await page.locator("#main-navigation-menu").getByRole("link", { name: "Apply to join" }).tap();
    await expect(page).toHaveURL("/recruitment");
    await expect(page.locator("#main-navigation-menu")).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Recruitment Form");
  });

  test("Escape closes the menu", async ({ page }) => {
    await page.getByRole("button", { name: "Menu" }).tap();
    await page.keyboard.press("Escape");
    await expect(page.locator("#main-navigation-menu")).toBeHidden();
  });
});
