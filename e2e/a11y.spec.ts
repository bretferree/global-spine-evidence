import { cleanupTestRows, expect, expectNoAxeViolations, open, sql, test } from "./helpers";

// axe-core (wcag2a, wcag2aa, wcag2aaa, wcag21a, wcag21aa, wcag22aa, best-practice) on the public
// pages, the search states listed below, the sign-in form and the signed-in admin screens, at each
// viewport (the project decides the size).

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  await cleanupTestRows();
  await sql(
    `INSERT INTO public.site_videos (youtube_id, title, summary, thumbnail_url, episode_number, sort_order, is_published)
     VALUES ('E2Eaxe00001', 'E2E axe sample video', 'A short summary for the accessibility check.', 'https://i.ytimg.com/vi/E2Eaxe00001/hqdefault.jpg', 1, 1, true)`,
  );
  await sql(
    `INSERT INTO public.evidence_items (item_type, title, summary, source, source_url, published_on, is_published)
     VALUES ('trial', 'E2E axe sample trial', 'What the trial found from 2019–2024, in plain words.', 'Sample Journal', 'https://example.org/trial', '2024-03-15', true)`,
  );
});

test.afterAll(async () => {
  await cleanupTestRows();
});

const PAGES: Array<[string, string]> = [
  ["home, as it opens (Surgical Judgment Near You)", "/"],
  ["home, name tab", "/?tab=name"],
  ["home, name tab with results", "/?tab=name&q=ferree"],
  ["home, name tab with no match", "/?tab=name&q=zzzzqx"],
  ["home, zip tab, empty form", "/?tab=zip"],
  ["tab 2 results (lumbar, 50 miles)", "/?tab=zip&zip=45202&radius=50&region=lumbar"],
  ["tab 2 results (an old address with numeric=1)", "/?tab=zip&zip=45202&radius=50&region=lumbar&numeric=1"],
  ["tab 2 results (cervical)", "/?tab=zip&zip=45202&radius=100&region=cervical"],
  ["tab 2 results (cervical, Cincinnati 45226, 100 miles)", "/?tab=zip&zip=45226&radius=100&region=cervical"],
  ["tab 2 results (cervical, a card with the disc replacement badge)", "/?tab=zip&zip=90211&radius=10&region=cervical"],
  ["tab 2 no neck results, only a red one nearby", "/?tab=zip&zip=20770&radius=10&region=cervical"],
  ["tab 2 no results with expand button", "/?tab=zip&zip=99950&radius=10&region=lumbar"],
  ["tab 2 zip code not in the zip table", "/?tab=zip&zip=00001&radius=50&region=lumbar"],
  ["tab 2 invalid zip", "/?tab=zip&zip=45a&radius=50&region=lumbar"],
  ["home, procedure tab, empty form", "/?tab=procedure"],
  ["tab 3 results (ACDF)", "/?tab=procedure&zip=45202&radius=50&procedure=acdf"],
  ["tab 3 results (posterior cervical decompression)", "/?tab=procedure&zip=45202&radius=50&procedure=cervical_decomp"],
  ["tab 3 results (cervical disc replacement)", "/?tab=procedure&zip=45202&radius=100&procedure=cervical_cdr"],
  ["tab 3 results (lumbar decompression)", "/?tab=procedure&zip=45202&radius=50&procedure=lumbar_decomp"],
  ["tab 3 results (lumbar fusion)", "/?tab=procedure&zip=45202&radius=50&procedure=lumbar_fusion"],
  ["tab 3 no results with expand button", "/?tab=procedure&zip=99950&radius=10&procedure=acdf"],
  ["tab 3 zip code not in the zip table", "/?tab=procedure&zip=00001&radius=50&procedure=acdf"],
  ["tab 3 invalid zip", "/?tab=procedure&zip=&radius=50&procedure=acdf"],
  ["surgeon page", "/surgeon/1548601461"],
  ["surgeon page, red badge with the Next Step, hidden counts in both regions", "/surgeon/1144482746"],
  ["surgeon page, red low back and red neck badges", "/surgeon/1043227630"],
  ["surgeon page, red neck badge and disc replacement badge", "/surgeon/1861438517"],
  ["surgeon page, green neck badge", "/surgeon/1760483291"],
  ["videos", "/videos"],
  ["pocket card", "/pocket-card"],
  ["evidence library", "/evidence"],
  ["evidence library, filtered", "/evidence?type=trial"],
  ["about", "/about"],
  ["disclaimer", "/disclaimer"],
  ["admin sign-in form", "/admin/login?preview=form"],
  ["admin", "/admin"],
  ["not found", "/surgeon/0000000000"],
];

for (const [name, url] of PAGES) {
  test(`axe: ${name}`, async ({ page }) => {
    await open(page, url);
    await expect(page.locator("main")).toBeVisible();
    await expectNoAxeViolations(page, `${name} (${url})`);
  });
}

test("axe: How We Calculate opened on the homepage and under search results", async ({ page }) => {
  for (const url of ["/", "/?tab=name", "/?tab=procedure&zip=45202&radius=50&procedure=acdf"]) {
    await open(page, url);
    const box = page.getByTestId("how-to-read");
    await box.locator("summary").click();
    await expect(box.getByTestId("badge-legend")).toBeVisible();
    await expectNoAxeViolations(page, `How We Calculate open (${url})`);
  }
});

test("axe: phone menu open", async ({ page }, info) => {
  for (const url of ["/", "/surgeon/1548601461"]) {
    await open(page, url);
    const menu = page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Menu" });
    if (info.project.name !== "phone-390") {
      // Wider screens have no Menu button; their pages are scanned above with every link shown.
      await expect(menu).toBeHidden();
      continue;
    }
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveCount(5);
    await expectNoAxeViolations(page, `phone menu open (${url})`);
  }
});

test("axe: admin with a video being edited and confirm steps", async ({ page }) => {
  const rows = await sql<{ id: string }>("SELECT id FROM public.site_videos WHERE title LIKE 'E2E%' LIMIT 1");
  await open(page, `/admin?edit_video=${rows[0].id}#video-form`);
  await expect(page.getByRole("heading", { name: "Edit video" })).toBeVisible();
  await expectNoAxeViolations(page, "admin edit video");
  await open(page, `/admin?confirm_delete_video=${rows[0].id}#videos`);
  await expect(page.getByTestId("confirm-delete-video")).toBeVisible();
  await expectNoAxeViolations(page, "admin confirm delete");
});

test("axe: the video grid and library show test rows", async ({ page }) => {
  await open(page, "/videos");
  await expect(page.getByTestId("video-card").first()).toBeVisible();
  await expectNoAxeViolations(page, "videos with a card");
  await open(page, "/evidence");
  await expect(page.getByTestId("evidence-item").first()).toBeVisible();
  // Text Dr. Ferree enters is shown as entered: a year range keeps its dash.
  await expect(page.getByTestId("evidence-item").first()).toContainText("from 2019–2024, in plain words");
  await expectNoAxeViolations(page, "evidence library with an item");
});

test("the sign-in form is shown with its two fields in the preview", async ({ page }) => {
  await open(page, "/admin/login?preview=form");
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
});
