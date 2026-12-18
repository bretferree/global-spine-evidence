import { expect, open, tabTo, test } from "./helpers";

// Keyboard-only paths. Focus is moved with Tab, arrow keys, Enter and Space only.

const GROUP_FOCUSED = "Decompression-Focused (Fusions under 11 per code per year, CMS suppressed)";

test("skip link: first Tab stop, Enter jumps to the main content", async ({ page }) => {
  await open(page, "/about");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("main");
});

test("landmarks and one h1 on every page", async ({ page }) => {
  for (const url of ["/", "/?tab=zip", "/videos", "/pocket-card", "/evidence", "/about", "/disclaimer", "/surgeon/1548601461"]) {
    await open(page, url);
    await expect(page.locator("header")).toHaveCount(1);
    await expect(page.locator("nav[aria-label='Main']")).toHaveCount(1);
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("footer")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
  }
});

test("footer shows the data source line and the disclaimer link", async ({ page }) => {
  await open(page, "/about");
  const footer = page.locator("footer");
  await expect(footer).toContainText("Data: CMS Medicare Physician & Other Practitioners, 2019 to 2024");
  await expect(footer.getByRole("link", { name: "Medical Disclaimer" })).toBeVisible();
  await expect(footer).toContainText(String(new Date().getFullYear()));
  // One text node, so screen readers keep the space between the year and the site name.
  const copyright = footer.locator("p").last();
  await expect(copyright).toContainText(`${new Date().getFullYear()} Global Spine Evidence.`);
  expect(await copyright.evaluate((p) => p.childNodes.length)).toBe(1);
});

test("body text is at least 20px and controls are at least 56px tall", async ({ page }) => {
  await open(page, "/?tab=zip");
  expect(await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize))).toBeGreaterThanOrEqual(20);
  for (const sel of ["#zip", "#radius", "#region", "button[type=submit]"]) {
    const box = await page.locator(sel).first().boundingBox();
    expect(box?.height ?? 0, sel).toBeGreaterThanOrEqual(56);
  }
});

