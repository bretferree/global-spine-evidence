import { describe, expect, it } from "vitest";
import { buildSingleCodeRows, combineNeckRows, possibleGreenRows, sumCodeTotals } from "@/lib/search-build";
import type { CptCodeYearRow, Tab2Row, Tab3Row } from "@/lib/types";

function row(npi: string, volume: number | null, distance: number | null, extra: Partial<Tab3Row> = {}): Tab3Row {
  return {
    npi,
    full_name: `Surgeon ${npi}`,
    credentials: null,
    cms_specialty: null,
    primary_specialty: null,
    facility_name: null,
    address_line_1: null,
    address_line_2: null,
    city: null,
    state_code: null,
    zip5: null,
    phone: null,
    distance_miles: distance,
    spine_region: "lumbar",
    years_min: 2019,
    years_max: 2024,
    total_matching_count: 99,
    procedure_key: "lumbar_decomp",
    procedure_label: "Lumbar Decompression Without Fusion (63047, 63030, 63005, 63017)",
    procedure_volume: volume,
    overall_ratio: null,
    overall_decomp_pct: null,
    overall_region_total: null,
    overall_ratio_suppressed: null,
    overall_has_suppressed_years: null,
    overall_decomp_years_reported: null,
    overall_fusion_years_reported: null,
    overall_years_both_reported: null,
    ...extra,
  };
}

const cpt = (npi: string, data_year: number, hcpcs_cd: string, tot_srvcs: number): CptCodeYearRow => ({ npi, data_year, hcpcs_cd, tot_srvcs });

describe("sumCodeTotals", () => {
  it("adds up one code's published counts per surgeon and lists the years", () => {
    const totals = sumCodeTotals(
      [cpt("1", 2021, "63030", 12), cpt("1", 2019, "63030", 20), cpt("1", 2019, "63047", 99), cpt("2", 2024, "63030", 11)],
      "63030",
    );
    expect(totals.get("1")).toEqual({ total: 32, years: [2019, 2021] });
    expect(totals.get("2")).toEqual({ total: 11, years: [2024] });
    expect(totals.size).toBe(2);
  });
});

describe("buildSingleCodeRows", () => {
  it("keeps the group's surgeons with a published count for the code, highest first, then distance", () => {
    const groupRows = [row("1", 500, 5), row("2", 300, 40), row("3", 200, 1), row("4", 100, 2)];
    const totals = new Map([
      ["2", { total: 40, years: [2019] }],
      ["3", { total: 40, years: [2020] }],
      ["4", { total: 90, years: [2021] }],
    ]);
    const out = buildSingleCodeRows(groupRows, totals, "lumbar_63030", "Lumbar Microdiscectomy / Laminotomy (63030)");
    expect(out.map((r) => r.npi)).toEqual(["4", "3", "2"]);
    expect(out.map((r) => r.procedure_volume)).toEqual([90, 40, 40]);
    expect(out.every((r) => r.total_matching_count === 3)).toBe(true);
    expect(out.every((r) => r.procedure_key === "lumbar_63030")).toBe(true);
    expect(out[0].procedure_label).toBe("Lumbar Microdiscectomy / Laminotomy (63030)");
  });
});

describe("possibleGreenRows", () => {
  it("adds the surgeons the low back search leaves out whose published ratio is at least 2.0", () => {
    const listed = [{ npi: "1" }] as Tab2Row[];
    const decomp = [
      row("1", 182, 6, { overall_ratio: 15.17 }), // already listed
      row("2", 30, 1, { overall_ratio: 2.5 }),
      row("3", 40, 2, { overall_ratio: 2 }),
      row("4", 90, 3, { overall_ratio: 1.99 }),
      row("5", 12, 4), // no published ratio
    ];
    expect(possibleGreenRows(listed, decomp).map((r) => r.npi)).toEqual(["2", "3"]);
    expect(possibleGreenRows([], [])).toEqual([]);
  });
});

describe("combineNeckRows", () => {
  const pcf = [
    row("1", 50, 10, { spine_region: "cervical", overall_fusion_years_reported: 3 }),
    row("2", 20, 3, { spine_region: "cervical", overall_fusion_years_reported: 0 }),
  ];
  const cdr = [
    row("2", 40, 3, { spine_region: "cervical", overall_fusion_years_reported: 0 }),
    row("3", 15, 1, { spine_region: "cervical", overall_fusion_years_reported: 2 }),
    row("4", 60, 30, { spine_region: "cervical", overall_fusion_years_reported: 1 }),
  ];
  it("lists each surgeon once and keeps the two counts apart, null where CMS published none", () => {
    const out = combineNeckRows(pcf, cdr);
    expect(out.map((e) => [e.row.npi, e.pcf, e.cdr])).toEqual([
      ["1", 50, null],
      ["2", 20, 40],
      ["3", null, 15],
      ["4", null, 60],
    ]);
  });
  it("a count of 0 is no published count: null beside another count, and not in the list on its own", () => {
    const out = combineNeckRows([row("5", 0, 2), row("6", 0, 4)], [row("5", 12, 2)]);
    expect(out.map((e) => [e.row.npi, e.pcf, e.cdr])).toEqual([["5", null, 12]]);
  });
});
