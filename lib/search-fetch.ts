// Pure pagination and completeness helpers for search data fetching (no I/O, unit tested).

import { normalizeNpis } from "@/lib/db/localpg-sql";
import type { SurgeonYearlyMetricsRow } from "@/lib/types";

export interface Tab2PageRow {
  npi: string;
  total_matching_count?: number | null;
}

/**
 * Collect every page of Tab 2 search candidates without a silent truncation cap.
 * Adapts to the actual server page size and fails if the full reported count cannot be loaded.
 */
export async function collectAllTab2Pages<T extends Tab2PageRow>(
  fetchPage: (limit: number, offset: number) => Promise<T[]>,
  pageLimit = 500,
  concurrency = 4,
): Promise<T[]> {
  const first = await fetchPage(pageLimit, 0);
  if (first.length === 0) return [];

  const expectedTotal = Number(first[0].total_matching_count ?? first.length);
  const byNpi = new Map<string, T>();
  for (const row of first) {
    if (!byNpi.has(row.npi)) byNpi.set(row.npi, row);
  }

  if (byNpi.size < expectedTotal) {
    const step = first.length;
    const offsets: number[] = [];
    for (let offset = step; offset < expectedTotal; offset += step) {
      offsets.push(offset);
    }
    const waveSize = Math.max(1, concurrency);
    for (let i = 0; i < offsets.length; i += waveSize) {
      const wave = offsets.slice(i, i + waveSize);
      const batches = await Promise.all(wave.map((offset) => fetchPage(pageLimit, offset)));
      for (const batch of batches) {
        for (const row of batch) {
          if (!byNpi.has(row.npi)) byNpi.set(row.npi, row);
        }
      }
    }
  }

  if (byNpi.size < expectedTotal) {
    throw new Error(
      `Incomplete Tab 2 search results: expected ${expectedTotal} surgeons, received ${byNpi.size}.`,
    );
  }

  return [...byNpi.values()];
}

/**
 * Call fn for every item, at most `size` calls at a time (one wave after another), and return the
 * results in the order of the items. Keeps a long list of database reads from all starting at once.
 */
export async function mapInWaves<T, R>(
  items: readonly T[],
  size: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const waveSize = Math.max(1, Math.floor(size));
  const out: R[] = [];
  for (let i = 0; i < items.length; i += waveSize) {
    out.push(...(await Promise.all(items.slice(i, i + waveSize).map(fn))));
  }
  return out;
}

export interface CountedPage<T> {
  rows: T[];
  count: number | null;
}

/**
 * Collect every page of a counted PostgREST range query, stepping by the actual received
 * batch size so a lower server row limit never silently truncates results.
 */
export async function collectAllYearlyMetricPages<T>(
  fetchPage: (offset: number, pageSize: number) => Promise<CountedPage<T>>,
  pageSize = 1000,
): Promise<T[]> {
  const out: T[] = [];
  let offset = 0;
  let expectedCount: number | null = null;

  for (;;) {
    const { rows, count } = await fetchPage(offset, pageSize);
    if (typeof count === "number" && expectedCount === null) {
      expectedCount = count;
    }
    out.push(...rows);
    if (rows.length === 0) break;
    offset += rows.length;
    if (expectedCount !== null) {
      if (out.length >= expectedCount) break;
    } else if (rows.length < pageSize) {
      break;
    }
  }

  if (expectedCount !== null && out.length < expectedCount) {
    throw new Error(
      `Incomplete yearly metrics response: expected ${expectedCount} rows, received ${out.length}.`,
    );
  }

  return out;
}

/**
 * Group yearly metrics by NPI (oldest year first) and verify every requested NPI is present.
 * Missing records indicate a truncated or failed fetch and throw rather than falling back to
 * an empty array.
 */
export function groupAndVerifyYearlyMetrics(
  requestedNpis: readonly string[],
  rows: readonly SurgeonYearlyMetricsRow[],
): Map<string, SurgeonYearlyMetricsRow[]> {
  const requested = normalizeNpis(requestedNpis);
  const byNpi = new Map<string, SurgeonYearlyMetricsRow[]>();
  if (requested.length === 0) return byNpi;

  for (const r of rows) {
    const list = byNpi.get(r.npi) ?? [];
    list.push({
      npi: r.npi,
      data_year: Number(r.data_year),
      lumbar_decomp: r.lumbar_decomp == null ? null : Number(r.lumbar_decomp),
      lumbar_fusion: r.lumbar_fusion == null ? null : Number(r.lumbar_fusion),
      cervical_decomp: r.cervical_decomp == null ? null : Number(r.cervical_decomp),
      cervical_fusion: r.cervical_fusion == null ? null : Number(r.cervical_fusion),
      cervical_cdr: r.cervical_cdr == null ? null : Number(r.cervical_cdr),
    });
    byNpi.set(r.npi, list);
  }

  const missing = requested.filter((npi) => {
    const list = byNpi.get(npi);
    return !list || list.length === 0;
  });
  if (missing.length > 0) {
    throw new Error(`Missing yearly metrics for ${missing.length} surgeon(s).`);
  }

  for (const list of byNpi.values()) {
    list.sort((a, b) => a.data_year - b.data_year);
  }

  return byNpi;
}
