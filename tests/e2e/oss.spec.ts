import type { Page } from "@playwright/test";
import { expect, hasDatabase, NEEDS_DATABASE, test } from "./support";

const rows = (page: Page) =>
  page
    .getByRole("list", { name: "Ranked by merged pull requests" })
    .getByRole("listitem");
const counts = (page: Page) =>
  rows(page).evaluateAll((els) =>
    els.map((el) => Number(el.querySelector("span.text-lg")!.textContent)),
  );
const barWidths = (page: Page) =>
  rows(page).evaluateAll((els) =>
    els.map(
      (el) =>
        el
          .querySelector<HTMLElement>("[aria-hidden] > div")!
          .getBoundingClientRect().width,
    ),
  );

test.describe("open source page", () => {
  test.skip(!hasDatabase, NEEDS_DATABASE);

  test.beforeEach(async ({ page }) => {
    await page.goto("/oss");
    await expect(
      page.getByRole("tab", { name: "Organisations" }),
    ).toBeVisible();
  });

  test("the header carries three non-zero figures", async ({ page }) => {
    const header = page.locator("#oss header");
    await expect(header.locator("dt")).toHaveText([
      "pull requests merged",
      "organisations",
      "contributors",
    ]);
    for (const figure of await header.locator("dd").allInnerTexts()) {
      expect(Number(figure.replaceAll(",", ""))).toBeGreaterThan(0);
    }
  });

  test.describe("latest merges", () => {
    const merges = (page: Page) =>
      page.getByRole("region", { name: "Latest merges" }).getByRole("listitem");

    test("lists eight pull requests, newest first", async ({ page }) => {
      await expect(merges(page)).toHaveCount(8);
      const times = await merges(page)
        .locator("time")
        .evaluateAll((els) =>
          els.map((el) => Date.parse(el.getAttribute("datetime")!)),
        );
      expect(times.every((time) => !Number.isNaN(time))).toBe(true);
      expect(times).toEqual([...times].sort((a, b) => b - a));
    });

    test("each one links to the real pull request and names the repo and member", async ({
      page,
    }) => {
      for (const merge of await merges(page).all()) {
        const link = merge.getByRole("link");
        await expect(link).toHaveAttribute(
          "href",
          /^https:\/\/(github|gitlab)\.com\/.+\/(pull|merge_requests)\/\d+/,
        );
        await expect(link).toHaveAttribute("target", "_blank");
        await expect(link).toHaveText(/\S/);
        await expect(merge.locator("p").first()).toHaveText(/^[^/\s]+\/\S+$/);
        await expect(merge.locator("p").last()).toHaveText(/\S/);
      }
    });

    test("the date shown matches the merge time", async ({ page }) => {
      const first = merges(page).first().locator("time");
      const iso = (await first.getAttribute("datetime"))!;
      const expected = new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(iso));
      await expect(first).toHaveText(expected);
    });
  });

  test("there is no separate dashboard tab any more", async ({ page }) => {
    await expect(page.getByRole("tab")).toHaveText([
      "Organisations",
      "Contributors",
    ]);
    await expect(
      page.getByRole("tab", { name: "Organisations" }),
    ).toHaveAttribute("aria-selected", "true");
  });

  for (const tab of ["Organisations", "Contributors"]) {
    test.describe(`${tab} ledger`, () => {
      test.beforeEach(async ({ page }) => {
        await page.getByRole("tab", { name: tab }).click();
        await expect(rows(page).first()).toBeVisible();
      });

      test("is ranked from 1 by merged PRs", async ({ page }) => {
        const ranks = await rows(page).evaluateAll((els) =>
          els.map((el) => Number(el.firstElementChild!.textContent)),
        );
        expect(ranks).toEqual(ranks.map((_, index) => index + 1));
        const list = await counts(page);
        expect(list.every((count, i) => i === 0 || list[i - 1] >= count)).toBe(
          true,
        );
      });

      test("bars are proportional to the PR counts", async ({ page }) => {
        const list = await counts(page);
        const widths = await barWidths(page);
        const track = await rows(page)
          .first()
          .locator("[aria-hidden]")
          .evaluate((el) => el.getBoundingClientRect().width);
        expect(widths[0]).toBeCloseTo(track, 0);
        for (const [index, width] of widths.entries()) {
          expect(Math.abs(width / track - list[index] / list[0])).toBeLessThan(
            0.02,
          );
        }
      });

      test("pages twenty at a time", async ({ page }) => {
        await expect(rows(page)).toHaveCount(20);
        await page.getByRole("button", { name: "View More" }).click();
        await expect(rows(page)).toHaveCount(40);
      });

      test("names link out to the profile", async ({ page }) => {
        const link = rows(page).first().getByRole("link");
        await expect(link).toHaveAttribute(
          "href",
          /^https:\/\/(github|gitlab)\.com\//,
        );
        await expect(link).toHaveAttribute("target", "_blank");
      });

      test("search narrows the list, keeps true ranks and can come up empty", async ({
        page,
      }) => {
        const third = rows(page).nth(2);
        const name = (
          await third
            .locator("p.font-medium a, p.font-medium")
            .first()
            .innerText()
        )
          .split("@")[0]
          .trim();
        const search = page.getByRole("searchbox");

        await search.fill(name);
        await expect(
          rows(page).filter({ hasText: name }).first(),
        ).toBeVisible();
        expect(await rows(page).count()).toBeLessThanOrEqual(20);
        await expect(
          rows(page).filter({ hasText: name }).first().locator("span").first(),
        ).toHaveText("3");

        await search.fill("zzzz-no-such-entry");
        await expect(rows(page)).toHaveCount(0);
        await expect(
          page.getByText(
            `No ${tab.toLowerCase()} found matching your criteria.`,
          ),
        ).toBeVisible();
      });

      test("search is cleared when switching tabs", async ({ page }) => {
        await page.getByRole("searchbox").fill("zzzz-no-such-entry");
        await page
          .getByRole("tab", {
            name: tab === "Organisations" ? "Contributors" : "Organisations",
          })
          .click();
        await expect(page.getByRole("searchbox")).toHaveValue("");
        await expect(rows(page)).toHaveCount(20);
      });

      test("sorting A-Z reorders the list but ranks still follow PR count", async ({
        page,
      }) => {
        await page.getByRole("button", { name: "Sort" }).click();
        await page.getByRole("button", { name: "A-Z" }).click();
        await expect(page.getByRole("button", { name: "A-Z" })).toBeHidden();

        const listed = await rows(page).evaluateAll((els) =>
          els.map((el) =>
            el.querySelector("p.font-medium")!.firstChild!.textContent!.trim(),
          ),
        );
        expect(listed).toEqual([...listed].sort((a, b) => a.localeCompare(b)));
        const ranks = await rows(page).evaluateAll((els) =>
          els.map((el) => Number(el.firstElementChild!.textContent)),
        );
        expect(ranks).not.toEqual(ranks.map((_, index) => index + 1));
      });

      test("the sort menu closes on Escape and on an outside click", async ({
        page,
      }) => {
        const sort = page.getByRole("button", { name: "Sort" });
        await sort.click();
        await expect(sort).toHaveAttribute("aria-expanded", "true");
        await page.keyboard.press("Escape");
        await expect(sort).toHaveAttribute("aria-expanded", "false");
        await sort.click();
        await page.getByRole("heading", { level: 1 }).click();
        await expect(sort).toHaveAttribute("aria-expanded", "false");
      });

      test("long lists of related names expand in place", async ({ page }) => {
        const collapsed = rows(page)
          .filter({ has: page.getByRole("button", { name: /^and \d+ more$/ }) })
          .first();
        test.skip(
          (await collapsed.count()) === 0,
          "no row has more than six related names",
        );
        // Pin the row by rank: once expanded it no longer matches the filter above.
        const row = rows(page).nth(
          Number(await collapsed.locator("span").first().innerText()) - 1,
        );
        const more = row.getByRole("button", { name: /^and \d+ more$/ });
        const hidden = Number((await more.innerText()).match(/\d+/)![0]);
        const before = (await row.locator("p").last().innerText()).split(
          ",",
        ).length;

        await more.click();
        await expect(row.getByRole("button", { name: /more$/ })).toHaveCount(0);
        expect(
          (await row.locator("p").last().innerText()).split(",").length,
        ).toBe(before + hidden);
      });
    });
  }

  test("contributors show their handle", async ({ page }) => {
    await page.getByRole("tab", { name: "Contributors" }).click();
    await expect(rows(page).first().locator("p.font-medium span")).toHaveText(
      /^@\S+/,
    );
  });

  test("the page still works when the latest merges cannot load", async ({
    page,
  }) => {
    await page.route("**/api/contributionsV2**", (route) =>
      route.fulfill({ status: 500, body: "{}" }),
    );
    await page.goto("/oss");
    await expect(
      page.getByRole("heading", { name: "Latest merges" }),
    ).toHaveCount(0);
    await expect(rows(page)).toHaveCount(20);
  });

  test("the ledger does not move when the latest merges arrive", async ({
    page,
  }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/api/contributionsV2**", async (route) => {
      await held;
      await route.continue();
    });
    await page.goto("/oss");
    const tabs = page.getByRole("tablist", { name: "Open source views" });
    const before = (await tabs.boundingBox())!.y;
    release();
    await expect(
      page.getByRole("region", { name: "Latest merges" }).getByRole("listitem"),
    ).toHaveCount(8);
    const after = (await tabs.boundingBox())!.y;
    // Titles wrap differently per pull request, so allow a little settling but not a jump.
    expect(Math.abs(after - before)).toBeLessThan(
      page.viewportSize()!.width < 768 ? 400 : 80,
    );
  });
});
