import { describe, expect, it } from "vitest";
import {
  coverageNote,
  formatAddress,
  formatCount,
  formatPooledCount,
  formatDistance,
  formatPlace,
  formatPercent,
  formatTotal,
  formatYearTotal,
  formatYears,
  resultCountText,
  telHref,
} from "@/lib/format";

describe("formatCount", () => {
  it("shows a known count with thousands separators", () => {
    expect(formatCount(182)).toBe("182");
    expect(formatCount(1234)).toBe("1,234");
  });
  it("shows null as <11 or fewer than 11", () => {
    expect(formatCount(null)).toBe("<11");
    expect(formatCount(undefined)).toBe("<11");
    expect(formatCount(null, "long")).toBe("fewer than 11");
  });
  it("keeps zero as 0", () => {
    expect(formatCount(0)).toBe("0");
  });
});

describe("formatPooledCount", () => {
  it("shows a pooled count, or Not published by CMS when no year had one", () => {
    expect(formatPooledCount(194)).toBe("194");
    expect(formatPooledCount(0)).toBe("0");
    expect(formatPooledCount(null)).toBe("Not published by CMS");
    expect(formatPooledCount(undefined)).toBe("Not published by CMS");
  });
});

describe("formatTotal", () => {
  it("formats and handles missing", () => {
    expect(formatTotal(194)).toBe("194");
    expect(formatTotal(null)).toBe("N/A");
  });
});

describe("formatYearTotal", () => {
  it("shows a yearly total, or Not published when CMS published neither count", () => {
    expect(formatYearTotal(57)).toBe("57");
    expect(formatYearTotal(null)).toBe("Not published");
  });
});

describe("formatYears", () => {
  it("lists years, joining runs", () => {
    expect(formatYears([2019, 2020, 2021, 2022, 2023, 2024])).toBe("2019 to 2024");
    expect(formatYears([2019, 2020, 2021, 2023])).toBe("2019 to 2021 and 2023");
    expect(formatYears([2019, 2020, 2023])).toBe("2019, 2020 and 2023");
    expect(formatYears([2024])).toBe("2024");
    expect(formatYears([2023, 2019, 2019])).toBe("2019 and 2023");
    expect(formatYears([])).toBe("");
  });
});

describe("formatPercent and formatDistance", () => {
  it("formats a percent", () => {
    expect(formatPercent(93.8)).toBe("93.8%");
    expect(formatPercent(100)).toBe("100.0%");
    expect(formatPercent(null)).toBe("N/A");
  });
  it("formats a distance", () => {
    expect(formatDistance(6.2)).toBe("6.2 miles");
    expect(formatDistance(1)).toBe("1.0 mile");
    expect(formatDistance(null)).toBe("N/A");
  });
});

describe("formatPlace", () => {
  it("writes the city, state and distance on a search card", () => {
    expect(formatPlace({ city: "Louisville", state_code: "KY", distance_miles: 2.34 })).toBe("Louisville, KY (2.3 miles away)");
    expect(formatPlace({ city: "Louisville", state_code: "KY", distance_miles: 0 })).toBe("Louisville, KY (0.0 miles away)");
    expect(formatPlace({ city: "Louisville", state_code: "KY", distance_miles: null })).toBe("Louisville, KY");
    expect(formatPlace({ city: null, state_code: null, distance_miles: 12 })).toBe("12.0 miles away");
    expect(formatPlace({})).toBe("");
  });
});

describe("telHref", () => {
  it("builds tel links", () => {
    expect(telHref("(859) 301-2663")).toBe("tel:+18593012663");
    expect(telHref("1-859-301-2663")).toBe("tel:+18593012663");
    expect(telHref("")).toBeNull();
    expect(telHref(null)).toBeNull();
    expect(telHref("12")).toBeNull();
  });
});

describe("formatAddress", () => {
  it("joins the parts", () => {
    expect(
      formatAddress({ address_line_1: "3535 Southern Blvd", address_line_2: "Fl 4", city: "Kettering", state_code: "OH", zip5: "45429" }),
    ).toBe("3535 Southern Blvd, Fl 4, Kettering, OH 45429");
    expect(formatAddress({ city: "Kettering", state_code: "OH" })).toBe("Kettering, OH");
  });
});

describe("coverageNote", () => {
  it("names the years each pooled count adds up", () => {
    expect(
      coverageNote({ decomp_years: [2019, 2020, 2021, 2022, 2023, 2024], fusion_years: [2020, 2021, 2022, 2023, 2024] }),
    ).toBe(
      "Years included: decompressions 2019 to 2024; fusions 2020 to 2024. CMS leaves out a procedure code for a year when fewer than 11 patients had it, to protect their privacy.",
    );
  });
  it("says when the two counts share no year", () => {
    // Ferhan Asghar in the Milestone 1 report: decompressions in 2019, 2020 and 2023, fusions only in 2024.
    expect(coverageNote({ decomp_years: [2019, 2020, 2023], fusion_years: [2024] })).toBe(
      "Years included: decompressions 2019, 2020 and 2023; fusions 2024. No year has both counts, so this ratio compares different years. CMS leaves out a procedure code for a year when fewer than 11 patients had it, to protect their privacy.",
    );
    // The profile summary shows no ratio, so it names the percentage instead.
    expect(
      coverageNote({ decomp_years: [2019, 2020, 2023], fusion_years: [2024], compared: "the percentage above" }),
    ).toContain("No year has both counts, so the percentage above compares different years.");
  });
  it("says when a count was never published", () => {
    expect(coverageNote({ decomp_years: [2019, 2020, 2021, 2022, 2023, 2024], fusion_years: [] })).toContain(
      "decompressions 2019 to 2024; fusions none published.",
    );
  });
  it("without the years, falls back to the counts of years", () => {
    expect(
      coverageNote({ years_min: 2019, years_max: 2024, decomp_years_reported: 6, fusion_years_reported: 3 }),
    ).toBe(
      "Counts pooled from 2019 to 2024. Decompression counts published in 6 of 6 years, fusion counts in 3 of 6. CMS leaves out a procedure code for a year when fewer than 11 patients had it, to protect their privacy.",
    );
  });
  it("uses the surgeon's own span of years", () => {
    expect(coverageNote({ years_min: 2021, years_max: 2024, decomp_years_reported: 4, fusion_years_reported: 1 })).toContain(
      "published in 4 of 4 years, fusion counts in 1 of 4.",
    );
  });
  it("handles a single year and missing data", () => {
    expect(coverageNote({ years_min: 2024, years_max: 2024, decomp_years_reported: 1, fusion_years_reported: 0 })).toContain(
      "Counts are from 2024. Decompression counts published in 1 of 1 year, fusion counts in 0 of 1.",
    );
    expect(coverageNote({})).toBe("CMS leaves out a procedure code for a year when fewer than 11 patients had it, to protect their privacy.");
  });
  it("uses no dashes", () => {
    expect(coverageNote({ years_min: 2019, years_max: 2024, decomp_years_reported: 6, fusion_years_reported: 3 })).not.toMatch(/[–—]/);
  });
});

describe("result counts", () => {
  it("counts results", () => {
    expect(resultCountText(1)).toBe("1 result");
    expect(resultCountText(1234)).toBe("1,234 results");
  });
});
