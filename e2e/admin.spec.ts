import { cleanupTestRows, expect, expectNoAxeViolations, open, sql, test } from "./helpers";

// Admin as the local test administrator (DATA_BACKEND=localpg + LOCAL_ADMIN_TEST_USER_ID).
// The YouTube lookup goes to a local stand-in server, never to youtube.com.

test.describe.configure({ mode: "serial" });

test.beforeAll(cleanupTestRows);
test.afterAll(cleanupTestRows);

const VIDEO_ID = "E2Eadm00001";
const VIDEO_LINK = `https://youtu.be/${VIDEO_ID}?si=abc`;

test("admin page has the four sections and is not indexed", async ({ page, request }) => {
  await open(page, "/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Admin" })).toBeVisible();
  await expect(page.getByText("Local test mode: no password is needed.")).toBeVisible();
  for (const name of ["Videos", "Evidence Library", "Yearly Medicare Data", "Nominations"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
  await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/);
  const res = await request.get("/admin");
  expect(res.headers()["x-robots-tag"]).toContain("noindex");
  // The sign-in page sends an administrator straight to /admin.
  await open(page, "/admin/login");
  await expect(page).toHaveURL(/\/admin$/);
});

test("videos: look up, add, edit, unpublish, delete", async ({ page }) => {
  await open(page, "/admin");
  const videos = page.locator("#videos");

  // A person waits for the form to finish before typing again; so does this test.
  const idle = () => expect(videos.getByRole("button", { name: "Look up" })).toBeEnabled();

  // Look up fills the title and the picture from the (fake) oEmbed answer.
  await videos.getByLabel("YouTube link").fill(VIDEO_LINK);
  await videos.getByRole("button", { name: "Look up" }).click();
  await expect(page.getByTestId("video-message")).toContainText("Found the video");
  await idle();
  await expect(videos.getByLabel("Title")).toHaveValue(`E2E fake title ${VIDEO_ID}`);
  await expect(videos.getByLabel(/^Picture address/)).toHaveValue(`https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`);

  // A link that is not YouTube gives a clear error and nothing is stored.
  await videos.getByLabel("YouTube link").fill("https://vimeo.com/123456");
  await videos.getByRole("button", { name: "Look up" }).click();
  await expect(videos.locator("#v-link-error")).toContainText("does not look like a YouTube");
  await expect(videos.getByLabel("YouTube link")).toHaveAttribute("aria-invalid", "true");
  await idle();

  // A video YouTube does not know.
  await videos.getByLabel("YouTube link").fill("https://youtu.be/notfound404");
  await videos.getByRole("button", { name: "Look up" }).click();
  await expect(videos.locator("#v-link-error")).toContainText("could not find that video");
  await idle();

  // Add it.
  await videos.getByLabel("YouTube link").fill(VIDEO_LINK);
  await videos.getByRole("button", { name: "Look up" }).click();
  await expect(videos.getByLabel("Title")).toHaveValue(`E2E fake title ${VIDEO_ID}`);
  await idle();
  await videos.getByLabel("Short summary").fill("E2E summary text.");
  await videos.getByLabel("Episode number").fill("3");
  await videos.getByLabel(/^Order on the page/).fill("5");
  await expect(videos.getByLabel("Published (visible to visitors)")).toBeChecked();
  await videos.getByRole("button", { name: "Add video" }).click();
  await expect(page.getByTestId("video-message")).toContainText("The video was added.");
  await idle();
  const table = page.getByTestId("admin-videos");
  await expect(table.getByRole("row", { name: new RegExp(`E2E fake title ${VIDEO_ID}`) })).toBeVisible();
  expect(await sql("SELECT is_published, episode_number FROM public.site_videos WHERE youtube_id = $1", [VIDEO_ID])).toEqual([
    { is_published: true, episode_number: 3 },
  ]);

  // The public library shows it, with a link that opens YouTube in a new tab.
  await open(page, "/videos");
  const card = page.getByTestId("video-card").filter({ hasText: `E2E fake title ${VIDEO_ID}` });
  await expect(card).toBeVisible();
  await expect(card).toContainText("Part 3");
  const watch = card.getByRole("link", { name: /Watch on YouTube/ });
  await expect(watch).toHaveAttribute("href", `https://www.youtube.com/watch?v=${VIDEO_ID}`);
  await expect(watch).toHaveAttribute("target", "_blank");
  await expect(watch).toContainText("opens YouTube in a new tab");
  await expectNoAxeViolations(page, "videos page with a card");

  // Edit the title.
  await open(page, "/admin");
  await page.getByRole("link", { name: new RegExp(`^Edit .*${VIDEO_ID}`) }).click();
  await expect(page.getByRole("heading", { name: "Edit video" })).toBeVisible();
  await expect(page.locator("#v-title")).toHaveValue(`E2E fake title ${VIDEO_ID}`);
  await page.locator("#v-title").fill("E2E edited title");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByTestId("admin-notice")).toHaveText("The video was updated.");
  await expect(page.getByTestId("admin-videos").getByRole("row", { name: /E2E edited title/ })).toBeVisible();

  // Unpublish: it disappears from the public page.
  await page.getByRole("link", { name: /^Edit E2E edited title/ }).click();
  await expect(page.locator("#v-title")).toHaveValue("E2E edited title");
  await page.locator("#v-published").uncheck();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByTestId("admin-notice")).toHaveText("The video was updated.");
  await expect(page.getByTestId("admin-videos").getByRole("row", { name: /E2E edited title.*Hidden/ })).toBeVisible();
  await open(page, "/videos");
  await expect(page.getByTestId("video-card").filter({ hasText: "E2E edited title" })).toHaveCount(0);

  // Delete needs a confirm step.
  await open(page, "/admin");
  await page.getByRole("link", { name: /^Delete E2E edited title/ }).click();
  const confirm = page.getByTestId("confirm-delete-video");
  await expect(confirm).toContainText("E2E edited title");
  await confirm.getByRole("link", { name: "No, keep it" }).click();
  expect(await sql("SELECT 1 FROM public.site_videos WHERE youtube_id = $1", [VIDEO_ID])).toHaveLength(1);
  await page.getByRole("link", { name: /^Delete E2E edited title/ }).click();
  await page.getByRole("button", { name: "Yes, delete this video" }).click();
  await expect(page.getByTestId("admin-notice")).toHaveText("The video was deleted.");
  await expect(page.getByTestId("admin-videos").getByRole("row", { name: /E2E edited title/ })).toHaveCount(0);
  expect(await sql("SELECT 1 FROM public.site_videos WHERE youtube_id = $1", [VIDEO_ID])).toHaveLength(0);
});

