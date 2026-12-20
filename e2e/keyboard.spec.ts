import { expect, open, tabTo, test } from "./helpers";

// Keyboard-only paths. Focus is moved with Tab, arrow keys, Enter and Space only.

const BADGE_ORDER = ["motion_preserving", "balanced", "unclassified", "fusion_heavy", "low_volume"] as const;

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
  await expect(page.getByRole("tab", { name: "Surgeons With High Procedure Counts" })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(first).toBeFocused();
});

test("Tab 2: ZIP 45202, 50 miles, lumbar: Motion-Preserving Focus first, then balanced and mixed, cards match profiles", async ({ page }) => {
  await open(page, "/?tab=zip");
  await tabTo(page, page.getByLabel("ZIP code", { exact: true }));
  await page.keyboard.type("45202");
  await page.keyboard.press("Tab"); // radius, default 50
  await expect(page.getByLabel("Travel radius")).toHaveValue("50");
  await page.keyboard.press("Tab"); // region, default lumbar
  await expect(page.getByLabel("Spine region")).toHaveValue("lumbar");
  // The published fusion counts checkbox is gone (December 20, 2026): the button comes next.
  await expect(page.getByLabel("Show only surgeons with published fusion counts")).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Find surgeons" })).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/zip=45202/);
  const results = page.getByTestId("tab2-results");
  await expect(results).toBeVisible();
  // Focus moves to the results heading, and the count is announced.
  await expect(page.locator("#results-heading")).toBeFocused();
  await expect(page.getByTestId("live-status")).toContainText(/\d+ results? within 50 miles of 45202/);
  await expect(results.getByTestId("badge-summary")).toContainText("Motion-Preserving Focus");

  // Badge tier order: Motion-Preserving Focus -> Balanced / Mixed Practice -> Mixed / Unclassified Volume.
  const badges = await results.getByTestId("result-row").evaluateAll((els) => els.map((e) => e.getAttribute("data-badge") ?? ""));
  expect(badges.length).toBeGreaterThan(3);
  expect(badges[0]).toBe("motion_preserving");
  expect(badges).toContain("balanced");
  for (let i = 1; i < badges.length; i++) {
    expect(BADGE_ORDER.indexOf(badges[i] as (typeof BADGE_ORDER)[number])).toBeGreaterThanOrEqual(
      BADGE_ORDER.indexOf(badges[i - 1] as (typeof BADGE_ORDER)[number]),
    );
  }

  // Dr. Ferree's card matches his profile page (Motion-Preserving Focus, At least 3.2 : 1, 194, <11 every year).
  const ferreeCard = results.getByTestId("result-row").filter({ hasText: "Bret Ferree" });
  const ferreeLinkBox = await ferreeCard.getByRole("link", { name: /Bret Ferree/ }).boundingBox();
  expect(ferreeLinkBox?.height ?? 0, "Tab 2 surgeon link height >= 44px").toBeGreaterThanOrEqual(44);
  await expect(ferreeCard).toHaveAttribute("data-badge", "motion_preserving");
  await expect(ferreeCard.getByTestId("card-badge")).toContainText("Motion-Preserving Focus");
  await expect(ferreeCard.getByTestId("card-badge")).toContainText("Ratio ≥ 3.0 : 1");
  await expect(ferreeCard.getByTestId("card-ratio")).toHaveText("At least 3.2 : 1");
  await expect(ferreeCard).toContainText("194");
  await expect(ferreeCard).toContainText("<11 every year (0 to 10 per year)");
  await expect(ferreeCard.getByTestId("coverage-note")).toContainText("Active Medicare years: 2019 to 2024");

  // Pick a balanced/mixed card and verify exact parity with its individual profile page.
  const balancedCard = results.locator("[data-badge=balanced]").first();
  const balancedHref = await balancedCard.getByRole("link").first().getAttribute("href");
  const balancedBadgeText = (await balancedCard.getByTestId("card-badge").textContent())?.trim();
  const balancedRatioText = (await balancedCard.getByTestId("card-ratio").textContent())?.trim();
  expect(balancedHref).toMatch(/^\/surgeon\/\d{10}$/);
  await expect(balancedCard.getByRole("link", { name: /^\(\d{3}\) \d{3}-\d{4}$/ })).toHaveAttribute("href", /^tel:\+1\d{10}$/);

  // An old address with numeric=1 (the removed checkbox) shows the whole list, the
  // decompression-focused surgeons included, in the same order.
  await open(page, "/?tab=zip&zip=45202&radius=50&region=lumbar&numeric=1");
  const oldAddressBadges = await page.getByTestId("tab2-results").getByTestId("result-row").evaluateAll((els) =>
    els.map((e) => e.getAttribute("data-badge") ?? ""),
  );
  expect(oldAddressBadges).toEqual(badges);
  expect(await page.locator("[data-group=decompression_focused]").count()).toBeGreaterThan(0);
  await expect(page.getByLabel("Show only surgeons with published fusion counts")).toHaveCount(0);

  // Open the balanced surgeon's profile page and verify 100% badge + ratio match.
  await open(page, balancedHref!);
  await expect(page.getByTestId("lumbar-badge")).toHaveText(balancedBadgeText!);
  await expect(page.getByTestId("lumbar-ratio")).toContainText(balancedRatioText!);
});

