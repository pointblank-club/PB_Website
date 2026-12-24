import { expect, test } from "@playwright/test";
import { hasDatabase, NEEDS_DATABASE } from "./support";

test.describe("homepage on phones", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("hero heading, tagline and Winter of Code callout render", async ({ page }) => {
    test.skip(!hasDatabase, NEEDS_DATABASE);
    const hero = page.locator("#home");
    await expect(hero.getByRole("heading", { level: 1 })).toContainText("Point");
    await expect(hero.getByText("Student run Open Source Community from India")).toBeVisible();

    const woc = hero.getByRole("link", { name: /Point Blank Winter of Code/ });
    await expect(woc).toBeVisible();
    await expect(woc).toHaveAttribute("href", "/woc");
    await expect(hero.getByRole("link", { name: "Start Contributing" })).toHaveAttribute("href", "/woc/register");
  });

  test("every hero image loads", async ({ page }) => {
    const images = page.locator("#home img");
    await expect(images.first()).toBeAttached();
    await expect
      .poll(() =>
        images.evaluateAll((els) =>
          (els as HTMLImageElement[]).filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.currentSrc || img.src),
        ),
      )
      .toEqual([]);
  });

  test("page does not scroll sideways", async ({ page }) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
