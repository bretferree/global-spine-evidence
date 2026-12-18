// Number, ratio and text formatting for visible copy. No dashes in output text.

export const SUPPRESSED_SHORT = "<11";
export const SUPPRESSED_LONG = "fewer than 11";
export const NOT_AVAILABLE = "N/A";

/** A count. null means CMS hid it (fewer than 11 patients). */
export function formatCount(value: number | null | undefined, style: "short" | "long" = "short"): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return style === "long" ? SUPPRESSED_LONG : SUPPRESSED_SHORT;
  }
  return Math.round(value).toLocaleString("en-US");
}

export const NOT_PUBLISHED = "Not published by CMS";

/**
 * A count pooled over several years. null means CMS published no count for it in any
 * year: each code was under 11 patients every year (or zero), so the pooled number is
 * not known and "fewer than 11" would not be true of it.
 */
export function formatPooledCount(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return NOT_PUBLISHED;
  return Math.round(value).toLocaleString("en-US");
}

export const NOT_PUBLISHED_SHORT = "Not published";

/**
 * A yearly total in a year-by-year table. null means CMS published neither count in the
 * group that year; "<11" would wrongly suggest the whole group was under 11 patients.
 */
export function formatYearTotal(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return NOT_PUBLISHED_SHORT;
  return Math.round(value).toLocaleString("en-US");
}

/** A count in an admin table, where a missing value is shown as N/A. */
export function formatTotal(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return NOT_AVAILABLE;
  return Math.round(value).toLocaleString("en-US");
}

/** The exact ratio from two counts; null when either is missing or the fusion count is 0. */
export function ratioFromCounts(decomp: number | null | undefined, fusion: number | null | undefined): number | null {
  if (decomp == null || fusion == null || Number.isNaN(decomp) || Number.isNaN(fusion) || fusion <= 0) return null;
  return decomp / fusion;
}

const RATIO_THRESHOLDS = [3, 1.5];

/**
 * Ratio shown as "4.2 : 1". null (a count was not published) is "N/A". Pass the exact
 * ratio (ratioFromCounts), not one rounded already: more decimals are shown when one
 * decimal would hide that a ratio is above a search threshold (604 / 201 is "3.005 : 1",
 * not "3.0 : 1") or would show a small ratio as zero.
 */
export function formatRatio(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return NOT_AVAILABLE;
  let digits = 1;
  while (digits < 4) {
    const shown = Number(value.toFixed(digits));
    const hidesThreshold = RATIO_THRESHOLDS.some((t) => value > t && shown <= t);
    const hidesValue = value > 0 && shown === 0;
    if (!hidesThreshold && !hidesValue) break;
    digits += 1;
  }
  return `${value.toFixed(digits)} : 1`;
}

/** Percent such as "78.5%". null is "N/A". */
export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return NOT_AVAILABLE;
  return `${value.toFixed(1)}%`;
}

export function formatDistance(miles: number | null | undefined): string {
  if (miles === null || miles === undefined || Number.isNaN(miles)) return NOT_AVAILABLE;
  return `${miles.toFixed(1)} ${miles === 1 ? "mile" : "miles"}`;
}

