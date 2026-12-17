import {
  brokenImages,
  expect,
  expectNoSidewaysScroll,
  hasDatabase,
  NEEDS_DATABASE,
  PAGES,
  scrollThrough,
  test,
  watchForFailures,
} from "./support";

for (const { path, heading, db } of PAGES) {
  test.describe(`${path} baseline`, () => {
    test.skip(db && !hasDatabase, NEEDS_DATABASE);

    test("loads without errors and opens on its heading", async ({ page }) => {
      const failures = watchForFailures(page);
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);

      const h1 = page.getByRole("heading", { level: 1 });
      await expect(h1).toHaveCount(1);
      await expect(h1).toContainText(heading);
      await expect(page).toHaveTitle(/\S/);
      await expect(page.locator("html")).toHaveAttribute("lang", "en-IN");

      await scrollThrough(page);
      expect(failures).toEqual([]);
    });

    test("is pitch black and does not scroll sideways", async ({ page }) => {
      await page.goto(path);
      const background = await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      );
      expect(background).toBe("rgb(0, 0, 0)");
      await expectNoSidewaysScroll(page);
    });

    test("images load and carry alt text", async ({ page }) => {
      await page.goto(path);
      await scrollThrough(page);
      const main = page.locator("body");
      await expect
        .poll(() => brokenImages(main), { timeout: 15_000 })
        .toEqual([]);

      const missingAlt = await page.locator("img:not([alt])").count();
      expect(missingAlt).toBe(0);
    });

    test("buttons and links have accessible names", async ({ page }) => {
      await page.goto(path);
      const unnamed = await page.locator("a[href], button").evaluateAll((els) =>
        els
          .filter((el) => (el as HTMLElement).offsetParent !== null)
          .filter(
            (el) =>
              !(
                el.textContent?.trim() ||
                el.getAttribute("aria-label") ||
                el.querySelector("img[alt]:not([alt=''])")
              ),
          )
          .map((el) => el.outerHTML.slice(0, 120)),
      );
      expect(unnamed).toEqual([]);
    });

    test("navbar and footer are present", async ({ page }) => {
      await page.goto(path);
      await expect(
        page
          .getByRole("banner")
          .getByRole("link", { name: "Logo - Point Blank" }),
      ).toHaveAttribute("href", "/");
      const footer = page.getByRole("contentinfo");
      await expect(footer).toContainText(
        "© 2026 Point Blank. All Rights Reserved",
      );
    });
  });
}

test("uploaded photos come straight from Cloudinary, resized", async ({
  page,
}) => {
  test.skip(!hasDatabase, NEEDS_DATABASE);
  await page.goto("/members");
  const photo = page.locator("#members article img").first();
  await expect(photo).toBeVisible();
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.currentSrc))
    .toMatch(
      /^https:\/\/res\.cloudinary\.com\/.+\/image\/upload\/f_auto,q_auto,c_limit,w_\d+\//,
    );
});

test("an unknown path returns 404", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
});

test("the keyboard reaches the logo first and shows a focus ring", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === "webkit",
    "Safari skips links on Tab unless the user turns that on",
  );
  await page.goto("/placements");
  await page.keyboard.press("Tab");
  const logo = page
    .getByRole("banner")
    .getByRole("link", { name: "Logo - Point Blank" });
  await expect(logo).toBeFocused();
  expect(
    await logo.evaluate((el) => getComputedStyle(el).outlineStyle),
  ).not.toBe("none");
});

test("reduced motion stops the hero animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const running = await page
    .locator("#home [data-parallax]")
    .evaluateAll((els) =>
      els
        .map((el) => getComputedStyle(el).animationName)
        .filter((name) => name !== "none"),
    );
  expect(running).toEqual([]);
});
