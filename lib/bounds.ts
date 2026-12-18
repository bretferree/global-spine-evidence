// Multi-year bounds, ratio wording and practice pattern badges for the surgeon page
// (Phase 2 specification, Dr. Ferree, December 17, 2026; bounds at 10 for each hidden year,
// December 18, 2026). Pure functions: no database, no React, so the unit tests can run them.
//
// An active year is a year in which CMS published any spine count for the surgeon (a row in
// surgeon_yearly_metrics). In an active year a category with no published count is "<11":
// it adds 0 to the minimum and 10 to the maximum. Each spine region is worked out on its own.

import { BADGE_SUBLABELS, type BadgeKind } from "@/content/profile";
import { formatYears } from "@/lib/format";
import type { CptYearRow, YearlyRow } from "@/lib/types";

export type Region = "lumbar" | "cervical";

export interface YearCounts {
  year: number;
  decomp: number | null;
  fusion: number | null;
}

export interface Bounds {
  /** The active years, oldest first. */
  years: number[];
  dMin: number;
  dMax: number;
  fMin: number;
  fMax: number;
  /** The active years in which CMS hid each count. */
  dHidden: number[];
  fHidden: number[];
  /** The counts year by year, oldest first (null where hidden). */
  rows: YearCounts[];
}

/** Each hidden year adds this many at most (Dr. Ferree, December 18: 10 per hidden year, not per code). */
export const HIDDEN_YEAR_MAX = 10;

const known = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);

/** The region's counts from the profile's yearly rows, oldest first. Every row is an active year. */
export function regionYearCounts(yearly: readonly YearlyRow[], region: Region): YearCounts[] {
  return yearly
    .map((y) => ({
      year: y.data_year,
      decomp: region === "lumbar" ? (y.lumbar_decomp ?? null) : (y.cervical_decomp ?? null),
      fusion: region === "lumbar" ? (y.lumbar_fusion ?? null) : (y.cervical_fusion ?? null),
    }))
    .sort((a, b) => a.year - b.year);
}

export function computeBounds(rows: readonly YearCounts[]): Bounds {
  const sorted = [...rows].sort((a, b) => a.year - b.year);
  const b: Bounds = { years: [], dMin: 0, dMax: 0, fMin: 0, fMax: 0, dHidden: [], fHidden: [], rows: sorted };
  for (const r of sorted) {
    b.years.push(r.year);
    if (known(r.decomp)) {
      b.dMin += r.decomp;
      b.dMax += r.decomp;
    } else {
      b.dMax += HIDDEN_YEAR_MAX;
      b.dHidden.push(r.year);
    }
    if (known(r.fusion)) {
      b.fMin += r.fusion;
      b.fMax += r.fusion;
    } else {
      b.fMax += HIDDEN_YEAR_MAX;
      b.fHidden.push(r.year);
    }
  }
  return b;
}

// ---------------------------------------------------------------- ratio wording

export type RatioKind = "exact" | "at_least" | "at_most" | "range" | "not_calculated" | "none";

export interface RatioDisplay {
  kind: RatioKind;
  /** The lower and upper ends (equal for an exact ratio; null when there is none). */
  low: number | null;
  high: number | null;
  text: string;
}

/** The badge thresholds a shown ratio must never appear to cross by rounding. */
const THRESHOLDS = [3, 2, 1.5];

/**
 * A ratio value with the given number of decimals (one for an exact ratio or a floor, two for a
 * ceiling or a range, as the specification writes them). More decimals are used when rounding
 * would make the value look as if it crossed a badge threshold (2.97 is "2.97", not "3.0") or
 * would show a ratio above zero as zero.
 */
export function formatRatioValue(value: number, minDigits: 1 | 2): string {
  let digits: number = minDigits;
  while (digits < 4) {
    const shown = Number(value.toFixed(digits));
    const crosses = THRESHOLDS.some((t) => (value < t && shown >= t) || (value > t && shown <= t));
    const hidesValue = value > 0 && shown === 0;
    if (!crosses && !hidesValue) break;
    digits += 1;
  }
  return value.toFixed(digits);
}

