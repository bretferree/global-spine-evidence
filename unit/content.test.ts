import { describe, expect, it } from "vitest";
import * as site from "@/content/site";
import * as howToRead from "@/content/how-to-read";
import * as videos from "@/content/videos";
import * as pocket from "@/content/pocket-card";
import * as evidence from "@/content/evidence";
import * as nominate from "@/content/nominate";
import * as about from "@/content/about";
import * as disclaimer from "@/content/disclaimer";
import { parseYouTubeId } from "@/lib/youtube";

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

// House-drafted strings (Dr. Ferree's own verbatim wording keeps his punctuation and phrasing as supplied).
const houseDrafted = [
  site,
  disclaimer,
  howToRead.HOW_TO_READ_TITLE,
  howToRead.HOW_TO_READ_FOOTNOTE,
  howToRead.HOW_TO_READ_ITEMS.filter((item) => !item.fromClient).map((item) => [item.heading, item.body]),
  pocket.POCKET_CARD_TITLE,
  pocket.POCKET_CARD_NOTE,
  pocket.POCKET_CARD_ITEMS.filter((item) => !item.fromClient).map((item) => item.question),
  evidence.EVIDENCE_TITLE,
  evidence.EVIDENCE_INTRO,
  evidence.ANNUAL_UPDATE_COMMITMENT_TITLE,
  evidence.CORE_PILLARS_TITLE,
  evidence.KEY_CITATIONS_TITLE,
  nominate.NOMINATE_REQUIRED_NOTE,
  about.ABOUT_LINKS_TITLE,
].flatMap((m) => strings(m));

const DASHES = /[–—]/;

describe("house style", () => {
  it("no house-drafted text contains an em dash or an en dash", () => {
    expect(houseDrafted.filter((s) => DASHES.test(s))).toEqual([]);
  });
  it("no hype words in house-drafted text", () => {
    const hype = /\b(best|amazing|revolutionary|breakthrough|miracle|guaranteed|top-rated)\b/i;
    expect(houseDrafted.filter((s) => hype.test(s))).toEqual([]);
  });
});

