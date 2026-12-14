import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { localAdminUserId, rpc } from "@/lib/db";
import type { RefreshStatus } from "@/lib/types";

/**
 * The yearly-data status for /admin.
 *
 * Test hook: only when the local test backend and local test administrator are both on
 * (DATA_BACKEND=localpg and LOCAL_ADMIN_TEST_USER_ID, never on a real deployment),
 * `?status_fixture=staged` shows a made-up staged run from e2e/fixtures, so the comparison
 * table can be tested without touching etl_runs.
 */
export async function loadRefreshStatus(fixture: string | undefined): Promise<RefreshStatus> {
  if (fixture === "staged" && localAdminUserId()) {
    const file = path.join(process.cwd(), "e2e", "fixtures", "refresh-status-staged.json");
    return JSON.parse(await readFile(file, "utf8")) as RefreshStatus;
  }
  return await rpc<RefreshStatus>("admin_refresh_status", {}, { admin: true });
}
