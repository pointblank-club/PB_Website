import { expect, test } from "./support";

const glows = "#home [data-rock-light] img:nth-of-type(n+2)";

test.describe("hero effect tiers", () => {
  test("reduced motion gets the still hero without glow images", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.waitForLoadState("load");
    await page.waitForTimeout(500);
    await expect(page.locator("#home")).toHaveAttribute("data-fx", "lite");
    await expect(page.locator(glows)).toHaveCount(0);
  });

  test("?hero=lite keeps the still hero", async ({ page }) => {
    await page.goto("/?hero=lite");
    await expect(page.locator("#home")).toHaveAttribute("data-fx", "lite");
    await expect(page.locator(glows)).toHaveCount(0);
  });

  test("?hero=full switches the effects on", async ({ page }) => {
    await page.goto("/?hero=full");
    await expect(page.locator("#home")).toHaveAttribute("data-fx", "full");
    await expect(page.locator(glows)).toHaveCount(6);
  });

  test("looping animations pause once the hero is scrolled away", async ({
    page,
  }) => {
    await page.goto("/?hero=full");
    await page.locator("#stay-connected").scrollIntoViewIfNeeded();
    await expect(page.locator("#home")).toHaveAttribute("data-offscreen", "");
  });
});