describe("content requirements", () => {
  it("has Dr. Ferree's Scandinavian benchmarks note in How to Read These Numbers", () => {
    expect(howToRead.SCANDINAVIAN_BENCHMARK_TEXT).toContain("4x to 5x more spinal fusions per capita overall");
    expect(howToRead.SCANDINAVIAN_BENCHMARK_TEXT).toContain("5x to 7x more lumbar fusions");
    expect(howToRead.SCANDINAVIAN_BENCHMARK_TEXT).toContain("only 7% of patients (a ~13:1 decompression-to-fusion ratio)");
    expect(howToRead.SCANDINAVIAN_BENCHMARK_TEXT).toContain("above 3.0 : 1");
    expect(howToRead.HOW_TO_READ_ITEMS[0].body).toBe(howToRead.SCANDINAVIAN_BENCHMARK_TEXT);
  });
  it("has Dr. Ferree's procedure volume and ratio bullet, word for word, after the Scandinavian benchmarks", () => {
    const item = howToRead.HOW_TO_READ_ITEMS[1];
    expect(item.fromClient).toBe(true);
    expect(`${item.heading}. ${item.body}`).toBe(
      "How procedure volume and ratio work together (skill + judgment). Published surgical research consistently links higher surgeon procedure volume with lower complication rates and better technical execution. Pairing high volume in a specific procedure (such as lumbar microdiscectomy, laminectomy, posterior cervical foraminotomy, or ACDF) with a higher decompression-to-fusion ratio helps patients identify surgeons who combine strong technical skill with conservative, evidence-based surgical judgment.",
    );
    expect(howToRead.HOW_TO_READ_ITEMS).toHaveLength(5);
  });
  it("has the 7-part Spinal Fusion Myths video series with valid YouTube links for Parts 1-2 and release dates for Parts 3-7", () => {
    expect(videos.VIDEOS_TITLE).toBe('The 7-Part "Spinal Fusion Myths" Video Series');
    expect(videos.SERIES_EPISODES).toHaveLength(7);
    expect(videos.SERIES_EPISODES[0].youtubeId).toBe("-7vxiO2EhNs");
    expect(parseYouTubeId(videos.SERIES_EPISODES[0].youtubeUrl)).toBe("-7vxiO2EhNs");
    expect(videos.SERIES_EPISODES[1].youtubeId).toBe("vtoa4pmkSzE");
    expect(parseYouTubeId(videos.SERIES_EPISODES[1].youtubeUrl)).toBe("vtoa4pmkSzE");
    expect(videos.SERIES_EPISODES.slice(2).map((ep) => ep.releaseStatus)).toEqual([
      "Releasing December 19, 2026",
      "Releasing December 26, 2026",
      "Releasing January 2, 2027",
      "Releasing January 9, 2027",
      "Releasing January 16, 2027",
    ]);
    expect(videos.SERIES_EPISODES[6].partLabel).toBe("Part 7 (Series Finale)");
  });
  it("has five pocket card questions, four Why ask explanations, and the highlighted case log request", () => {
    expect(pocket.POCKET_CARD_INTRO).toContain("Print this 1-page checklist");
    expect(pocket.POCKET_CARD_ITEMS).toHaveLength(5);
    expect(pocket.POCKET_CARD_QUESTIONS).toHaveLength(5);
    expect(pocket.POCKET_CARD_ITEMS[0].question).toContain("structured non-surgical care");
    expect(pocket.POCKET_CARD_ITEMS[0].whyAsk).toContain("80% to 95% of patients");
    expect(pocket.POCKET_CARD_ITEMS[1].question).toContain("standing bending (flexion-extension) X-rays");
    expect(pocket.POCKET_CARD_ITEMS[1].whyAsk).toContain("2016 Swedish SSEP");
    expect(pocket.POCKET_CARD_ITEMS[1].whyAsk).toContain("2021 Norwegian NORDSTEN-DS");
    expect(pocket.POCKET_CARD_ITEMS[2].highlighted).toBe(true);
    expect(pocket.POCKET_CARD_HIGHLIGHTED_QUESTION).toContain("HIPAA-compliant 2-year hospital recertification case log");
    expect(pocket.POCKET_CARD_ITEMS[3].question).toContain("fuse only the single unstable level");
    expect(pocket.POCKET_CARD_ITEMS[3].whyAsk).toContain("rigid lever arm");
    expect(pocket.POCKET_CARD_ITEMS[4].question).toContain("5- and 10-year repeat surgery rates");
    expect(pocket.POCKET_CARD_ITEMS[4].whyAsk).toContain("3 to 10+ years after fusion");
  });
  it("evidence library has the annual update commitment, 5 core pillars, and all 6 landmark citations and registries", () => {
    expect(evidence.ANNUAL_UPDATE_COMMITMENT_BODY).toContain("updating this Evidence Library annually");
    expect(evidence.ANNUAL_UPDATE_COMMITMENT_BODY).toContain("next year’s update will focus on non-operative treatments");
    expect(evidence.CORE_EVIDENCE_PILLARS).toHaveLength(5);
    expect(evidence.CORE_EVIDENCE_PILLARS[0]).toContain("Non-operative treatments succeed in 80% to 95%");
    expect(evidence.CORE_EVIDENCE_PILLARS[1]).toContain("4x to 5x more fusions per capita than Scandinavian surgeons");
    expect(evidence.CORE_EVIDENCE_PILLARS[2]).toContain("20% to 40%+ of patients over 5 to 15 years");
    expect(evidence.CORE_EVIDENCE_PILLARS[4]).toContain("prevent adjacent segment disease");
    expect(evidence.KEY_CITATIONS).toHaveLength(6);
    expect(evidence.KEY_CITATIONS[0].title).toContain("NORDSTEN-DS — New England Journal of Medicine, 2021");
    expect(evidence.KEY_CITATIONS[1].title).toContain("SSEP — New England Journal of Medicine, 2016");
    expect(evidence.KEY_CITATIONS[2].title).toContain("NORDSTEN-DS 5-Year Follow-Up (The BMJ, 2024)");
    expect(evidence.KEY_CITATIONS[3].title).toContain("Swespine");
    expect(evidence.KEY_CITATIONS[4].title).toContain("NORspine");
    expect(evidence.KEY_CITATIONS[5].title).toContain("UK NICE Guidelines");
  });
  it("nominate page has Dr. Ferree's heading and intro paragraphs", () => {
    expect(nominate.NOMINATE_TITLE).toBe("Nominate a Motion-Preserving Spine Surgeon");
    expect(nominate.NOMINATE_INTRO_PARAGRAPHS).toHaveLength(2);
    expect(nominate.NOMINATE_INTRO_PARAGRAPHS[1]).toContain("Surgeons never pay to be listed on GlobalSpineEvidence.org.");
  });
  it("about page has Dr. Ferree's biography, training/philosophy, 5-year goal, and educational links with no phone or referral links", () => {
    expect(about.ABOUT_TITLE).toBe("About Dr. Bret Ferree, MD");
    expect(about.ABOUT_BIOGRAPHY).toContain("Cincinnati, Ohio with 40 years of clinical experience");
    expect(about.ABOUT_BIOGRAPHY).toContain("more than 25,000 patients");
    expect(about.ABOUT_PHILOSOPHY_TITLE).toBe("Training & Clinical Philosophy");
    expect(about.ABOUT_PHILOSOPHY_ITEMS.map((i) => i.label)).toEqual([
      "Fellowship Training",
      "Patient-First Philosophy",
      "Our 5-Year National Goal",
    ]);
    expect(about.ABOUT_PHILOSOPHY_ITEMS[2].body).toContain("reduce unnecessary spinal fusions in the United States by 50%");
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
