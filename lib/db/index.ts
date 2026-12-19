import "server-only";
import type { CptCodeYearRow, SurgeonYearlyMetricsRow } from "@/lib/types";
import { localCptCodeRows, localRpc, localYearlyMetrics } from "./localpg";
import { RpcError, supabaseCptCodeRows, supabaseRpc, supabaseYearlyMetrics } from "./supabase";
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

/** True on any Vercel deployment (production or preview): Vercel sets VERCEL=1 on all of them. */
function onVercel(): boolean {
  return Boolean(process.env.VERCEL);
}

/** Local admin bypass: needs DATA_BACKEND=localpg AND LOCAL_ADMIN_TEST_USER_ID, and never on Vercel. */
export function localAdminUserId(): string | null {
  if (!localBackendActive()) return null;
  if (onVercel()) return null; // never on a Vercel deployment, production or preview
  const id = process.env.LOCAL_ADMIN_TEST_USER_ID;
  return id && id.trim() ? id.trim() : null;
}

/**
 * The one data entry point. Pages are server components, so the browser never talks to
 * Supabase or Postgres for data.
 */
export async function rpc<T = unknown>(name: string, args?: Args, opts: RpcOptions = {}): Promise<T> {
  if (localBackendActive()) {
    if (onVercel()) {
      throw new Error("The local database backend is not allowed on a Vercel deployment.");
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

/** Public read-only fetch of surgeon_yearly_metrics for a list of NPIs (same anon RLS on both backends). */
export async function fetchYearlyMetrics(npis: readonly string[]): Promise<SurgeonYearlyMetricsRow[]> {
  if (localBackendActive()) {
    if (onVercel()) {
      throw new Error("The local database backend is not allowed on a Vercel deployment.");
    }
    return await localYearlyMetrics(npis);
  }
  return await supabaseYearlyMetrics(npis);
}

/** Public read-only fetch of one CPT code's published rows in surgeon_cpt_yearly for a list of NPIs (same anon RLS on both backends). */
export async function fetchCptCodeRows(npis: readonly string[], code: string): Promise<CptCodeYearRow[]> {
  if (localBackendActive()) {
    if (onVercel()) {
      throw new Error("The local database backend is not allowed on a Vercel deployment.");
    }
    return await localCptCodeRows(npis, code);
  }
  return await supabaseCptCodeRows(npis, code);
}
