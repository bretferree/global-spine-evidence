import { cleanupTestRows, expect, open, sql, test } from "./helpers";

test.describe.configure({ mode: "serial" });

test.beforeAll(cleanupTestRows);
test.afterAll(cleanupTestRows);

// The e2e server sets NOMINATION_MIN_FILL_SECONDS=2.
const WAIT_FOR_MIN_FILL = 2300;

test("a valid nomination is saved, announced, and no email is attempted without Resend settings", async ({ page }, info) => {
  const who = `E2E Tester ${info.project.name}`;
  await open(page, "/nominate");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nominate a Motion-Preserving Spine Surgeon");
  await expect(page.locator("main")).toContainText("Help us expand this free national resource!");
  await expect(page.locator("main")).toContainText("Surgeons never pay to be listed on GlobalSpineEvidence.org.");
  // Exactly four fields for people (the hidden trap field is not counted).
  await expect(page.locator("form[aria-label='Nominate a surgeon'] :is(input:not([type=hidden]):not(#website), textarea, select):visible")).toHaveCount(4);

  await page.getByLabel("Your name").fill(who);
  await page.getByLabel("Your email").fill("E2E.Tester@Example.com");
  await page.getByLabel("Surgeon’s name and city").fill("E2E Dr. Jane Doe, Dayton OH");
  await page.getByLabel("Why you are nominating them").fill("She explained every option and did not rush me.");
  await page.waitForTimeout(WAIT_FOR_MIN_FILL);
  await page.getByRole("button", { name: "Send nomination" }).click();

  const status = page.getByTestId("nomination-status");
  await expect(status).toContainText("Thank you. Your nomination was received.");
  await expect(status).toBeFocused();
  expect(await status.getAttribute("role")).toBe("status");

  const rows = await sql<{ your_email: string; surgeon_name: string; message: string }>(
    "SELECT your_email, surgeon_name, message FROM public.nominations WHERE your_name = $1",
    [who],
  );
  expect(rows).toHaveLength(1);
  expect(rows[0].your_email).toBe("e2e.tester@example.com");
  expect(rows[0].surgeon_name).toBe("E2E Dr. Jane Doe, Dayton OH");
  // The form is empty again.
  await expect(page.getByLabel("Your name")).toHaveValue("");

  // With no email settings the nomination is marked so, and the admin page says so.
  const status2 = await sql<{ email_status: string }>("SELECT email_status FROM public.nominations WHERE your_name = $1", [who]);
  expect(status2[0].email_status).toBe("not_set_up");
  await open(page, "/admin#nominations");
  await expect(page.getByTestId("admin-nominations").getByRole("row", { name: new RegExp(who) })).toContainText("Email not set up");
});

test("empty and invalid forms show errors linked to their inputs", async ({ page }, info) => {
  await open(page, "/nominate");
  await page.getByRole("button", { name: "Send nomination" }).click();
  const summary = page.getByTestId("nomination-errors");
  await expect(summary).toBeVisible();
  await expect(summary).toBeFocused();
  expect(await summary.getAttribute("role")).toBe("alert");
  for (const [id, text] of [
    ["your_name", "Enter your name."],
    ["your_email", "Enter your email address."],
    ["surgeon_name", "Enter the surgeon's name and city."],
    ["message", "Tell us why you are nominating this surgeon."],
  ] as const) {
    const input = page.locator(`#${id}`);
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toHaveAttribute("aria-required", "true");
    expect(await input.getAttribute("aria-describedby")).toBe(`${id}-error`);
    await expect(page.locator(`#${id}-error`)).toHaveText(text);
    await expect(summary.getByRole("link", { name: text })).toHaveAttribute("href", `#${id}`);
  }

  // A wrong email only flags the email box, and what was typed is kept.
  await page.getByLabel("Your name").fill(`E2E Bad Email ${info.project.name}`);
  await page.getByLabel("Your email").fill("not-an-email");
  await page.getByLabel("Surgeon’s name and city").fill("E2E Someone");
  await page.getByLabel("Why you are nominating them").fill("Because.");
  await page.waitForTimeout(WAIT_FOR_MIN_FILL);
  await page.getByRole("button", { name: "Send nomination" }).click();
  await expect(page.locator("#your_email-error")).toContainText("valid email");
  await expect(page.locator("#your_name-error")).toHaveCount(0);
  await expect(page.getByLabel("Your name")).toHaveValue(`E2E Bad Email ${info.project.name}`);
  const saved = await sql("SELECT 1 FROM public.nominations WHERE your_name LIKE 'E2E Bad Email%'");
  expect(saved).toHaveLength(0);
});

test("a form sent too fast is not saved", async ({ page }, info) => {
  const who = `E2E Fast ${info.project.name}`;
  await open(page, "/nominate");
  await page.getByLabel("Your name").fill(who);
  await page.getByLabel("Your email").fill("fast@example.com");
  await page.getByLabel("Surgeon’s name and city").fill("E2E Fast Surgeon");
  await page.getByLabel("Why you are nominating them").fill("Quick.");
  await page.getByRole("button", { name: "Send nomination" }).click();
  await expect(page.getByTestId("nomination-errors")).toContainText("very quick");
  expect(await sql("SELECT 1 FROM public.nominations WHERE your_name = $1", [who])).toHaveLength(0);
});

test("the hidden trap field: a bot that fills it gets a thank you but nothing is saved", async ({ page }, info) => {
  const who = `E2E Bot ${info.project.name}`;
  await open(page, "/nominate");
  await page.getByLabel("Your name").fill(who);
  await page.getByLabel("Your email").fill("bot@example.com");
  await page.getByLabel("Surgeon’s name and city").fill("E2E Bot Target");
  await page.getByLabel("Why you are nominating them").fill("Spam.");
  await page.locator("#website").evaluate((el: HTMLInputElement) => {
    el.value = "http://spam.example";
  });
  await page.waitForTimeout(WAIT_FOR_MIN_FILL);
  await page.getByRole("button", { name: "Send nomination" }).click();
  await expect(page.getByTestId("nomination-status")).toContainText("Thank you");
  expect(await sql("SELECT 1 FROM public.nominations WHERE your_name = $1", [who])).toHaveLength(0);
});

test("the nomination form works with JavaScript off", async ({ browser }, info) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const who = `E2E NoJS ${info.project.name}`;
  await page.goto("/nominate");
  await page.getByLabel("Your name").fill(who);
  await page.getByLabel("Your email").fill("nojs@example.com");
  await page.getByLabel("Surgeon’s name and city").fill("E2E NoJS Surgeon");
  await page.getByLabel("Why you are nominating them").fill("Works without scripts.");
  await page.waitForTimeout(WAIT_FOR_MIN_FILL);
  await page.getByRole("button", { name: "Send nomination" }).click();
  await expect(page.getByText("Thank you. Your nomination was received.")).toBeVisible();
  expect(await sql("SELECT 1 FROM public.nominations WHERE your_name = $1", [who])).toHaveLength(1);
  await context.close();
});
