import { test as base, expect, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import pg from "pg";

export const DATABASE_URL = process.env.LOCAL_DATABASE_URL ?? "postgresql://postgres@127.0.0.1:55432/postgres";

/** Run SQL as the database owner (postgres), outside the website. */
export async function sql<T extends Record<string, unknown> = Record<string, unknown>>(text: string, values: unknown[] = []): Promise<T[]> {
  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    const res = await client.query(text, values);
    return res.rows as T[];
  } finally {
    await client.end();
  }
}

/** Every row the tests insert has a title or name starting with this marker. */
export const MARK = "E2E";

export async function cleanupTestRows(): Promise<void> {
  await sql("DELETE FROM public.site_videos WHERE title LIKE 'E2E%'");
  await sql("DELETE FROM public.evidence_items WHERE title LIKE 'E2E%'");
  await sql("DELETE FROM public.nominations WHERE your_name LIKE 'E2E%'");
}

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

/**
 * A page that can only reach localhost. Pictures from other hosts (YouTube thumbnails) are
 * answered with a 1 pixel image and everything else outside localhost is refused, so no test
 * touches the network.
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    const external: string[] = [];
    await page.route(
      (url) => !["127.0.0.1", "localhost"].includes(url.hostname),
      (route) => {
        external.push(route.request().url());
        if (route.request().resourceType() === "image") {
          return route.fulfill({ status: 200, contentType: "image/png", body: TINY_PNG });
        }
        return route.abort();
      },
    );
    await provide(page);
    // No page may depend on an outside address for anything but images.
    const notImages = external.filter((u) => !/\.(jpg|png|gif|webp)$/i.test(u));
    expect(notImages, "requests to outside hosts").toEqual([]);
  },
});

export { expect };

export const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag2aaa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

export async function expectNoAxeViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const summary = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 3).map((n) => ({ target: n.target, summary: n.failureSummary?.split("\n").slice(0, 3).join(" | ") })),
  }));
  expect(summary, `axe violations on ${label}`).toEqual([]);
}

/** Open a page and wait until scripts are running, so typing is not lost to hydration. */
export async function open(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

/** Press Tab until the element matching the locator has focus (keyboard only). */
export async function tabTo(page: Page, target: Locator, max = 80): Promise<void> {
  for (let i = 0; i < max; i++) {
    const focused = await target.evaluate((el) => el === document.activeElement).catch(() => false);
    if (focused) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Could not reach ${target} by pressing Tab ${max} times`);
}
