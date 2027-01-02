import type { Locator } from "@playwright/test";
import { expect, open, sql, tabTo, test } from "./helpers";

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

test("Name tab: type ferree, arrow to Bret Ferree, Enter opens the profile", async ({ page }) => {
  await open(page, "/?tab=name");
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

test("Name tab: the active suggestion stays in view while the arrow keys move through a full list", async ({ page }) => {
  await open(page, "/?tab=name");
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

test("Name tab: suggestions for old text are cleared at once, and a late answer does not reopen the list", async ({ page }) => {
  await open(page, "/?tab=name");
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

test("Name tab: Escape closes the list, then clears the box", async ({ page }) => {
  await open(page, "/?tab=name");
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

test("Name tab works as a plain form too: Enter without choosing lists matches", async ({ page }) => {
  await open(page, "/?tab=name");
  const combo = page.getByRole("combobox", { name: "Surgeon name" });
  await tabTo(page, combo);
  await page.keyboard.type("ferree", { delay: 40 });
  await expect(page.getByRole("listbox", { name: "Surgeon suggestions" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/tab=name&q=ferree/);
  await expect(page.getByTestId("name-result").filter({ hasText: "Bret Ferree" })).toBeVisible();
  for (const link of await page.getByTestId("name-result").getByRole("link").all()) {
    expect((await link.boundingBox())?.height ?? 0, "name result link height >= 44px").toBeGreaterThanOrEqual(44);
  }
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

test("tabs: the homepage opens Surgical Judgment Near You; arrow keys move between tabs, Enter opens one, the URL keeps the state", async ({ page }) => {
  await open(page, "/");
  await expect(page.getByRole("tab")).toHaveText([
    "Surgical Judgment Near You",
    "Surgeons With High Procedure Counts",
    "Look Up a Surgeon by Name",
  ]);
  const first = page.getByRole("tab", { name: "Surgical Judgment Near You" });
  await expect(first).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel").getByRole("heading", { level: 2, name: "Surgical Judgment Near You" })).toBeVisible();
  await expect(page.getByLabel("ZIP code", { exact: true })).toBeVisible();
  await tabTo(page, first);
  await page.keyboard.press("ArrowRight");
  const second = page.getByRole("tab", { name: "Surgeons With High Procedure Counts" });
  await expect(second).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/tab=procedure/);
  await expect(second).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toBeVisible();
  const last = page.getByRole("tab", { name: "Look Up a Surgeon by Name" });
  await page.keyboard.press("End");
  await expect(last).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/tab=name/);
  await expect(page.getByText("For example: Harpring.")).toBeVisible();
  await expect(page.locator("main")).not.toContainText("For example: Ferree.");
  await page.keyboard.press("Home");
  await expect(first).toBeFocused();
});

/** What Dr. Ferree took off the search cards on December 23, 2026: ratios, "<11" ranges, fusion counts, street address and phone. */
async function expectOnlyTheListedLines(card: Locator): Promise<void> {
  const text = (await card.textContent()) ?? "";
  expect(text).not.toMatch(/\d\s*:\s*1|<11|0 to 10|\bfusions\b|Phone|Active Medicare years|Not calculated/);
  await expect(card.locator("a[href^='tel:']")).toHaveCount(0);
  await expect(card.locator(".badge-sub")).toHaveCount(0);
  await expect(card.getByTestId("card-place")).toHaveText(/^.+, [A-Z]{2} \(\d[\d,]*\.\d miles? away\)$/);
  await expect(card.locator(".card-count dt")).toHaveText("Procedure Experience Count");
  await expect(card.getByTestId("card-count")).toHaveText(/^([\d,]+|Not published by CMS)$/);
  // Two links, the name and the profile link, both to the surgeon's page.
  const links = card.getByRole("link");
  await expect(links).toHaveCount(2);
  await expect(links.nth(1)).toContainText("View Full Medicare Data & Ratio Breakdown");
  expect(await links.nth(1).getAttribute("href")).toBe(await links.nth(0).getAttribute("href"));
  expect((await links.nth(1).boundingBox())?.height ?? 0, "profile link height").toBeGreaterThanOrEqual(56);
}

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

  // Badge tier order: Motion-Preserving Focus -> Balanced / Mixed Practice -> Partial Data.
  const badges = await results.getByTestId("result-row").evaluateAll((els) => els.map((e) => e.getAttribute("data-badge") ?? ""));
  expect(badges.length).toBeGreaterThan(3);
  expect(badges[0]).toBe("motion_preserving");
  expect(badges).toContain("balanced");
  for (let i = 1; i < badges.length; i++) {
    expect(BADGE_ORDER.indexOf(badges[i] as (typeof BADGE_ORDER)[number])).toBeGreaterThanOrEqual(
      BADGE_ORDER.indexOf(badges[i - 1] as (typeof BADGE_ORDER)[number]),
    );
  }

  // Dr. Ferree's card: his badge by name only and his published decompression count, 194.
  const ferreeCard = results.getByTestId("result-row").filter({ hasText: "Bret Ferree" });
  const ferreeLinkBox = await ferreeCard.getByRole("link", { name: "Bret Ferree, MD", exact: true }).boundingBox();
  expect(ferreeLinkBox?.height ?? 0, "Tab 2 surgeon link height >= 44px").toBeGreaterThanOrEqual(44);
  await expect(ferreeCard).toHaveAttribute("data-badge", "motion_preserving");
  await expect(ferreeCard.getByTestId("card-badge")).toContainText("Motion-Preserving Focus");
  await expect(ferreeCard.getByTestId("card-badge").locator(".badge-region")).toHaveText("Surgical Judgment:");
  await expect(ferreeCard.getByTestId("card-count")).toHaveText("194");
  await expect(ferreeCard).toContainText("Low back decompressions without fusion");
  for (const card of (await results.getByTestId("result-row").all()).slice(0, 5)) await expectOnlyTheListedLines(card);
  await expect(results).not.toContainText(/\d : 1|<11/);

  // Pick a balanced card and check its badge and count against its individual profile page.
  const balancedCard = results.locator("[data-badge=balanced]").first();
  const balancedHref = await balancedCard.getByRole("link").first().getAttribute("href");
  const balancedBadgeTitle = (await balancedCard.getByTestId("card-badge").locator(".badge-title").textContent())?.trim();
  const balancedCount = (await balancedCard.getByTestId("card-count").textContent())?.trim();
  expect(balancedHref).toMatch(/^\/surgeon\/\d{10}$/);

  // An old address with numeric=1 (the removed checkbox) shows the whole list, the
  // decompression-focused surgeons included, in the same order.
  await open(page, "/?tab=zip&zip=45202&radius=50&region=lumbar&numeric=1");
  const oldAddressBadges = await page.getByTestId("tab2-results").getByTestId("result-row").evaluateAll((els) =>
    els.map((e) => e.getAttribute("data-badge") ?? ""),
  );
  expect(oldAddressBadges).toEqual(badges);
  await expect(page.getByLabel("Show only surgeons with published fusion counts")).toHaveCount(0);

  // The profile page has the same badge and count, and keeps what the card no longer shows:
  // the line under the badge, the ratio, the phone number and the bars.
  await open(page, balancedHref!);
  await expect(page.getByTestId("lumbar-badge").locator(".badge-title")).toHaveText(balancedBadgeTitle!);
  await expect(page.getByTestId("lumbar-badge").locator(".badge-sub")).toBeVisible();
  await expect(page.getByTestId("lumbar-section").locator(".facts-tiles > div", { hasText: /^Decompression-Only/ }).locator("dd")).toHaveText(balancedCount!);
  await expect(page.getByTestId("lumbar-ratio")).toContainText(/\d : 1/);
  await expect(page.getByTestId("lumbar-balance").locator(".bar-text")).toHaveCount(2);
  await expect(page.locator("main a[href^='tel:']")).toHaveCount(1);
});

test("Tab 2: neck lists green, yellow, then Partial Data surgeons with the Cervical Decompression Badge, leaves out red, and matches the profiles", async ({ page }) => {
  await open(page, "/?tab=zip&zip=45202&radius=300&region=cervical");
  const results = page.getByTestId("tab2-results");
  await expect(results).toBeVisible();
  await expect(results.getByTestId("badge-summary")).toContainText(
    /Sorted with Cervical Decompression Focus surgeons first, followed by Balanced \/ Selective Cervical Practice and Partial Data\. In this search: \d+ Cervical Decompression Focus, \d+ Balanced \/ Selective Cervical Practice, \d+ Partial Data\./,
  );
  await expect(results.getByTestId("badge-summary")).toContainText("Surgeons with a red neck badge are not in this list.");
  await expect(results.getByTestId("cervical-note")).toContainText("About the neck numbers");
  await expect(results.getByTestId("cervical-note")).toContainText("mostly reflect posterior laminectomy (63045)");
  await expect(results.getByTestId("low-back-note")).toHaveText("Open any surgeon's full profile page to also see their Low Back Surgical Judgment badge.");
  await expect(results).not.toContainText("Why we show each surgeon's Low Back");
  await expect(results).toContainText("The badges and numbers on this page describe public Medicare counts.");
  await expect(results.getByRole("heading", { level: 3 })).toHaveText([
    /^Cervical Decompression Focus \(/,
    /^Balanced \/ Selective Cervical Practice \(/,
    /^Partial Data \(/,
  ]);

  // Green, yellow, Partial Data; never red. One neck badge on each card, by name only, and no low back badge.
  const rows = results.getByTestId("result-row");
  const badges = await rows.evaluateAll((els) => els.map((e) => e.getAttribute("data-badge") ?? ""));
  expect(new Set(badges)).toEqual(new Set(["motion_preserving", "balanced", "unclassified"]));
  for (let i = 1; i < badges.length; i++) {
    expect(BADGE_ORDER.indexOf(badges[i] as (typeof BADGE_ORDER)[number])).toBeGreaterThanOrEqual(
      BADGE_ORDER.indexOf(badges[i - 1] as (typeof BADGE_ORDER)[number]),
    );
  }
  const labels = await results.getByTestId("card-badge").evaluateAll((els) =>
    els.map((e) => `${e.getAttribute("data-badge-region")}|${e.querySelector(".badge-region")?.textContent}`),
  );
  expect(labels).toEqual(Array(badges.length).fill("cervical|Cervical Decompression Badge:"));
  await expect(results.getByTestId("card-badge").locator(".badge-sub")).toHaveCount(0);

  // Each card shows the decompression count and what it counts, the lines Dr. Ferree listed, and on its
  // profile link where the low back badge is.
  const first = rows.first();
  await expect(rows.locator(".card-count .fact-sub")).toHaveText(Array(badges.length).fill("Neck decompressions without fusion"));
  await expect(first.getByTestId("card-profile-link")).toContainText("Also shows the Low Back Surgical Judgment badge");
  for (const card of (await rows.all()).slice(0, 5)) await expectOnlyTheListedLines(card);

  // The surgeon's page has the same neck badge, the same decompression count, and the low back badge.
  const href = await first.getByRole("link").first().getAttribute("href");
  const count = Number(await first.getAttribute("data-count"));
  await expect(first.getByTestId("card-count")).toHaveText(count.toLocaleString("en-US"));
  await open(page, href!);
  await expect(page.getByTestId("cervical-badge")).toHaveAttribute("data-badge", badges[0]);
  await expect(page.getByTestId("cervical-badge").locator(".badge-title")).toContainText("Cervical Decompression Focus");
  await expect(page.getByTestId("cervical-badge").locator(".badge-sub")).toHaveText("The lowest estimated decompression share is at least 40%");
  await expect(page.getByTestId("lumbar-badge")).toBeVisible();
  const tile = page.getByTestId("cervical-section").locator(".facts-tiles > div").filter({ has: page.getByText("Decompression-Only", { exact: true }) });
  await expect(tile.locator("dd")).toHaveText(count.toLocaleString("en-US"));

  // An old address with numeric=1 (the removed checkbox) shows the same list.
  await open(page, "/?tab=zip&zip=45202&radius=300&region=cervical&numeric=1");
  const old = await page.getByTestId("tab2-results").getByTestId("result-row").evaluateAll((els) => els.map((e) => e.getAttribute("data-badge") ?? ""));
  expect(old).toEqual(badges);
});

test("Tab 2: the whole neck order holds across both pages, with disc replacements alone at the end", async ({ page }) => {
  // More than 100 surgeons around New York City, so the list has a second page.
  const url = "/?tab=zip&zip=10007&radius=300&region=cervical";
  const cards: { href: string; badge: string; count: string; tdr: number; miles: number }[] = [];
  await open(page, url);
  const total = Number((await page.locator("#results-heading").textContent())!.match(/^\d+/)![0]);
  expect(total).toBeGreaterThan(100);
  for (const n of [1, 2]) {
    if (n === 2) await page.getByRole("link", { name: "Next page" }).click();
    await expect(page.getByRole("navigation", { name: "Result pages" })).toContainText(`Page ${n} of 2`);
    cards.push(
      ...(await page.getByTestId("result-row").evaluateAll((els) =>
        els.map((el) => ({
          href: el.querySelector("a")!.getAttribute("href")!,
          badge: el.getAttribute("data-badge")!,
          count: el.querySelector("[data-testid=card-count]")!.textContent!.trim(),
          tdr: Number(el.querySelector("[data-testid=tdr-badge] .badge-title")?.textContent?.match(/\d+/)?.[0] ?? 0),
          miles: Number(el.querySelector("[data-testid=card-place]")!.textContent!.match(/([\d.]+) miles? away/)![1]),
        })),
      )),
    );
  }
  // Everyone once, nobody missing, nobody red.
  expect(cards).toHaveLength(total);
  expect(new Set(cards.map((c) => c.href)).size).toBe(total);
  expect(cards.filter((c) => !["motion_preserving", "balanced", "unclassified"].includes(c.badge))).toEqual([]);

  // Each surgeon's lowest share, worked out here from the yearly counts (a hidden fusion count is 10).
  const yearly = await sql<{ npi: string; d: number; f_max: number }>(
    `SELECT npi::text AS npi, sum(coalesce(cervical_decomp, 0))::int AS d, sum(coalesce(cervical_fusion, 10))::int AS f_max
       FROM surgeon_yearly_metrics WHERE npi::text = ANY($1) GROUP BY 1`,
    [cards.map((c) => c.href.split("/").pop())],
  );
  const share = new Map(yearly.map((y) => [`/surgeon/${y.npi}`, { d: y.d, share: y.d / (y.d + y.f_max) }]));
  const keys = cards.map((c) => {
    const { d, share: s } = share.get(c.href)!;
    // Decompressions alone on the card, also for a surgeon with a disc replacement badge.
    expect(c.count, c.href).toBe(d > 0 ? d.toLocaleString("en-US") : "Not published by CMS");
    const group = BADGE_ORDER.indexOf(c.badge as (typeof BADGE_ORDER)[number]);
    return d > 0 ? [group, 0, -s, c.miles, -d] : [group, 1, -c.tdr, c.miles, 0];
  });
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i].findIndex((v, j) => v !== keys[i - 1][j]);
    if (k >= 0) expect(keys[i][k], `${cards[i - 1].href} before ${cards[i].href}`).toBeGreaterThan(keys[i - 1][k]);
  }
  expect(keys.filter((k) => k[1] === 1).length).toBeGreaterThan(1);
});

test("Tab 2: the neck count is decompressions alone, and disc replacements are in their own badge", async ({ page }) => {
  await open(page, "/?tab=zip&zip=90211&radius=10&region=cervical");
  const rows = page.getByTestId("tab2-results").getByTestId("result-row");
  // Both counts published: the card has the decompression count, the badge the disc replacements.
  const both = rows.filter({ hasText: "Terrence Kim" });
  await expect(both.getByTestId("card-count")).toHaveText("39");
  await expect(both.getByTestId("tdr-badge")).toHaveText("Cervical Disc Replacement (TDR): 14 Published Cases");
  await expect(both.locator(".card-count .fact-sub")).toHaveText("Neck decompressions without fusion");
  await expectOnlyTheListedLines(both);
  // Disc replacements alone: no published decompression count, and the badge still has its number.
  const discOnly = rows.filter({ hasText: "Alexandre Rasouli" });
  await expect(discOnly.getByTestId("card-count")).toHaveText("Not published by CMS");
  await expect(discOnly.getByTestId("tdr-badge")).toHaveText("Cervical Disc Replacement (TDR): 163 Published Cases");
  await expectOnlyTheListedLines(discOnly);
  // Surgeons With High Procedure Counts still counts the procedure the visitor chose.
  await open(page, "/?tab=procedure&zip=90211&radius=10&procedure=cervical_cdr");
  const chosen = page.getByTestId("tab3-results").getByTestId("result-row").filter({ hasText: "Alexandre Rasouli" });
  await expect(chosen.getByTestId("card-count")).toHaveText("163");
  await expect(chosen.locator(".card-count .fact-sub")).toHaveText("Cervical Disc Replacement");
});

test("Tab 2: where the only neck surgeon nearby has a red badge, the list says so and offers a wider search", async ({ page }) => {
  await open(page, "/?tab=zip&zip=20770&radius=10&region=cervical");
  await expect(page.locator("#results-heading")).toHaveText("No surgeons found within 10 miles of 20770");
  await expect(page.getByTestId("tab2-results")).toContainText("leaves out those with a red neck badge");
  const expand = page.getByTestId("expand-radius");
  await expect(expand).toHaveAttribute("href", /region=cervical/);
  await tabTo(page, expand);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/radius=25/);
  await expect(page.getByTestId("result-row").first()).toBeVisible();
});

test("the disc replacement badge lists the published cases on neck cards and on the surgeon page, and is absent without a published count", async ({ page }) => {
  await open(page, "/?tab=zip&zip=90211&radius=10&region=cervical");
  const card = page.getByTestId("result-row").filter({ hasText: "Alexandre Rasouli" });
  await expect(card.getByTestId("tdr-badge")).toHaveText("Cervical Disc Replacement (TDR): 163 Published Cases");
  await expect(card.getByTestId("card-badge")).toContainText("Partial Data");
  await open(page, "/surgeon/1528252905");
  const badges = page.getByTestId("practice-badges");
  await expect(badges.getByTestId("tdr-badge")).toHaveText("Cervical Disc Replacement (TDR): 163 Published Cases");
  await expect(page.getByTestId("cervical-section").locator(".facts-tiles > div", { hasText: "Cervical Disc Replacement (22856)" }).locator("dd")).toHaveText("163");
  // No published disc replacement count: no badge. Low back searches never show one.
  await open(page, "/surgeon/1548601461");
  await expect(page.getByTestId("tdr-badge")).toHaveCount(0);
  await open(page, "/?tab=zip&zip=90211&radius=10&region=lumbar");
  await expect(page.getByTestId("result-row").first()).toBeVisible();
  await expect(page.getByTestId("tdr-badge")).toHaveCount(0);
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
  const volumes = (await results.getByTestId("result-row").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-count"))))) as number[];
  expect(volumes.length).toBeGreaterThan(3);
  for (let i = 1; i < volumes.length; i++) expect(volumes[i]).toBeLessThanOrEqual(volumes[i - 1]);
  const first = results.getByTestId("result-row").first();
  await expect(first.getByTestId("card-count")).toHaveText(volumes[0].toLocaleString("en-US"));
  await expect(first.locator(".card-count")).toContainText("ACDF Neck Fusion");
  for (const card of (await results.getByTestId("result-row").all()).slice(0, 5)) await expectOnlyTheListedLines(card);
  // Neck procedures show the neck badge by name only (December 24, 2026), with the short note on where
  // the low back badge is above the cards.
  expect(await results.getByTestId("card-badge").count()).toBe(volumes.length);
  await expect(first.getByTestId("card-badge")).toContainText("Cervical Decompression Badge:");
  await expect(first.getByTestId("card-badge")).toHaveAttribute("data-badge-region", "cervical");
  await expect(results.getByTestId("card-badge").locator(".badge-sub")).toHaveCount(0);
  await expect(results.getByTestId("low-back-note")).toHaveText("Open any surgeon's full profile page to also see their Low Back Surgical Judgment badge.");
  await expect(first.getByTestId("card-profile-link")).toContainText("Also shows the Low Back Surgical Judgment badge");
  await expect(results).toContainText("The badges and numbers on this page describe public Medicare counts.");
  // The card matches the surgeon's individual profile page (same count and neck badge).
  const firstLink = first.getByRole("link").first();
  const firstLinkBox = await firstLink.boundingBox();
  expect(firstLinkBox?.height ?? 0, "Tab 3 surgeon link height >= 44px").toBeGreaterThanOrEqual(44);
  const firstHref = await firstLink.getAttribute("href");
  const firstBadgeKind = await first.getByTestId("card-badge").getAttribute("data-badge");
  await open(page, firstHref!);
  await expect(page.getByTestId("cervical-section").locator(".facts-tiles > div", { hasText: "ACDF Neck Fusion (22551)" }).locator("dd")).toHaveText(
    volumes[0].toLocaleString("en-US"),
  );
  await expect(page.getByTestId("cervical-badge")).toHaveAttribute("data-badge", firstBadgeKind!);

  // Red neck surgeons are left out of Surgical Judgment Near You only: the procedure lists keep them.
  await open(page, "/?tab=procedure&zip=20910&radius=50&procedure=acdf");
  const redNeck = page.getByTestId("result-row").filter({ hasText: "Charles Park" });
  await expect(redNeck.getByTestId("card-badge")).toContainText("Fusion-Predominant Cervical Practice");
  await expect(redNeck.getByTestId("tdr-badge")).toContainText("17 Published Cases");
  await open(page, "/?tab=zip&zip=20910&radius=50&region=cervical");
  await expect(page.getByTestId("result-row").first()).toBeVisible();
  await expect(page.getByTestId("tab2-results")).not.toContainText("Charles Park");

  // A low back procedure: Dr. DiNapoli's card has his red badge by name and the count of the chosen
  // procedure; his ratio and ranges are on his profile page only.
  await open(page, "/?tab=procedure&zip=45202&radius=50&procedure=lumbar_fusion");
  const dinapoliCard = page.getByTestId("tab3-results").getByTestId("result-row").filter({ hasText: "Dinapoli" });
  await expect(dinapoliCard).toHaveAttribute("data-badge", "fusion_heavy");
  await expect(dinapoliCard.getByTestId("card-badge")).toContainText("Fusion-Heavy Practice");
  await expect(dinapoliCard.getByTestId("card-badge").locator(".badge-region")).toHaveText("Surgical Judgment:");
  await expect(dinapoliCard.getByTestId("card-count")).toHaveText("130");
  await expect(dinapoliCard.locator(".card-count")).toContainText("Lumbar Spinal Fusion");
  await expectOnlyTheListedLines(dinapoliCard);

  // Cervical disc replacement on Tab 3: a surgeon with no published cervical decompression or fusion
  // count is Partial Data, not Low Medicare Volume, and has the disc replacement badge.
  await open(page, "/?tab=procedure&zip=65201&radius=50&procedure=cervical_cdr");
  const cdrCard = page.getByTestId("tab3-results").getByTestId("result-row").filter({ hasText: "John Miles" });
  await expect(cdrCard.getByTestId("card-badge")).toHaveCount(1);
  await expect(cdrCard.getByTestId("card-badge")).toContainText("Cervical Decompression Badge:");
  await expect(cdrCard.getByTestId("card-badge")).toContainText("Partial Data");
  const cdrCount = await cdrCard.getAttribute("data-count");
  await expect(cdrCard.getByTestId("tdr-badge")).toHaveText(`Cervical Disc Replacement (TDR): ${cdrCount} Published Cases`);
  await expectOnlyTheListedLines(cdrCard);
  const cdrHref = await cdrCard.getByRole("link").first().getAttribute("href");
  await open(page, cdrHref!);
  await expect(page.getByTestId("cervical-ratio")).toContainText("Not calculated (<11 in both categories)");
  await expect(page.getByTestId("cervical-badge")).toHaveAttribute("data-badge", "unclassified");
  await expect(page.getByTestId("tdr-badge")).toContainText(`${cdrCount} Published Cases`);

  // Posterior cervical foraminotomy / decompression on Tab 3: every card has one badge, the neck's.
  await open(page, "/?tab=procedure&zip=45202&radius=50&procedure=cervical_decomp");
  const decomp = page.getByTestId("tab3-results");
  await expect(decomp).toBeVisible();
  await expect(decomp).toContainText("Posterior Cervical Foraminotomy / Decompression");
  const decompRows = await decomp.getByTestId("result-row").count();
  expect(decompRows).toBeGreaterThan(0);
  const decompLabels = await decomp.getByTestId("card-badge").locator(".badge-region").allTextContents();
  expect(decompLabels.map((l) => l.trim())).toEqual(Array(decompRows).fill("Cervical Decompression Badge:"));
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
    const volumes = (await results.getByTestId("result-row").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-count"))))) as number[];
    expect(volumes.length).toBeGreaterThan(0);
    for (let i = 1; i < volumes.length; i++) expect(volumes[i]).toBeLessThanOrEqual(volumes[i - 1]);
    // Low back cards label the badge "Surgical Judgment:" and show its name only, with no neck note.
    await expect(results.getByTestId("card-badge").first().locator(".badge-region")).toHaveText("Surgical Judgment:");
    await expect(results.getByTestId("card-badge").locator(".badge-sub")).toHaveCount(0);
    await expect(results.getByTestId("result-row").first().locator(".card-count")).toContainText(label);
    await expect(results.getByTestId("card-count").first()).toHaveText(volumes[0].toLocaleString("en-US"));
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
  await expect(ferree).toHaveAttribute("data-count", "34");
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

test("homepage: Dr. Ferree's one guide box sits between the subheadline and the three search tabs, in place of the two old boxes", async ({ page }) => {
  for (const url of ["/", "/?tab=name", "/?tab=procedure&zip=45202&radius=50&procedure=acdf"]) {
    await open(page, url);
    const box = page.getByTestId("home-guide");
    await expect(box.getByRole("heading", { level: 2 })).toHaveText(["Two Simple Rules", "How to Search", "Second-Opinion Rule of Thumb"]);
    await expect(box.getByRole("listitem")).toHaveText([
      "Conservative Surgical Judgment = a Green low back (Motion-Preserving Focus) or neck (Cervical Decompression Focus) badge showing the surgeon favors freeing pinched nerves without fusion.",
      "Technical Experience = Look for higher procedure counts in your specific operation, because decades of surgical research link higher procedure experience with lower complication rates.",
    ]);
    await expect(box.getByTestId("guide-search")).toHaveText(
      "Start with Surgical Judgment Near You to see local surgeons who favor motion preservation. If you don't see your surgeon near the top of that list, select Look Up a Surgeon by Name to check their record.",
    );
    await expect(box.getByTestId("guide-second-opinion")).toContainText("patients have 1 to 16 Green-badge low back surgeons within 50 miles of the city center.");
    // The subheadline, then his second paragraph, then the box.
    const bridge = page.getByTestId("home-bridge");
    await expect(bridge).toHaveText(
      "Based on the world's best clinical trials and international spine registries, the evidence indicates that the best medical practice in most cases is to free pinched nerves without fusion. This website helps you find surgeons whose Medicare practice patterns reflect that motion-preserving approach, and who have the experience to guide your care. Each surgeon receives separate Surgical Judgment badges for the low back and the neck.",
    );
    expect(await box.evaluate((el) => el.previousElementSibling?.getAttribute("data-testid"))).toBe("home-bridge");
    expect(await bridge.evaluate((el) => el.previousElementSibling?.textContent)).toContain("spine care decisions based upon peer-reviewed randomized trials");
    expect(await box.evaluate((el) => el.nextElementSibling?.getAttribute("role"))).toBe("tablist");
    await expect(page.locator("main")).not.toContainText("How to Spot Technical Skill");
    await expect(page.locator("main")).not.toContainText("How to Use This Site");
  }
});

test("low back badge: one published fusion year can be green, and the search card matches the profile", async ({ page }) => {
  await open(page, "/surgeon/1316993686");
  const badge = page.getByTestId("lumbar-badge");
  await expect(badge).toHaveAttribute("data-badge", "motion_preserving");
  await expect(badge.locator(".badge-sub")).toHaveText("At least 2.93 : 1 floor — published fusion count in only one year");
  await expect(page.getByTestId("lumbar-section")).toContainText("2.93 : 1");
  await expect(page.getByTestId("lumbar-next-step")).toHaveCount(0);
  await open(page, "/?tab=zip&zip=45202&radius=50&region=lumbar");
  const card = page.getByTestId("badge-group-motion_preserving").getByTestId("result-row").filter({ hasText: "Jacquemin" });
  await expect(card.getByTestId("card-badge")).toContainText("Motion-Preserving Focus");
  await expect(card.getByTestId("card-count")).toHaveText("182");
  // Dr. Lam's published ratio is 2.5 : 1 with every count published. The database's low back search returns
  // surgeons with a published fusion count only above 3.0 : 1, so the page adds the green ones itself.
  await open(page, "/surgeon/1083625701");
  await expect(page.getByTestId("lumbar-badge").locator(".badge-sub")).toHaveText("Ratio 2.5 : 1 — published fusion count in only one year");
  await open(page, "/?tab=zip&zip=96001&radius=50&region=lumbar");
  const added = page.getByTestId("badge-group-motion_preserving").getByTestId("result-row").filter({ hasText: "Gary Lam" });
  await expect(added.getByTestId("card-count")).toHaveText("30");
  await expect(added).toContainText("0.0 miles away");
  // Dr. Radcliff's published ratio is 2.82 : 1, but with two published fusion years and a lowest possible ratio
  // of 1.65 : 1 the badge is yellow, so the page must not add this surgeon to the list.
  await open(page, "/surgeon/1003071010");
  await expect(page.getByTestId("lumbar-badge")).toHaveAttribute("data-badge", "balanced");
  await open(page, "/?tab=zip&zip=08244&radius=25&region=lumbar");
  await expect(page.getByTestId("result-row").first()).toBeVisible();
  await expect(page.getByTestId("result-row").filter({ hasText: "Radcliff" })).toHaveCount(0);
});

test("surgeon page: a red low back badge has the Next Step right under it, whose link opens Surgical Judgment Near You; other badges have none", async ({ page }) => {
  await open(page, "/surgeon/1144482746");
  const badges = page.getByTestId("practice-badges");
  await expect(badges.getByTestId("lumbar-badge")).toHaveAttribute("data-badge", "fusion_heavy");
  const next = badges.getByTestId("lumbar-next-step");
  await expect(next).toHaveText(
    "Next Step: If a surgeon with a Fusion-Heavy Practice badge has recommended a spinal fusion—and you do not have spinal trauma, a tumor, or severe deformity—we strongly recommend getting an independent second opinion from a surgeon with a green Motion-Preserving Focus badge using the Surgical Judgment Near You tab.",
  );
  await expect(next.locator("strong")).toHaveText([
    "Next Step:",
    "Fusion-Heavy Practice",
    "second opinion from a surgeon with a green Motion-Preserving Focus badge",
  ]);
  expect(await next.evaluate((el) => el.previousElementSibling?.getAttribute("data-testid"))).toBe("lumbar-badge");
  // The neck badge on this page is Partial Data, so there is no Next Step for the neck.
  await expect(badges.getByTestId("cervical-badge")).toHaveAttribute("data-badge", "unclassified");
  await expect(badges.getByTestId("cervical-next-step")).toHaveCount(0);
  const link = next.getByRole("link", { name: "Surgical Judgment Near You" });
  await tabTo(page, link);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/\?tab=zip$/);
  await expect(page.getByRole("tab", { name: "Surgical Judgment Near You" })).toHaveAttribute("aria-selected", "true");
  // Green, and gray with no published low back count.
  await open(page, "/surgeon/1548601461");
  await expect(page.getByTestId("lumbar-badge")).toHaveAttribute("data-badge", "motion_preserving");
  await expect(page.getByTestId("practice-badges")).not.toContainText("Next Step");
});

test("surgeon page: a red neck badge has its own Next Step right under it, whose link opens the neck search", async ({ page }) => {
  // Red for the neck, with a published disc replacement count: neck badge, Next Step, then the disc replacement badge.
  await open(page, "/surgeon/1861438517");
  const badges = page.getByTestId("practice-badges");
  await expect(badges.getByTestId("cervical-badge")).toHaveAttribute("data-badge", "fusion_heavy");
  await expect(badges.getByTestId("cervical-badge")).toContainText("Fusion-Predominant Cervical Practice");
  const next = badges.getByTestId("cervical-next-step");
  await expect(next).toHaveText(
    "Next Step: If a surgeon with a Fusion-Predominant Cervical Practice badge has recommended a cervical (neck) fusion, and you do not have spinal trauma, a tumor, or severe deformity, consider getting a second opinion from a surgeon with a Green or Yellow neck badge (Cervical Decompression Focus or Balanced / Selective Cervical Practice). Choose Cervical (neck) in the Surgical Judgment Near You tab, and open the surgeon's profile page to check their low back badge as well. If no surgeon with a Green or Yellow neck badge comes up nearby, search again with a larger travel radius.",
  );
  expect(await next.evaluate((el) => el.previousElementSibling?.getAttribute("data-testid"))).toBe("cervical-badge");
  expect(await next.evaluate((el) => el.nextElementSibling?.getAttribute("data-testid"))).toBe("tdr-badge");
  await tabTo(page, next.getByRole("link", { name: "Surgical Judgment Near You" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/\?tab=zip&region=cervical$/);
  await expect(page.getByLabel("Spine region")).toHaveValue("cervical");

  // Red for both: one Next Step under each badge, each with its own advice.
  await open(page, "/surgeon/1043227630");
  await expect(page.getByTestId("lumbar-next-step")).toContainText("a green Motion-Preserving Focus badge");
  await expect(page.getByTestId("cervical-next-step")).toContainText("a Green or Yellow neck badge");
  // Red for the neck only.
  await open(page, "/surgeon/1093703571");
  await expect(page.getByTestId("lumbar-next-step")).toHaveCount(0);
  await expect(page.getByTestId("cervical-next-step")).toBeVisible();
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

test("How We Calculate Surgical Judgment & Medicare Counts opens and closes on the homepage tabs and is always open on a surgeon page", async ({ page }) => {
  for (const url of ["/", "/?tab=name", "/?tab=procedure", "/?tab=zip&zip=45202&radius=50&region=lumbar", "/surgeon/1548601461"]) {
    await open(page, url);
    const callout = page.getByTestId("how-to-read");
    await expect(callout.getByRole("heading", { level: 2, name: "How We Calculate Surgical Judgment & Medicare Counts" })).toBeVisible();
    const legend = callout.getByTestId("badge-legend");
    if (url.startsWith("/surgeon/")) {
      await expect(callout.locator("details, summary")).toHaveCount(0);
    } else {
      // Closed at first: none of the detailed math shows. The keyboard opens it.
      const summary = callout.locator("summary");
      await expect(legend).toBeHidden();
      await expect(page.getByText("4x to 5x more spinal fusions per capita overall")).toBeHidden();
      expect((await summary.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(56);
      await tabTo(page, summary);
      await page.keyboard.press("Enter");
    }
    await expect(legend).toBeVisible();
    await expect(callout).toContainText("4x to 5x more spinal fusions per capita overall");
    await expect(callout).toContainText("only 7% of patients (a ~13:1 decompression-to-fusion ratio)");
    await expect(callout).toContainText("fewer than 11");
    await expect(callout).toContainText("Original Medicare Part B");
    await expect(callout).toContainText("trauma, tumor, or deformity");
    await expect(legend.getByRole("heading", { name: "Color Badge Legend" })).toBeVisible();
    await expect(legend.getByTestId("legend-lumbar-green")).toContainText("Green — Motion-Preserving Focus: Performs at least 3 decompressions without fusion for every 1 fusion (≥ 3.0 : 1), or has at least 30 published decompressions, a lowest possible ratio of at least 2.0 : 1, and a published fusion count in no more than one year.");
    await expect(legend.getByTestId("legend-lumbar-yellow")).toContainText("Yellow — Balanced / Mixed Practice: Performs at least 1.5 but fewer than 3 decompressions for every 1 fusion. When CMS hid some counts, the badge goes by the lowest ratio those counts allow. Surgeons with at least 30 published decompressions and no published fusion count in any year also get this badge. A surgeon who qualifies for green gets the green badge instead.");
    await expect(legend.getByTestId("legend-lumbar-red")).toContainText("Red — Fusion-Heavy Practice: Performs fewer than 1.5 decompressions alone for every 1 fusion");
    await expect(legend.getByTestId("legend-lumbar-gray")).toContainText("Gray: Low Medicare Volume or Partial Data. Too few Original Medicare cases");
    // The house-drafted gray line, as shown, has no em or en dash.
    expect(await legend.getByTestId("legend-lumbar-gray").textContent()).not.toMatch(/[\u2013\u2014]/);
    // The neck badge has its own lines, in Dr. Ferree's names, and the disc replacement badge one more.
    await expect(legend.getByTestId("legend-cervical-green")).toContainText("Green — Cervical Decompression Focus: At least 30 published decompressions and a lowest estimated decompression share of at least 40%.");
    await expect(legend.getByTestId("legend-cervical-yellow")).toContainText("Yellow — Balanced / Selective Cervical Practice: At least 15 published decompressions and a lowest estimated decompression share of at least 25%");
    await expect(legend.getByTestId("legend-cervical-red")).toContainText("Red — Fusion-Predominant Cervical Practice: Even the highest estimated decompression share is under 25%.");
    await expect(legend.getByTestId("legend-cervical-gray")).toContainText("Gray: Low Medicare Volume or Partial Data. Too few Original Medicare cases");
    await expect(legend.getByTestId("legend-tdr")).toContainText("Cervical Disc Replacement (TDR). A separate badge for information only");
    await expect(legend).toContainText("where it hid several, the actual share can fall outside our estimates");
    await expect(callout.getByTestId("badge-rules")).toContainText("where CMS hid several procedure codes, the actual share can fall outside them");
    // The exact rules behind the badges, one line for each badge.
    await expect(callout.getByTestId("rules-cervical").getByRole("listitem")).toHaveCount(5);
    await expect(callout.getByTestId("rules-cervical").getByRole("listitem").nth(3)).toHaveText(
      "Fusion-Predominant Cervical Practice: CMS published a neck fusion count in at least one year, and even the highest possible share is under 25%.",
    );
    await expect(callout.getByTestId("badge-rules")).toContainText("the first one that fits sets the badge");
    const rules = callout.getByTestId("rules-lumbar").locator("xpath=..");
    await expect(rules).toContainText("If CMS hid either low back count in one of those years, that count is taken as 0 to 10");
    await expect(rules).toContainText("the first one that fits sets the badge");
    const lowBackRules = callout.getByTestId("rules-lumbar").getByRole("listitem");
    await expect(lowBackRules.first()).toHaveText("Low Medicare Volume: CMS published no low back decompression or fusion count in any year.");
    await expect(lowBackRules).toHaveCount(5);
    await expect(rules).toContainText("at least 30 published decompressions, a lowest possible ratio of at least 2.0 : 1 and a published fusion count in no more than one year");
    if (!url.startsWith("/surgeon/")) {
      await page.keyboard.press("Enter");
      await expect(legend).toBeHidden();
    }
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
  // The neck badge is next to it: CMS published no neck count for this surgeon.
  await expect(badges.getByTestId("cervical-badge")).toHaveAttribute("data-badge", "low_volume");
  await expect(badges.getByTestId("cervical-badge")).toContainText("Low Medicare Volume");
  await expect(badges.getByRole("listitem")).toHaveCount(2);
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
  await page.goto("/");
  // The How We Calculate section opens and closes without scripts too.
  await expect(page.getByTestId("badge-legend")).toBeHidden();
  await page.getByTestId("how-to-read").locator("summary").click();
  await expect(page.getByTestId("badge-legend")).toBeVisible();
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

test("videos page shows the 7-part Spinal Fusion Myths series with YouTube links for Parts 1-5 and release dates for Parts 6-7", async ({ page }) => {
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
  const part4 = episodes.nth(3);
  await expect(part4).toContainText("Part 4");
  await expect(part4.getByRole("heading", { level: 3 })).toHaveText("Why U.S. Spine Surgeons Resist Changing: Training, Bias & Pay");
  await expect(part4.getByRole("link", { name: /Watch on YouTube/ })).toHaveAttribute("href", "https://youtu.be/xsCflZlPV8c");
  await expect(part4.getByRole("button", { name: "Play here (loads YouTube player)" })).toBeVisible();
  await expect(part4.locator("img.thumb")).toHaveAttribute("src", /xsCflZlPV8c/);
  await expect(part4).toContainText("the $286K annual pay gap plus implant royalties.");
  await expect(page.locator("main")).not.toContainText("Releasing December 26, 2026");
  const part5 = episodes.nth(4);
  await expect(part5).toContainText("Part 5");
  await expect(part5.getByRole("heading", { level: 3 })).toHaveText("4 Common Myths About Lumbar Fusion, MIS, Alignment & Back Pain");
  await expect(part5.getByRole("link", { name: /Watch on YouTube/ })).toHaveAttribute("href", "https://youtu.be/wLj2yx38bQs");
  await expect(part5.getByRole("button", { name: "Play here (loads YouTube player)" })).toBeVisible();
  await expect(part5.locator("img.thumb")).toHaveAttribute("src", /wLj2yx38bQs/);
  await expect(page.locator("main")).not.toContainText("Releasing January 2, 2027");
  await expect(episodes.nth(5)).toContainText("Releasing January 7, 2027");
  await expect(episodes.nth(5)).toContainText("HIPAA-compliant 1-year hospital recertification case log");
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
  await expect(page.getByTestId("about-advisory")).toContainText("Dr. Ferree completed a spine fellowship at Tufts University with orthopedic and neurosurgical clinical faculty");
  await expect(page.getByTestId("about-independence")).toContainText("Transparency & Conflict-of-Interest Disclosure: All surgeon profiles on GlobalSpineEvidence.org are generated automatically");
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
