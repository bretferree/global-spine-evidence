// Pure list building for the Phase 3 searches (December 19, 2026). No I/O, so the unit tests can run it.
//
// - Surgeons With High Procedure Counts, single-code choices (63030, 63047): the surgeons its group's
//   search returns (Lumbar Decompression Without Fusion), each with the published count of that one
//   code added up over the years CMS published it, highest first, then distance.
// - Find Motion-Preserving Surgeons Near You, neck: every surgeon within the distance with a published
//   posterior cervical decompression count (63020, 63045, 63001, 63015) or cervical disc replacement
//   count (22856), by the two counts added together, highest first, then distance.

import type { CptCodeYearRow, Tab3Row } from "@/lib/types";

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

export interface NeckEntry {
  /** The surgeon's row from either neck procedure search (address, distance, overall cervical counts). */
  row: Tab3Row;
  /** Published posterior cervical decompressions (63020, 63045, 63001, 63015), or null when CMS published none. */
  pcf: number | null;
  /** Published cervical disc replacements (22856), or null when CMS published none. */
  cdr: number | null;
  combined: number;
}

/**
 * The neck list from the two procedure searches (Posterior Cervical Foraminotomy / Decompression and
 * Cervical Disc Replacement) for the same ZIP code and distance: one entry per surgeon, both counts,
 * sorted by the combined count, highest first, then distance. With numericOnly, only surgeons with a
 * published cervical fusion count in at least one year are kept. The website always passes false.
 */
export function combineNeckRows(
  pcfRows: readonly Tab3Row[],
  cdrRows: readonly Tab3Row[],
  numericOnly: boolean,
): NeckEntry[] {
  const byNpi = new Map<string, NeckEntry>();
  for (const r of pcfRows) {
    byNpi.set(r.npi, { row: r, pcf: r.procedure_volume ?? null, cdr: null, combined: 0 });
  }
  for (const r of cdrRows) {
    const e = byNpi.get(r.npi);
    if (e) e.cdr = r.procedure_volume ?? null;
    else byNpi.set(r.npi, { row: r, pcf: null, cdr: r.procedure_volume ?? null, combined: 0 });
  }
  const out: NeckEntry[] = [];
  for (const e of byNpi.values()) {
    e.combined = (e.pcf ?? 0) + (e.cdr ?? 0);
    if (e.combined <= 0) continue;
    if (numericOnly && !((e.row.overall_fusion_years_reported ?? 0) > 0)) continue;
    out.push(e);
  }
  out.sort((a, b) =>
    compareVolumeThenDistance(
      { volume: a.combined, distance_miles: a.row.distance_miles, npi: a.row.npi },
      { volume: b.combined, distance_miles: b.row.distance_miles, npi: b.row.npi },
    ),
  );
  return out;
}
