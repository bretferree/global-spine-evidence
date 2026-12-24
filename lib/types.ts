// Row shapes returned by the database functions (see sql/002 and sql/004).
// Numbers arrive as JSON numbers; counts that CMS hides are null.

export interface AutocompleteRow {
  npi: string;
  full_name: string;
  first_name: string | null;
  last_name: string | null;
  credentials: string | null;
  city: string | null;
  state_code: string | null;
  zip5: string | null;
  cms_specialty: string | null;
  primary_specialty: string | null;
  lumbar_total: number | null;
  lumbar_ratio: number | null;
  cervical_total: number | null;
  cervical_ratio: number | null;
  match_rank: number | null;
}

export interface SurgeonRowBase {
  npi: string;
  full_name: string;
  credentials: string | null;
  cms_specialty: string | null;
  primary_specialty: string | null;
  facility_name: string | null;
  address_line_1: string | null;
  address_line_2: string | null;
  city: string | null;
  state_code: string | null;
  zip5: string | null;
  phone: string | null;
  distance_miles: number | null;
  spine_region: "lumbar" | "cervical";
  years_min: number | null;
  years_max: number | null;
  total_matching_count: number;
}

export type ResultGroup = "decompression_focused" | "numeric_ratio";

export interface Tab2Row extends SurgeonRowBase {
  result_group: ResultGroup;
  multiyear_ratio: number | null;
  decomp_pct: number | null;
  decomp_volume: number | null;
  fusion_volume: number | null;
  total_volume: number | null;
  cervical_cdr_volume: number | null;
  has_suppressed_years: boolean | null;
  decomp_years_reported: number | null;
  fusion_years_reported: number | null;
  years_both_reported: number | null;
  group_total: number;
}

export interface Tab3Row extends SurgeonRowBase {
  procedure_key: string;
  procedure_label: string;
  procedure_volume: number | null;
  overall_ratio: number | null;
  overall_decomp_pct: number | null;
  overall_region_total: number | null;
  overall_ratio_suppressed: boolean | null;
  overall_has_suppressed_years: boolean | null;
  overall_decomp_years_reported: number | null;
  overall_fusion_years_reported: number | null;
  overall_years_both_reported: number | null;
}

/** One published CPT code count for one surgeon and year (public.surgeon_cpt_yearly). */
export interface CptCodeYearRow {
  npi: string;
  data_year: number;
  hcpcs_cd: string;
  tot_srvcs: number;
}

/** Yearly lumbar and cervical counts per surgeon (public.surgeon_yearly_metrics). */
export interface SurgeonYearlyMetricsRow {
  npi: string;
  data_year: number;
  lumbar_decomp: number | null;
  lumbar_fusion: number | null;
  cervical_decomp: number | null;
  cervical_fusion: number | null;
  cervical_cdr: number | null;
}

export interface RegionSummary {
  total_primary_surgeries: number | null;
  decompression_only: number | null;
  decompression_suppressed: boolean | null;
  fusion: number | null;
  fusion_suppressed: boolean | null;
  acdf_22551?: number | null;
  acdf_suppressed?: boolean | null;
  cervical_cdr_22856?: number | null;
  cervical_cdr_suppressed?: boolean | null;
  decomp_to_fusion_ratio: number | null;
  decomp_pct: number | null;
  has_suppressed_years: boolean | null;
  decomp_years_reported: number | null;
  fusion_years_reported: number | null;
  years_both_reported: number | null;
}

export interface YearlyRow {
  data_year: number;
  lumbar_total: number | null;
  lumbar_decomp: number | null;
  lumbar_decomp_suppressed: boolean | null;
  lumbar_fusion: number | null;
  lumbar_fusion_suppressed: boolean | null;
  lumbar_ratio: number | null;
  lumbar_decomp_pct: number | null;
  lumbar_has_suppressed: boolean | null;
  cervical_total: number | null;
  cervical_decomp: number | null;
  cervical_decomp_suppressed: boolean | null;
  cervical_fusion: number | null;
  cervical_fusion_suppressed: boolean | null;
  cervical_acdf: number | null;
  cervical_acdf_suppressed: boolean | null;
  cervical_cdr: number | null;
  cervical_cdr_suppressed: boolean | null;
  cervical_ratio: number | null;
  cervical_decomp_pct: number | null;
  cervical_has_suppressed: boolean | null;
}

export interface SurgeonProfile {
  surgeon: {
    npi: string;
    first_name: string | null;
    last_name: string | null;
    credentials: string | null;
    full_name: string;
    cms_specialty: string | null;
    primary_specialty: string | null;
    facility_name: string | null;
    address_line_1: string | null;
    address_line_2: string | null;
    city: string | null;
    state_code: string | null;
    zip5: string | null;
    phone: string | null;
  };
  multiyear_summary: {
    years_min: number | null;
    years_max: number | null;
    years_active: number | null;
    lumbar: RegionSummary;
    cervical: RegionSummary;
  };
  yearly: YearlyRow[];
  /** One row per published CPT code per year (CMS leaves out a code in a year with fewer than 11 patients). */
  cpt_breakdown?: CptYearRow[];
}

export interface CptYearRow {
  data_year: number;
  hcpcs_cd: string;
  cpt_group: string;
  tot_srvcs: number | string | null;
  tot_benes: number | null;
}

export interface DataCoverage {
  live_run_id: string | null;
  published_at: string | null;
  years_included: number[];
  surgeon_count: number;
}

export interface VideoRow {
  id: string;
  youtube_id: string;
  title: string;
  summary: string;
  thumbnail_url: string | null;
  episode_number: number | null;
  sort_order: number;
}

export interface AdminVideoRow extends VideoRow {
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface EvidenceRow {
  id: string;
  item_type: "trial" | "guideline" | "review" | "other";
  title: string;
  summary: string;
  source: string;
  source_url: string | null;
  published_on: string;
}

export interface AdminEvidenceRow extends EvidenceRow {
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface NominationRow {
  id: string;
  created_at: string;
  your_name: string;
  your_email: string;
  surgeon_name: string;
  message: string;
  /** Whether the office email went out: pending, sent, failed or not_set_up. */
  email_status?: string | null;
}

export interface RunRow {
  run_id: string;
  status: string;
  started_at: string | null;
  completed_at: string | null;
  published_at: string | null;
  years_included: number[] | null;
  notes: string | null;
}

export interface StagingComparison {
  live_surgeon_count: number;
  staged_surgeon_count: number;
  surgeons_added: number;
  surgeons_removed: number;
  live_surgeons_by_year: Record<string, number>;
  staged_surgeons_by_year: Record<string, number>;
  live_procedure_totals: Record<string, number>;
  staged_procedure_totals: Record<string, number>;
}

export interface RefreshStatus {
  runs: RunRow[];
  live_run_id: string | null;
  staging_run_id: string | null;
  staged_run_id: string | null;
  comparison: StagingComparison | null;
}
