// Multi-year bounds, ratio wording and practice pattern badges shared by the surgeon profile
// page and both search tabs (Phase 2 specification, Dr. Ferree, December 17, 2026; bounds at
// 10 for each hidden year, December 18, 2026; search card alignment, Milestone 5, December 18,
// 2026; since December 23, 2026 the cards show the badge name only). Pure functions: no database, no React, so the unit tests can run them.
//
// An active year is a year in which CMS published any spine count for the surgeon (a row in
// surgeon_yearly_metrics). In an active year a category with no published count is "<11":
// it adds 0 to the minimum and 10 to the maximum. Each spine region is worked out on its own.

import { BADGE_SUBLABELS, NECK_BADGE_SUBLABELS, type BadgeKind } from "@/content/profile";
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

/** Minimum fields needed from a surgeon_yearly_metrics row to compute regional bounds. */
export type YearlyMetricsInput = Pick<
  YearlyRow,
  "data_year" | "lumbar_decomp" | "lumbar_fusion" | "cervical_decomp" | "cervical_fusion" | "cervical_cdr"
>;

/** The region's counts from a surgeon's yearly rows, oldest first. Every row is an active year. */
export function regionYearCounts(yearly: readonly YearlyMetricsInput[], region: Region): YearCounts[] {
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
 * How a shown value is rounded: to the nearest for an exact ratio, down for a lower end (a floor
 * never shows higher than it is) and up for an upper end (a ceiling never shows lower than it is).
 */
export type Rounding = "nearest" | "down" | "up";

function roundTo(value: number, digits: number, rounding: Rounding): number {
  if (rounding === "nearest") return Number(value.toFixed(digits));
  const scale = 10 ** digits;
  // The small allowance keeps a value such as 0.29 (stored as 0.28999...) from being cut to 0.28.
  return rounding === "down"
    ? Math.floor(value * scale + 1e-9) / scale
    : Math.ceil(value * scale - 1e-9) / scale;
}

/**
 * A ratio value with the given number of decimals (one for an exact ratio or a fully published
 * floor, two for a ceiling, a range or a floor with hidden decompression years, as the
 * specification writes them). More decimals are used when rounding would make the value look as
 * if it crossed a badge threshold (2.97 is "2.97", not "3.0") or would show a ratio above zero as zero.
 */
export function formatRatioValue(value: number, minDigits: 1 | 2, rounding: Rounding = "nearest"): string {
  let digits: number = minDigits;
  let shown = roundTo(value, digits, rounding);
  while (digits < 4) {
    const crosses = THRESHOLDS.some((t) => (value < t && shown >= t) || (value > t && shown <= t));
    const hidesValue = value > 0 && shown === 0;
    if (!crosses && !hidesValue) break;
    digits += 1;
    shown = roundTo(value, digits, rounding);
  }
  return shown.toFixed(digits);
}

/**
 * The floor D_min / F_max as shown when fusions were <11 every year: one decimal when every
 * decompression count was published, two when some decompression years were hidden too
 * ("At least X.XX : 1 if F_min == 0" under mixed years). Rounded down.
 */
export function floorText(b: Bounds): string {
  return formatRatioValue(b.dMin / b.fMax, b.dMin === b.dMax ? 1 : 2, "down");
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
    return { kind: "at_least", low: r, high: null, text: `At least ${floorText(b)} : 1` };
  }
  if (dMin === 0) {
    const r = dMax / fMin;
    return { kind: "at_most", low: null, high: r, text: `At most ${formatRatioValue(r, 2, "up")} : 1` };
  }
  const low = dMin / fMax;
  const high = dMax / fMin;
  return {
    kind: "range",
    low,
    high,
    text: `${formatRatioValue(low, 2, "down")} : 1 to ${formatRatioValue(high, 2, "up")} : 1`,
  };
}

/** One year's ratio for the year-by-year table, by the same rules and in the same words. */
export function yearRatioText(row: YearCounts): string {
  return ratioDisplay(computeBounds([row])).text;
}

// ---------------------------------------------------------------- badges

export interface Badge {
  kind: BadgeKind;
  sublabel: string;
}