/** The specification's ratio display rules, applied to one set of bounds (several years or one). */
export function ratioDisplay(b: Bounds): RatioDisplay {
  if (b.years.length === 0) return { kind: "none", low: null, high: null, text: "Not calculated" };
  const { dMin, dMax, fMin, fMax } = b;
  if (dMin === 0 && fMin === 0) {
    return { kind: "not_calculated", low: null, high: null, text: "Not calculated (<11 in both categories)" };
  }
  if (dMin === dMax && fMin === fMax && dMin > 0 && fMin > 0) {
    const r = dMin / fMin;
    return { kind: "exact", low: r, high: r, text: `${formatRatioValue(r, 1)} : 1` };
  }
  if (fMin === 0) {
    const r = dMin / fMax;
    return { kind: "at_least", low: r, high: null, text: `At least ${formatRatioValue(r, 1)} : 1` };
  }
  if (dMin === 0) {
    const r = dMax / fMin;
    return { kind: "at_most", low: null, high: r, text: `At most ${formatRatioValue(r, 2)} : 1` };
  }
  const low = dMin / fMax;
  const high = dMax / fMin;
  return {
    kind: "range",
    low,
    high,
    text: `${formatRatioValue(low, 2)} : 1 to ${formatRatioValue(high, 2)} : 1`,
  };
}

/** One year's ratio for the year-by-year table, by the same rules. */
export function yearRatioText(row: YearCounts): string {
  const d = ratioDisplay(computeBounds([row]));
  return d.kind === "not_calculated" ? "Not calculated" : d.text;
}

// ---------------------------------------------------------------- badges

export interface Badge {
  kind: BadgeKind;
  sublabel: string;
}

/** The practice pattern badge, rules evaluated top to bottom as the specification lists them. */
export function practiceBadge(b: Bounds): Badge {
  const { dMin, dMax, fMin, fMax } = b;
  const floor = fMax > 0 ? dMin / fMax : null;
  const exact = dMin === dMax && fMin === fMax;
  if (dMin === 0 && fMin === 0) return { kind: "low_volume", sublabel: BADGE_SUBLABELS.low_volume };
  if (floor !== null && floor >= 3.0) {
    return { kind: "motion_preserving", sublabel: BADGE_SUBLABELS.motion_preserving_ratio };
  }
  if (floor !== null && dMin >= 60 && fMin === 0 && floor >= 2.0) {
    return { kind: "motion_preserving", sublabel: BADGE_SUBLABELS.motion_preserving_floor(formatRatioValue(floor, 1)) };
  }
  if (floor !== null && floor >= 1.5) {
    return { kind: "balanced", sublabel: exact ? BADGE_SUBLABELS.balanced_ratio : BADGE_SUBLABELS.balanced_ratio_bounded };
  }
  if (floor !== null && dMin >= 30 && fMin === 0) {
    return { kind: "balanced", sublabel: BADGE_SUBLABELS.balanced_floor(formatRatioValue(floor, 1)) };
  }
  if (fMin > 0 && dMax / fMin < 1.5) return { kind: "fusion_heavy", sublabel: BADGE_SUBLABELS.fusion_heavy };
  return { kind: "unclassified", sublabel: BADGE_SUBLABELS.unclassified };
}

// ---------------------------------------------------------------- bars

export interface BarWidths {
  /** Percent of the bar's full width, 5 to 100. */
  decomp: number;
  fusion: number;
}

/** The minimum width for a count hidden in every year (the specification's 5% sliver). */
export const SLIVER = 5;

/**
 * Side-by-side bars: the larger count is 100% wide, the smaller one in proportion, and a count
 * hidden in every year is a 5% sliver. A count hidden in only some years is drawn at the middle
 * of its range.
 */
