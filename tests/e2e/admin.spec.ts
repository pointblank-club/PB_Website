import { expect, hasDatabase, NEEDS_DATABASE, test } from "./support";

test.describe("admin area for a logged out visitor", () => {
  test("the sign in form renders", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign In");
    await expect(page.getByPlaceholder("you@pointblank.club")).toBeVisible();
  });

  test("the logs redirect to sign in", async ({ page }) => {
    await page.goto("/admin/logs");
    await expect(page).toHaveURL("/admin");
  });

  test("an expired link explains itself", async ({ page }) => {
    await page.goto("/admin?error=invalid_token");
    await expect(
      page.getByText(
        "The sign-in link is invalid or has expired. Please request a new one.",
      ),
    ).toBeVisible();
  });

  for (const method of ["POST", "PUT", "DELETE"] as const) {
    test(`${method} to the members API is refused without a session`, async ({
      request,
    }) => {
      test.skip(!hasDatabase, NEEDS_DATABASE);
      const response = await request.fetch("/api/members", {
        method,
        data: { name: "Intruder", role: "None", year: "first" },
      });
      expect(response.status()).toBeGreaterThanOrEqual(400);
      expect(response.status()).toBeLessThan(500);
    });
  }
});