/**
 * The low back badge, rules evaluated top to bottom as the specification lists them. The second green rule is the one
 * Dr. Ferree chose on December 29, 2026: at least 30 published decompressions, a lowest possible ratio of at least
 * 2.0 : 1, and a published fusion count in no more than one year (it was 60, with no published fusion count in any year).
 */
export function practiceBadge(b: Bounds): Badge {
  const { dMin, dMax, fMin, fMax } = b;
  const fusionYears = b.years.length - b.fHidden.length;
  const floor = fMax > 0 ? dMin / fMax : null;
  const exact = dMin === dMax && fMin === fMax;
  if (dMin === 0 && fMin === 0) return { kind: "low_volume", sublabel: BADGE_SUBLABELS.low_volume };
  if (floor !== null && floor >= 3.0) {
    return { kind: "motion_preserving", sublabel: BADGE_SUBLABELS.motion_preserving_ratio };
  }
  if (floor !== null && dMin >= 30 && fusionYears <= 1 && floor >= 2.0) {
    if (fMin === 0) return { kind: "motion_preserving", sublabel: BADGE_SUBLABELS.motion_preserving_floor(floorText(b)) };
    // One published fusion year: the same number as the ratio line further down the page shows.
    const ratio = exact ? `Ratio ${formatRatioValue(floor, 1)}` : `At least ${formatRatioValue(floor, 2, "down")}`;
    return { kind: "motion_preserving", sublabel: BADGE_SUBLABELS.motion_preserving_one_fusion_year(ratio, exact) };
  }
  if (floor !== null && floor >= 1.5) {
    return { kind: "balanced", sublabel: exact ? BADGE_SUBLABELS.balanced_ratio : BADGE_SUBLABELS.balanced_ratio_bounded };
  }
  // The specification's second Balanced rule is applied as its formula reads (D_min >= 30 and
  // F_min == 0); its note "floor 1.0 : 1 to 1.9 : 1" is not an extra condition.
  if (floor !== null && dMin >= 30 && fMin === 0) {
    return { kind: "balanced", sublabel: BADGE_SUBLABELS.balanced_floor(floorText(b)) };
  }
  if (fMin > 0 && dMax / fMin < 1.5) return { kind: "fusion_heavy", sublabel: BADGE_SUBLABELS.fusion_heavy };
  return { kind: "unclassified", sublabel: BADGE_SUBLABELS.unclassified };
}

/** The lowest possible share of decompressions among neck decompressions and fusions, D_min / (D_min + F_max). */
export function minDecompShare(b: Bounds): number {
  const total = b.dMin + b.fMax;
  return total > 0 ? b.dMin / total : 0;
}

/** The highest possible share, D_max / (D_max + F_min). */
export function maxDecompShare(b: Bounds): number {
  const total = b.dMax + b.fMin;
  return total > 0 ? b.dMax / total : 0;
}

/**
 * The Cervical Decompression Badge (Dr. Ferree, December 24, 2026), rules evaluated top to bottom.
 * Decompressions are 63020, 63045, 63001 and 63015; fusions are 22551, 22554 and 22600. `tdr` is the
 * published disc replacement total (22856): it only keeps a surgeon out of Low Medicare Volume.
 * Red works like the low back badge: even the highest possible share must be under 25%.
 */
export function neckBadge(b: Bounds, tdr: number): Badge {
  const { dMin, fMin } = b;
  const share = minDecompShare(b);
  if (dMin === 0 && fMin === 0 && tdr === 0) return { kind: "low_volume", sublabel: NECK_BADGE_SUBLABELS.low_volume };
  if (share >= 0.4 && dMin >= 30) return { kind: "motion_preserving", sublabel: NECK_BADGE_SUBLABELS.motion_preserving };
  if (share >= 0.4 && dMin >= 15) return { kind: "balanced", sublabel: NECK_BADGE_SUBLABELS.balanced_fewer_cases };
  if (share >= 0.25 && dMin >= 15) return { kind: "balanced", sublabel: NECK_BADGE_SUBLABELS.balanced_share };
  if (fMin > 0 && maxDecompShare(b) < 0.25) return { kind: "fusion_heavy", sublabel: NECK_BADGE_SUBLABELS.fusion_heavy };
  return { kind: "unclassified", sublabel: NECK_BADGE_SUBLABELS.unclassified };
}

