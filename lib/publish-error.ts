// Which notice the admin page shows when Publish fails.

/**
 * A database error code (SQLSTATE, or PostgREST's PGRST codes) means the database answered
 * and rolled the publish back. Anything else (a timeout, a lost connection) leaves it unknown
 * whether the publish went through.
 */
export function publishErrorNotice(e: unknown): "publish_refused" | "publish_unconfirmed" {
  const code = typeof e === "object" && e !== null && "code" in e ? String((e as { code?: unknown }).code ?? "") : "";
  return /^([0-9A-Z]{5}|PGRST\d+)$/.test(code) ? "publish_refused" : "publish_unconfirmed";
}
