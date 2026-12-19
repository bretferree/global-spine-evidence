import "server-only";
import { Pool, types } from "pg";
import type { CptCodeYearRow, SurgeonYearlyMetricsRow } from "@/lib/types";
import {
  buildCptCodeQuery,
  buildRpcCall,
  buildSessionStatements,
  buildYearlyMetricsQuery,
  shapeResult,
  type Args,
  type SessionContext,
} from "./localpg-sql";

let pool: Pool | null = null;

function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.LOCAL_DATABASE_URL;
    if (!connectionString) throw new Error("DATA_BACKEND=localpg needs LOCAL_DATABASE_URL.");
    pool = new Pool({
      connectionString,
      max: 6,
      // PostgREST sends numbers as JSON numbers; do the same for numeric, float and bigint.
      types: {
        getTypeParser: (oid: number, format?: "text" | "binary") => {
          if (oid === 1700 || oid === 701 || oid === 700 || oid === 20) return (v: string) => Number(v);
          // date stays "YYYY-MM-DD" and timestamptz becomes an ISO string, as in PostgREST JSON.
          if (oid === 1082) return (v: string) => v;
          if (oid === 1184) return (v: string) => new Date(v).toISOString();
          return types.getTypeParser(oid, format as "text");
        },
      } as never,
    });
  }
  return pool;
}

export async function localRpc(name: string, args: Args, ctx: SessionContext): Promise<unknown> {
  const call = buildRpcCall(name, args);
  const session = buildSessionStatements(ctx);
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    for (const s of session) await client.query(s.text, s.values);
    const result = await client.query(call.text, call.values);
    await client.query("COMMIT");
    return shapeResult(
      name,
      result.fields.map((f) => f.name),
      result.rows,
    );
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* connection already broken */
    }
    throw e;
  } finally {
    client.release();
  }
}

export async function localYearlyMetrics(npis: readonly string[]): Promise<SurgeonYearlyMetricsRow[]> {
  if (npis.length === 0) return [];
  const query = buildYearlyMetricsQuery(npis);
  const session = buildSessionStatements({});
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    for (const s of session) await client.query(s.text, s.values);
    const result = await client.query<SurgeonYearlyMetricsRow>(query.text, query.values);
    await client.query("COMMIT");
    return result.rows;
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* connection already broken */
    }
    throw e;
  } finally {
    client.release();
  }
}

export async function localCptCodeRows(npis: readonly string[], code: string): Promise<CptCodeYearRow[]> {
  if (npis.length === 0) return [];
  const query = buildCptCodeQuery(npis, code);
  const session = buildSessionStatements({});
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    for (const s of session) await client.query(s.text, s.values);
    const result = await client.query<CptCodeYearRow>(query.text, query.values);
    await client.query("COMMIT");
    return result.rows;
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* connection already broken */
    }
    throw e;
  } finally {
    client.release();
  }
}
