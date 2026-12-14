import { expect, test } from "./support";

test("visitors do not ask who is signed in", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("/api/auth/session")) asked.push(req.url());
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(asked).toEqual([]);
});

test("admin APIs refuse requests without a session", async ({ request }) => {
  const response = await request.delete("/api/events?id=x");
  expect(response.status()).toBe(401);
});

test("admin APIs refuse requests from other sites", async ({ request }) => {
  const response = await request.delete("/api/events?id=x", {
    headers: { Origin: "https://evil.example", Cookie: "session=anything" },
  });
  expect(response.status()).toBe(403);
});

test("the homepage is served prebuilt", async ({ request }) => {
  const response = await request.get("/");
  expect(response.headers()["x-nextjs-cache"]).toMatch(/HIT|STALE|PRERENDER/);
});
