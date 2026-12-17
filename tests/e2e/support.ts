import {
  expect,
  test as base,
  type Locator,
  type Page,
} from "@playwright/test";

/**
 * Pages stream in behind a loading state and then hydrate. Until both are done the
 * DOM briefly holds content twice and clicks do nothing, so every goto waits for that.
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options) => {
      const response = await goto(url, options);
      await page.waitForFunction(() => {
        const streaming = document.querySelector(
          'div[hidden][id^="S:"], template[id^="B:"]',
        );
        const header = document.querySelector("header");
        const hydrated =
          !!header &&
          Object.keys(header).some((key) => key.startsWith("__reactFiber"));
        return !streaming && hydrated;
      });
      return response;
    };
    await provide(page);
  },
});

export { expect };

/** False in CI, where no MONGODB_URI is set and the data-backed pages cannot render. */
export const hasDatabase = Boolean(process.env.MONGODB_URI);
export const NEEDS_DATABASE =
  "reads live data; set MONGODB_URI in .env.local to run";

/** Every public page, with the heading it must open on and whether it reads the database. */
export const PAGES = [
  { path: "/", heading: /Point/, db: false },
  { path: "/events", heading: "Events", db: true },
  { path: "/oss", heading: "Our Open Source Footprint", db: true },
  { path: "/members", heading: "Members", db: true },
  { path: "/achievements", heading: "We Build. We Ship. We Win.", db: true },
  { path: "/placements", heading: "We don't wait for campus.", db: false },
  { path: "/lore", heading: "Our Lore", db: true },
  { path: "/talks", heading: "We Speak. We Share. We Lead.", db: true },
  { path: "/hustle", heading: "PB Hustle", db: true },
  { path: "/recruitment", heading: "Recruitment Form", db: false },
] as const;

/** The links in the navbar, in order. `zone` is a link to another app under this domain. */
export const NAV_LINKS: readonly {
  name: string;
  href: string;
  db: boolean;
  zone?: boolean;
}[] = [
  { name: "WoC", href: "/woc", db: false, zone: true },
  { name: "Events", href: "/events", db: true },
  { name: "OSS", href: "/oss", db: true },
  { name: "Members", href: "/members", db: true },
  { name: "Achievements", href: "/achievements", db: true },
  { name: "Placements", href: "/placements", db: false },
  { name: "Lore", href: "/lore", db: true },
  { name: "Talks", href: "/talks", db: true },
  { name: "Hustle", href: "/hustle", db: true },
  { name: "GitHub", href: "https://github.com/pointblank-club", db: false },
];

/** Collects uncaught exceptions and failed same-origin requests while a test runs. */
export function watchForFailures(page: Page) {
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(`exception: ${error.message}`));
  page.on("response", (response) => {
    const url = new URL(response.url());
    // Analytics is proxied through /ingest and has no key outside production.
    if (url.pathname.startsWith("/ingest")) return;
    if (
      url.origin === new URL(page.url() || response.url()).origin &&
      response.status() >= 400
    ) {
      failures.push(`${response.status()} ${url.pathname}`);
    }
  });
  return failures;
}

/** Scrolls the whole page so lazy images start loading, then returns to the top. */
export async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    const step = window.innerHeight;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    window.scrollTo(0, 0);
  });
}

/** Sources of images inside `scope` that are on screen but did not load. */
export function brokenImages(scope: Locator) {
  return scope
    .locator("img")
    .evaluateAll((els) =>
      (els as HTMLImageElement[])
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => img.currentSrc || img.src),
    );
}

export async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

export const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 1280;