test("Tab 2: neck lists surgeons by combined posterior cervical decompression and disc replacement counts, then distance, each with the low back badge", async ({ page }) => {
  await open(page, "/?tab=zip&zip=45202&radius=300&region=cervical");
  const results = page.getByTestId("tab2-results");
  await expect(results).toBeVisible();
  await expect(results.getByTestId("neck-sort-summary")).toContainText("combined published count of posterior cervical decompressions and cervical disc replacements");
  await expect(results.getByTestId("cervical-note")).toContainText("65 and older");
  // Dr. Ferree's note sits right under the About the neck numbers note (December 20, 2026).
  const lowBackNote = results.getByTestId("low-back-note");
  await expect(lowBackNote).toContainText("Why we show each surgeon's Low Back Practice Badge here:");
  await expect(lowBackNote).toContainText("a strong indicator of conservative, evidence-based surgical judgment across their entire spine practice.");
  expect(await results.getByTestId("cervical-note").evaluate((el) => el.nextElementSibling?.getAttribute("data-testid"))).toBe("low-back-note");
  await expect(results).toContainText("The badges and numbers on this page describe public Medicare counts.");
  const rows = results.getByTestId("result-row");
  expect(await rows.count()).toBeGreaterThan(3);
  // Every neck card has one badge, the surgeon's low back badge, labelled as such.
  expect(await results.getByTestId("card-badge").count()).toBe(await rows.count());
  const labels = await results.getByTestId("card-badge").evaluateAll((els) =>
    els.map((e) => `${e.getAttribute("data-badge-region")}|${e.querySelector(".badge-region")?.textContent}`),
  );
  expect(new Set(labels.map((l) => l.replace(/\|.*/, "")))).toEqual(new Set(["lumbar"]));
  expect(new Set(labels.map((l) => l.replace(/^[^|]*\|/, "")))).toEqual(new Set(["Low Back Practice Pattern:"]));
  // The neck cards show the badge name only, without the line under it (Dr. Ferree, December 20, 2026).
  await expect(results.getByTestId("card-badge").locator(".badge-sub")).toHaveCount(0);
  const combined =(await rows.evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-combined"))))) as number[];
  for (let i = 1; i < combined.length; i++) expect(combined[i]).toBeLessThanOrEqual(combined[i - 1]);
  // Each card shows both counts and their sum.
  const first = rows.first();
  await expect(first).toContainText("Posterior cervical decompressions (63020, 63045, 63001, 63015)");
  await expect(first).toContainText("Cervical disc replacements (22856)");
  const pcf = (await first.getByTestId("card-pcf").textContent())?.trim() ?? "";
  const cdr = (await first.getByTestId("card-cdr").textContent())?.trim() ?? "";
  const num = (t: string) => (/^[\d,]+$/.test(t) ? Number(t.replace(/,/g, "")) : 0);
  expect(num(pcf) + num(cdr)).toBe(combined[0]);
  // The card's decompression count and ratio match the surgeon's page, which has no neck badge,
  // and its low back badge is the profile's low back badge, by name only: the profile keeps the
  // line under the badge name.
  const href = await first.getByRole("link").first().getAttribute("href");
  const cardRatio = (await first.getByTestId("card-ratio").textContent())?.trim();
  const cardBadgeKind = await first.getByTestId("card-badge").getAttribute("data-badge");
  const cardBadgeTitle = (await first.getByTestId("card-badge").locator(".badge-title").textContent())?.trim();
  await expect(first.getByTestId("card-badge").locator(".badge-sub")).toHaveCount(0);
  await open(page, href!);
  await expect(page.getByTestId("cervical-badge")).toHaveCount(0);
  await expect(page.getByTestId("cervical-ratio")).toContainText(cardRatio!);
  if (num(pcf) > 0) await expect(page.getByTestId("cervical-balance")).toContainText(pcf);
  await expect(page.getByTestId("lumbar-badge")).toHaveAttribute("data-badge", cardBadgeKind!);
  await expect(page.getByTestId("lumbar-badge").locator(".badge-title")).toHaveText(cardBadgeTitle!);
  await expect(page.getByTestId("lumbar-badge").locator(".badge-sub")).toBeVisible();
  expect(((await page.getByTestId("lumbar-badge").locator(".badge-sub").textContent()) ?? "").trim()).not.toBe("");

  // An old address with numeric=1 (the removed checkbox) shows the whole neck list.
  await open(page, "/?tab=zip&zip=45202&radius=300&region=cervical&numeric=1");
  const oldAddress = page.getByTestId("tab2-results").getByTestId("result-row");
  const oldCombined = (await oldAddress.evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-combined"))))) as number[];
  expect(oldCombined).toEqual(combined);
});

test("Tab 2: a neck surgeon with no published low back count shows the gray Low Medicare Volume badge, as on the surgeon page", async ({ page }) => {
  // Ask every neck surgeon within 300 miles for a low_volume low back badge (Dr. Ferree's Cincinnati search found two gray).
  await open(page, "/?tab=zip&zip=45226&radius=300&region=cervical");
  const gray = page.getByTestId("tab2-results").locator('[data-testid="result-row"][data-badge="low_volume"]').first();
  await expect(gray).toBeVisible();
  await expect(gray.getByTestId("card-badge")).toContainText("Low Back Practice Pattern:");
  await expect(gray.getByTestId("card-badge")).toContainText("Low Medicare Volume");
  // Badge name only on the neck card; the surgeon page keeps the line under it.
  await expect(gray.getByTestId("card-badge")).not.toContainText("Too few Original Medicare cases to determine a ratio.");
  const href = await gray.getByRole("link").first().getAttribute("href");
  await open(page, href!);
  await expect(page.getByTestId("lumbar-badge")).toHaveAttribute("data-badge", "low_volume");
  await expect(page.getByTestId("lumbar-badge")).toContainText("Low Medicare Volume");
  await expect(page.getByTestId("lumbar-badge")).toContainText("Too few Original Medicare cases to determine a ratio.");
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
  for (let i = 0; i < 8; i++) {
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
  // Neck procedures show no neck badge (December 19, 2026), but each card shows the surgeon's
  // low back badge after "Low Back Practice Pattern:", with Dr. Ferree's note above the cards (December 20, 2026).
  expect(await results.getByTestId("card-badge").count()).toBe(volumes.length);
  await expect(first.getByTestId("card-badge")).toContainText("Low Back Practice Pattern:");
  await expect(first.getByTestId("card-badge")).toHaveAttribute("data-badge-region", "lumbar");
  // Badge name only, without the line under it (Dr. Ferree, December 20, 2026).
  await expect(results.getByTestId("card-badge").locator(".badge-sub")).toHaveCount(0);
  await expect(results.getByTestId("low-back-note")).toContainText("Why we show each surgeon's Low Back Practice Badge here:");
  await expect(results).toContainText("The badges and numbers on this page describe public Medicare counts.");
  await expect(first.getByTestId("coverage-note")).toContainText("Active Medicare years:");
  // Tab 3 card matches the surgeon's individual profile page (cervical ratio, no badge there either).
  const firstLink = first.getByRole("link").first();
  const firstLinkBox = await firstLink.boundingBox();
  expect(firstLinkBox?.height ?? 0, "Tab 3 surgeon link height >= 44px").toBeGreaterThanOrEqual(44);
  const firstHref = await firstLink.getAttribute("href");
  const firstRatio = (await first.getByTestId("card-ratio").textContent())?.trim();
  const firstBadgeKind = await first.getByTestId("card-badge").getAttribute("data-badge");
  await open(page, firstHref!);
  await expect(page.getByTestId("cervical-badge")).toHaveCount(0);
  await expect(page.getByTestId("cervical-ratio")).toContainText(firstRatio!);
  await expect(page.getByTestId("lumbar-badge")).toHaveAttribute("data-badge", firstBadgeKind!);

  // Lumbar procedure on Tab 3: Dr. DiNapoli's card matches his profile page exactly.
  await open(page, "/?tab=procedure&zip=45202&radius=50&procedure=lumbar_fusion");
  const dinapoliCard = page.getByTestId("tab3-results").getByTestId("result-row").filter({ hasText: "Dinapoli" });
  await expect(dinapoliCard).toHaveAttribute("data-badge", "fusion_heavy");
  await expect(dinapoliCard.getByTestId("card-badge")).toContainText("Fusion-Heavy Practice");
  await expect(dinapoliCard.getByTestId("card-ratio")).toHaveText("0.45 : 1 to 0.57 : 1");
  await expect(dinapoliCard).toContainText("63 to 73");
  await expect(dinapoliCard).toContainText("130 to 140");

  // Cervical disc replacement on Tab 3: a surgeon with no published cervical decompression or fusion
  // counts shows no neck badge, the same "Not calculated" ratio as his profile page, and his
  // profile's low back badge.
  await open(page, "/?tab=procedure&zip=65201&radius=50&procedure=cervical_cdr");
  const cdrCard = page.getByTestId("tab3-results").getByTestId("result-row").filter({ hasText: "John Miles" });
  await expect(cdrCard.getByTestId("card-badge")).toHaveCount(1);
  await expect(cdrCard.getByTestId("card-badge")).toContainText("Low Back Practice Pattern:");
  await expect(cdrCard.getByTestId("card-badge").locator(".badge-sub")).toHaveCount(0);
  await expect(cdrCard.getByTestId("card-ratio")).toHaveText("Not calculated (<11 in both categories)");
  const cdrBadgeText = (await cdrCard.getByTestId("card-badge").locator(".badge-title").textContent())?.trim();
  const cdrHref = await cdrCard.getByRole("link").first().getAttribute("href");
  await open(page, cdrHref!);
  await expect(page.getByTestId("cervical-badge")).toHaveCount(0);
  await expect(page.getByTestId("cervical-ratio")).toContainText("Not calculated (<11 in both categories)");
  await expect(page.getByTestId("lumbar-badge").locator(".badge-title")).toHaveText(cdrBadgeText!);

  // Posterior cervical foraminotomy / decompression on Tab 3: every card shows one low back badge,
  // labelled "Low Back Practice Pattern:", with the badge name only (Dr. Ferree, December 20, 2026).
  await open(page, "/?tab=procedure&zip=45202&radius=50&procedure=cervical_decomp");
  const decomp = page.getByTestId("tab3-results");
  await expect(decomp).toBeVisible();
  await expect(decomp).toContainText("Posterior Cervical Foraminotomy / Decompression");
  const decompRows = await decomp.getByTestId("result-row").count();
  expect(decompRows).toBeGreaterThan(0);
  expect(await decomp.getByTestId("card-badge").count()).toBe(decompRows);
  const decompLabels = await decomp.getByTestId("card-badge").locator(".badge-region").allTextContents();
  expect(decompLabels.map((l) => l.trim())).toEqual(Array(decompRows).fill("Low Back Practice Pattern:"));
  await expect(decomp.getByTestId("card-badge").first()).toHaveAttribute("data-badge-region", "lumbar");
  await expect(decomp.getByTestId("card-badge").locator(".badge-sub")).toHaveCount(0);
});

test("Tab 3: 63030 and 63047 are choices of their own; cards show that code's count, highest first, matching the profile's Top Procedures", async ({ page }) => {
  await open(page, "/?tab=procedure");
  const options = await page.getByLabel("Procedure", { exact: true }).locator("option").allTextContents();
  expect(options.slice(0, 3)).toEqual([
    "Lumbar Decompression Without Fusion",
    "Lumbar Microdiscectomy / Laminotomy (63030)",
    "Lumbar Laminectomy for Stenosis (63047)",
  ]);
  for (const [key, code, label] of [
    ["lumbar_63030", "63030", "Lumbar Microdiscectomy / Laminotomy (63030)"],
    ["lumbar_63047", "63047", "Lumbar Laminectomy for Stenosis (63047)"],
  ] as const) {
    await open(page, `/?tab=procedure&zip=45202&radius=50&procedure=${key}`);
    const results = page.getByTestId("tab3-results");
    await expect(results).toBeVisible();
    await expect(results).toContainText(`Procedure: ${label}.`);
    await expect(page.getByTestId("live-status")).toContainText(/\d+ results? within 50 miles of 45202/);
    const volumes = (await results.getByTestId("result-row").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-volume"))))) as number[];
    expect(volumes.length).toBeGreaterThan(0);
    for (let i = 1; i < volumes.length; i++) expect(volumes[i]).toBeLessThanOrEqual(volumes[i - 1]);
    // Low back cards keep their practice pattern badge and the line under its name, with no
    // "Low Back Practice Pattern:" label or neck note.
    await expect(results.getByTestId("result-row").first().getByTestId("card-badge")).toBeVisible();
    await expect(results.getByTestId("result-row").first().getByTestId("card-badge")).toContainText("Lumbar (low back)");
    await expect(results.getByTestId("result-row").first().getByTestId("card-badge").locator(".badge-sub")).toBeVisible();
    await expect(results.getByTestId("low-back-note")).toHaveCount(0);
    // The first card's count is the same as that code's line in the surgeon's Top Procedures.
    const first = results.getByTestId("result-row").first();
    const href = await first.getByRole("link").first().getAttribute("href");
    await open(page, href!);
    const top = page.getByTestId("lumbar-top-procedures");
    await expect(top).toContainText(`(CPT ${code}, decompression without fusion): ${volumes[0].toLocaleString("en-US")}`);
  }
  // Bret Ferree's 63030 count (34) appears on his card.
  await open(page, "/?tab=procedure&zip=45202&radius=50&procedure=lumbar_63030");
  const ferree = page.getByTestId("tab3-results").getByTestId("result-row").filter({ hasText: "Bret Ferree" });
  await expect(ferree).toHaveAttribute("data-volume", "34");
});

test("Tab 3: on a phone the whole name of the chosen procedure is written out under the dropdown; wider screens show it in the dropdown", async ({ page }, info) => {
  await open(page, "/?tab=procedure&zip=45202&radius=50&procedure=lumbar_63047");
  const chosen = page.getByTestId("procedure-chosen");
  const select = page.getByLabel("Procedure", { exact: true });
  if (info.project.name !== "phone-390") {
    await expect(chosen).toBeHidden();
    return;
  }
  await expect(chosen).toBeVisible();
  await expect(chosen).toHaveText("Your choice: Lumbar Laminectomy for Stenosis (63047)");
  await expect(chosen).toHaveAttribute("aria-hidden", "true");
  // It follows a new choice before the form is sent, and stays inside the screen.
  await select.selectOption("lumbar_63030");
  await expect(chosen).toHaveText("Your choice: Lumbar Microdiscectomy / Laminotomy (63030)");
  const box = await chosen.boundingBox();
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
  expect(await chosen.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(18);
  await page.getByRole("button", { name: "Find surgeons" }).click();
  await expect(page).toHaveURL(/procedure=lumbar_63030/);
  await expect(page.getByTestId("procedure-chosen")).toHaveText("Your choice: Lumbar Microdiscectomy / Laminotomy (63030)");
});

test("homepage: Dr. Ferree's skill and judgment box sits directly between the subheadline and the How to Use This Site box", async ({ page }) => {
  for (const url of ["/", "/?tab=zip", "/?tab=procedure&zip=45202&radius=50&procedure=acdf"]) {
    await open(page, url);
    const box = page.getByTestId("skill-judgment");
    await expect(box.getByRole("heading", { level: 2, name: "How to Spot Technical Skill + Conservative Surgical Judgment" })).toBeVisible();
    await expect(box.getByRole("listitem")).toHaveCount(3);
    await expect(box.getByTestId("skill-judgment-counts")).toHaveText("High Procedure Counts = Technical Expertise: Published surgical research consistently links higher procedure counts with lower complication rates and refined technical execution. On this site, high procedure counts are a data-based measure of surgical experience—not an assembly-line practice.");
    await expect(box.getByTestId("skill-judgment-badge")).toHaveText("Green Motion-Preserving Badge = Sound Judgment: Some spine operations preserve natural motion (decompression alone), while others permanently lock spinal joints (fusion). Surgeons who favor motion-preserving procedures—performing at least 3 decompressions without fusion for every 1 fusion (≥ 3.0 : 1)—earn a green Motion-Preserving Focus badge.");
    await expect(box.getByTestId("skill-judgment-combination")).toHaveText("The Best Combination: Look for surgeons with high procedure counts in your specific operation, particularly paired with a green motion-preserving badge.");
    // Before it, the subheadline; after it, the How to Use This Site box.
    expect(await box.evaluate((el) => el.previousElementSibling?.textContent?.startsWith("Global Spine Evidence is a free, independent"))).toBe(true);
    expect(await box.evaluate((el) => el.nextElementSibling?.getAttribute("data-testid"))).toBe("how-to-use");
  }
});

test("homepage: How to Use This Site box with Dr. Ferree's three bullets sits directly above the three search tabs", async ({ page }) => {
  for (const url of ["/", "/?tab=zip", "/?tab=procedure&zip=45202&radius=50&procedure=acdf"]) {
    await open(page, url);
    const box = page.getByTestId("how-to-use");
    await expect(box.getByRole("heading", { level: 2, name: "How to Use This Site" })).toBeVisible();
    await expect(box.getByRole("listitem")).toHaveCount(3);
    await expect(box.getByTestId("how-to-use-name")).toContainText("Look Up a Surgeon by Name: Choose this tab to check a specific surgeon's Medicare track record or open multiple surgeon profiles one after another to compare them.");
    await expect(box.getByTestId("how-to-use-zip")).toContainText("look for surgeons who perform substantially more decompressions alone than fusions (≥ 3.0 : 1).");
    await expect(box.getByTestId("how-to-use-procedure")).toContainText("Surgeons With High Procedure Counts: Choose this tab if you want a surgeon highly skilled in a specific procedure—for example, if you have been told you need surgery for a herniated disc or spinal stenosis, check Lumbar Microdiscectomy, Lumbar Laminectomy, ACDF, or Posterior Cervical Foraminotomy (PCF). Look for high procedure counts—and for low back procedures, look for a green motion-preserving badge.");
    // Directly above the tabs: the next element after the box is the tab list.
    const nextRole = await box.evaluate((el) => el.nextElementSibling?.getAttribute("role"));
    expect(nextRole).toBe("tablist");
  }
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

test("every tab shows the How to Read These Numbers callout with the Scandinavian benchmarks and without the volume and ratio bullet", async ({ page }) => {
  for (const url of ["/", "/?tab=zip", "/?tab=procedure", "/surgeon/1548601461"]) {
    await open(page, url);
    const callout = page.getByTestId("how-to-read");
    await expect(callout.getByRole("heading", { name: "How to Read These Numbers" })).toBeVisible();
    await expect(callout).toContainText("4x to 5x more spinal fusions per capita overall");
    await expect(callout).toContainText("only 7% of patients (a ~13:1 decompression-to-fusion ratio)");
    // The volume and ratio bullet came out when the skill and judgment box took its place (December 20, 2026).
    await expect(callout).not.toContainText("How procedure volume and ratio work together");
    await expect(callout.locator("ul.bullets > li")).toHaveCount(4);
    await expect(callout).toContainText("fewer than 11");
    await expect(callout).toContainText("Original Medicare Part B");
    await expect(callout).toContainText("trauma, tumor, or deformity");
    // The color badge legend sits under the callout's notes.
    const legend = callout.getByTestId("badge-legend");
    await expect(legend.getByRole("heading", { name: "Color Badge Legend" })).toBeVisible();
    await expect(legend.getByTestId("legend-green")).toContainText("Green — Motion-Preserving Focus: Performs at least 3 decompressions without fusion for every 1 fusion (≥ 3.0 : 1)");
    await expect(legend.getByTestId("legend-yellow")).toContainText("Yellow — Balanced / Mixed Practice: Performs at least 1.5 but fewer than 3 decompressions for every 1 fusion. When CMS hid some counts, the badge goes by the lowest ratio those counts allow. Surgeons with at least 30 published decompressions and no published fusion count in any year also get this badge, unless they qualify for green.");
    await expect(legend.getByTestId("legend-red")).toContainText("Red — Fusion-Heavy Practice: Performs fewer than 1.5 decompressions alone for every 1 fusion");
    await expect(legend.getByTestId("legend-gray")).toContainText("Gray: Low Medicare Volume or Mixed / Unclassified Volume. Too few Original Medicare cases");
    // The house-drafted gray line, as shown, has no em or en dash.
    expect(await legend.getByTestId("legend-gray").textContent()).not.toMatch(/[\u2013\u2014]/);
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
  // Badges are shown for the low back only; the neck section keeps its summary and counts, with the cervical note.
  await expect(badges.getByTestId("cervical-badge")).toHaveCount(0);
  await expect(badges.getByRole("listitem")).toHaveCount(1);
  await expect(badges).toContainText("They are not a rating of this surgeon.");
  const cervicalSection = page.getByTestId("cervical-section");
  await expect(cervicalSection.getByTestId("cervical-note")).toContainText("About the neck numbers");
  await expect(cervicalSection.getByTestId("cervical-note")).toContainText("65 and older");
  await expect(cervicalSection.getByTestId("cervical-summary")).toBeVisible();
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
  // Without scripts no "Your choice" line is shown, so none can name an old choice.
  await expect(page.getByTestId("procedure-chosen")).toHaveCount(0);
  await page.getByRole("button", { name: "Find surgeons" }).click();
  await expect(page.getByTestId("tab3-results")).toBeVisible();
  await page.goto("/?tab=name");
  await page.getByLabel("Surgeon name").fill("ferree");
  await page.getByRole("button", { name: "Search by name" }).click();
  await expect(page.getByTestId("name-result").filter({ hasText: "Bret Ferree" })).toBeVisible();
  await context.close();
});

test("videos page shows the 7-part Spinal Fusion Myths series with YouTube links for Parts 1-3 and release dates for Parts 4-7", async ({ page }) => {
  await open(page, "/videos");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText('The 7-Part "Spinal Fusion Myths" Video Series');
  const episodes = page.getByTestId("series-episode");
  await expect(episodes).toHaveCount(7);
  await expect(episodes.nth(0).getByRole("link", { name: /Watch on YouTube/ })).toHaveAttribute("href", "https://youtu.be/-7vxiO2EhNs");
  await expect(episodes.nth(1).getByRole("link", { name: /Watch on YouTube/ })).toHaveAttribute("href", "https://youtu.be/vtoa4pmkSzE");
  const part3 = episodes.nth(2);
  await expect(part3).toContainText("Part 3");
  await expect(part3.getByRole("heading", { level: 3 })).toHaveText("Single-Level vs. Multilevel Spinal Fusion: The Domino Effect");
  await expect(part3.getByRole("link", { name: /Watch on YouTube/ })).toHaveAttribute("href", "https://youtu.be/VGciQyrAHM8");
  await expect(part3.getByRole("button", { name: "Play here (loads YouTube player)" })).toBeVisible();
  await expect(part3.locator("img.thumb")).toHaveAttribute("src", /VGciQyrAHM8/);
  await expect(part3).not.toContainText("Releasing December 19, 2026");
  await expect(page.locator("main")).not.toContainText("Releasing December 19, 2026");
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
  await expect(page.getByTestId("about-methodology")).toContainText(
    "decompression without fusion (63030, 63047, 63005, 63017, 63020, 63045, 63001, 63015) versus primary fusion procedures (22633, 22612, 22558, 22630, 22551, 22554, 22600)",
  );
  await expect(page.getByTestId("about-methodology")).not.toContainText("63081");
  await expect(page.getByTestId("about-methodology")).toContainText("most patients under age 65");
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