export function barWidths(b: Bounds): BarWidths {
  const d = b.dMin === 0 ? null : (b.dMin + b.dMax) / 2;
  const f = b.fMin === 0 ? null : (b.fMin + b.fMax) / 2;
  if (d === null && f === null) return { decomp: SLIVER, fusion: SLIVER };
  if (d === null) return { decomp: SLIVER, fusion: 100 };
  if (f === null) return { decomp: 100, fusion: SLIVER };
  const max = Math.max(d, f);
  const pct = (v: number) => Math.max(SLIVER, Math.round((v / max) * 100));
  return { decomp: pct(d), fusion: pct(f) };
}

const count = (n: number) => Math.round(n).toLocaleString("en-US");

/** "194", or "63 to 73" when some years were hidden. */
export function totalText(min: number, max: number): string {
  return min === max ? count(min) : `${count(min)} to ${count(max)}`;
}

/** The text beside a bar: "194 (55, 42, 24, 32, 24, 17)" or "<11 every year (0 to 10 per year)". */
export function barText(b: Bounds, which: "decomp" | "fusion"): string {
  const min = which === "decomp" ? b.dMin : b.fMin;
  const max = which === "decomp" ? b.dMax : b.fMax;
  if (b.years.length === 0) return "No Medicare years";
  if (min === 0) {
    return b.years.length === 1 ? "<11 (0 to 10)" : "<11 every year (0 to 10 per year)";
  }
  const perYear = b.rows.map((r) => {
    const v = which === "decomp" ? r.decomp : r.fusion;
    return known(v) ? count(v) : "<11";
  });
  return `${totalText(min, max)} (${perYear.join(", ")})`;
}

// ---------------------------------------------------------------- plain-English summary

export function yearSpan(b: Bounds): string {
  if (b.years.length === 0) return "";
  const first = b.years[0];
  const last = b.years[b.years.length - 1];
  return first === last ? String(first) : `${first} to ${last}`;
}

/** "Dr. Ferree" from the surgeon's last name, or "this surgeon" when there is none (it is used mid-sentence). */
export function surgeonRef(lastName: string | null | undefined): string {
  const name = (lastName ?? "").trim();
  return name ? `Dr. ${name}` : "this surgeon";
}

function hiddenClause(b: Bounds): string {
  const parts: string[] = [];
  const all = b.years.length;
  if (b.dHidden.length > 0 && b.dHidden.length < all) parts.push(`decompressions were fewer than 11 in ${formatYears(b.dHidden)}`);
  if (b.fHidden.length > 0 && b.fHidden.length < all) parts.push(`fusions were fewer than 11 in ${formatYears(b.fHidden)}`);
  if (parts.length === 0) return "";
  const hiddenYears = b.dHidden.length + b.fHidden.length;
  return ` (${parts.join(", and ")}, ${hiddenYears === 1 ? "counted as 0 to 10 that year" : "each counted as 0 to 10 for that year"})`;
}

/** ", meaning about 2 fusions for every decompression without fusion" when fusions clearly outnumber. */
function fusionsPerDecompClause(display: RatioDisplay): string {
  const high = display.high;
  if (high === null || high >= 0.67) return "";
  const mid = display.low !== null ? (display.low + high) / 2 : high;
  if (mid <= 0) return "";
  const n = Math.round(1 / mid);
  return n >= 2 ? `, meaning about ${n} fusions for every decompression without fusion` : "";
}

/**
 * The 1 to 2 sentence summary under each region's heading (Dr. Ferree's example cards): the
 * totals, the privacy explanation where CMS hid a count, and the exact ratio, floor or range.
 */
