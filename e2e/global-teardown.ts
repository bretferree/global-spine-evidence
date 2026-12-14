import { cleanupTestRows, sql } from "./helpers";

// Remove any rows the tests inserted, then check nothing is left behind.
export default async function globalTeardown() {
  await cleanupTestRows();
  const left = await sql<{ n: string }>(
    `SELECT (SELECT count(*) FROM public.site_videos WHERE title LIKE 'E2E%')
          + (SELECT count(*) FROM public.evidence_items WHERE title LIKE 'E2E%')
          + (SELECT count(*) FROM public.nominations WHERE your_name LIKE 'E2E%') AS n`,
  );
  if (Number(left[0].n) !== 0) throw new Error("Test rows were left in the database");
}
