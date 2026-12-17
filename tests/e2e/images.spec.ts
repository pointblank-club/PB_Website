import { expect, hasDatabase, PAGES, scrollThrough, test } from "./support";

for (const { path, db } of PAGES) {
  test(`${path} serves our images prebuilt, never resized on request`, async ({
    page,
  }) => {
    test.skip(db && !hasDatabase, "reads live data");
    const resized: string[] = [];
    page.on("request", (req) => {
      if (new URL(req.url()).pathname === "/_next/image")
        resized.push(req.url());
    });
    await page.goto(path);
    await scrollThrough(page);
    expect(resized).toEqual([]);
  });
}
