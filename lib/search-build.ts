// Pure list building for the Phase 3 searches (December 19, 2026). No I/O, so the unit tests can run it.
//
// - Surgeons With High Procedure Counts, single-code choices (63030, 63047): the surgeons its group's
//   search returns (Lumbar Decompression Without Fusion), each with the published count of that one
//   code added up over the years CMS published it, highest first, then distance.
// - Surgical Judgment Near You, neck: every surgeon within the distance with a published
//   posterior cervical decompression count (63020, 63045, 63001, 63015) or cervical disc replacement
//   count (22856). The page adds each one's neck badge, leaves out red and sorts (compareNeckEntries).
// - Surgical Judgment Near You, low back: the surgeons who can be green although the database's low back
//   search leaves them out (Milestone 10, December 29, 2026).

import type { CptCodeYearRow, Tab2Row, Tab3Row } from "@/lib/types";

export interface CodeTotal {
  total: number;
  /** The years CMS published the code for the surgeon, oldest first. */
  years: number[];
}

/** Each surgeon's published total for one CPT code (the same sum as the surgeon page's Top Procedures). */
export function sumCodeTotals(rows: readonly CptCodeYearRow[], code: string): Map<string, CodeTotal> {
  const out = new Map<string, CodeTotal>();
  for (const r of rows) {
    if (r.hcpcs_cd !== code) continue;
    const n = Math.round(Number(r.tot_srvcs));
    if (!Number.isFinite(n)) continue;
    const t = out.get(r.npi) ?? { total: 0, years: [] };
    t.total += n;
    const year = Number(r.data_year);
    if (!t.years.includes(year)) t.years.push(year);
    out.set(r.npi, t);
  }
  for (const t of out.values()) t.years.sort((a, b) => a - b);
  return out;
}

const dist = (d: number | null | undefined) => (typeof d === "number" && Number.isFinite(d) ? d : Number.POSITIVE_INFINITY);

/** Highest count first, then shortest distance, then NPI (the order the database search uses). */
export function compareVolumeThenDistance(
  a: { volume: number; distance_miles: number | null; npi: string },
  b: { volume: number; distance_miles: number | null; npi: string },
): number {
  if (a.volume !== b.volume) return b.volume - a.volume;
  const da = dist(a.distance_miles);
  const db = dist(b.distance_miles);
  if (da !== db) return da - db;
  return a.npi.localeCompare(b.npi);
}

/**
 * The single-code list: the group's rows that have a published count for the code, with that count
 * as their procedure count, sorted highest first, then distance. total_matching_count is the list's length.
 */
export function buildSingleCodeRows(
  groupRows: readonly Tab3Row[],
  totals: ReadonlyMap<string, CodeTotal>,
  procedureKey: string,
  procedureLabel: string,
): Tab3Row[] {
  const kept = groupRows
    .filter((r) => (totals.get(r.npi)?.total ?? 0) > 0)
    .map((r) => ({ ...r, procedure_key: procedureKey, procedure_label: procedureLabel, procedure_volume: totals.get(r.npi)!.total }));
  kept.sort((a, b) =>
    compareVolumeThenDistance(
      { volume: a.procedure_volume ?? 0, distance_miles: a.distance_miles, npi: a.npi },
      { volume: b.procedure_volume ?? 0, distance_miles: b.distance_miles, npi: b.npi },
    ),
  );
  return kept.map((r) => ({ ...r, total_matching_count: kept.length }));
}

/**
 * The rows of the Lumbar Decompression Without Fusion search that can have a green low back badge but are not in
 * `listed`, the rows of the database's own low back search. That search returns a surgeon with a published fusion
 * count only when the published ratio is above 3.0 : 1, and since December 29, 2026 a surgeon can be green from a
 * lowest possible ratio of 2.0 : 1. The published ratio is never under the lowest possible one, so nobody under 2.0
 * can be green. The page works out these surgeons' badges and adds the green ones to its list.
 */
export function possibleGreenRows(listed: readonly Tab2Row[], decompRows: readonly Tab3Row[]): Tab3Row[] {
  const seen = new Set(listed.map((r) => r.npi));
  return decompRows.filter((r) => !seen.has(r.npi) && Number(r.overall_ratio ?? 0) >= 2);
}

export interface NeckEntry {
  /** The surgeon's row from either neck procedure search (address, distance, overall cervical counts). */
  row: Tab3Row;
  /** Published posterior cervical decompressions (63020, 63045, 63001, 63015), or null when CMS published none. */
  pcf: number | null;
  /** Published cervical disc replacements (22856), or null when CMS published none. */
  cdr: number | null;
}

/**
 * The neck list from the two procedure searches (Posterior Cervical Foraminotomy / Decompression and
 * Cervical Disc Replacement) for the same ZIP code and distance: one entry per surgeon, both counts,
 * in no set order.
 */
export function combineNeckRows(pcfRows: readonly Tab3Row[], cdrRows: readonly Tab3Row[]): NeckEntry[] {
  const byNpi = new Map<string, NeckEntry>();
  for (const r of pcfRows) {
    byNpi.set(r.npi, { row: r, pcf: r.procedure_volume || null, cdr: null });
  }
  for (const r of cdrRows) {
    const e = byNpi.get(r.npi);
    if (e) e.cdr = r.procedure_volume || null;
    else byNpi.set(r.npi, { row: r, pcf: null, cdr: r.procedure_volume || null });
  }
  return [...byNpi.values()].filter((e) => e.pcf !== null || e.cdr !== null);
}
