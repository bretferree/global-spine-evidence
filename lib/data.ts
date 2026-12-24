import "server-only";
import { cache } from "react";
import { fetchCptCodeRows, fetchYearlyMetrics, rpc } from "@/lib/db";
import { regionBadge, type Region, type RegionBadge } from "@/lib/bounds";
import { collectAllTab2Pages, groupAndVerifyYearlyMetrics } from "@/lib/search-fetch";
import { sumCodeTotals, type CodeTotal } from "@/lib/search-build";
import { FALLBACK_YEARS_TEXT } from "@/content/site";
import type {
  AutocompleteRow,
  DataCoverage,
  EvidenceRow,
  SurgeonProfile,
  SurgeonYearlyMetricsRow,
  Tab2Row,
  Tab3Row,
  VideoRow,
} from "@/lib/types";

export async function searchAutocomplete(query: string, limit = 15): Promise<AutocompleteRow[]> {
  const rows = await rpc<AutocompleteRow[] | null>("search_surgeons_autocomplete", { p_query: query, p_limit: limit });
  return rows ?? [];
}

export const getSurgeonProfile = cache(async (npi: string): Promise<SurgeonProfile | null> => {
  return await rpc<SurgeonProfile | null>("get_surgeon_profile", { p_npi: npi });
});

export async function searchTab2(args: {
  zip5: string;
  radius: number;
  region: "lumbar" | "cervical";
  numericOnly: boolean;
  limit: number;
  offset: number;
}): Promise<Tab2Row[]> {
  const rows = await rpc<Tab2Row[] | null>("search_tab2_surgeons", {
    p_zip5: args.zip5,
    p_radius_miles: args.radius,
    p_region: args.region,
    p_numeric_only: args.numericOnly,
    p_limit: args.limit,
    p_offset: args.offset,
  });
  return rows ?? [];
}

const TAB2_RPC_PAGE_LIMIT = 500;

/**
 * Fetch every surgeon matching Tab 2's radius and qualification list so the page can compute
 * profile-identical bounds/badges and sort Motion-Preserving Focus first across all pages.
 * Most searches fit in one 500-row RPC call; larger results page automatically and fail if
 * the full reported count cannot be loaded.
 */
export async function searchTab2All(args: {
  zip5: string;
  radius: number;
  region: "lumbar" | "cervical";
  numericOnly: boolean;
}): Promise<Tab2Row[]> {
  return await collectAllTab2Pages(
    (limit, offset) => searchTab2({ ...args, limit, offset }),
    TAB2_RPC_PAGE_LIMIT,
  );
}

export async function searchTab3(args: {
  zip5: string;
  radius: number;
  procedure: string;
  limit: number;
  offset: number;
}): Promise<Tab3Row[]> {
  const rows = await rpc<Tab3Row[] | null>("search_highest_volume_by_procedure", {
    p_zip5: args.zip5,
    p_radius_miles: args.radius,
    p_procedure: args.procedure,
    p_limit: args.limit,
    p_offset: args.offset,
  });
  return rows ?? [];
}

/**
 * Every row of one Tab 3 database search (all pages), for lists the page sorts itself: the neck list of
 * Surgical Judgment Near You and the single-code procedure choices. Fails if the full
 * reported count cannot be loaded.
 */
export async function searchTab3All(args: { zip5: string; radius: number; procedure: string }): Promise<Tab3Row[]> {
  return await collectAllTab2Pages(
    (limit, offset) => searchTab3({ ...args, limit, offset }),
    TAB2_RPC_PAGE_LIMIT,
  );
}

/** Each surgeon's published total for one CPT code, among the given surgeons (no entry when CMS published none). */
export async function getCodeTotalsByNpi(npis: readonly string[], code: string): Promise<Map<string, CodeTotal>> {
  if (npis.length === 0) return new Map<string, CodeTotal>();
  return sumCodeTotals(await fetchCptCodeRows(npis, code), code);
}

/**
 * Is the ZIP code in the ZIP table? null when the database could not say (the page then
 * shows the ordinary "no surgeons found" text).
 */
export async function zipIsKnown(zip5: string): Promise<boolean | null> {
  try {
    return (await rpc<boolean | null>("zip_is_known", { p_zip5: zip5 })) === true;
  } catch {
    return null;
  }
}

/**
 * Yearly lumbar and cervical counts from public.surgeon_yearly_metrics for a set of NPIs,
 * grouped by NPI and ordered oldest year first, matching get_surgeon_profile().yearly.
 * Verifies every requested NPI has yearly rows so a truncated fetch fails cleanly.
 */
export async function getYearlyMetricsByNpi(
  npis: readonly string[],
): Promise<Map<string, SurgeonYearlyMetricsRow[]>> {
  if (npis.length === 0) return new Map<string, SurgeonYearlyMetricsRow[]>();
  const rows = await fetchYearlyMetrics(npis);
  return groupAndVerifyYearlyMetrics(npis, rows);
}

/**
 * Each surgeon with their badge for one spine region, worked out from the same yearly rows as the
 * surgeon page. Fails when a surgeon's yearly rows are missing, so no card can show a wrong badge.
 */
export async function withRegionBadges<T extends { row: { npi: string } }>(
  surgeons: readonly T[],
  region: Region,
): Promise<(T & { badge: RegionBadge })[]> {
  const yearlyByNpi = await getYearlyMetricsByNpi(surgeons.map((s) => s.row.npi));
  return surgeons.map((s) => {
    const yearly = yearlyByNpi.get(s.row.npi);
    if (!yearly || yearly.length === 0) throw new Error(`Missing yearly metrics for surgeon ${s.row.npi}.`);
    return { ...s, badge: regionBadge(yearly, region) };
  });
}

/** Never throws: the footer must still render if the database is slow or unreachable. */
export async function getDataCoverage(): Promise<DataCoverage | null> {
  try {
    return await rpc<DataCoverage | null>("get_data_coverage");
  } catch {
    return null;
  }
}

/** "2019 to 2024" from the live years. */
export function yearsText(coverage: DataCoverage | null): string {
  const years = (coverage?.years_included ?? []).filter((y) => Number.isFinite(y));
  if (years.length === 0) return FALLBACK_YEARS_TEXT;
  const min = Math.min(...years);
  const max = Math.max(...years);
  return min === max ? String(min) : `${min} to ${max}`;
}

export async function listVideos(): Promise<VideoRow[]> {
  return (await rpc<VideoRow[] | null>("list_site_videos")) ?? [];
}

export async function listEvidence(): Promise<EvidenceRow[]> {
  return (await rpc<EvidenceRow[] | null>("list_evidence_items")) ?? [];
}

