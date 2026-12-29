import { expect, open, test } from "./helpers";

/** Number of pages in a PDF made by Chromium (counts page objects, not the page tree). */
function pdfPageCount(pdf: Buffer): number {
  return (pdf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
}

test("pocket card shows the five steps and the checklist in large text on screen", async ({ page }) => {
  await open(page, "/pocket-card");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shared Decision-Making Pocket Card");
  await expect(page.locator(".pocket-subtitle")).toHaveText("How to Verify Your Spine Surgery Options Before You Decide");
  await expect(page.locator(".pocket-lead")).toContainText("Bring this checklist to your surgical consultation.");
  const steps = page.getByTestId("pocket-step");
  await expect(steps).toHaveCount(5);
  await expect(steps.nth(0).getByRole("heading", { level: 2 })).toHaveText(
    "Step 1: Verify Your Surgeon's Medicare Practice Pattern Before Your Visit",
  );
  await expect(steps.nth(0)).toContainText("What to Ask if Their Ratio Is Low:");
  // Step 1's question as Dr. Ferree gave it on December 20, 2026, without "or disc herniations".
  await expect(steps.nth(0)).toContainText(
    "or do you routinely fuse patients with standard spinal stenosis?\"",
  );
  await expect(steps.nth(0)).not.toContainText("or disc herniations");
  // Step 1 ends with his Action Tip (December 23, 2026).
  await expect(steps.nth(0).locator("p").last()).toHaveText(
    "Action Tip: If your surgeon has a Red (Fusion-Heavy) badge on GlobalSpineEvidence.org and recommends a fusion for standard spinal stenosis, strongly consider getting a second opinion from a Green-badge (Motion-Preserving Focus) surgeon before scheduling surgery.",
  );
  await expect(steps.nth(0).locator("p").last().locator("strong")).toHaveText([
    "Action Tip:",
    "Red (Fusion-Heavy)",
    "Green-badge (Motion-Preserving Focus)",
  ]);
  await expect(steps.nth(1)).toContainText("80% to 95% of patients with acute lumbar disc herniations");
  await expect(steps.nth(2)).toContainText("Swedish Spinal Stenosis Study (SSSS)");
  await expect(steps.nth(2)).toContainText("or would any surgeon I go to for a second opinion find that as well?");
  await expect(steps.nth(4)).toContainText("Can you share an anonymous summary of the procedures you have performed over the past year");
  await expect(steps.nth(3)).toContainText("Swespine");
  await expect(steps.nth(4)).toContainText("Step 5: Request Anonymous Outcome & Case Log Transparency");
  await expect(page.getByRole("heading", { level: 2, name: "Quick Green-Flag vs. Caution Checklist" })).toBeVisible();
  const table = page.getByTestId("pocket-checklist");
  await expect(table.getByRole("columnheader")).toHaveText(["Evidence-Aligned Sign", "Caution Sign"]);
  await expect(table.locator("tbody tr")).toHaveCount(4);
  await expect(table.locator("tbody tr").nth(0)).toContainText("Recommends immediate elective fusion without a conservative trial");
  await expect(table.locator("tbody tr").nth(3)).toContainText("Pressures you to schedule quickly or discourages second opinions");
  await expect(page.locator(".pocket-footnote")).toContainText("not medical advice.");
  await expect(page.getByRole("button", { name: "Print 1-Page Pocket Card" })).toBeVisible();
  const sizes = await page.evaluate(() => ({
    body: parseFloat(getComputedStyle(document.querySelector(".pocket-step p")!).fontSize),
    cell: parseFloat(getComputedStyle(document.querySelector(".checklist-table td")!).fontSize),
  }));
  expect(sizes.body).toBeGreaterThanOrEqual(18);
  expect(sizes.cell).toBeGreaterThanOrEqual(18);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  // The checklist stays inside the card's frame at every size, not only inside the screen.
  const edges = await page.evaluate(() => {
    const card = document.querySelector(".pocket-card")!.getBoundingClientRect();
    const border = parseFloat(getComputedStyle(document.querySelector(".pocket-card")!).borderRightWidth);
    const table = document.querySelector(".checklist-table")!.getBoundingClientRect();
    return { cardInnerRight: card.right - border, tableRight: table.right };
  });
  expect(edges.tableRight).toBeLessThanOrEqual(edges.cardInnerRight + 0.5);
});

test("pocket card prints to exactly one US Letter page, black on white", async ({ page }) => {
  await open(page, "/pocket-card");
  const pdf = await page.pdf({ format: "Letter", printBackground: true });
  expect(pdfPageCount(pdf)).toBe(1);

  await page.emulateMedia({ media: "print" });
  // Only the card is on the page: no header, nav, footer, buttons.
  await expect(page.locator("header.site-header")).toBeHidden();
  await expect(page.locator("footer")).toBeHidden();
  await expect(page.getByRole("button", { name: "Print 1-Page Pocket Card" })).toBeHidden();
  await expect(page.getByTestId("pocket-step")).toHaveCount(5);
  await expect(page.getByTestId("pocket-checklist").locator("tbody tr")).toHaveCount(4);
  // Step 5 (the case log request) keeps its heavy black frame on paper.
  const highlighted = page.locator(".pocket-step.pocket-highlight");
  await expect(highlighted).toHaveCount(1);
  await expect(highlighted).toContainText("Step 5: Request Anonymous Outcome & Case Log Transparency");
  expect(await highlighted.evaluate((el) => parseFloat(getComputedStyle(el).borderTopWidth))).toBeGreaterThanOrEqual(2);
  const look = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const p = getComputedStyle(document.querySelector(".pocket-step p")!);
    return { text: body.color, background: body.backgroundColor, pColour: p.color, pSize: parseFloat(p.fontSize) };
  });
  expect(look.text).toBe("rgb(0, 0, 0)");
  expect(look.pColour).toBe("rgb(0, 0, 0)");
  expect(look.background).toBe("rgb(255, 255, 255)");
  // Compact on paper, but still readable: 8pt is about 10.7px.
  expect(look.pSize).toBeGreaterThanOrEqual(10.6);
});

