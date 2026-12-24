import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { CptCodeYearRow, SurgeonYearlyMetricsRow } from "@/lib/types";
import { collectAllYearlyMetricPages, mapInWaves } from "@/lib/search-fetch";
import { normalizeNpis } from "./localpg-sql";

export class RpcError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = "RpcError";
    this.code = code;
  }
}

function supabaseEnv(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY).");
  return { url, key };
}

export function supabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/** Cookie based client that carries the signed-in user's session (admin calls and sign-in). */
export async function createSessionClient() {
  const { url, key } = supabaseEnv();
  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) cookieStore.set(name, value, options);
        } catch {
          // Called from a server component: the proxy refreshes the session instead.
        }
      },
    },
  });
}

export async function supabaseRpc(name: string, args: Record<string, unknown> | undefined, admin: boolean): Promise<unknown> {
  const { url, key } = supabaseEnv();
  const client = admin
    ? await createSessionClient()
    : createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.rpc(name, args ?? {});
  if (error) throw new RpcError(error.message, error.code);
  return data;
}

const YEARLY_NPI_CHUNK = 50;
const YEARLY_PAGE_SIZE = 1000;
/** NPI chunks read at the same time for one CPT code (a 300-mile 63047 search can need 17 or more). */
const CPT_CHUNK_CONCURRENCY = 4;

/**
 * Read-only fetch of public.surgeon_yearly_metrics for a set of NPIs using the public anon key.
 * Chunks NPIs to keep URL length small and paginates each chunk against the exact row count so
 * PostgREST row limits cannot silently truncate results.
 */
export async function supabaseYearlyMetrics(npis: readonly string[]): Promise<SurgeonYearlyMetricsRow[]> {
  const valid = normalizeNpis(npis);
  if (valid.length === 0) return [];
  const { url, key } = supabaseEnv();
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const chunks: string[][] = [];
  for (let i = 0; i < valid.length; i += YEARLY_NPI_CHUNK) {
    chunks.push(valid.slice(i, i + YEARLY_NPI_CHUNK));
  }

  const parts = await Promise.all(
    chunks.map((chunk) =>
      collectAllYearlyMetricPages<SurgeonYearlyMetricsRow>(async (offset, pageSize) => {
        const { data, error, count } = await client
          .from("surgeon_yearly_metrics")
          .select("npi,data_year,lumbar_decomp,lumbar_fusion,cervical_decomp,cervical_fusion,cervical_cdr", { count: "exact" })
          .in("npi", chunk)
          .order("npi", { ascending: true })
          .order("data_year", { ascending: true })
          .range(offset, offset + pageSize - 1);
        if (error) throw new RpcError(error.message, error.code);
        return { rows: (data ?? []) as SurgeonYearlyMetricsRow[], count };
      }, YEARLY_PAGE_SIZE),
    ),
  );
  return parts.flat();
}

/**
 * Read-only fetch of one CPT code's published rows in public.surgeon_cpt_yearly for a set of NPIs,
 * with the public anon key (the table is publicly readable, like surgeon_yearly_metrics). Chunked and
 * paginated against the exact row count in the same way; at most four chunks are read at a time.
 */
export async function supabaseCptCodeRows(npis: readonly string[], code: string): Promise<CptCodeYearRow[]> {
  const valid = normalizeNpis(npis);
  if (valid.length === 0) return [];
  if (!/^[0-9]{5}$/.test(code)) throw new Error(`Invalid CPT code: ${JSON.stringify(code)}`);
  const { url, key } = supabaseEnv();
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const chunks: string[][] = [];
  for (let i = 0; i < valid.length; i += YEARLY_NPI_CHUNK) {
    chunks.push(valid.slice(i, i + YEARLY_NPI_CHUNK));
  }

  const parts = await mapInWaves(chunks, CPT_CHUNK_CONCURRENCY, (chunk) =>
    collectAllYearlyMetricPages<CptCodeYearRow>(async (offset, pageSize) => {
      const { data, error, count } = await client
        .from("surgeon_cpt_yearly")
        .select("npi,data_year,hcpcs_cd,tot_srvcs", { count: "exact" })
        .in("npi", chunk)
        .eq("hcpcs_cd", code)
        .order("npi", { ascending: true })
        .order("data_year", { ascending: true })
        .range(offset, offset + pageSize - 1);
      if (error) throw new RpcError(error.message, error.code);
      return { rows: (data ?? []) as CptCodeYearRow[], count };
    }, YEARLY_PAGE_SIZE),
  );
  return parts.flat();
}
