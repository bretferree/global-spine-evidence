import { defineConfig } from "@playwright/test";

// End-to-end tests run against `next build` + `next start` with the local PostgreSQL backend.
// Nothing here talks to Supabase, Vercel, YouTube, Resend or any other web service.
const PORT = 3100;
const OEMBED_PORT = 4011;
const DATABASE_URL = process.env.LOCAL_DATABASE_URL ?? "postgresql://postgres@127.0.0.1:55432/postgres";
// The administrator that e2e/fixtures/supabase_stub.sql inserts into site_admins.
const ADMIN_ID = process.env.LOCAL_ADMIN_TEST_USER_ID ?? "00000000-0000-4000-8000-00000000a001";

export default defineConfig({
  testDir: "./e2e",
  testMatch: /.*\.spec\.ts/,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  // Several tests add and remove rows in the same database, so they run one at a time.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["json", { outputFile: "test-results/e2e-results.json" }]],
  globalTeardown: "./e2e/global-teardown.ts",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    browserName: "chromium",
    trace: "off",
    screenshot: "off",
  },
  projects: [
    { name: "phone-390", use: { viewport: { width: 390, height: 844 } } },
    { name: "ipad-820", use: { viewport: { width: 820, height: 1180 } } },
    { name: "desktop-1280", use: { viewport: { width: 1280, height: 900 } } },
  ],
  webServer: [
    {
      command: `node e2e/oembed-stub.mjs ${OEMBED_PORT}`,
      url: `http://127.0.0.1:${OEMBED_PORT}/health`,
      reuseExistingServer: false,
      timeout: 20_000,
    },
    {
      command: `npx next start -H 127.0.0.1 -p ${PORT}`,
      url: `http://127.0.0.1:${PORT}/about`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        DATA_BACKEND: "localpg",
        LOCAL_DATABASE_URL: DATABASE_URL,
        LOCAL_ADMIN_TEST_USER_ID: ADMIN_ID,
        YOUTUBE_OEMBED_ENDPOINT: `http://127.0.0.1:${OEMBED_PORT}/oembed`,
        NOMINATION_MIN_FILL_SECONDS: "2",
        NEXT_PUBLIC_SITE_STAGE: "production",
        // No email service in tests: leaving these empty proves nothing is sent.
        RESEND_API_KEY: "",
        NOMINATION_INBOX: "",
        GITHUB_ACTIONS_TOKEN: "",
      },
    },
  ],
});
