import { describe, expect, it } from "vitest";
import {
  buildCptCodeQuery,
  buildRpcCall,
  buildSessionStatements,
  buildYearlyMetricsQuery,
  normalizeNpis,
  shapeResult,
} from "@/lib/db/localpg-sql";

describe("buildRpcCall", () => {
  it("uses named notation and numbered parameters", () => {
    const c = buildRpcCall("search_tab2_surgeons", { p_zip5: "45202", p_radius_miles: 50, p_region: "lumbar", p_numeric_only: false });
    expect(c.text).toBe(
      "SELECT * FROM public.search_tab2_surgeons(p_zip5 => $1, p_radius_miles => $2, p_region => $3, p_numeric_only => $4)",
    );
    expect(c.values).toEqual(["45202", 50, "lumbar", false]);
  });
  it("handles no arguments", () => {
    expect(buildRpcCall("get_data_coverage", undefined).text).toBe("SELECT * FROM public.get_data_coverage()");
    expect(buildRpcCall("is_site_admin", {}).values).toEqual([]);
  });
  it("skips undefined arguments and keeps null", () => {
    const c = buildRpcCall("admin_save_video", { p_id: null, p_title: "T", p_summary: undefined });
    expect(c.text).toBe("SELECT * FROM public.admin_save_video(p_id => $1, p_title => $2)");
    expect(c.values).toEqual([null, "T"]);
  });
  it("sends objects as JSON text", () => {
    expect(buildRpcCall("f", { p_x: { a: 1 } }).values).toEqual(['{"a":1}']);
  });
  it("refuses unsafe names", () => {
    expect(() => buildRpcCall("x; drop table surgeons", {})).toThrow();
    expect(() => buildRpcCall("public.f", {})).toThrow();
    expect(() => buildRpcCall("f", { "p_x) --": 1 })).toThrow();
    expect(() => buildRpcCall("F", {})).toThrow();
  });
});

describe("buildSessionStatements", () => {
  it("public calls run as anon with no user", () => {
    const s = buildSessionStatements({});
    expect(s[0].text).toBe("SET LOCAL ROLE anon");
    expect(s.map((x) => x.text).join(" ")).not.toContain("request.jwt.claim.sub");
  });
  it("admin calls run as authenticated with the user id in the claims", () => {
    const id = "11111111-2222-3333-4444-555555555555";
    const s = buildSessionStatements({ userId: id });
    expect(s[0].text).toBe("SET LOCAL ROLE authenticated");
    expect(s[1].text).toContain("set_config('request.jwt.claim.sub', $1, true)");
    expect(s[1].text).toContain("set_config('request.jwt.claims', $2, true)");
    expect(s[1].values[0]).toBe(id);
    expect(JSON.parse(s[1].values[1] as string)).toEqual({ sub: id, role: "authenticated" });
  });
  it("refuses a user id that is not a UUID", () => {
    expect(() => buildSessionStatements({ userId: "'; drop" })).toThrow();
  });
});

describe("shapeResult", () => {
  it("returns the single value of a scalar or jsonb function", () => {
    expect(shapeResult("get_data_coverage", ["get_data_coverage"], [{ get_data_coverage: { a: 1 } }])).toEqual({ a: 1 });
    expect(shapeResult("is_site_admin", ["is_site_admin"], [{ is_site_admin: true }])).toBe(true);
    expect(shapeResult("get_surgeon_profile", ["get_surgeon_profile"], [{ get_surgeon_profile: null }])).toBeNull();
  });
  it("returns rows for table functions", () => {
    const rows = [{ npi: "1", full_name: "A" }];
    expect(shapeResult("search_surgeons_autocomplete", ["npi", "full_name"], rows)).toEqual(rows);
    expect(shapeResult("list_site_videos", ["id"], [])).toEqual([]);
  });
});

describe("buildYearlyMetricsQuery", () => {
  it("validates, deduplicates, and parameterizes 10-digit NPIs", () => {
    expect(normalizeNpis([" 1548601461 ", "1144482746", "1548601461"])).toEqual(["1548601461", "1144482746"]);
    const q = buildYearlyMetricsQuery(["1548601461", "1144482746"]);
    expect(q.text).toContain("lumbar_decomp, lumbar_fusion, cervical_decomp, cervical_fusion, cervical_cdr FROM public.surgeon_yearly_metrics");
    expect(q.text).toContain("WHERE npi = ANY($1::varchar(10)[])");
    expect(q.values).toEqual([["1548601461", "1144482746"]]);
  });
  it("rejects non-NPI values", () => {
    expect(() => normalizeNpis(["12345"])).toThrow();
    expect(() => normalizeNpis(["1548601461; DROP TABLE surgeons"])).toThrow();
  });
});

describe("buildCptCodeQuery", () => {
  it("reads one code's published rows for a batch of NPIs, with parameters", () => {
    const q = buildCptCodeQuery(["1234567890", "1234567890", "0987654321"], "63030");
    expect(q.text).toBe(
      "SELECT npi, data_year, hcpcs_cd, tot_srvcs FROM public.surgeon_cpt_yearly WHERE npi = ANY($1::varchar(10)[]) AND hcpcs_cd = $2 ORDER BY npi ASC, data_year ASC",
    );
    expect(q.values).toEqual([["1234567890", "0987654321"], "63030"]);
  });
  it("refuses a code that is not five digits and an NPI that is not ten", () => {
    expect(() => buildCptCodeQuery(["1234567890"], "6303'")).toThrow();
    expect(() => buildCptCodeQuery(["123"], "63030")).toThrow();
  });
});
