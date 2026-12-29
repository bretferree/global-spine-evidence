import { describe, expect, it } from "vitest";
import {
  barText,
  barWidths,
  compareNeckEntries,
  compareTab2Entries,
  computeBounds,
  formatRatioValue,
  maxDecompShare,
  minDecompShare,
  plainSummary,
  practiceBadge,
  ratioDisplay,
  regionBadge,
  regionYearCounts,
  surgeonRef,
  topProcedures,
  type YearCounts,
  yearRatioText,
} from "@/lib/bounds";
import type { CptYearRow, SurgeonYearlyMetricsRow, YearlyRow } from "@/lib/types";

const rows = (start: number, decomp: (number | null)[], fusion: (number | null)[]): YearCounts[] =>
  decomp.map((d, i) => ({ year: start + i, decomp: d, fusion: fusion[i] }));

const H = null; // a count CMS hid that year (<11)

// Dr. Ferree's three example cards (Phase 2 specification, December 17, 2026).
const ferree = rows(2019, [55, 42, 24, 32, 24, 17], [H, H, H, H, H, H]);
const taylor = rows(2019, [20, 20, 20, 20, 20, 20], [H, H, H, H, H, H]);
// The Dr. DiNapoli card as he wrote it (fusions 25, 44, 13, 59, 52) ...
const dinapoliAsWritten = rows(2020, [H, 15, 13, 20, 15], [25, 44, 13, 59, 52]);
// ... and the live lumbar counts (those figures were the yearly Published Total column).
const dinapoliLive = rows(2020, [H, 15, 13, 20, 15], [25, 29, H, 39, 37]);

describe("multi-year bounds (10 for each hidden year)", () => {
  it("sums published counts and adds 0 to 10 for each hidden year", () => {
    const b = computeBounds(ferree);
    expect([b.dMin, b.dMax, b.fMin, b.fMax]).toEqual([194, 194, 0, 60]);
    expect(b.fHidden).toEqual([2019, 2020, 2021, 2022, 2023, 2024]);
    const d = computeBounds(dinapoliLive);
    expect([d.dMin, d.dMax, d.fMin, d.fMax]).toEqual([63, 73, 130, 140]);
    expect(d.dHidden).toEqual([2020]);
    expect(d.fHidden).toEqual([2022]);
  });

  it("reads each region from the profile's yearly rows, oldest year first", () => {
    const yearly = [
      { data_year: 2024, lumbar_decomp: 17, lumbar_fusion: null, cervical_decomp: null, cervical_fusion: 12 },
      { data_year: 2023, lumbar_decomp: 24, lumbar_fusion: null, cervical_decomp: null, cervical_fusion: null },
    ] as unknown as YearlyRow[];
    expect(regionYearCounts(yearly, "lumbar")).toEqual([
      { year: 2023, decomp: 24, fusion: null },
      { year: 2024, decomp: 17, fusion: null },
    ]);
    expect(regionYearCounts(yearly, "cervical").map((r) => r.fusion)).toEqual([null, 12]);
  });
});