test("videos: missing title and bad numbers show errors tied to the fields", async ({ page }) => {
  await open(page, "/admin");
  const videos = page.locator("#videos");
  await videos.getByLabel("YouTube link").fill("https://youtu.be/E2Eadm00002");
  await videos.getByLabel("Episode number").fill("abc");
  await videos.getByRole("button", { name: "Add video" }).click();
  await expect(videos.locator("#v-title-error")).toHaveText("Enter a title.");
  await expect(videos.locator("#v-episode-error")).toContainText("whole number");
  await expect(videos.getByLabel("Title")).toHaveAttribute("aria-describedby", "v-title-error");
  expect(await sql("SELECT 1 FROM public.site_videos WHERE youtube_id = 'E2Eadm00002'")).toHaveLength(0);
});

test("evidence library: add, filter on the public page, edit, delete", async ({ page }) => {
  await open(page, "/admin");
  const ev = page.locator("#evidence");
  await ev.getByLabel("Type").selectOption("guideline");
  await ev.getByLabel("Title").fill("E2E guideline on spine care");
  await ev.getByLabel("Short summary").fill("E2E what the guideline says, in plain words.");
  await ev.getByLabel(/^Source \(/).fill("E2E Society");
  await ev.getByLabel(/^Link to the source/).fill("https://example.org/e2e-guideline");
  await ev.getByLabel(/^Date/).fill("2024-05-06");
  await ev.getByRole("button", { name: "Add item" }).click();
  await expect(page.getByTestId("evidence-message")).toContainText("The item was added.");
  await expect(page.getByTestId("admin-evidence").getByRole("row", { name: /E2E guideline on spine care.*Published/ })).toBeVisible();

  // Public page: shown, with its date, source link, and the type filter.
  await open(page, "/evidence");
  const item = page.getByTestId("evidence-item").filter({ hasText: "E2E guideline on spine care" });
  await expect(item).toContainText("Guideline, May 6, 2024");
  await expect(item.getByRole("link", { name: /E2E Society/ })).toHaveAttribute("href", "https://example.org/e2e-guideline");
  await page.getByLabel("Type", { exact: true }).selectOption("trial");
  await page.getByRole("button", { name: "Show items" }).click();
  await expect(page).toHaveURL(/type=trial/);
  await expect(page.getByTestId("evidence-item").filter({ hasText: "E2E guideline" })).toHaveCount(0);
  await page.getByLabel("Type", { exact: true }).selectOption("guideline");
  await page.getByRole("button", { name: "Show items" }).click();
  await expect(page.getByTestId("evidence-item").filter({ hasText: "E2E guideline" })).toBeVisible();
  await expect(page.getByTestId("live-status")).toContainText(/\d+ results?/);

  // Edit.
  await open(page, "/admin");
  await page.getByRole("link", { name: /^Edit E2E guideline/ }).click();
  await expect(page.locator("#e-title")).toHaveValue("E2E guideline on spine care");
  await page.locator("#e-title").fill("E2E guideline, edited");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByTestId("admin-notice")).toHaveText("The evidence item was updated.");
  await expect(page.getByTestId("admin-evidence").getByRole("row", { name: /E2E guideline, edited/ })).toBeVisible();

  // Errors.
  await page.locator("#e-title").fill("");
  await page.locator("#e-date").fill("2024-13-45");
  await page.getByRole("button", { name: /^Save changes|Add item/ }).click();
  await expect(page.locator("#e-title-error")).toHaveText("Enter a title.");
  await expect(page.locator("#e-date-error")).toContainText("year-month-day");

  // Delete with confirm.
  await open(page, "/admin");
  await page.getByRole("link", { name: /^Delete E2E guideline, edited/ }).click();
  await page.getByRole("button", { name: "Yes, delete this item" }).click();
  await expect(page.getByTestId("admin-notice")).toHaveText("The evidence item was deleted.");
  expect(await sql("SELECT 1 FROM public.evidence_items WHERE title LIKE 'E2E%'")).toHaveLength(0);
});