/** A surgeon's badge for one spine region, with the bounds it was worked out from. */
export interface RegionBadge {
  region: Region;
  bounds: Bounds;
  badge: Badge;
  /** Published cervical disc replacements (22856) over all years; 0 when CMS published none, and for the low back. */
  tdr: number;
}

/** The one way every page gets a badge from a surgeon's yearly rows, so a card always matches the surgeon page. */
export function regionBadge(yearly: readonly YearlyMetricsInput[], region: Region): RegionBadge {
  const bounds = computeBounds(regionYearCounts(yearly, region));
  if (region === "lumbar") return { region, bounds, badge: practiceBadge(bounds), tdr: 0 };
  const tdr = yearly.reduce((sum, y) => sum + (known(y.cervical_cdr) ? y.cervical_cdr : 0), 0);
  return { region, bounds, badge: neckBadge(bounds, tdr), tdr };
}

/** Badge display and sort order for Tab 2, low back and neck: green, yellow, Partial Data. */
export const BADGE_SORT_ORDER: readonly BadgeKind[] = [
  "motion_preserving",
  "balanced",
  "unclassified",
  "fusion_heavy",
  "low_volume",
];

export const BADGE_SORT_RANK: Record<BadgeKind, number> = {
  motion_preserving: 0,
  balanced: 1,
  unclassified: 2,
  fusion_heavy: 3,
  low_volume: 4,
};

/** A surgeon on Surgical Judgment Near You, as the two sort orders below need it. */
export interface RankedSurgeon {
  badge: Badge;
  bounds: Bounds;
  distance_miles: number | null;
  npi: string;
}

/** On the neck list, with the published disc replacement total (22856), 0 when there is none. */
export interface RankedNeckSurgeon extends RankedSurgeon {
  tdr: number;
}

/**
 * Badge tier first, then the highest `floor`, then shortest distance, then highest published
 * decompression count, then NPI.
 */
function compareRanked(a: RankedSurgeon, b: RankedSurgeon, floor: (bounds: Bounds) => number): number {
  const rankDiff = BADGE_SORT_RANK[a.badge.kind] - BADGE_SORT_RANK[b.badge.kind];
  if (rankDiff !== 0) return rankDiff;
  const floorA = floor(a.bounds);
  const floorB = floor(b.bounds);
  if (floorA !== floorB) return floorB - floorA;
  const distA = a.distance_miles ?? Number.POSITIVE_INFINITY;
  const distB = b.distance_miles ?? Number.POSITIVE_INFINITY;
  if (distA !== distB) return distA - distB;
  if (a.bounds.dMin !== b.bounds.dMin) return b.bounds.dMin - a.bounds.dMin;
  return a.npi.localeCompare(b.npi);
}

/** Low back order: within a tier, by the lowest possible ratio under the 10-per-hidden-year rule (D_min / F_max). */
export function compareTab2Entries(a: RankedSurgeon, b: RankedSurgeon): number {
  return compareRanked(a, b, (x) => (x.fMax > 0 ? x.dMin / x.fMax : -1));
}

/** A surgeon in the neck list for disc replacements alone: a published 22856 count, no published decompressions. */
const discOnly = (s: RankedNeckSurgeon) => s.badge.kind === "unclassified" && s.bounds.dMin === 0 && s.tdr > 0;

/**
 * Neck order (Dr. Ferree, December 24, 2026): the same, by the lowest possible decompression share. Partial
 * Data surgeons with disc replacements but no published decompressions have a share of 0, so they come last;
 * among them the highest disc replacement count is first, then the shortest distance.
 */