describe("ratio display rules", () => {
  it("both totals fully published: X.X : 1", () => {
    expect(ratioDisplay(computeBounds(rows(2023, [42, 30], [12, 15]))).text).toBe("2.7 : 1");
  });
  it("decompressions published, fusions <11 every year: At least X.X : 1 (D_min / F_max)", () => {
    expect(ratioDisplay(computeBounds(ferree)).text).toBe("At least 3.2 : 1");
    expect(ratioDisplay(computeBounds(taylor)).text).toBe("At least 2.0 : 1");
  });
  it("fusions published, decompressions <11 every year: At most X.XX : 1 (D_max / F_min)", () => {
    const b = computeBounds(rows(2022, [H, H, H], [25, 30, 40]));
    expect(ratioDisplay(b).text).toBe("At most 0.32 : 1");
  });
  it("mixed years: X.XX : 1 to Y.YY : 1 (D_min / F_max to D_max / F_min)", () => {
    // His card shows 0.33 : 1 to 0.38 : 1; the lower end 63 / 193 = 0.326 is rounded down, so it shows as 0.32.
    expect(ratioDisplay(computeBounds(dinapoliAsWritten)).text).toBe("0.32 : 1 to 0.38 : 1");
    expect(ratioDisplay(computeBounds(dinapoliLive)).text).toBe("0.45 : 1 to 0.57 : 1");
  });
  it("mixed years with fusions <11 every year: At least X.XX : 1 (two decimals when decompressions were hidden too)", () => {
    expect(ratioDisplay(computeBounds(rows(2019, [13, H, H], [H, H, H]))).text).toBe("At least 0.43 : 1");
  });
  it("both <11 every year: Not calculated", () => {
    expect(ratioDisplay(computeBounds(rows(2019, [H, H], [H, H]))).text).toBe("Not calculated (<11 in both categories)");
  });
  it("never rounds across a badge threshold or down to zero", () => {
    expect(formatRatioValue(2.97, 1)).toBe("2.97");
    expect(formatRatioValue(3.04, 1)).toBe("3.04");
    expect(formatRatioValue(1.496, 2)).toBe("1.496");
    expect(formatRatioValue(0.004, 2)).toBe("0.004");
    expect(formatRatioValue(3.2333, 1)).toBe("3.2");
  });
  it("rounds a lower end down and an upper end up, so a bound never shows past its value", () => {
    expect(formatRatioValue(112 / 60, 1, "down")).toBe("1.8");
    expect(formatRatioValue(73 / 130, 2, "up")).toBe("0.57");
    expect(formatRatioValue(63 / 140, 2, "down")).toBe("0.45");
    expect(formatRatioValue(178 / 60, 1, "down")).toBe("2.9");
    expect(formatRatioValue(1.4999, 2, "up")).toBe("1.4999");
    expect(formatRatioValue(0.29, 2, "down")).toBe("0.29");
    expect(ratioDisplay(computeBounds(rows(2019, [56, 56], [H, H]))).text).toBe("At least 5.6 : 1");
    // 112 decompressions over six years, fusions <11 every year: 112 / 60 = 1.87 shows as "At least 1.8", not 1.9.
    expect(ratioDisplay(computeBounds(rows(2019, [20, 20, 20, 20, 20, 12], [H, H, H, H, H, H]))).text).toBe("At least 1.8 : 1");
  });
  it("gives one year's ratio for the yearly table by the same rules", () => {
    expect(yearRatioText({ year: 2019, decomp: 55, fusion: null })).toBe("At least 5.5 : 1");
    expect(yearRatioText({ year: 2020, decomp: null, fusion: 25 })).toBe("At most 0.40 : 1");
    expect(yearRatioText({ year: 2021, decomp: 15, fusion: 29 })).toBe("0.5 : 1");
    expect(yearRatioText({ year: 2022, decomp: null, fusion: null })).toBe("Not calculated (<11 in both categories)");
  });
});

describe("practice pattern badges, top to bottom", () => {
  it("matches the three example cards", () => {
    expect(practiceBadge(computeBounds(ferree))).toEqual({ kind: "motion_preserving", sublabel: "Ratio ≥ 3.0 : 1" });
    expect(practiceBadge(computeBounds(taylor))).toEqual({
      kind: "motion_preserving",
      sublabel: "At least 2.0 : 1 floor — consistently avoids fusion",
    });
    expect(practiceBadge(computeBounds(dinapoliAsWritten)).kind).toBe("fusion_heavy");
    expect(practiceBadge(computeBounds(dinapoliLive)).kind).toBe("fusion_heavy");
  });
  it("green from 30 published decompressions, with a floor of 2.0 and a published fusion count in no more than one year (December 29, 2026)", () => {
    const badge = (d: (number | null)[], f: (number | null)[]) => practiceBadge(computeBounds(rows(2019, d, f)));
    // Dr. Jacquemin's yearly counts: 182 / (12 + 50) = 2.93.
    expect(badge([46, 35, 30, 25, 15, 31], [12, H, H, H, H, H])).toEqual({
      kind: "motion_preserving",
      sublabel: "At least 2.93 : 1 floor — published fusion count in only one year",
    });
    // Every count published, in one year: the exact ratio.
    expect(badge([30], [14])).toEqual({ kind: "motion_preserving", sublabel: "Ratio 2.1 : 1 — published fusion count in only one year" });
    // No published fusion count: 30 decompressions are enough, 29 are not, and the floor must reach 2.0.
    expect(badge([15, 15], [H, H]).kind).toBe("balanced"); // 30 / 20 = 1.5
    expect(badge([20, 20], [H, H])).toEqual({ kind: "motion_preserving", sublabel: "At least 2.0 : 1 floor — consistently avoids fusion" });
    expect(badge([29], [12]).kind).toBe("balanced"); // 2.42, but 29 decompressions
    expect(badge([30], [12]).kind).toBe("motion_preserving"); // 2.5
    expect(badge([30], [16]).kind).toBe("balanced"); // 1.88
    // Two published fusion years stay yellow under 3.0 and green from 3.0.
    expect(badge([40, 40], [12, 18]).kind).toBe("balanced"); // 2.67
    expect(badge([45, 45], [12, 18])).toEqual({ kind: "motion_preserving", sublabel: "Ratio ≥ 3.0 : 1" });
  });
  it("low Medicare volume when both are <11 every year", () => {
    expect(practiceBadge(computeBounds(rows(2019, [H, H, H], [H, H, H]))).kind).toBe("low_volume");
  });
  it("balanced by ratio (1.5 to 2.9) and by floor (30 or more decompressions, fusions <11 every year)", () => {
    expect(practiceBadge(computeBounds(rows(2023, [40, 50], [20, 20])))).toEqual({
      kind: "balanced",
      sublabel: "Ratio between 1.5 : 1 and 2.9 : 1",
    });
    expect(practiceBadge(computeBounds(rows(2019, [35, H, H, H, H, H], [H, H, H, H, H, H])))).toEqual({
      kind: "balanced",
      sublabel: "Fusions <11 every year; at least 0.58 : 1 floor",
    });
  });
  it("fusion-heavy when even the highest possible ratio is under 1.5, including <11 decompressions with 15 or more fusions", () => {
    expect(practiceBadge(computeBounds(rows(2024, [H], [15]))).kind).toBe("fusion_heavy");
    expect(practiceBadge(computeBounds(rows(2023, [30, 30], [25, 25]))).kind).toBe("fusion_heavy");
  });
  it("mixed / unclassified for the partial-suppression cases left over", () => {
    expect(practiceBadge(computeBounds(rows(2019, [12, H, H, H, H, H], [H, 15, H, H, H, H]))).kind).toBe("unclassified");
    expect(practiceBadge(computeBounds(rows(2024, [12], [H]))).kind).toBe("unclassified");
  });
});

