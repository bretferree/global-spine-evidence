import "server-only";
import { cache } from "react";
import { rpc } from "@/lib/db";
import { FALLBACK_YEARS_TEXT } from "@/content/site";
import type {
  AutocompleteRow,
  DataCoverage,
  EvidenceRow,
  RegionYears,
  SurgeonProfile,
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
 * The years CMS published each pooled count in, for the surgeons on one page of results.
 * null when the database could not answer (cards then show the shorter coverage note).
 */
export async function getRegionYears(npis: string[], region: "lumbar" | "cervical"): Promise<Map<string, RegionYears> | null> {
  if (npis.length === 0) return new Map();
  try {
    const rows = (await rpc<RegionYears[] | null>("get_region_years", { p_npis: npis, p_region: region })) ?? [];
    return new Map(rows.map((r) => [r.npi, { ...r, decomp_years: (r.decomp_years ?? []).map(Number), fusion_years: (r.fusion_years ?? []).map(Number) }]));
  } catch {
    return null;
  }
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

/** Records whether the office email for a nomination went out. Never throws. */
export async function recordNominationEmail(id: string, status: "sent" | "failed" | "not_set_up"): Promise<void> {
  try {
    await rpc("record_nomination_email", { p_id: id, p_status: status });
  } catch {
    /* the nomination is saved either way; the admin page then shows its email as not confirmed */
  }
}

export async function submitNomination(args: {
  yourName: string;
  yourEmail: string;
  surgeonName: string;
  message: string;
}): Promise<string> {
  return await rpc<string>("submit_nomination", {
    p_your_name: args.yourName,
    p_your_email: args.yourEmail,
    p_surgeon_name: args.surgeonName,
    p_message: args.message,
  });
}
