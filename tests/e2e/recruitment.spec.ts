import type { Page } from "@playwright/test";
import { expect, test } from "./support";

const API = "**/api/registration/recruitment**";

const VALID = {
  name: "Test Applicant",
  branch: "Computer Science and Engineering",
  year: "2nd year",
  usn: "1DS24CS123",
  email: "applicant@example.com",
  phone: "9876543210",
  about: "I like compilers and I want to learn with people who build things.",
};

const field = (page: Page, name: string) =>
  page.locator(`[name="${name}"]:not([type="hidden"])`);
const select = (page: Page, label: string) =>
  page.locator("div.space-y-2", { hasText: label }).getByRole("combobox");

async function choose(page: Page, label: string, option: string) {
  await select(page, label).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

async function fillValid(page: Page) {
  await field(page, "name").fill(VALID.name);
  await choose(page, "Branch", VALID.branch);
  await choose(page, "Year of Study", VALID.year);
  await field(page, "college_id").fill(VALID.usn);
  await field(page, "email").fill(VALID.email);
  await field(page, "whatsapp_number").fill(VALID.phone);
  await field(page, "about").fill(VALID.about);
}

/** Answers the registration API locally so no test ever writes to the database. */
async function stubApi(page: Page, duplicates: string[] = []) {
  const calls: { action: string | null; body: Record<string, string> }[] = [];
  await page.route(API, async (route) => {
    const action = new URL(route.request().url()).searchParams.get("action");
    calls.push({ action, body: route.request().postDataJSON() });
    if (action === "checkDuplicates" && duplicates.length > 0) {
      return route.fulfill({ status: 409, json: { duplicates } });
    }
    return route.fulfill({ status: 200, json: { success: true } });
  });
  return calls;
}

test.describe("recruitment form", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/recruitment");
  });

  test("shows every field with its required marker", async ({ page }) => {
    for (const label of [
      "Full Name",
      "Branch",
      "Year of Study",
      "USN",
      "Email",
      "WhatsApp Number",
      "Tell us something about yourself",
    ]) {
      await expect(page.locator("label", { hasText: label })).toContainText(
        "*",
      );
    }
    await expect(
      page.getByRole("button", { name: "Review Information" }),
    ).toBeEnabled();
  });

  test("an empty form is rejected with a message per field and sends nothing", async ({
    page,
  }) => {
    const calls = await stubApi(page);
    await page.getByRole("button", { name: "Review Information" }).click();
    for (const message of [
      "Name is required",
      "Branch is required",
      "Year of study is required",
      "USN is required",
      "Email is required",
      "WhatsApp Number is required",
      "This field is required",
    ]) {
      await expect(page.getByText(message, { exact: true })).toBeVisible();
    }
    expect(calls).toEqual([]);
  });

  const invalid = [
    {
      what: "a one letter name",
      name: "name",
      value: "A",
      message: "Name must be at least 2 characters",
    },
    {
      what: "a name of spaces",
      name: "name",
      value: "   ",
      message: "Name must be at least 2 characters",
    },
    {
      what: "a phone number starting with 5",
      name: "whatsapp_number",
      value: "5876543210",
      message: "Invalid phone number (10 digits starting with 6-9)",
    },
    {
      what: "a nine digit phone number",
      name: "whatsapp_number",
      value: "987654321",
      message: "Invalid phone number (10 digits starting with 6-9)",
    },
    {
      what: "a USN from another college",
      name: "college_id",
      value: "1BM24CS123",
      message: "Invalid format. Expected: 1DS21CS123",
    },
    {
      what: "a lower case USN",
      name: "college_id",
      value: "1ds24cs123",
      message: "Invalid format. Expected: 1DS21CS123",
    },
    {
      what: "a too short introduction",
      name: "about",
      value: "hi",
      message: "Please write at least 10 characters",
    },
  ];

  for (const { what, name, value, message } of invalid) {
    test(`rejects ${what}`, async ({ page }) => {
      const calls = await stubApi(page);
      await fillValid(page);
      await field(page, name).fill(value);
      await page.getByRole("button", { name: "Review Information" }).click();
      await expect(page.getByText(message, { exact: true })).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Recruitment Form",
      );
      expect(calls).toEqual([]);
    });
  }

  // The browser's own check on type="email" stops these before the form's message can show.
  for (const email of ["someone@", "some one@example.com", "plainaddress"]) {
    test(`the browser blocks the email "${email}"`, async ({ page }) => {
      const calls = await stubApi(page);
      await fillValid(page);
      await field(page, "email").fill(email);
      await page.getByRole("button", { name: "Review Information" }).click();
      expect(
        await field(page, "email").evaluate(
          (el: HTMLInputElement) => el.validity.valid,
        ),
      ).toBe(false);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Recruitment Form",
      );
      expect(calls).toEqual([]);
    });
  }

  test("rejects an introduction over 150 words", async ({ page }) => {
    await fillValid(page);
    await field(page, "about").fill(Array(151).fill("word").join(" "));
    await page.getByRole("button", { name: "Review Information" }).click();
    await expect(
      page.getByText("Maximum 150 words allowed (you have 151)"),
    ).toBeVisible();
  });

  test("the phone field stops at ten characters", async ({ page }) => {
    await field(page, "whatsapp_number").fill("98765432109999");
    await expect(field(page, "whatsapp_number")).toHaveValue("9876543210");
  });

  test("first years are asked for an admission number instead of a USN", async ({
    page,
  }) => {
    await expect(page.locator("label", { hasText: "USN" })).toBeVisible();
    await choose(page, "Year of Study", "1st year");
    await expect(
      page.locator("label", { hasText: "Admission Number (For 1st Years)" }),
    ).toBeVisible();
    await expect(page.locator("label", { hasText: "USN" })).toBeHidden();

    await field(page, "college_id").fill("1DS24CS123");
    await page.getByRole("button", { name: "Review Information" }).click();
    await expect(
      page.getByText("Invalid format. Expected: 19ABCD1234"),
    ).toBeVisible();

    await choose(page, "Year of Study", "3rd year");
    await expect(page.locator("label", { hasText: "USN" })).toBeVisible();
  });

  test("the branch list opens, lists every branch and closes on choice", async ({
    page,
  }) => {
    const branch = select(page, "Branch");
    await expect(branch).toHaveAttribute("aria-expanded", "false");
    await branch.click();
    await expect(branch).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("option")).toHaveCount(20);

    await page.getByRole("option", { name: "Biotechnology" }).click();
    await expect(page.getByRole("listbox")).toBeHidden();
    await expect(branch).toContainText("Biotechnology");
  });

  test("the year list works from the keyboard", async ({ page }) => {
    const year = select(page, "Year of Study");
    await year.focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("option")).toHaveText([
      "1st year",
      "2nd year",
      "3rd year",
    ]);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(year).toContainText("2nd year");

    await year.press("Enter");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toBeHidden();
  });

  test("a list closes when clicking elsewhere", async ({ page }) => {
    await select(page, "Branch").click();
    await page.getByRole("heading", { level: 1 }).click();
    await expect(page.getByRole("listbox")).toBeHidden();
  });

  test("choosing a branch clears its error", async ({ page }) => {
    await page.getByRole("button", { name: "Review Information" }).click();
    await expect(page.getByText("Branch is required")).toBeVisible();
    await choose(page, "Branch", "Civil Engineering");
    await expect(page.getByText("Branch is required")).toBeHidden();
  });

  test("a duplicate email, phone or id is reported and the form stays", async ({
    page,
  }) => {
    await stubApi(page, ["email", "phone", "college_id"]);
    await fillValid(page);
    await page.getByRole("button", { name: "Review Information" }).click();
    await expect(
      page.getByText("Email, Phone number, College ID already registered"),
    ).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Recruitment Form",
    );
    await expect(
      page.getByRole("button", { name: "Review Information" }),
    ).toBeEnabled();
  });

  test("a server error is reported and the form stays", async ({ page }) => {
    await page.route(API, (route) =>
      route.fulfill({ status: 500, json: { error: "Database is down" } }),
    );
    await fillValid(page);
    await page.getByRole("button", { name: "Review Information" }).click();
    await expect(page.getByText("Database is down")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Recruitment Form",
    );
  });

  test("a dropped connection is reported", async ({ page }) => {
    await page.route(API, (route) => route.abort());
    await fillValid(page);
    await page.getByRole("button", { name: "Review Information" }).click();
    await expect(
      page.getByText("Failed to verify details. Please try again."),
    ).toBeVisible();
  });

  test("valid details reach the review step exactly as typed", async ({
    page,
  }) => {
    const calls = await stubApi(page);
    await fillValid(page);
    await page.getByRole("button", { name: "Review Information" }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Review Your Information",
    );
    expect(calls).toHaveLength(1);
    expect(calls[0].action).toBe("checkDuplicates");
    expect(calls[0].body).toEqual({
      email: VALID.email,
      whatsapp_number: VALID.phone,
      college_id: VALID.usn,
    });

    const review = page.locator("dl");
    await expect(review.locator("dt")).toHaveText([
      "Name",
      "Email",
      "Branch",
      "Year",
      "USN",
      "WhatsApp",
      "About Yourself",
    ]);
    await expect(review.locator("dd")).toHaveText([
      VALID.name,
      VALID.email,
      VALID.branch,
      VALID.year,
      VALID.usn,
      VALID.phone,
      VALID.about,
    ]);
  });

  test("Edit Information returns to the form with everything kept", async ({
    page,
  }) => {
    await stubApi(page);
    await fillValid(page);
    await page.getByRole("button", { name: "Review Information" }).click();
    await page.getByRole("button", { name: "Edit Information" }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Recruitment Form",
    );
    await expect(field(page, "name")).toHaveValue(VALID.name);
    await expect(field(page, "email")).toHaveValue(VALID.email);
    await expect(field(page, "college_id")).toHaveValue(VALID.usn);
    await expect(field(page, "whatsapp_number")).toHaveValue(VALID.phone);
    await expect(field(page, "about")).toHaveValue(VALID.about);
    await expect(select(page, "Branch")).toContainText(VALID.branch);
    await expect(select(page, "Year of Study")).toContainText(VALID.year);
  });

  test("submitting sends the whole form once and shows the WhatsApp link", async ({
    page,
  }) => {
    const calls = await stubApi(page);
    await fillValid(page);
    await page.getByRole("button", { name: "Review Information" }).click();
    await page.getByRole("button", { name: "Verify & Submit" }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Registration Successful!",
    );
    await expect(
      page.getByRole("link", { name: "Join WhatsApp Group!" }),
    ).toHaveAttribute("href", /^https:\/\/chat\.whatsapp\.com\//);
    const submissions = calls.filter(
      (call) => call.action === "addRegistration",
    );
    expect(submissions).toHaveLength(1);
    expect(submissions[0].body).toEqual({
      name: VALID.name,
      email: VALID.email,
      whatsapp_number: VALID.phone,
      college_id: VALID.usn,
      year_of_study: VALID.year,
      branch: VALID.branch,
      about: VALID.about,
    });
  });

  test("a failed submission keeps the review step so it can be retried", async ({
    page,
  }) => {
    await page.route(API, (route) => {
      const action = new URL(route.request().url()).searchParams.get("action");
      return action === "addRegistration"
        ? route.fulfill({ status: 500, json: { error: "Could not save" } })
        : route.fulfill({ status: 200, json: {} });
    });
    await fillValid(page);
    await page.getByRole("button", { name: "Review Information" }).click();
    await page.getByRole("button", { name: "Verify & Submit" }).click();

    await expect(page.getByText("Could not save")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Review Your Information",
    );
    await expect(
      page.getByRole("button", { name: "Verify & Submit" }),
    ).toBeEnabled();
  });

  test("fields are readable on the black page", async ({ page }) => {
    const input = field(page, "name");
    await input.fill("Readable");
    const [color, background] = await input.evaluate((el) => [
      getComputedStyle(el).color,
      getComputedStyle(el).backgroundColor,
    ]);
    expect(color).toBe("rgb(238, 242, 238)");
    expect(background).not.toBe("rgb(255, 255, 255)");
  });
});