describe("bars and their text", () => {
  it("larger value 100%, smaller in proportion, 5% sliver for <11 every year", () => {
    expect(barWidths(computeBounds(ferree))).toEqual({ decomp: 100, fusion: 5 });
    expect(barWidths(computeBounds(rows(2023, [20, 10], [40, 40])))).toEqual({ decomp: 38, fusion: 100 });
    expect(barWidths(computeBounds(rows(2019, [H], [H])))).toEqual({ decomp: 5, fusion: 5 });
  });
  it("draws the bars from the published counts, never from the middle of a range", () => {
    // 75 published decompressions and 72 published fusions: the decompression bar stays the longer one.
    expect(barWidths(computeBounds(rows(2019, [40, 35, H], [H, 36, 36])))).toEqual({ decomp: 100, fusion: 96 });
  });
  it("lists the yearly counts, oldest first", () => {
    expect(barText(computeBounds(ferree), "decomp")).toBe("194 (55, 42, 24, 32, 24, 17)");
    expect(barText(computeBounds(ferree), "fusion")).toBe("<11 every year (0 to 10 per year)");
    expect(barText(computeBounds(dinapoliLive), "decomp")).toBe("63 to 73 (<11, 15, 13, 20, 15)");
  });
  it("names the year of each count when the active years have a gap", () => {
    const gap: YearCounts[] = [2019, 2020, 2021, 2024].map((year) => ({ year, decomp: 25, fusion: null }));
    const b = computeBounds(gap);
    expect(barText(b, "decomp")).toBe("100 (2019: 25, 2020: 25, 2021: 25, 2024: 25)");
    expect(barText(b, "fusion")).toBe("<11 in each of the 4 years (0 to 10 per year)");
  });
});