test("surgeon pages and search results print in the screen's 18px or larger, and the yearly tables fit the paper", async ({ page }) => {
  // Letter paper less the two 0.45in margins. A page wider than this is shrunk by the browser to fit.
  await page.setViewportSize({ width: 730, height: 965 });
  await page.emulateMedia({ media: "print" });
  for (const url of ["/surgeon/1043227630", "/surgeon/1548601461", "/surgeon/1861438517", "/?tab=zip&zip=45226&radius=100&region=cervical", "/?tab=procedure&zip=20910&radius=25&procedure=acdf"]) {
    await open(page, url);
    const print = await page.evaluate(() => {
      const small: string[] = [];
      const walk = document.createTreeWalker(document.querySelector("main")!, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const el = n.parentElement!;
        if (!n.textContent!.trim() || !el.checkVisibility() || el.closest(".sr-only")) continue;
        if (parseFloat(getComputedStyle(el).fontSize) < 17.99) small.push(n.textContent!.trim().slice(0, 40));
      }
      return { small, width: document.documentElement.scrollWidth, tables: [...document.querySelectorAll(".data-table")].map((t) => t.getBoundingClientRect().right) };
    });
    expect(print.small, url).toEqual([]);
    expect(print.width, url).toBeLessThanOrEqual(730);
    for (const right of print.tables) expect(right, url).toBeLessThanOrEqual(730);
  }
});

test("the page counter really sees more than one page for a long page", async ({ page }) => {
  await open(page, "/disclaimer");
  const pdf = await page.pdf({ format: "Letter" });
  expect(pdfPageCount(pdf)).toBeGreaterThanOrEqual(1);
  // A search results page with many rows is certainly longer than one Letter page.
  await open(page, "/?tab=zip&zip=45202&radius=300&region=lumbar");
  const longPdf = await page.pdf({ format: "Letter" });
  expect(pdfPageCount(longPdf)).toBeGreaterThan(1);
});
