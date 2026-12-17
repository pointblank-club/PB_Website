import { expect, hasDatabase, NEEDS_DATABASE, test } from "./support";

const DOMAINS = [
  "DevOps",
  "IOT-Hardware",
  "Kaggle",
  "ML-Research",
  "Open Source",
  "Web Development",
  "Competitive Programming",
  "App Development",
  "AOSP",
  "Systems Engineering",
  "Hackathon",
  "Cybersecurity",
];

const ACTIVITIES = [
  ["CP Contests", "PB Hustle"],
  ["Development", "PB Chronicles"],
  ["Hackathons", "Smart India Hackathon"],
  ["Open Source", "GSoC"],
  ["Cybersecurity", "PBCTF"],
  ["Innovation", "Research"],
];

const STAY_CONNECTED = [
  ["Hire Us", "https://careers.pointblank.club"],
  ["Connect With Us", "https://linktr.ee/pointblank_club"],
  ["Read Our Blog", "https://blog.pointblank.club"],
  ["Brochure", "/brochure.pdf"],
  ["Join Us on YouTube", "https://youtube.com/@pointblank_club"],
  ["GitHub", "https://github.com/pointblank-club"],
];

test.describe("homepage", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("the numbers come from the database and link to their pages", async ({
    page,
  }) => {
    test.skip(!hasDatabase, NEEDS_DATABASE);
    const stats = page.getByRole("region", { name: "Point Blank in numbers" });
    const headline = stats.getByRole("link", {
      name: /pull requests merged across/,
    });
    await expect(headline).toHaveAttribute("href", "/oss");
    await expect(headline).toHaveText(
      /^[\d,]+ pull requests merged across [\d,]+ open source organisations\.$/,
    );

    const items = stats.getByRole("listitem");
    await expect(items).toHaveCount(4);
    await expect(items.nth(0)).toHaveText(/^\d+\s+GSoC selections$/);
    await expect(items.nth(1)).toHaveText(/^\d+\s+LFX mentorships$/);
    await expect(items.nth(2)).toHaveText(/^\d+\s+hackathon wins$/);
    await expect(items.nth(3)).toHaveText(/^\d+\s+offers, batch of 2026$/);
    await expect(items.nth(0).getByRole("link")).toHaveAttribute(
      "href",
      "/achievements",
    );
    await expect(items.nth(3).getByRole("link")).toHaveAttribute(
      "href",
      "/placements",
    );
  });

  test("the home numbers match the OSS page", async ({ page }) => {
    test.skip(!hasDatabase, NEEDS_DATABASE);
    const headline = await page
      .getByRole("region", { name: "Point Blank in numbers" })
      .getByRole("link")
      .first()
      .innerText();
    const [merged, organisations] = headline.match(/[\d,]+/g)!;

    await page.goto("/oss");
    const figures = page.locator("#oss header dd");
    await expect(figures.first()).toHaveText(merged);
    await expect(figures.nth(1)).toHaveText(organisations);
  });

  test("sections appear in order", async ({ page }) => {
    const headings = page
      .getByRole("main")
      .or(page.locator("body"))
      .first()
      .getByRole("heading", { level: 2 });
    await expect(
      headings.filter({ hasNotText: /Community|Work|Elsewhere|Social/ }),
    ).toHaveText([
      "Our Mission, together.",
      "Domains we Love",
      "Activities",
      "Our Founding Members",
      "Stay Connected",
    ]);
  });

  test("mission, vision and the highlighted creed are there", async ({
    page,
  }) => {
    const mission = page.locator("#mission");
    await expect(
      mission.getByRole("heading", { name: "Mission", exact: true }),
    ).toBeVisible();
    await expect(
      mission.getByRole("heading", { name: "Vision", exact: true }),
    ).toBeVisible();
    await expect(mission.locator("mark")).toHaveText(
      "If you are stuck, ask. If you are learning, share. If you are building something, show it.",
    );
    await expect(mission.getByRole("img")).toHaveCount(2);
  });

  test("the three community stories each have a photo", async ({ page }) => {
    const stories = page
      .getByRole("region", { name: "What it is like here" })
      .getByRole("article");
    await expect(stories).toHaveCount(3);
    await expect(stories.getByRole("heading")).toHaveText([
      "Connect with other Coders",
      "Want to learn something new?",
      "Feeling bored?",
    ]);
    for (const story of await stories.all())
      await expect(story.getByRole("img")).toBeVisible();
  });

  test("all twelve domains are listed", async ({ page }) => {
    await expect(page.locator("#domains").getByRole("listitem")).toHaveText(
      DOMAINS,
    );
  });

  test("the six activities show their programme and photo", async ({
    page,
  }) => {
    const items = page.locator("#activities").getByRole("listitem");
    await expect(items).toHaveCount(6);
    for (const [index, [title, programme]] of ACTIVITIES.entries()) {
      await expect(items.nth(index).getByRole("heading")).toHaveText(title);
      await expect(items.nth(index)).toContainText(programme);
      await expect(items.nth(index).getByRole("img")).toHaveAttribute(
        "alt",
        /\S/,
      );
    }
  });

  test("founding members link to LinkedIn in a new tab", async ({ page }) => {
    const founders = page.locator("#founding-members").getByRole("article");
    await expect(founders).toHaveCount(3);
    for (const name of [
      "Mohit Agarwal",
      "Soumya Pattanayak",
      "Ashutosh Pandey",
    ]) {
      const link = founders.getByRole("link", { name });
      await expect(link).toHaveAttribute("href", /linkedin\.com\/in\//);
      await expect(link).toHaveAttribute("target", "_blank");
    }
  });

  test("stay connected links point at the right places", async ({ page }) => {
    const links = page.locator("#stay-connected").getByRole("link");
    await expect(links).toHaveCount(6);
    for (const [index, [title, href]] of STAY_CONNECTED.entries()) {
      await expect(links.nth(index).getByRole("heading")).toHaveText(title);
      await expect(links.nth(index)).toHaveAttribute("href", href);
      await expect(links.nth(index)).toHaveAttribute("rel", /noopener/);
    }
  });

  test("the brochure is served", async ({ request }) => {
    const response = await request.get("/brochure.pdf");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("pdf");
  });

  test("copy has no em dashes", async ({ page }) => {
    const text = await page.locator("body").innerText();
    expect(text).not.toContain("—");
  });
});
