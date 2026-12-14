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

/** A total that is always known (sum of published counts). */
export function formatTotal(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return NOT_AVAILABLE;
  return Math.round(value).toLocaleString("en-US");
}

/** Ratio shown as "4.2 : 1". null (a count was suppressed) is "N/A". */
export function formatRatio(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return NOT_AVAILABLE;
  let digits = 1;
  // A ratio just above a search threshold must not be displayed as the threshold itself.
  const oneDecimal = value.toFixed(1);
  if ((value > 3 && oneDecimal === "3.0") || (value > 1.5 && oneDecimal === "1.5")) digits = 2;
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

/** Replace any em or en dash in text from outside sources (house style: none in visible text). */
export function noDashes(text: string): string {
  return text.replace(/\s*[–—]\s*/g, ", ");
}

export interface CoverageInput {
  years_min?: number | null;
  years_max?: number | null;
  decomp_years_reported?: number | null;
  fusion_years_reported?: number | null;
}

/**
 * Coverage note shown under counts.
 * "Counts pooled from 2019 to 2024. Decompression counts published in 6 of 6 years,
 *  fusion counts in 3 of 6. CMS hides any count under 11 patients for privacy."
 */
export function coverageNote(input: CoverageInput): string {
  const { years_min: min, years_max: max, decomp_years_reported: d, fusion_years_reported: f } = input;
  const hidden = "CMS hides any count under 11 patients for privacy.";
  if (min == null || max == null) return hidden;
  const span = max - min + 1;
  const range = min === max ? `Counts are from ${min}.` : `Counts pooled from ${min} to ${max}.`;
  if (d == null || f == null) return `${range} ${hidden}`;
  return `${range} Decompression counts published in ${d} of ${span} ${plural(span, "year")}, fusion counts in ${f} of ${span}. ${hidden}`;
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
