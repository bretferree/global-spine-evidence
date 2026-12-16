import { expect, open, test } from "./helpers";

/** Number of pages in a PDF made by Chromium (counts page objects, not the page tree). */
function pdfPageCount(pdf: Buffer): number {
  return (pdf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
}

test("pocket card prints to exactly one US Letter page, black on white", async ({ page }) => {
  await open(page, "/pocket-card");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("5-Question Doctor Visit Pocket Card");
  const q2 = page.locator(".pocket-card li").nth(1);
  await expect(q2).toContainText("standing bending (flexion-extension) X-rays");
  await expect(q2).toContainText("Why ask:");
  await expect(q2).toContainText("2021 Norwegian NORDSTEN-DS");
  await expect(page.getByRole("listitem").filter({ hasText: "HIPAA-compliant 2-year hospital recertification case log" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Print 1-Page Pocket Card" })).toBeVisible();

  const pdf = await page.pdf({ format: "Letter", printBackground: true });
  expect(pdfPageCount(pdf)).toBe(1);

  await page.emulateMedia({ media: "print" });
  // Only the card is on the page: no header, nav, footer, buttons.
  await expect(page.locator("header.site-header")).toBeHidden();
  await expect(page.locator("footer")).toBeHidden();
  await expect(page.getByRole("button", { name: "Print 1-Page Pocket Card" })).toBeHidden();
  await expect(page.locator(".pocket-card li")).toHaveCount(5);
  // The case-log question is the one highlighted, with a heavy black frame on paper
  const highlighted = page.locator(".pocket-card li.pocket-highlight");
  await expect(highlighted).toHaveCount(1);
  await expect(highlighted).toContainText("HIPAA-compliant 2-year hospital recertification case log");
  expect(await highlighted.evaluate((el) => parseFloat(getComputedStyle(el).borderTopWidth))).toBeGreaterThanOrEqual(3);
  const colours = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const li = getComputedStyle(document.querySelector(".pocket-card li")!);
    return { text: body.color, background: body.backgroundColor, liSize: parseFloat(li.fontSize) };
  });
  expect(colours.text).toBe("rgb(0, 0, 0)");
  expect(colours.background).toBe("rgb(255, 255, 255)");
  expect(colours.liSize).toBeGreaterThanOrEqual(20); // 16pt is about 21px
  await expect(page.getByText("Doctor’s name")).toBeVisible();
  await expect(page.getByText("Date", { exact: true })).toBeVisible();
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