describe("plain-English summary", () => {
  it("follows the Dr. Ferree example", () => {
    expect(plainSummary(computeBounds(ferree), "lumbar", surgeonRef("Ferree"))).toBe(
      "In Original Medicare (2019 to 2024), Dr. Ferree performed 194 lumbar decompressions without fusion and fewer than 11 lumbar fusions in every year (hidden by CMS to protect patient privacy). Even assuming 10 fusions in every year (60 in total), the decompression-to-fusion ratio is at least 3.2 : 1, and likely higher, above the 3.0 : 1 Scandinavian benchmark.",
    );
  });
  it("gives the range and the hidden years for a mixed record", () => {
    expect(plainSummary(computeBounds(dinapoliLive), "lumbar", surgeonRef("Dinapoli"))).toBe(
      "In Original Medicare (2020 to 2024), Dr. Dinapoli performed 63 to 73 lumbar decompressions without fusion and 130 to 140 lumbar fusions (decompressions were fewer than 11 in 2020, and fusions were fewer than 11 in 2022, each counted as 0 to 10 for that year). That puts the decompression-to-fusion ratio between 0.45 : 1 and 0.57 : 1, meaning about 2 fusions for every decompression without fusion.",
    );
  });
  it("gives the active years and their number when they have a gap", () => {
    const gap: YearCounts[] = [2019, 2020, 2021, 2024].map((year) => ({ year, decomp: 25, fusion: null }));
    expect(plainSummary(computeBounds(gap), "lumbar", "Dr. Test")).toBe(
      "In Original Medicare (2019 to 2021 and 2024), Dr. Test performed 100 lumbar decompressions without fusion and fewer than 11 lumbar fusions in each of those 4 years (hidden by CMS to protect patient privacy). Even assuming 10 fusions in each of those 4 years (40 in total), the decompression-to-fusion ratio is at least 2.5 : 1, and likely higher.",
    );
  });
  it("gives only the lowest number of fusions per decompression when decompressions could be 0", () => {
    expect(plainSummary(computeBounds(rows(2022, [H, H, H], [25, 30, 40])), "lumbar", "Dr. Test")).toBe(
      "In Original Medicare (2022 to 2024), Dr. Test performed 95 lumbar fusions and fewer than 11 lumbar decompressions without fusion in every year (hidden by CMS to protect patient privacy). Even assuming 10 decompressions in every year (30 in total), the decompression-to-fusion ratio is at most 0.32 : 1, meaning at least 3 fusions for every decompression without fusion.",
    );
  });
  it("gives both ends of a wide range of fusions per decompression", () => {
    expect(plainSummary(computeBounds(rows(2023, [20, H], [50, H])), "lumbar", "Dr. Test")).toContain(
      "meaning about 2 to 3 fusions for every decompression without fusion.",
    );
  });
  it("says when no ratio can be calculated, and never names a gender", () => {
    const text = plainSummary(computeBounds(rows(2019, [H, H], [H, H])), "cervical", surgeonRef(null));
    expect(text).toBe(
      "In Original Medicare (2019 to 2020), this surgeon had fewer than 11 cervical decompressions without fusion and fewer than 11 cervical fusions in every year, so CMS hid both counts to protect patient privacy and no ratio can be calculated.",
    );
    for (const b of [ferree, taylor, dinapoliLive]) {
      expect(plainSummary(computeBounds(b), "lumbar", "Dr. Test")).not.toMatch(/\b(his|her|he|she)\b/i);
    }
  });
  it("leaves the Scandinavian benchmark out of the neck summary", () => {
    expect(plainSummary(computeBounds(ferree), "cervical", "Dr. Test")).not.toContain("Scandinavian");
  });
});

describe("top procedures (published counts for each CPT code)", () => {
  // Each code's total is Dr. Dinapoli's published one (2020 to 2024); the split by year is made up for the test.
  const row = (data_year: number, hcpcs_cd: string, cpt_group: string, tot_srvcs: number | string): CptYearRow => ({
    data_year, hcpcs_cd, cpt_group, tot_srvcs, tot_benes: 11,
  });
  const cpt: CptYearRow[] = [
    row(2021, "63047", "lumbar_decomp", 15), row(2022, "63047", "lumbar_decomp", 13),
    row(2023, "63047", "lumbar_decomp", 20), row(2024, "63047", "lumbar_decomp", 15),
    row(2020, "22612", "lumbar_fusion", 13), row(2021, "22612", "lumbar_fusion", 15),
    row(2023, "22612", "lumbar_fusion", 16), row(2024, "22612", "lumbar_fusion", "15.0"),
    row(2020, "22558", "lumbar_fusion", 12), row(2021, "22558", "lumbar_fusion", 14),
    row(2023, "22558", "lumbar_fusion", 13), row(2024, "22558", "lumbar_fusion", 18),
    row(2023, "22633", "lumbar_fusion", 14),
    row(2022, "22551", "cervical_fusion", 12),
  ];
  it("adds each code up over its published years, largest first", () => {
    expect(topProcedures(cpt, "lumbar")).toEqual([
      { code: "63047", group: "lumbar_decomp", total: 63, years: [2021, 2022, 2023, 2024] },
      { code: "22612", group: "lumbar_fusion", total: 59, years: [2020, 2021, 2023, 2024] },
      { code: "22558", group: "lumbar_fusion", total: 57, years: [2020, 2021, 2023, 2024] },
      { code: "22633", group: "lumbar_fusion", total: 14, years: [2023] },
    ]);
  });
  it("keeps the regions apart and stops at the limit", () => {
    expect(topProcedures(cpt, "cervical")).toEqual([{ code: "22551", group: "cervical_fusion", total: 12, years: [2022] }]);
    expect(topProcedures(cpt, "lumbar", 2).map((p) => p.code)).toEqual(["63047", "22612"]);
    expect(topProcedures(undefined, "lumbar")).toEqual([]);
  });
});