test("public empty states appear when nothing is published, and pass axe", async ({ page }) => {
  await cleanupTestRows();
  const videos = await sql("SELECT 1 FROM public.site_videos WHERE is_published");
  const evidence = await sql("SELECT 1 FROM public.evidence_items WHERE is_published");
  test.skip(videos.length > 0 || evidence.length > 0, "the test database has published videos or evidence items of its own");
  await open(page, "/videos");
  await expect(page.getByTestId("series-episode")).toHaveCount(7);
  await expect(page.getByTestId("video-card")).toHaveCount(0);
  await expectNoAxeViolations(page, "videos page with no additional admin videos published");
  await open(page, "/evidence");
  await expect(page.getByTestId("evidence-empty")).toBeVisible();
  await expectNoAxeViolations(page, "evidence library with nothing published");
});

test("yearly Medicare data: runs table, no staged run, and the two plain steps", async ({ page }) => {
  await open(page, "/admin");
  const data = page.locator("#data");
  await expect(data.getByRole("heading", { name: "Yearly Medicare Data" })).toBeVisible();
  const runs = page.getByTestId("admin-runs");
  await expect(runs).toBeVisible();
  await expect(runs.locator("caption")).toBeVisible();
  await expect(runs).toContainText("published");
  await expect(runs).toContainText("(live now)");
  await expect(page.getByTestId("no-staged-run")).toBeVisible();
  await expect(data.getByRole("button", { name: "Publish" })).toHaveCount(0);
  // No GitHub token in the test server: the button is replaced by a link and two steps.
  await expect(data.getByRole("button", { name: "Start yearly update" })).toHaveCount(0);
  const steps = page.getByTestId("update-steps");
  await expect(steps.getByRole("listitem")).toHaveCount(2);
  await expect(steps.getByRole("link", { name: /yearly update page on GitHub/ })).toHaveAttribute(
    "href",
    "https://github.com/bretferree/global-spine-evidence/actions/workflows/cms-annual-refresh.yml",
  );
});

test("yearly Medicare data: comparison table and the publish confirm step (made-up staged run)", async ({ page }) => {
  await open(page, "/admin?status_fixture=staged#data");
  const staged = page.getByTestId("staged-run");
  await expect(staged).toContainText("11111111");
  const cmp = page.getByTestId("admin-comparison");
  await expect(cmp.locator("caption")).toHaveText("Last published data versus the new run");
  await expect(cmp.getByRole("columnheader", { name: "Last published" })).toBeVisible();
  await expect(cmp.getByRole("columnheader", { name: "New run" })).toBeVisible();
  await expect(cmp.getByRole("row", { name: /^Surgeons 5,246 5,391 \+145$/ })).toBeVisible();
  await expect(cmp.getByRole("row", { name: /Surgeons added 171/ })).toBeVisible();
  await expect(cmp.getByRole("row", { name: /Surgeons removed 26/ })).toBeVisible();
  await expect(cmp.getByRole("row", { name: /Surgeons with data in 2025 0 2,940 \+2,940/ })).toBeVisible();
  await expect(cmp.getByRole("row", { name: /Lumbar decompression-only \(total\) 410,000 468,500 \+58,500/ })).toBeVisible();
  await expectNoAxeViolations(page, "admin with a staged run");

  // Nothing goes live until Publish is confirmed, and a failed publish changes nothing.
  await page.getByRole("link", { name: "Publish" }).click();
  const confirm = page.getByTestId("confirm-publish");
  await expect(confirm).toContainText("Publish run 11111111?");
  await expect(confirm).toContainText("5,391 surgeons");
  await expect(confirm).toContainText("171 added and 26 removed");
  await expectNoAxeViolations(page, "admin publish confirm");
  await confirm.getByRole("link", { name: "No, not yet" }).click();
  await expect(page.getByTestId("confirm-publish")).toHaveCount(0);
  await page.getByRole("link", { name: "Publish" }).click();
  await page.getByRole("button", { name: "Yes, publish now" }).click();
  // The made-up run id is not a real run, so the database refuses it: nothing changed.
  await expect(page.getByTestId("admin-notice")).toContainText("refused to publish the new data, so nothing was changed");
});
