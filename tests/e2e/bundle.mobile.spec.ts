import type { Response } from "@playwright/test";
import { expect, hasDatabase, NEEDS_DATABASE, PAGES, test } from "./support";

// Compressed JavaScript of our own (not analytics) a phone downloads to load each page.
// Raise it only on purpose, in its own commit that says what the extra code buys.
const JS_BUDGET_KB = Number(process.env.JS_BUDGET_KB ?? 350);

for (const { path, db } of PAGES) {
  test(`${path} ships at most ${JS_BUDGET_KB} KB of JavaScript`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "measured once, on the Pixel");
    test.skip(db && !hasDatabase, NEEDS_DATABASE);

    const scripts: Response[] = [];
    page.on("response", (response) => {
      const own = response.url().includes("/_next/static/");
      if (own && response.request().resourceType() === "script")
        scripts.push(response);
    });
    await page.goto(path);
    await page.waitForLoadState("networkidle");

    const sizes = await Promise.all(
      scripts.map(async (r) => (await r.request().sizes()).responseBodySize),
    );
    const kb = Math.round(sizes.reduce((a, b) => a + b, 0) / 1024);
    test.info().annotations.push({ type: "JS", description: `${kb} KB` });

    expect(
      kb,
      `${path} loads ${kb} KB of compressed JavaScript. Check what you imported into client components ("use client"): a large library, or a whole icon or utility package instead of the one function you need.`,
    ).toBeLessThanOrEqual(JS_BUDGET_KB);
  });
}