test("Tab 1: type ferree, arrow to Bret Ferree, Enter opens the profile", async ({ page }) => {
  await open(page, "/");
  const combo = page.getByRole("combobox", { name: "Surgeon name" });
  await tabTo(page, combo);
  await page.keyboard.type("ferree", { delay: 40 });
  await expect(page.getByRole("listbox", { name: "Surgeon suggestions" })).toBeVisible();
  await expect(page.getByTestId("combobox-status")).toContainText("suggestion");
  let found = false;
  for (let i = 0; i < 12 && !found; i++) {
    await page.keyboard.press("ArrowDown");
    const active = await combo.getAttribute("aria-activedescendant");
    found = active?.endsWith("1548601461") ?? false;
  }
  expect(found, "Bret Ferree is among the suggestions").toBe(true);
  await expect(combo).toHaveAttribute("aria-expanded", "true");
  const option = page.locator("[role=option][aria-selected=true]");
  await expect(option).toContainText("Bret Ferree");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/surgeon\/1548601461$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Bret Ferree");
  // Focus moves to the new page's heading, so a screen reader announces the page and reads on from its top.
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("a menu link moves focus to the new page's heading; a first page load does not", async ({ page }) => {
  await open(page, "/");
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("BODY");
  const nav = page.getByRole("navigation", { name: "Main" });
  const menu = nav.getByRole("button", { name: "Menu" });
  if (await menu.isVisible()) {
    // Phone width: the links are behind the Menu button.
    await tabTo(page, menu);
    await page.keyboard.press("Enter");
  }
  const link = nav.getByRole("link", { name: "About Global Spine Evidence" });
  await tabTo(page, link);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("menu: on a phone the links open and close behind the Menu button; wider screens show them all", async ({ page }, info) => {
  await open(page, "/");
  const nav = page.getByRole("navigation", { name: "Main" });
  const menu = nav.getByRole("button", { name: "Menu" });
  const links = nav.getByRole("link");
  if (info.project.name !== "phone-390") {
    await expect(menu).toBeHidden();
    await expect(links).toHaveCount(5);
    for (const l of await links.all()) await expect(l).toBeVisible();
    return;
  }
  await expect(menu).toBeVisible();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(links).toHaveCount(0);
  await tabTo(page, menu);
  await page.keyboard.press("Enter");
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await expect(links).toHaveCount(5);
  for (const l of await links.all()) await expect(l).toBeVisible();
  // Escape closes the menu and keeps focus on the button.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toBeFocused();
  await expect(links).toHaveCount(0);
  // A tap opens it; choosing a link opens that page and closes the menu.
  await menu.click();
  await nav.getByRole("link", { name: "Videos" }).click();
  await expect(page).toHaveURL(/\/videos$/);
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(links).toHaveCount(0);
});

test("menu: on a phone, choosing the link of the page already showing closes the menu and moves focus to its heading", async ({ page }, info) => {
  await open(page, "/videos");
  const nav = page.getByRole("navigation", { name: "Main" });
  const menu = nav.getByRole("button", { name: "Menu" });
  const links = nav.getByRole("link");
  if (info.project.name !== "phone-390") {
    // Wider screens have no Menu button: the links are always shown.
    await expect(menu).toBeHidden();
    await expect(links).toHaveCount(5);
    return;
  }
  await tabTo(page, menu);
  await page.keyboard.press("Enter");
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  const current = nav.getByRole("link", { name: "Videos" });
  await expect(current).toHaveAttribute("aria-current", "page");
  await tabTo(page, current);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/videos$/);
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(links).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("menu: with scripts off a phone shows every link and no Menu button", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("button", { name: "Menu" })).toBeHidden();
  await expect(nav.getByRole("link")).toHaveCount(5);
  for (const l of await nav.getByRole("link").all()) await expect(l).toBeVisible();
  await context.close();
});

test("Tab 1: the active suggestion stays in view while the arrow keys move through a full list", async ({ page }) => {
  await open(page, "/");
  const combo = page.getByRole("combobox", { name: "Surgeon name" });
  await tabTo(page, combo);
  await page.keyboard.type("smith", { delay: 40 });
  const list = page.getByRole("listbox", { name: "Surgeon suggestions" });
  await expect(list).toBeVisible();
  const count = await list.getByRole("option").count();
  expect(count).toBeGreaterThanOrEqual(8);
  const active = page.locator("[role=option][aria-selected=true]");
  for (let i = 0; i < count; i++) {
    await page.keyboard.press("ArrowDown");
    await expect(active).toHaveCount(1);
    await expect(active).toBeInViewport();
    const [a, l] = await Promise.all([active.boundingBox(), list.boundingBox()]);
    expect(a!.y, `option ${i + 1} top`).toBeGreaterThanOrEqual(l!.y - 1);
    expect(a!.y + a!.height, `option ${i + 1} bottom`).toBeLessThanOrEqual(l!.y + l!.height + 1);
  }
  // Up from the first wraps to the last, which must come into view as well.
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await expect(active).toBeInViewport();
});

test("Tab 1: suggestions for old text are cleared at once, and a late answer does not reopen the list", async ({ page }) => {
  await open(page, "/");
  const combo = page.getByRole("combobox", { name: "Surgeon name" });
  const list = page.getByRole("listbox", { name: "Surgeon suggestions" });
  await tabTo(page, combo);
  await page.keyboard.type("ferree", { delay: 40 });
  await expect(list).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(combo).toHaveAttribute("aria-activedescendant", /opt-/);
  await page.keyboard.press("x");
  expect(await combo.getAttribute("aria-activedescendant")).toBeNull();
  await expect(list).toBeHidden();

  // Type and leave the box before the answer comes back.
  await combo.fill("");
  const answer = page.waitForResponse((r) => r.url().includes("/api/autocomplete?q=bono"));
  await combo.focus();
  await page.keyboard.type("bono");
  await page.keyboard.press("Tab");
  await answer;
  await page.waitForTimeout(300);
  await expect(list).toBeHidden();
  await expect(combo).toHaveAttribute("aria-expanded", "false");
});

test("Tab 1: Escape closes the list, then clears the box", async ({ page }) => {
  await open(page, "/");
  const combo = page.getByRole("combobox", { name: "Surgeon name" });
  await tabTo(page, combo);
  await page.keyboard.type("ferree", { delay: 40 });
  await expect(page.getByRole("listbox", { name: "Surgeon suggestions" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox", { name: "Surgeon suggestions" })).toBeHidden();
  await expect(combo).toHaveValue("ferree");
  await page.keyboard.press("Escape");
  await expect(combo).toHaveValue("");
});

test("Tab 1 works as a plain form too: Enter without choosing lists matches", async ({ page }) => {
  await open(page, "/");
  const combo = page.getByRole("combobox", { name: "Surgeon name" });
  await tabTo(page, combo);
  await page.keyboard.type("ferree", { delay: 40 });
  await expect(page.getByRole("listbox", { name: "Surgeon suggestions" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/tab=name&q=ferree/);
  await expect(page.getByTestId("name-result").filter({ hasText: "Bret Ferree" })).toBeVisible();
  await expect(page.getByTestId("live-status")).toContainText(/\d+ results?/);
});

test("after a search focus is on the results heading, with no focus box; the next control keeps its ring", async ({ page }) => {
  await open(page, "/?tab=name&q=ferree");
  const heading = page.locator("#results-heading");
  await expect(heading).toBeFocused();
  expect(await heading.evaluate((el) => [el.matches(":focus-visible"), getComputedStyle(el).outlineStyle])).toEqual([true, "none"]);
  await page.keyboard.press("Tab");
  const ring = await page.evaluate(() => {
    const cs = getComputedStyle(document.activeElement as Element);
    return `${cs.outlineStyle} ${cs.outlineWidth}`;
  });
  expect(ring).toBe("solid 4px");
  // A ZIP that is not five digits puts focus on the error box instead, which keeps its focus box.
  await open(page, "/?tab=zip&zip=123&radius=50&region=lumbar");
  const box = page.locator("p#results-heading");
  await expect(box).toBeFocused();
  expect(await box.evaluate((el) => [el.matches(":focus-visible"), getComputedStyle(el).outlineStyle])).toEqual([true, "solid"]);
});

test("tabs: arrow keys move between tabs, Enter opens one, the URL keeps the state", async ({ page }) => {
  await open(page, "/");
  const first = page.getByRole("tab", { name: "Look Up a Surgeon by Name" });
  await tabTo(page, first);
  await expect(first).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  const second = page.getByRole("tab", { name: "Find Motion-Preserving Surgeons Near You" });
  await expect(second).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/tab=zip/);
  await expect(second).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toBeVisible();
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Highest-Volume Surgeons by Procedure" })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(first).toBeFocused();
});

test("Tab 2: ZIP 45202, 50 miles, lumbar: decompression-focused group first, then the ratio group", async ({ page }) => {
  await open(page, "/?tab=zip");
  await tabTo(page, page.getByLabel("ZIP code", { exact: true }));
  await page.keyboard.type("45202");
  await page.keyboard.press("Tab"); // radius, default 50
  await expect(page.getByLabel("Travel radius")).toHaveValue("50");
  await page.keyboard.press("Tab"); // region, default lumbar
  await expect(page.getByLabel("Spine region")).toHaveValue("lumbar");
  await page.keyboard.press("Tab"); // checkbox, unchecked by default
  await expect(page.getByLabel("Show only surgeons with a numeric ratio")).not.toBeChecked();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Find surgeons" })).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/zip=45202/);
  const results = page.getByTestId("tab2-results");
  await expect(results).toBeVisible();
  // Focus moves to the results heading, and the count is announced.
  await expect(page.locator("#results-heading")).toBeFocused();
  await expect(page.getByTestId("live-status")).toContainText(/\d+ results? within 50 miles of 45202/);

  const focusedHeading = results.getByRole("heading", { name: GROUP_FOCUSED });
  const numericHeading = results.getByRole("heading", { name: "Surgeons with a decompression-to-fusion ratio above 3.0 : 1" });
  await expect(focusedHeading).toBeVisible();
  await expect(numericHeading).toBeVisible();
  const order = await page.evaluate(() => {
    const a = document.getElementById("group-focused");
    const b = document.getElementById("group-numeric");
    return a && b ? (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? "focused first" : "numeric first") : "missing";
  });
  expect(order).toBe("focused first");

  // Row content: ratio like "4.2 : 1", counts, phone link, coverage note.
  const groups = await results.getByTestId("result-row").evaluateAll((els) => els.map((e) => e.getAttribute("data-group")));
  expect(groups.indexOf("numeric_ratio")).toBeGreaterThan(groups.lastIndexOf("decompression_focused"));
  const numericRow = results.locator("[data-group=numeric_ratio]").first();
  await expect(numericRow).toContainText(/\d+\.\d+ : 1/);
  await expect(numericRow.getByTestId("coverage-note")).toContainText(/Years included: decompressions \d{4}/);
  await expect(numericRow.getByRole("link", { name: /^\(\d{3}\) \d{3}-\d{4}$/ })).toHaveAttribute("href", /^tel:\+1\d{10}$/);
  await expect(results.locator("[data-group=decompression_focused]").first()).toContainText("Not published by CMS");

  // The checkbox removes the first group.
  await tabTo(page, page.getByLabel("Show only surgeons with a numeric ratio"));
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Show only surgeons with a numeric ratio")).toBeChecked();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/numeric=1/);
  await expect(page.getByTestId("tab2-results").getByRole("heading", { name: "Surgeons with a decompression-to-fusion ratio above 3.0 : 1" })).toBeVisible();
  await expect(page.getByRole("heading", { name: GROUP_FOCUSED })).toHaveCount(0);
  await expect(page.locator("[data-group=decompression_focused]")).toHaveCount(0);
});

test("Tab 2: cervical uses the 1.5 : 1 heading", async ({ page }) => {
  await open(page, "/?tab=zip&zip=45202&radius=300&region=cervical");
  await expect(page.getByTestId("tab2-results").getByRole("heading", { name: "Surgeons with a decompression-to-fusion ratio above 1.5 : 1" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /above 3\.0 : 1/ })).toHaveCount(0);
  await expect(page.locator("[data-group=numeric_ratio]").first()).toContainText("Cervical decompressions");
});

test("Tab 2: a ZIP with nothing within 10 miles offers a one-click wider search that works", async ({ page }) => {
  await open(page, "/?tab=zip&zip=99950&radius=10&region=lumbar");
  await expect(page.locator("#results-heading")).toContainText("No surgeons found within 10 miles of 99950");
  const expand = page.getByTestId("expand-radius");
  await expect(expand).toHaveText("Search again within 25 miles");
  await tabTo(page, expand);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/radius=25/);
  await expect(page.locator("#results-heading")).toContainText("within 25 miles of 99950");

  // A ZIP near Cincinnati that has no one within 10 miles but several within 25.
  await open(page, "/?tab=zip&zip=41005&radius=10&region=lumbar");
  await expect(page.getByTestId("expand-radius")).toBeVisible();
  await page.getByTestId("expand-radius").focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/radius=25/);
  await expect(page.getByTestId("result-row").first()).toBeVisible();
});

test("Tabs 2 and 3: a ZIP code that is not in the ZIP table says so and offers no wider search", async ({ page }) => {
  await open(page, "/?tab=zip&zip=00001&radius=50&region=lumbar");
  await expect(page.locator("#results-heading")).toContainText("ZIP code 00001 was not found");
  await expect(page.getByTestId("unknown-zip")).toContainText("not in our list of ZIP codes");
  await expect(page.getByTestId("expand-radius")).toHaveCount(0);
  await expect(page.getByTestId("live-status")).toContainText("ZIP code 00001 is not in our list");
  await open(page, "/?tab=procedure&zip=00001&radius=50&procedure=acdf");
  await expect(page.locator("#results-heading")).toContainText("ZIP code 00001 was not found");
  await expect(page.getByTestId("expand-radius")).toHaveCount(0);
  // A real ZIP with no one nearby still gets the wider search on Tab 3.
  await open(page, "/?tab=procedure&zip=99950&radius=10&procedure=acdf");
  await expect(page.locator("#results-heading")).toContainText("No surgeons found within 10 miles of 99950");
  await expect(page.getByTestId("expand-radius")).toHaveText("Search again within 25 miles");
});

test("Tabs 2 and 3: a page number past the last page goes to the last page", async ({ page }) => {
  await open(page, "/?tab=zip&zip=45202&radius=50&region=lumbar&page=2");
  await expect(page).not.toHaveURL(/page=/);
  await expect(page.locator("#results-heading")).toContainText(/\d+ results? within 50 miles of 45202/);
  await expect(page.getByTestId("result-row").first()).toBeVisible();
  await open(page, "/?tab=procedure&zip=45202&radius=50&procedure=acdf&page=3");
  await expect(page).not.toHaveURL(/page=/);
  await expect(page.getByTestId("result-row").first()).toBeVisible();
});

test("Tab 2: a ZIP that is not 5 digits shows an error tied to the field", async ({ page }) => {
  await open(page, "/?tab=zip");
  await tabTo(page, page.getByLabel("ZIP code", { exact: true }));
  await page.keyboard.type("4520");
  await page.keyboard.press("Enter");
  const zip = page.getByLabel("ZIP code", { exact: true });
  await expect(zip).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#zip-error")).toContainText("5 digit ZIP");
  expect(await zip.getAttribute("aria-describedby")).toContain("zip-error");
  await expect(page.getByTestId("tab2-results")).toHaveCount(0);
});

test("Tab 3: ZIP 45202, ACDF: rows sorted by procedure volume, highest first", async ({ page }) => {
  await open(page, "/?tab=procedure");
  await tabTo(page, page.getByLabel("ZIP code", { exact: true }));
  await page.keyboard.type("45202");
  await tabTo(page, page.getByLabel("Procedure", { exact: true }));
  for (let i = 0; i < 5; i++) {
    if ((await page.getByLabel("Procedure", { exact: true }).inputValue()) === "acdf") break;
    await page.keyboard.press("ArrowDown");
  }
  await expect(page.getByLabel("Procedure", { exact: true })).toHaveValue("acdf");
  await tabTo(page, page.getByRole("button", { name: "Find surgeons" }));
  await page.keyboard.press("Enter");

  const results = page.getByTestId("tab3-results");
  await expect(results).toBeVisible();
  await expect(page.getByTestId("live-status")).toContainText(/\d+ results? within 50 miles of 45202/);
  await expect(results).toContainText("ACDF Neck Fusion");
  const volumes = (await results.getByTestId("result-row").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-volume"))))) as number[];
  expect(volumes.length).toBeGreaterThan(3);
  for (let i = 1; i < volumes.length; i++) expect(volumes[i]).toBeLessThanOrEqual(volumes[i - 1]);
  const first = results.getByTestId("result-row").first();
  await expect(first).toContainText("Distance");
  await expect(first).toContainText("Overall cervical ratio");
});

test("Print Results button exists on tabs with results and print view keeps inputs and results", async ({ page }) => {
  await open(page, "/?tab=zip&zip=45202&radius=50&region=lumbar");
  await expect(page.getByRole("button", { name: "Print Results" })).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("tab2-results")).toBeVisible();
  await expect(page.locator("#zip")).toBeVisible();
  await expect(page.locator("header.site-header")).toBeHidden();
  await expect(page.locator("footer")).toBeHidden();
  await expect(page.getByRole("button", { name: "Print Results" })).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await open(page, "/?tab=procedure&zip=45202&radius=50&procedure=acdf");
  await expect(page.getByRole("button", { name: "Print Results" })).toBeVisible();
});

test("every tab shows the How to Read These Numbers callout with the Scandinavian benchmarks and volume and ratio notes", async ({ page }) => {
  for (const url of ["/", "/?tab=zip", "/?tab=procedure", "/surgeon/1548601461"]) {
    await open(page, url);
    const callout = page.getByTestId("how-to-read");
    await expect(callout.getByRole("heading", { name: "How to Read These Numbers" })).toBeVisible();
    await expect(callout).toContainText("4x to 5x more spinal fusions per capita overall");
    await expect(callout).toContainText("only 7% of patients (a ~13:1 decompression-to-fusion ratio)");
    await expect(callout).toContainText("How procedure volume and ratio work together (skill + judgment).");
    await expect(callout).toContainText("conservative, evidence-based surgical judgment.");
    await expect(callout).toContainText("fewer than 11");
    await expect(callout).toContainText("Original Medicare Part B");
    await expect(callout).toContainText("trauma, tumor, or deformity");
  }
});

test("surgeon page: Bret Ferree profile with summary and year table; unknown NPI is a 404", async ({ page }) => {
  await open(page, "/surgeon/1548601461");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Bret Ferree");
  const lumbar = page.getByTestId("lumbar-section");
  await expect(lumbar.getByRole("heading", { name: "Multi-Year Combined Summary" })).toBeVisible();
  await expect(lumbar).toContainText("Total Primary Surgeries");
  await expect(lumbar).toContainText("% Decompression-Only");
  await expect(lumbar.getByRole("table")).toContainText("2019");
  await expect(lumbar.getByRole("table")).toContainText("2024");
  await expect(lumbar.locator("caption")).toBeVisible();
  // A count CMS left out shows "<11" and is read out as "fewer than 11".
  const hidden = page.locator("td .sr-only").filter({ hasText: "fewer than 11" });
  expect(await hidden.count()).toBeGreaterThan(0);
  await expect(hidden.first().locator("xpath=preceding-sibling::span[1]")).toHaveAttribute("aria-hidden", "true");
  await expect(hidden.first().locator("xpath=preceding-sibling::span[1]")).toHaveText("<11");
  // The wide year tables scroll inside their own region; the page itself never scrolls sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  const cervical = page.getByTestId("cervical-section");
  await expect(cervical).toContainText("Cervical Disc Replacement (22856)");
  await expect(page.getByRole("button", { name: "Print This Page" })).toBeVisible();

  const res = await page.goto("/surgeon/0000000000");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Page not found");
  const bad = await page.goto("/surgeon/abc");
  expect(bad?.status()).toBe(404);
});

test("surgeon page: practice pattern badges, plain-English summary, bars and ratio bounds (counts hidden by CMS as 0 to 10 per year)", async ({ page }) => {
  await open(page, "/surgeon/1548601461");
  const badges = page.getByTestId("practice-badges");
  await expect(badges.getByTestId("lumbar-badge")).toHaveAttribute("data-badge", "motion_preserving");
  await expect(badges.getByTestId("lumbar-badge")).toContainText("Motion-Preserving Focus");
  await expect(badges.getByTestId("lumbar-badge")).toContainText("Ratio ≥ 3.0 : 1");
  await expect(badges.getByTestId("cervical-badge")).toHaveAttribute("data-badge", "low_volume");
  await expect(badges).toContainText("They are not a rating of this surgeon.");
  const lumbar = page.getByTestId("lumbar-section");
  await expect(lumbar.getByRole("heading", { level: 3, name: "Surgical Balance (2019 to 2024 Medicare Claims)" })).toBeVisible();
  await expect(page.getByTestId("lumbar-summary")).toContainText("Dr. Ferree performed 194 lumbar decompressions without fusion");
  await expect(page.getByTestId("lumbar-summary")).toContainText("the decompression-to-fusion ratio is at least 3.2 : 1");
  await expect(lumbar).toContainText("194 (55, 42, 24, 32, 24, 17)");
  await expect(lumbar).toContainText("<11 every year (0 to 10 per year)");
  await expect(page.getByTestId("lumbar-ratio")).toContainText("At least 3.2 : 1");
  // The bars are drawn for sighted readers; the same numbers are written out as text beside them.
  expect(await lumbar.locator(".bar-track").evaluateAll((els) => els.every((el) => el.getAttribute("aria-hidden") === "true"))).toBe(true);
  // Top procedures: each CPT code's published count, under the visual summary.
  const top = page.getByTestId("lumbar-top-procedures");
  await expect(top.getByRole("heading", { level: 3, name: "Top Procedures" })).toBeVisible();
  await expect(top.getByRole("listitem")).toHaveCount(2);
  await expect(top.getByRole("listitem").nth(0)).toHaveText(
    "Lumbar laminectomy with facetectomy and foraminotomy (CPT 63047, decompression without fusion): 160, published in 6 of 6 years",
  );
  await expect(top.getByRole("listitem").nth(1)).toContainText("Lumbar laminotomy or microdiscectomy (CPT 63030, decompression without fusion): 34");

  await open(page, "/surgeon/1144482746");
  await expect(page.getByTestId("lumbar-badge")).toHaveAttribute("data-badge", "fusion_heavy");
  await expect(page.getByTestId("lumbar-badge")).toContainText("Fusion-Heavy Practice");
  await expect(page.getByTestId("lumbar-summary")).toContainText("63 to 73 lumbar decompressions without fusion and 130 to 140 lumbar fusions");
  await expect(page.getByTestId("lumbar-ratio")).toContainText("0.45 : 1 to 0.57 : 1");
  const years = page.getByTestId("lumbar-section").getByRole("table");
  await expect(years.getByRole("row", { name: /^2020/ })).toContainText("At most 0.40 : 1");
  await expect(years.getByRole("row", { name: /^2022/ })).toContainText("At least 1.3 : 1");
  await expect(page.getByTestId("cervical-top-procedures").getByRole("listitem")).toHaveText([
    "ACDF (anterior cervical discectomy and fusion) (CPT 22551, fusion): 12, published in 1 of 5 years",
  ]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("indexing: production allows globalspineevidence.org and blocks vercel.app, redirects, and admin", async ({ request }) => {
  const localHome = await request.get("/");
  expect(localHome.headers()["x-robots-tag"]).toContain("noindex");

  const vercelHome = await request.get("/", { headers: { host: "global-spine-evidence.vercel.app" } });
  expect(vercelHome.status()).toBe(200);
  expect(vercelHome.headers()["x-robots-tag"]).toContain("noindex");

  const wwwHome = await request.get("/", { headers: { host: "www.globalspineevidence.org" } });
  expect(wwwHome.headers()["x-robots-tag"]).toContain("noindex");

  const comHome = await request.get("/", { headers: { host: "globalspineevidence.com" } });
  expect(comHome.headers()["x-robots-tag"]).toContain("noindex");

  const prodHome = await request.get("/", { headers: { host: "globalspineevidence.org" } });
  expect(prodHome.status()).toBe(200);
  expect(prodHome.headers()["x-robots-tag"]).toBeUndefined();
  expect(await prodHome.text()).toContain('<meta name="robots" content="index, follow"');

  const prodMixed = await request.get("/about", { headers: { host: "GlobalSpineEvidence.org" } });
  expect(prodMixed.status()).toBe(200);
  expect(prodMixed.headers()["x-robots-tag"]).toBeUndefined();

  const prodAdmin = await request.get("/admin", { headers: { host: "globalspineevidence.org" } });
  expect(prodAdmin.headers()["x-robots-tag"]).toContain("noindex");

  const prodLogin = await request.get("/admin/login", { headers: { host: "globalspineevidence.org" } });
  expect(prodLogin.status()).toBe(200);
  expect(prodLogin.headers()["x-robots-tag"]).toContain("noindex");
  expect(await prodLogin.text()).toContain('<meta name="robots" content="noindex, nofollow"');

  // robots.txt leaves the admin pages open to crawlers, so they can read the noindex above.
  const robotsRes = await request.get("/robots.txt", { headers: { host: "globalspineevidence.org" } });
  expect(robotsRes.status()).toBe(200);
  expect(robotsRes.headers()["x-robots-tag"]).toBeUndefined();
  const robots = await robotsRes.text();
  expect(robots).toMatch(/Allow: \//);
  expect(robots).not.toMatch(/Disallow: \/admin/);
  expect(robots).not.toMatch(/Disallow: \/\s*$/m);
  expect(robots).toMatch(/Disallow: \/api\//);
});

test("with JavaScript off the three tabs still work as plain forms", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto("/?tab=zip");
  await page.getByLabel("ZIP code", { exact: true }).fill("45202");
  await page.getByRole("button", { name: "Find surgeons" }).click();
  await expect(page).toHaveURL(/zip=45202/);
  await expect(page.getByTestId("tab2-results")).toBeVisible();
  await page.goto("/?tab=procedure");
  await page.getByLabel("ZIP code", { exact: true }).fill("45202");
  await page.getByLabel("Procedure", { exact: true }).selectOption("acdf");
  await page.getByRole("button", { name: "Find surgeons" }).click();
  await expect(page.getByTestId("tab3-results")).toBeVisible();
  await page.goto("/?tab=name");
  await page.getByLabel("Surgeon name").fill("ferree");
  await page.getByRole("button", { name: "Search by name" }).click();
  await expect(page.getByTestId("name-result").filter({ hasText: "Bret Ferree" })).toBeVisible();
  await context.close();
});

test("videos page shows the 7-part Spinal Fusion Myths series with YouTube links for Parts 1-2 and release dates for Parts 3-7", async ({ page }) => {
  await open(page, "/videos");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText('The 7-Part "Spinal Fusion Myths" Video Series');
  const episodes = page.getByTestId("series-episode");
  await expect(episodes).toHaveCount(7);
  await expect(episodes.nth(0).getByRole("link", { name: /Watch on YouTube/ })).toHaveAttribute("href", "https://youtu.be/-7vxiO2EhNs");
  await expect(episodes.nth(1).getByRole("link", { name: /Watch on YouTube/ })).toHaveAttribute("href", "https://youtu.be/vtoa4pmkSzE");
  await expect(episodes.nth(2)).toContainText("Releasing December 19, 2026");
  await expect(episodes.nth(3)).toContainText("Releasing December 26, 2026");
  await expect(episodes.nth(4)).toContainText("Releasing January 2, 2027");
  await expect(episodes.nth(5)).toContainText("Releasing January 9, 2027");
  await expect(episodes.nth(6)).toContainText("Part 7 (Series Finale)");
  await expect(episodes.nth(6)).toContainText("Releasing January 16, 2027");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("evidence library shows annual commitment under intro, 5 core pillars with non-operative care #1, and all 6 landmark citations", async ({ page }) => {
  await open(page, "/evidence");
  const commitment = page.getByTestId("annual-commitment");
  await expect(commitment).toBeVisible();
  await expect(commitment).toContainText("Annual Update Commitment");
  await expect(commitment).toContainText("next year’s update will focus on non-operative treatments");

  const pillars = page.getByTestId("core-pillars").getByRole("listitem");
  await expect(pillars).toHaveCount(5);
  await expect(pillars.nth(0)).toContainText("Non-operative treatments succeed in 80% to 95%");
  await expect(pillars.nth(1)).toContainText("4x to 5x more fusions per capita than Scandinavian surgeons");
  await expect(pillars.nth(2)).toContainText("20% to 40%+ of patients over 5 to 15 years");
  await expect(pillars.nth(4)).toContainText("prevent adjacent segment disease");

  const citations = page.getByTestId("featured-citation");
  await expect(citations).toHaveCount(6);
  await expect(citations.nth(0)).toContainText("NORDSTEN-DS — New England Journal of Medicine, 2021");
  await expect(citations.nth(0)).toContainText("slip motion on standing flexion-extension bending X-rays");
  await expect(citations.nth(1)).toContainText("SSSS — New England Journal of Medicine, 2016");
  await expect(citations.nth(2)).toContainText("NORDSTEN-DS 5-Year Follow-Up (The BMJ, 2024)");
  await expect(citations.nth(2)).toContainText("Kgomotso EL, Hellum C, Fagerland MW, et al. Decompression alone or with fusion for degenerative lumbar spondylolisthesis (Nordsten-DS)");
  await expect(page.locator("main")).not.toContainText("SSEP");
  await expect(citations.nth(3)).toContainText("Swespine");
  await expect(citations.nth(4)).toContainText("NORspine");
  await expect(citations.nth(5)).toContainText("UK NICE Guidelines");
});

test("about page is About Global Spine Evidence, with educational YouTube/LinkedIn links and no phone or clinic referral links", async ({ page }) => {
  await open(page, "/about");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("About Global Spine Evidence");
  await expect(page.locator("main")).toContainText("independent, public-interest educational initiative");
  for (const name of ["Our Mission & 5-Year Goal", "Data & Methodology", "Clinical Advisory & Educational Video Production", "Independence & Editorial Standards"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
  await expect(page.getByTestId("about-mission")).toContainText("Reduce unnecessary U.S. spinal fusions by 50% over the next five years");
  await expect(page.getByTestId("about-methodology")).toContainText("Patient Privacy (<11 Suppression):");
  await expect(page.getByTestId("about-advisory")).toContainText("Senior Clinical Advisor and Lead Video Educator");
  const yt = page.getByTestId("about-youtube").getByRole("link", { name: /@DrBretFerree/ });
  await expect(yt).toHaveAttribute("href", "https://www.YouTube.com/@DrBretFerree");
  await expect(yt).toHaveAttribute("target", "_blank");
  const li = page.getByTestId("about-linkedin").getByRole("link", { name: /linkedin\.com\/in\/bret-ferree-8509b5126/ });
  await expect(li).toHaveAttribute("href", "https://www.linkedin.com/in/bret-ferree-8509b5126/");
  await expect(li).toHaveAttribute("target", "_blank");
  await expect(page.getByTestId("about-independence")).toContainText("endorsements of any individual surgeon or institution.");
  await expect(page.locator("main a[href^='tel:']")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("navigation has no Nominate a Surgeon link, and /nominate opens the homepage", async ({ page, request }) => {
  await open(page, "/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Nominate a Surgeon", includeHidden: true })).toHaveCount(0);
  await expect(nav.locator("a[href='/nominate']")).toHaveCount(0);
  const res = await request.get("/nominate", { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()["location"]).toBe("/");
  await page.goto("/nominate");
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Make an informed choice before spine surgery");
  await expect(page.locator("main")).toContainText(
    "Global Spine Evidence is a free, independent public-interest initiative dedicated to helping patients, families, and clinicians make evidence-based spine care decisions",
  );
});
