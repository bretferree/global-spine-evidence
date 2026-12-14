// Pure SQL building for the local Postgres backend (no I/O, so it is unit tested).
// It mirrors what PostgREST does for a Supabase RPC call.

const IDENT_RE = /^[a-z_][a-z0-9_]*$/;

export interface RpcCall {
  text: string;
  values: unknown[];
}

export type Args = Record<string, unknown> | undefined;

export function assertIdent(name: string, what: string): void {
  if (!IDENT_RE.test(name)) throw new Error(`Invalid ${what}: ${JSON.stringify(name)}`);
}

/** SELECT * FROM public.fn(p_a => $1, p_b => $2). Undefined arguments are left out. */
export function buildRpcCall(name: string, args: Args): RpcCall {
  assertIdent(name, "function name");
  const entries = Object.entries(args ?? {}).filter(([, v]) => v !== undefined);
  const parts: string[] = [];
  const values: unknown[] = [];
  for (const [key, value] of entries) {
    assertIdent(key, "argument name");
    values.push(normalizeValue(value));
    parts.push(`${key} => $${values.length}`);
  }
  return { text: `SELECT * FROM public.${name}(${parts.join(", ")})`, values };
}

/** Objects and arrays go to Postgres as JSON text (like PostgREST); everything else as is. */
function normalizeValue(value: unknown): unknown {
  if (value !== null && typeof value === "object") return JSON.stringify(value);
  return value;
}

export interface SessionContext {
  /** Admin calls act as this signed-in user. Public calls leave it out. */
  userId?: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Statements run first inside the transaction, in order, with their values. */
export function buildSessionStatements(ctx: SessionContext): RpcCall[] {
  if (!ctx.userId) {
    return [
      { text: "SET LOCAL ROLE anon", values: [] },
      {
        text: "SELECT set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.role', 'anon', true)",
        values: [JSON.stringify({ role: "anon" })],
      },
    ];
  }
  if (!UUID_RE.test(ctx.userId)) throw new Error("The local admin user id is not a UUID.");
  return [
    { text: "SET LOCAL ROLE authenticated", values: [] },
    {
      text: "SELECT set_config('request.jwt.claim.sub', $1, true), set_config('request.jwt.claim.role', 'authenticated', true), set_config('request.jwt.claims', $2, true)",
      values: [ctx.userId, JSON.stringify({ sub: ctx.userId, role: "authenticated" })],
    },
  ];
}

/**
 * supabase-js returns the value itself for scalar and jsonb functions and an array of
 * rows for set returning functions. A scalar function gives one row with one column
 * named like the function.
 */
export function shapeResult(name: string, fields: string[], rows: Record<string, unknown>[]): unknown {
  if (fields.length === 1 && fields[0] === name) {
    return rows.length === 0 ? null : rows[0][name];
  }
  return rows;
}