export function compareNeckEntries(a: RankedNeckSurgeon, b: RankedNeckSurgeon): number {
  if (discOnly(a) && discOnly(b) && a.tdr !== b.tdr) return b.tdr - a.tdr;
  return compareRanked(a, b, minDecompShare);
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
 * hidden in every year is a 5% sliver. The lengths are the published counts (the minimums), so a
 * hidden year never makes one bar look longer than the published numbers show.
 */
export function barWidths(b: Bounds): BarWidths {
  const d = b.dMin;
  const f = b.fMin;
  if (d === 0 && f === 0) return { decomp: SLIVER, fusion: SLIVER };
  if (d === 0) return { decomp: SLIVER, fusion: 100 };
  if (f === 0) return { decomp: 100, fusion: SLIVER };
  const max = Math.max(d, f);
  const pct = (v: number) => Math.max(SLIVER, Math.round((v / max) * 100));
  return { decomp: pct(d), fusion: pct(f) };
}

const count = (n: number) => Math.round(n).toLocaleString("en-US");

/** "194", or "63 to 73" when some years were hidden. */
export function totalText(min: number, max: number): string {
  return min === max ? count(min) : `${count(min)} to ${count(max)}`;
}

/** True when the active years follow each other with no gap (2019 to 2024, not 2019 to 2021 and 2024). */
export function yearsContiguous(b: Bounds): boolean {
  if (b.years.length === 0) return true;
  return b.years[b.years.length - 1] - b.years[0] + 1 === b.years.length;
}

/**
 * The text beside a bar: "194 (55, 42, 24, 32, 24, 17)" or "<11 every year (0 to 10 per year)".
 * When the active years have a gap, each yearly count is given with its year.
 */
export function barText(b: Bounds, which: "decomp" | "fusion"): string {
  const min = which === "decomp" ? b.dMin : b.fMin;
  const max = which === "decomp" ? b.dMax : b.fMax;
  if (b.years.length === 0) return "No Medicare years";
  const contiguous = yearsContiguous(b);
  if (min === 0) {
    if (b.years.length === 1) return "<11 (0 to 10)";
    return contiguous ? "<11 every year (0 to 10 per year)" : `<11 in each of the ${b.years.length} years (0 to 10 per year)`;
  }
  const perYear = b.rows.map((r) => {
    const v = which === "decomp" ? r.decomp : r.fusion;
    const shown = known(v) ? count(v) : "<11";
    return contiguous ? shown : `${r.year}: ${shown}`;
  });
  return `${totalText(min, max)} (${perYear.join(", ")})`;
}

// ---------------------------------------------------------------- plain-English summary

/** The active years: "2019 to 2024", or "2019 to 2021 and 2024" when there is a gap. */
export function yearSpan(b: Bounds): string {
  if (b.years.length === 0) return "";
  const first = b.years[0];
  const last = b.years[b.years.length - 1];
  if (first === last) return String(first);
  return yearsContiguous(b) ? `${first} to ${last}` : formatYears(b.years);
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

/**
 * ", meaning about 2 fusions for every decompression without fusion" when fusions clearly
 * outnumber. A range gives both ends ("about 2 to 5") unless they round to the same number; when
 * decompressions were hidden every year (they could be 0), only the lowest number is given
 * ("at least 2").
 */
function fusionsPerDecompClause(display: RatioDisplay): string {
  const { kind, low, high } = display;
  if (high === null || high <= 0 || high >= 0.67) return "";
  const tail = "fusions for every decompression without fusion";
  if (kind === "at_most") {
    const n = Math.floor(1 / high + 1e-9);
    return n >= 2 ? `, meaning at least ${n} ${tail}` : "";
  }
  if (kind === "exact") {
    const n = Math.round(1 / high);
    return n >= 2 ? `, meaning about ${n} ${tail}` : "";
  }
  if (kind === "range" && low !== null && low > 0) {
    const fewest = Math.round(1 / high);
    const most = Math.round(1 / low);
    if (fewest < 2) return "";
    return fewest === most ? `, meaning about ${fewest} ${tail}` : `, meaning about ${fewest} to ${most} ${tail}`;
  }
  return "";
}

/**
 * The 1 to 2 sentence summary under each region's heading (Dr. Ferree's example cards): the
 * totals, the privacy explanation where CMS hid a count, and the exact ratio, floor or range.
 */
export function plainSummary(b: Bounds, region: Region, who: string): string {
  if (b.years.length === 0) return `CMS published no Original Medicare spine counts for ${who}.`;
  const span = yearSpan(b);
  const area = region === "lumbar" ? "lumbar" : "cervical";
  const every =
    b.years.length === 1 ? "that year" : yearsContiguous(b) ? "every year" : `each of those ${b.years.length} years`;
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
