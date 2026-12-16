import { describe, expect, it } from "vitest";
import * as site from "@/content/site";
import * as howToRead from "@/content/how-to-read";
import * as pocket from "@/content/pocket-card";
import * as evidence from "@/content/evidence";
import * as about from "@/content/about";
import * as disclaimer from "@/content/disclaimer";

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

// House-drafted strings (Dr. Ferree's own verbatim wording keeps his punctuation as supplied).
const houseDrafted = [
  site,
  howToRead,
  disclaimer,
  pocket.POCKET_CARD_TITLE,
  pocket.POCKET_CARD_INTRO,
  pocket.POCKET_CARD_NOTE,
  pocket.POCKET_CARD_ITEMS.filter((item) => !item.fromClient).map((item) => item.question),
  evidence.EVIDENCE_TITLE,
  evidence.EVIDENCE_INTRO,
  evidence.ANNUAL_UPDATE_COMMITMENT_TITLE,
  evidence.CORE_PILLARS_TITLE,
  evidence.KEY_CITATIONS_TITLE,
  about.ABOUT_TITLE,
  about.ABOUT_PARAGRAPHS,
  about.ABOUT_BIO_PENDING,
  about.ABOUT_LINKS_TITLE,
].flatMap((m) => strings(m));

const all = [site, howToRead, pocket, evidence, about, disclaimer].flatMap((m) => strings(m));
const DASHES = /[–—]/;

describe("house style", () => {
  it("no house-drafted text contains an em dash or an en dash", () => {
    expect(houseDrafted.filter((s) => DASHES.test(s))).toEqual([]);
  });
  it("no hype words", () => {
    const hype = /\b(best|amazing|revolutionary|breakthrough|miracle|guaranteed|top-rated)\b/i;
    expect(all.filter((s) => hype.test(s))).toEqual([]);
  });
});

describe("content requirements", () => {
  it("has five pocket card questions, Dr. Ferree's Question #2 with Why ask, and the highlighted case log request", () => {
    expect(pocket.POCKET_CARD_ITEMS).toHaveLength(5);
    expect(pocket.POCKET_CARD_QUESTIONS).toHaveLength(5);
    expect(pocket.POCKET_CARD_ITEMS[1].question).toContain("standing bending (flexion-extension) X-rays");
    expect(pocket.POCKET_CARD_ITEMS[1].question).toContain("midline-preserving microdecompression without fusion");
    expect(pocket.POCKET_CARD_ITEMS[1].whyAsk).toContain("2016 Swedish SSEP");
    expect(pocket.POCKET_CARD_ITEMS[1].whyAsk).toContain("2021 Norwegian NORDSTEN-DS");
    expect(pocket.POCKET_CARD_ITEMS[1].whyAsk).toContain("slip motion between flexion and extension X-rays");
    expect(pocket.POCKET_CARD_QUESTIONS.join(" ")).toContain("HIPAA-compliant 2-year hospital recertification case log");
    expect(pocket.POCKET_CARD_HIGHLIGHTED_QUESTION).toContain("HIPAA-compliant 2-year hospital recertification case log");
  });
  it("evidence library has the annual update commitment, 5 core pillars with non-operative care #1, and NORDSTEN-DS detail", () => {
    expect(evidence.ANNUAL_UPDATE_COMMITMENT_BODY).toContain("updating this Evidence Library annually");
    expect(evidence.ANNUAL_UPDATE_COMMITMENT_BODY).toContain("next year’s update will focus on non-operative treatments");
    expect(evidence.CORE_EVIDENCE_PILLARS).toHaveLength(5);
    expect(evidence.CORE_EVIDENCE_PILLARS[0]).toContain("Non-operative treatments succeed in 80% to 95%");
    expect(evidence.CORE_EVIDENCE_PILLARS[1]).toContain("4x to 5x more fusions per capita than Scandinavian surgeons");
    expect(evidence.CORE_EVIDENCE_PILLARS[2]).toContain("20% to 40%+ of patients over 5 to 15 years");
    expect(evidence.CORE_EVIDENCE_PILLARS[4]).toContain("prevent adjacent segment disease");
    expect(evidence.KEY_CITATIONS[0].title).toContain("NORDSTEN-DS — New England Journal of Medicine, 2021");
    expect(evidence.KEY_CITATIONS[0].citation).toContain("2021;385(6):526-538");
    expect(evidence.KEY_CITATIONS[0].summary).toContain("(N = 267)");
    expect(evidence.KEY_CITATIONS[0].summary).toContain("slip motion on standing flexion-extension bending X-rays");
  });
  it("keeps the benchmark placeholder in its own constant", () => {
    expect(howToRead.SCANDINAVIAN_BENCHMARK_TEXT).toBe("Benchmark figures from Dr. Ferree will be added here.");
  });
  it("about page keeps educational YouTube/LinkedIn links with no referral links or office phone numbers", () => {
    expect(about.ABOUT_BIO_PENDING).toBe("Full biography to come from Dr. Ferree.");
    expect(about.ABOUT_PARAGRAPHS.join(" ")).toContain("40 years of experience");
    expect(about.ABOUT_LINKS_TITLE).toBe("Educational YouTube Channel & Social Links");
    expect(about.ABOUT_YOUTUBE.href).toBe("https://www.YouTube.com/@DrBretFerree");
    expect(about.ABOUT_LINKEDIN.href).toBe("https://www.linkedin.com/in/bret-ferree-8509b5126/");
    const aboutText = strings(about).join(" ");
    expect(aboutText).not.toMatch(/\b\d{3}[-.\s)]?\d{3}[-.\s]\d{4}\b/);
    expect(aboutText).not.toMatch(/tel:|schedule an appointment|clinic referral|book an appointment/i);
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
