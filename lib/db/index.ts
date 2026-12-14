import "server-only";
import { localRpc } from "./localpg";
import { RpcError, supabaseRpc } from "./supabase";
import type { Args } from "./localpg-sql";

export { RpcError };

export interface RpcOptions {
  /** Run as the signed-in admin (role authenticated, auth.uid() set). Default: public (anon). */
  admin?: boolean;
  /** Local backend only: act as this user id. Defaults to LOCAL_ADMIN_TEST_USER_ID. */
  userId?: string;
}

/** True only when DATA_BACKEND=localpg. Vercel never sets DATA_BACKEND. */
export function localBackendActive(): boolean {
  return process.env.DATA_BACKEND === "localpg";
}

/** Local admin bypass: needs DATA_BACKEND=localpg AND LOCAL_ADMIN_TEST_USER_ID. */
export function localAdminUserId(): string | null {
  if (!localBackendActive()) return null;
  if (process.env.VERCEL_ENV === "production") return null; // never on a production deployment
  const id = process.env.LOCAL_ADMIN_TEST_USER_ID;
  return id && id.trim() ? id.trim() : null;
}

/**
 * The one data entry point. Pages are server components, so the browser never talks to
 * Supabase or Postgres for data.
 */
export async function rpc<T = unknown>(name: string, args?: Args, opts: RpcOptions = {}): Promise<T> {
  if (localBackendActive()) {
    if (process.env.VERCEL_ENV === "production") {
      throw new Error("The local database backend is not allowed on a production deployment.");
    }
    let userId: string | undefined;
    if (opts.admin) {
      userId = opts.userId ?? localAdminUserId() ?? undefined;
      if (!userId) throw new Error("Admin calls on the local backend need LOCAL_ADMIN_TEST_USER_ID.");
    }
    return (await localRpc(name, args, { userId })) as T;
  }
  return (await supabaseRpc(name, args, Boolean(opts.admin))) as T;
}