/** "tel:" href from a phone string. Returns null if no usable digits. */
export function telHref(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `tel:+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `tel:+${digits}`;
  return digits.length >= 7 ? `tel:${digits}` : null;
}

/** The single address line for a result row. */
export function formatAddress(parts: {
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  state_code?: string | null;
  zip5?: string | null;
}): string {
  const street = [parts.address_line_1, parts.address_line_2].filter(Boolean).join(", ");
  const cityState = [parts.city, parts.state_code].filter(Boolean).join(", ");
  const place = [cityState, parts.zip5].filter(Boolean).join(" ");
  return [street, place].filter(Boolean).join(", ");
}

export interface CoverageInput {
  years_min?: number | null;
  years_max?: number | null;
  decomp_years_reported?: number | null;
  fusion_years_reported?: number | null;
  /** The years CMS published each count in. When given, the note lists them. */
  decomp_years?: readonly number[] | null;
  fusion_years?: readonly number[] | null;
  /**
   * What the sentence for counts with no shared year names. Beside a ratio (the
   * search cards) it is "this ratio", the default; the profile summary shows no
   * ratio, so it passes "the percentage above".
   */
  compared?: string | null;
}

export const PRIVACY_SENTENCE = "CMS leaves out a procedure code for a year when fewer than 11 patients had it, to protect their privacy.";

/** [2019, 2020, 2021, 2023] as "2019 to 2021 and 2023". */
export function formatYears(years: readonly number[]): string {
  const sorted = Array.from(new Set(years.filter((y) => Number.isFinite(y)))).sort((a, b) => a - b);
  const runs: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i <= sorted.length; i += 1) {
    const y = sorted[i];
    if (y === prev + 1) {
      prev = y;
      continue;
    }
    if (start !== undefined) {
      if (start === prev) runs.push(String(start));
      else if (prev === start + 1) runs.push(String(start), String(prev));
      else runs.push(`${start} to ${prev}`);
    }
    start = y;
    prev = y;
  }
  if (runs.length <= 1) return runs[0] ?? "";
  return `${runs.slice(0, -1).join(", ")} and ${runs[runs.length - 1]}`;
}

/**
 * Coverage note shown beside a pooled ratio (Dr. Ferree's choice of Dec 14: keep the
 * pooled ratio, say which years were included and that CMS hides small yearly counts).
 * "Years included: decompressions 2019 to 2024; fusions 2020 to 2024. CMS leaves out ..."
 * When the two counts share no year, the note says so.
 */
export function coverageNote(input: CoverageInput): string {
  const { decomp_years: dy, fusion_years: fy } = input;
  if (dy && fy) {
    const d = dy.length > 0 ? formatYears(dy) : "none published";
    const f = fy.length > 0 ? formatYears(fy) : "none published";
    const shared = dy.some((y) => fy.includes(y));
    const compared = input.compared ?? "this ratio";
    const apart = dy.length > 0 && fy.length > 0 && !shared ? ` No year has both counts, so ${compared} compares different years.` : "";
    return `Years included: decompressions ${d}; fusions ${f}.${apart} ${PRIVACY_SENTENCE}`;
  }
  const { years_min: min, years_max: max, decomp_years_reported: d, fusion_years_reported: f } = input;
  if (min == null || max == null) return PRIVACY_SENTENCE;
  const span = max - min + 1;
  const range = min === max ? `Counts are from ${min}.` : `Counts pooled from ${min} to ${max}.`;
  if (d == null || f == null) return `${range} ${PRIVACY_SENTENCE}`;
  return `${range} Decompression counts published in ${d} of ${span} ${plural(span, "year")}, fusion counts in ${f} of ${span}. ${PRIVACY_SENTENCE}`;
}

function plural(n: number, word: string): string {
  return n === 1 ? word : `${word}s`;
}

/** "1 result" / "12 results". */
export function resultCountText(count: number): string {
  return `${count.toLocaleString("en-US")} ${count === 1 ? "result" : "results"}`;
}

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

/** "2024-03-01" or an ISO timestamp to "March 1, 2024" (UTC, so the day never shifts). */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!m) return value;
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${month} ${Number(m[3])}, ${m[1]}` : value;
}

/** An ISO timestamp as "2026-12-14 15:01 UTC". */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const iso = d.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

/** Signed difference such as "+12", "-3" or "0". */
export function formatChange(live: number | null | undefined, staged: number | null | undefined): string {
  if (live == null || staged == null) return NOT_AVAILABLE;
  const diff = staged - live;
  if (diff === 0) return "0";
  return `${diff > 0 ? "+" : "-"}${Math.abs(diff).toLocaleString("en-US")}`;
}
