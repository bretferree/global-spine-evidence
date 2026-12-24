import { describe, expect, it } from "vitest";
import {
  collectAllTab2Pages,
  collectAllYearlyMetricPages,
  groupAndVerifyYearlyMetrics,
  mapInWaves,
} from "@/lib/search-fetch";
import type { SurgeonYearlyMetricsRow } from "@/lib/types";

describe("collectAllTab2Pages", () => {
  it("returns an empty array when the first page has no matches", async () => {
    const out = await collectAllTab2Pages(async () => []);
    expect(out).toEqual([]);
  });

  it("paginates beyond 5,000 matches without silent truncation and deduplicates by NPI", async () => {
    const total = 5200;
    const rows = Array.from({ length: total }, (_, i) => ({
      npi: String(1000000000 + i),
      total_matching_count: total,
    }));
    const calls: Array<{ limit: number; offset: number }> = [];
    const out = await collectAllTab2Pages(async (limit, offset) => {
      calls.push({ limit, offset });
      return rows.slice(offset, offset + limit);
    }, 500, 4);

    expect(out).toHaveLength(total);
    expect(out[0].npi).toBe("1000000000");
    expect(out[total - 1].npi).toBe("1000005199");
    expect(calls).toHaveLength(11);
  });

  it("adapts when the server enforces a smaller page limit than requested", async () => {
    const total = 240;
    const rows = Array.from({ length: total }, (_, i) => ({
      npi: String(2000000000 + i),
      total_matching_count: total,
    }));
    const out = await collectAllTab2Pages(async (_limit, offset) => {
      return rows.slice(offset, offset + 100);
    }, 500);
    expect(out).toHaveLength(total);
  });

  it("throws when fewer unique surgeons are returned than total_matching_count reports", async () => {
    await expect(
      collectAllTab2Pages(async (_limit, offset) => {
        if (offset === 0) {
          return [
            { npi: "1000000001", total_matching_count: 3 },
            { npi: "1000000002", total_matching_count: 3 },
          ];
        }
        return [];
      }, 2),
    ).rejects.toThrow("Incomplete Tab 2 search results: expected 3 surgeons, received 2.");
  });
});

describe("collectAllYearlyMetricPages", () => {
  it("keeps paginating against exact count when the server enforces a lower row limit", async () => {
    const allRows = Array.from({ length: 250 }, (_, i) => ({ id: i }));
    const offsets: number[] = [];
    const out = await collectAllYearlyMetricPages(async (offset) => {
      offsets.push(offset);
      return { rows: allRows.slice(offset, offset + 100), count: allRows.length };
    }, 1000);

    expect(out).toHaveLength(250);
    expect(offsets).toEqual([0, 100, 200]);
  });

  it("throws when the server stops returning rows before the exact count is reached", async () => {
    await expect(
      collectAllYearlyMetricPages(async (offset) => {
        if (offset === 0) return { rows: [{ id: 1 }, { id: 2 }], count: 5 };
        return { rows: [], count: 5 };
      }, 1000),
    ).rejects.toThrow("Incomplete yearly metrics response: expected 5 rows, received 2.");
  });
});

describe("groupAndVerifyYearlyMetrics", () => {
  const row = (npi: string, data_year: number, lumbar_decomp: number | null): SurgeonYearlyMetricsRow => ({
    npi,
    data_year,
    lumbar_decomp,
    lumbar_fusion: null,
    cervical_decomp: null,
    cervical_fusion: null,
    cervical_cdr: 12,
  });

  it("groups rows by NPI oldest year first and verifies all requested NPIs are present", () => {
    const map = groupAndVerifyYearlyMetrics(
      ["1548601461", "1144482746", "1548601461"],
      [row("1548601461", 2024, 17), row("1144482746", 2021, 15), row("1548601461", 2019, 55)],
    );
    expect(map.size).toBe(2);
    expect(map.get("1548601461")?.map((r) => r.data_year)).toEqual([2019, 2024]);
    expect(map.get("1144482746")?.map((r) => r.data_year)).toEqual([2021]);
    // Every column a badge needs is kept, the disc replacement count too.
    expect(map.get("1144482746")?.[0]).toEqual(row("1144482746", 2021, 15));
  });

  it("throws when any requested NPI is missing from the fetched yearly metrics", () => {
    expect(() =>
      groupAndVerifyYearlyMetrics(["1548601461", "1144482746"], [row("1548601461", 2024, 17)]),
    ).toThrow("Missing yearly metrics for 1 surgeon(s).");
  });
});

describe("mapInWaves", () => {
  it("keeps the item order and never runs more than the wave size at once", async () => {
    let running = 0;
    let most = 0;
    const items = Array.from({ length: 17 }, (_, i) => i);
    const out = await mapInWaves(items, 4, async (n) => {
      running += 1;
      most = Math.max(most, running);
      await new Promise((r) => setTimeout(r, (17 - n) % 5));
      running -= 1;
      return n * 10;
    });
    expect(out).toEqual(items.map((n) => n * 10));
    expect(most).toBe(4);
  });

  it("returns an empty array for no items and treats a size under 1 as 1", async () => {
    expect(await mapInWaves([], 4, async (n: number) => n)).toEqual([]);
    let running = 0;
    let most = 0;
    await mapInWaves([1, 2, 3], 0, async (n) => {
      running += 1;
      most = Math.max(most, running);
      await Promise.resolve();
      running -= 1;
      return n;
    });
    expect(most).toBe(1);
  });

  it("fails when any call fails", async () => {
    await expect(
      mapInWaves([1, 2, 3, 4, 5], 2, async (n) => {
        if (n === 4) throw new Error("read failed");
        return n;
      }),
    ).rejects.toThrow("read failed");
  });
});
