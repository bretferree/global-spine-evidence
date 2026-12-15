import { describe, expect, it } from "vitest";
import * as site from "@/content/site";
import * as howToRead from "@/content/how-to-read";
import * as pocket from "@/content/pocket-card";
import * as about from "@/content/about";
import * as disclaimer from "@/content/disclaimer";

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

const all = [site, howToRead, pocket, about, disclaimer].flatMap((m) => strings(m));
const DASHES = /[–—]/;

describe("house style", () => {
  it("no visible text contains an em dash or an en dash", () => {
    expect(all.filter((s) => DASHES.test(s))).toEqual([]);
  });
  it("no hype words", () => {
    const hype = /\b(best|amazing|revolutionary|breakthrough|miracle|guaranteed|top-rated)\b/i;
    expect(all.filter((s) => hype.test(s))).toEqual([]);
  });
});

describe("content requirements", () => {
  it("has the five pocket card questions and the case log request", () => {
    expect(pocket.POCKET_CARD_QUESTIONS).toHaveLength(5);
    expect(pocket.POCKET_CARD_QUESTIONS.join(" ")).toContain("HIPAA-compliant 2-year hospital recertification case log");
    expect(pocket.POCKET_CARD_HIGHLIGHTED_QUESTION).toContain("HIPAA-compliant 2-year hospital recertification case log");
  });
  it("keeps the benchmark placeholder in its own constant", () => {
    expect(howToRead.SCANDINAVIAN_BENCHMARK_TEXT).toBe("Benchmark figures from Dr. Ferree will be added here.");
  });
  it("about page uses only the known facts and the pending biography line", () => {
    expect(about.ABOUT_BIO_PENDING).toBe("Full biography to come from Dr. Ferree.");
    expect(about.ABOUT_PARAGRAPHS.join(" ")).toContain("40 years of experience");
  });
  it("one decompression-focused label, kept in one place", () => {
    expect(site.DECOMP_FOCUSED_LABEL).toBe("Decompression-Focused (Fusions under 11 per code per year, CMS suppressed)");
  });
  it("lists the six navigation items and five procedures", () => {
    expect(site.NAV_ITEMS.map((n) => n.label)).toEqual([
      "Find a Surgeon",
      "Videos",
      "Pocket Card",
      "Evidence Library",
      "Nominate a Surgeon",
      "About Dr. Ferree",
    ]);
    expect(site.PROCEDURE_OPTIONS).toHaveLength(5);
    expect(site.RADIUS_OPTIONS).toEqual([10, 25, 50, 100, 300]);
  });
});