describe("search card badges and Tab 2 badge sorting (Milestone 5)", () => {
  it("computes identical bounds and badges from SurgeonYearlyMetricsRow and YearlyRow", () => {
    const searchRows: SurgeonYearlyMetricsRow[] = [
      { npi: "1144482746", data_year: 2020, lumbar_decomp: null, lumbar_fusion: 25, cervical_decomp: null, cervical_fusion: null, cervical_cdr: null },
      { npi: "1144482746", data_year: 2021, lumbar_decomp: 15, lumbar_fusion: 29, cervical_decomp: null, cervical_fusion: null, cervical_cdr: null },
      { npi: "1144482746", data_year: 2022, lumbar_decomp: 13, lumbar_fusion: null, cervical_decomp: null, cervical_fusion: 12, cervical_cdr: null },
      { npi: "1144482746", data_year: 2023, lumbar_decomp: 20, lumbar_fusion: 39, cervical_decomp: null, cervical_fusion: null, cervical_cdr: null },
      { npi: "1144482746", data_year: 2024, lumbar_decomp: 15, lumbar_fusion: 37, cervical_decomp: null, cervical_fusion: null, cervical_cdr: null },
    ];
    const b = computeBounds(regionYearCounts(searchRows, "lumbar"));
    expect(b).toEqual(computeBounds(dinapoliLive));
    expect(ratioDisplay(b).text).toBe("0.45 : 1 to 0.57 : 1");
    expect(practiceBadge(b).kind).toBe("fusion_heavy");
  });

  it("sorts Tab 2 with Motion-Preserving Focus first, then Balanced, then Partial Data, highest floor first within each tier", () => {
    const mk = (npi: string, yc: YearCounts[], distance_miles: number | null) => {
      const bounds = computeBounds(yc);
      const badge = practiceBadge(bounds);
      return { npi, bounds, badge, distance_miles };
    };
    const greenHigh = mk("0000000001", ferree, 30); // floor 3.23
    const greenExact = mk("0000000002", rows(2023, [40, 40], [10, 10]), 10); // exact 4.0
    const greenRule2 = mk("0000000003", taylor, 5); // floor 2.0, D_min 120
    const balancedNear = mk("0000000004", rows(2023, [30, 30], [15, 15]), 4); // exact 2.0
    const balancedFar = mk("0000000005", rows(2023, [30, 30], [15, 15]), 12); // exact 2.0, farther
    const balancedRule2 = mk("0000000006", rows(2019, [35, H, H, H, H, H], [H, H, H, H, H, H]), 2); // floor 0.58
    const unclassified = mk("0000000007", rows(2019, [24, H], [H, H]), 1); // floor 1.2, unclassified

    const sorted = [unclassified, balancedFar, greenRule2, balancedRule2, greenHigh, balancedNear, greenExact].sort(
      compareTab2Entries,
    );
    expect(sorted.map((x) => [x.npi, x.badge.kind])).toEqual([
      ["0000000002", "motion_preserving"],
      ["0000000001", "motion_preserving"],
      ["0000000003", "motion_preserving"],
      ["0000000004", "balanced"],
      ["0000000005", "balanced"],
      ["0000000006", "balanced"],
      ["0000000007", "unclassified"],
    ]);
  });
});

