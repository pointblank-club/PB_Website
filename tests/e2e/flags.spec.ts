import { expect, hasDatabase, test } from "./support";

test.describe("feature flags off", () => {
  test.skip(hasDatabase, "flags come from the database here; the closed defaults are covered without one");

  test("the recruitment page is not found", async ({ page }) => {
    await page.goto("/recruitment");
    await expect(page.getByRole("heading", { name: "Recruitment Form" })).toHaveCount(0);
    await expect(page.getByText("This page could not be found")).toBeVisible();
  });

  test("the recruitment API refuses checks and submissions", async ({ request }) => {
    const check = await request.get("/api/registration/recruitment?identifier=a@b.com");
    expect(check.status()).toBe(403);

    const submit = await request.post("/api/registration/recruitment?action=addRegistration", {
      data: { name: "Nobody" },
    });
    expect(submit.status()).toBe(403);
  });

  test("no apply links render in the navbar or footer", async ({ page }) => {
    await page.goto("/placements");
    await expect(page.getByRole("link", { name: "Apply to join" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Apply", exact: true })).toHaveCount(0);
  });

  test("the homepage shows no recruitment strip or hero banner", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator("#home");
    await expect(page.getByRole("link", { name: /Recruiting/i })).toHaveCount(0);
    await expect(hero.getByRole("link", { name: /Point Blank Winter of Code/ })).toHaveCount(0);
    await expect(hero.getByRole("heading", { name: /PBCTF/ })).toHaveCount(0);
  });
});
