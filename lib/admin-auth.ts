import "server-only";
import { localAdminUserId, rpc } from "@/lib/db";
import { createSessionClient, supabaseConfigured } from "@/lib/db/supabase";

export type AdminState =
  | { kind: "admin"; who: string; local: boolean }
  | { kind: "anonymous" }
  | { kind: "forbidden"; who: string };

/**
 * Who is looking at /admin.
 * - DATA_BACKEND=localpg AND LOCAL_ADMIN_TEST_USER_ID: that test user, no password (local tests only).
 * - Otherwise a real Supabase Auth session whose user passes is_site_admin().
 */
export async function getAdminState(): Promise<AdminState> {
  const localUser = localAdminUserId();
  if (localUser) {
    const ok = await isAdmin();
    return ok ? { kind: "admin", who: "local test administrator", local: true } : { kind: "forbidden", who: "local test administrator" };
  }
  if (!supabaseConfigured()) return { kind: "anonymous" };
  try {
    const supabase = await createSessionClient();
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return { kind: "anonymous" };
    const who = user.email ?? "signed-in user";
    return (await isAdmin()) ? { kind: "admin", who, local: false } : { kind: "forbidden", who };
  } catch {
    return { kind: "anonymous" };
  }
}

async function isAdmin(): Promise<boolean> {
  try {
    return (await rpc<boolean>("is_site_admin", {}, { admin: true })) === true;
  } catch {
    return false;
  }
}

/** Throws unless the caller is an administrator. Call first in every admin server action. */
export async function requireAdmin(): Promise<void> {
  const state = await getAdminState();
  if (state.kind !== "admin") throw new Error("Not authorised");
}