describe("Cervical Decompression Badge (December 24, 2026)", () => {
  /** Yearly rows with the neck counts; the low back is hidden in every year. */
  const neck = (decomp: (number | null)[], fusion: (number | null)[], cdr: (number | null)[] = []) =>
    decomp.map((d, i) => ({
      data_year: 2019 + i,
      lumbar_decomp: null,
      lumbar_fusion: null,
      cervical_decomp: d,
      cervical_fusion: fusion[i],
      cervical_cdr: cdr[i] ?? null,
    }));
  const kind = (...args: Parameters<typeof neck>) => regionBadge(neck(...args), "cervical").badge.kind;

  it("Low Medicare Volume only when CMS published no decompression, fusion or disc replacement count", () => {
    expect(kind([H, H], [H, H])).toBe("low_volume");
    expect(kind([H, H], [H, H], [H, 11])).toBe("unclassified");
  });

  it("green: lowest possible share of at least 40% and at least 30 published decompressions", () => {
    expect(kind([40], [60])).toBe("motion_preserving"); // exactly 40%
    expect(kind([40], [61])).toBe("balanced"); // just under 40%
    expect(kind([30], [45])).toBe("motion_preserving"); // exactly 40% and exactly 30
    expect(kind([15, 15], [H, H])).toBe("motion_preserving"); // 30 / (30 + 20) = 60%
    expect(kind([29], [15])).toBe("balanced"); // 66%, one decompression short
  });

  it("yellow: at least 25% with 15 or more, or at least 40% with 15 to 29", () => {
    expect(kind([15], [45])).toBe("balanced"); // exactly 25% and exactly 15
    expect(kind([15], [46])).toBe("fusion_heavy"); // just under 25%, nothing hidden
    expect(kind([15], [12])).toBe("balanced");
    expect(kind([14], [12])).toBe("unclassified"); // over 40%, one decompression short
    expect(kind([200], [600])).toBe("balanced"); // no upper limit on cases from 25% to 40%
  });

  it("red only when even the highest possible share is under 25%", () => {
    expect(kind([H], [30])).toBe("unclassified"); // up to 10 / 40, exactly 25%
    expect(kind([H], [31])).toBe("fusion_heavy"); // up to 10 / 41
    expect(kind([H, H], [H, H], [20, 20])).toBe("unclassified"); // never red without a published fusion count
    expect(kind([H], [60], [40])).toBe("fusion_heavy"); // disc replacements do not count toward the share
  });

  it("Dr. Harpring's counts, the homepage's search example, are Partial Data, as Dr. Ferree was told", () => {
    const value = regionBadge(neck([13, 15, H, H, H, H], [26, 34, 26, 28, 11, 11]), "cervical");
    expect([value.bounds.dMin, value.bounds.fMin]).toEqual([28, 136]);
    expect(value.badge.kind).toBe("unclassified");
    expect(Math.round(minDecompShare(value.bounds) * 100)).toBe(17);
    expect(maxDecompShare(value.bounds)).toBeGreaterThan(0.25);
  });

  it("adds up the disc replacements over the years CMS published them, for the neck only", () => {
    const yearly = neck([H, H, H], [H, H, H], [13, H, 12]);
    expect(regionBadge(yearly, "cervical").tdr).toBe(25);
    expect(regionBadge(yearly, "lumbar").tdr).toBe(0);
    expect(regionBadge(yearly, "lumbar").badge).toEqual(practiceBadge(computeBounds(regionYearCounts(yearly, "lumbar"))));
  });

  it("sorts the neck list green, yellow, Partial Data, then by lowest possible share, distance and decompressions, with disc replacements alone last", () => {
    const mk = (npi: string, distance_miles: number, ...counts: Parameters<typeof neck>) => ({
      ...regionBadge(neck(...counts), "cervical"),
      npi,
      distance_miles,
    });
    const list = [
      mk("disc-11-near", 2, [H], [H], [11]),
      mk("disc-50-far", 9, [H], [H], [50]),
      mk("disc-50-near", 3, [H, H], [H, H], [H, 50]),
      mk("disc-163-fusions", 90, [H], [30], [163]),
      mk("partial-14", 40, [14], [12]),
      mk("partial-11-with-disc", 200, [11], [20], [12]),
      mk("yellow-25", 1, [15], [45]),
      mk("yellow-50", 80, [20], [20]),
      mk("green-40-near", 5, [40], [60]),
      mk("green-40-far-less", 9, [40], [60]),
      mk("green-40-far-more", 9, [80], [120]),
      mk("green-60", 90, [60], [40]),
    ];
    expect([...list].sort(compareNeckEntries).map((s) => s.npi)).toEqual([
      "green-60",
      "green-40-near",
      "green-40-far-more",
      "green-40-far-less",
      "yellow-50",
      "yellow-25",
      "partial-14",
      "partial-11-with-disc",
      "disc-163-fusions",
      "disc-50-near",
      "disc-50-far",
      "disc-11-near",
    ]);
  });
});