export function plainSummary(b: Bounds, region: Region, who: string): string {
  if (b.years.length === 0) return `CMS published no Original Medicare spine counts for ${who}.`;
  const span = yearSpan(b);
  const area = region === "lumbar" ? "lumbar" : "cervical";
  const every = b.years.length === 1 ? "that year" : "every year";
  const display = ratioDisplay(b);
  const ratio = display.text.replace(/^At (least|most) /, "");
  const benchmark =
    region === "lumbar" && display.low !== null && display.low > 3.0 ? ", above the 3.0 : 1 Scandinavian benchmark" : "";
  const intro = `In Original Medicare (${span}), ${who}`;

  switch (display.kind) {
    case "not_calculated":
      return `${intro} had fewer than 11 ${area} decompressions without fusion and fewer than 11 ${area} fusions in ${every}, so CMS hid both counts to protect patient privacy and no ratio can be calculated.`;
    case "exact":
      return `${intro} performed ${totalText(b.dMin, b.dMax)} ${area} decompressions without fusion and ${totalText(b.fMin, b.fMax)} ${area} fusions. That is a decompression-to-fusion ratio of ${ratio}${benchmark}${fusionsPerDecompClause(display)}.`;
    case "at_least":
      return `${intro} performed ${totalText(b.dMin, b.dMax)} ${area} decompressions without fusion${hiddenClause(b)} and fewer than 11 ${area} fusions in ${every} (hidden by CMS to protect patient privacy). Even assuming 10 fusions in ${every}${b.years.length > 1 ? ` (${count(b.fMax)} in total)` : ""}, the decompression-to-fusion ratio is at least ${ratio}, and likely higher${benchmark}.`;
    case "at_most":
      return `${intro} performed ${totalText(b.fMin, b.fMax)} ${area} fusions${hiddenClause(b)} and fewer than 11 ${area} decompressions without fusion in ${every} (hidden by CMS to protect patient privacy). Even assuming 10 decompressions in ${every}${b.years.length > 1 ? ` (${count(b.dMax)} in total)` : ""}, the decompression-to-fusion ratio is at most ${ratio}${fusionsPerDecompClause(display)}.`;
    case "range":
      return `${intro} performed ${totalText(b.dMin, b.dMax)} ${area} decompressions without fusion and ${totalText(b.fMin, b.fMax)} ${area} fusions${hiddenClause(b)}. That puts the decompression-to-fusion ratio between ${display.text.replace(" to ", " and ")}${benchmark}${fusionsPerDecompClause(display)}.`;
    default:
      return `${intro}: no ratio can be calculated.`;
  }
}

/** The qualifier after the ratio line, as on Dr. Ferree's example cards. */
export function ratioQualifier(kind: RatioKind): string {
  switch (kind) {
    case "at_least":
      return "Minimum possible floor";
    case "at_most":
      return "Maximum possible";
    case "range":
      return "Lowest to highest possible";
    default:
      return "";
  }
}

// ---------------------------------------------------------------------------------------------
// Top procedures: each CPT code's published count, added up over the years CMS published it.

export const REGION_CPT_GROUPS: Record<Region, readonly string[]> = {
  lumbar: ["lumbar_decomp", "lumbar_fusion"],
  cervical: ["cervical_decomp", "cervical_fusion", "cervical_cdr"],
};

export interface TopProcedure {
  code: string;
  group: string;
  total: number;
  /** The years CMS published this code for the surgeon, oldest first. */
  years: number[];
}

/** The region's CPT codes by published total, largest first (ties by code), at most `limit`. */
export function topProcedures(rows: readonly CptYearRow[] | undefined, region: Region, limit = 5): TopProcedure[] {
  const groups = REGION_CPT_GROUPS[region];
  const byCode = new Map<string, TopProcedure>();
  for (const r of rows ?? []) {
    if (!groups.includes(r.cpt_group)) continue;
    const n = Math.round(Number(r.tot_srvcs));
    if (!Number.isFinite(n)) continue;
    const p = byCode.get(r.hcpcs_cd) ?? { code: r.hcpcs_cd, group: r.cpt_group, total: 0, years: [] };
    p.total += n;
    if (!p.years.includes(r.data_year)) p.years.push(r.data_year);
    byCode.set(r.hcpcs_cd, p);
  }
  return [...byCode.values()]
    .map((p) => ({ ...p, years: [...p.years].sort((a, b) => a - b) }))
    .sort((a, b) => b.total - a.total || a.code.localeCompare(b.code))
    .slice(0, limit);
}
