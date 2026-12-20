import { describe, expect, it } from "vitest";
import * as site from "@/content/site";
import * as howToRead from "@/content/how-to-read";
import * as videos from "@/content/videos";
import * as pocket from "@/content/pocket-card";
import * as evidence from "@/content/evidence";
import * as about from "@/content/about";
import * as disclaimer from "@/content/disclaimer";
import * as profile from "@/content/profile";
import { parseYouTubeId } from "@/lib/youtube";

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

// House-drafted strings (Dr. Ferree's own verbatim wording keeps his punctuation and phrasing as supplied).
const houseDrafted = [
  // The "How to Use This Site" bullets (December 19, 2026) and the skill and judgment box
  // (December 20, 2026) are Dr. Ferree's words.
  Object.entries(site)
    .filter(([key]) => !["HOW_TO_USE_ITEMS", "SKILL_JUDGMENT_TITLE", "SKILL_JUDGMENT_ITEMS"].includes(key))
    .map(([, value]) => value),
  disclaimer,
  howToRead.HOW_TO_READ_TITLE,
  howToRead.HOW_TO_READ_FOOTNOTE,
  howToRead.HOW_TO_READ_ITEMS.filter((item) => !item.fromClient).map((item) => [item.heading, item.body]),
  howToRead.BADGE_LEGEND_TITLE,
  howToRead.BADGE_LEGEND_LEAD,
  howToRead.BADGE_LEGEND_ITEMS.filter((item) => !item.fromClient).map((item) => [item.colour, item.title, item.text]),
  pocket.CHECKLIST_COLUMNS,
  evidence.EVIDENCE_TITLE,
  evidence.EVIDENCE_INTRO,
  evidence.ANNUAL_UPDATE_COMMITMENT_TITLE,
  evidence.CORE_PILLARS_TITLE,
  evidence.KEY_CITATIONS_TITLE,
  profile.BADGES_NOTE,
  profile.SEARCH_BADGES_NOTE,
  profile.CERVICAL_NOTE_TITLE,
  profile.CERVICAL_NOTE,
  profile.NECK_PCF_LABEL,
  profile.NECK_CDR_LABEL,
  profile.NECK_COMBINED_LABEL,
  profile.NECK_SORT_TEXT,
  profile.NECK_COUNTS_NOTE,
  profile.BOUNDS_NOTE,
  profile.SEARCH_BOUNDS_NOTE,
  profile.SURGICAL_BALANCE_TITLE,
  profile.PLAIN_SUMMARY_LABEL,
  profile.TOP_PROCEDURES_TITLE,
  profile.TOP_PROCEDURES_NOTE,
  profile.TOP_PROCEDURES_NONE,
  ...Object.values(profile.REGION_TITLES),
  ...Object.values(profile.BADGE_GROUP_INTROS),
  ...Object.values(profile.CPT_NAMES),
  ...Object.values(profile.CPT_GROUP_KINDS),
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
  it("no longer has the procedure volume and ratio bullet, which the skill and judgment box replaced (December 20, 2026)", () => {
    expect(howToRead.HOW_TO_READ_ITEMS.map((i) => i.heading)).toEqual([
      "Scandinavian benchmarks",
      "Counts under 11 are hidden",
      "Original Medicare Part B only",
      "Some surgeons need more fusions",
    ]);
    expect(strings(howToRead).join(" ")).not.toContain("How procedure volume and ratio work together");
  });
  it("has the 7-part Spinal Fusion Myths video series with valid YouTube links for Parts 1-3 and release dates for Parts 4-7", () => {
    expect(videos.VIDEOS_TITLE).toBe('The 7-Part "Spinal Fusion Myths" Video Series');
    expect(videos.SERIES_EPISODES).toHaveLength(7);
    expect(videos.SERIES_EPISODES[0].youtubeId).toBe("-7vxiO2EhNs");
    expect(parseYouTubeId(videos.SERIES_EPISODES[0].youtubeUrl)).toBe("-7vxiO2EhNs");
    expect(videos.SERIES_EPISODES[1].youtubeId).toBe("vtoa4pmkSzE");
    expect(parseYouTubeId(videos.SERIES_EPISODES[1].youtubeUrl)).toBe("vtoa4pmkSzE");
    expect(videos.SERIES_EPISODES[2].youtubeId).toBe("VGciQyrAHM8");
    expect(parseYouTubeId(videos.SERIES_EPISODES[2].youtubeUrl)).toBe("VGciQyrAHM8");
    expect(videos.SERIES_EPISODES[2].title).toBe("Single-Level vs. Multilevel Spinal Fusion: The Domino Effect");
    expect(videos.SERIES_EPISODES[2].releaseStatus).toBeUndefined();
    expect(videos.SERIES_EPISODES.slice(3).map((ep) => ep.releaseStatus)).toEqual([
      "Releasing December 26, 2026",
      "Releasing January 2, 2027",
      "Releasing January 9, 2027",
      "Releasing January 16, 2027",
    ]);
    expect(videos.SERIES_EPISODES[6].partLabel).toBe("Part 7 (Series Finale)");
  });
  it("has Dr. Ferree's Step 1 question for a low ratio, as he gave it on December 20, 2026", () => {
    const ask = pocket.POCKET_CARD_STEPS[0].items[2];
    expect(ask.label).toBe("What to Ask if Their Ratio Is Low");
    expect(ask.body).toBe(
      "\"Your public Medicare data shows a high rate of spinal fusions relative to decompressions alone. Does your practice focus on trauma, tumors, or severe spinal deformity—or do you routinely fuse patients with standard spinal stenosis?\"",
    );
    expect(strings(pocket).join(" ")).not.toContain("or disc herniations");
  });
  it("has Dr. Ferree's Shared Decision-Making Pocket Card: five steps, the four-row checklist and the footer line", () => {
    expect(pocket.POCKET_CARD_TITLE).toBe("Shared Decision-Making Pocket Card");
    expect(pocket.POCKET_CARD_SUBTITLE).toBe("How to Verify Your Spine Surgery Options Before You Decide");
    expect(pocket.POCKET_CARD_INTRO).toContain("use these five evidence-based verification steps");
    expect(pocket.POCKET_CARD_STEPS.map((s) => s.title.slice(0, 7))).toEqual(["Step 1:", "Step 2:", "Step 3:", "Step 4:", "Step 5:"]);
    expect(pocket.POCKET_CARD_STEPS[0].items.map((i) => i.label)).toEqual(["Action", "Why It Matters", "What to Ask if Their Ratio Is Low"]);
    for (const step of pocket.POCKET_CARD_STEPS.slice(1)) {
      expect(step.items.map((i) => i.label)).toEqual(["Question to Ask", "Evidence Benchmark", "Watch Out For"]);
    }
    expect(pocket.POCKET_CARD_STEPS[2].items[1].body).toContain("the Swedish Spinal Stenosis Study (SSSS)");
    expect(pocket.POCKET_CARD_STEPS.filter((s) => s.highlighted).map((s) => s.title)).toEqual([
      "Step 5: Request De-Identified Outcome & Case Log Transparency",
    ]);
    expect(pocket.CHECKLIST_TITLE).toBe("Quick Red-Flag vs. Green-Flag Checklist");
    expect(pocket.CHECKLIST_ROWS).toHaveLength(4);
    expect(pocket.CHECKLIST_ROWS[0]).toEqual({
      evidenceAligned: "Encourages structured non-surgical care first when safe",
      caution: "Recommends immediate elective fusion without a conservative trial",
    });
    expect(pocket.CHECKLIST_ROWS[3].caution).toBe("Pressures you to schedule quickly or discourages second opinions");
    expect(pocket.POCKET_CARD_FOOTER).toBe(
      "Educational resource provided by Global Spine Evidence. For informational and shared decision-making purposes only; not medical advice.",
    );
    expect(strings(pocket).join(" ")).not.toContain("SSEP");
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
    expect(evidence.KEY_CITATIONS[1].title).toContain("SSSS — New England Journal of Medicine, 2016");
    expect(evidence.KEY_CITATIONS[2].title).toContain("NORDSTEN-DS 5-Year Follow-Up (The BMJ, 2024)");
    expect(evidence.KEY_CITATIONS[2].citation).toBe(
      "Kgomotso EL, Hellum C, Fagerland MW, et al. Decompression alone or with fusion for degenerative lumbar spondylolisthesis (Nordsten-DS): five year follow-up of a randomised, multicentre, non-inferiority trial. BMJ. 2024;386:e079771.",
    );
    expect(strings(evidence).join(" ")).not.toContain("SSEP");
    expect(evidence.KEY_CITATIONS[3].title).toContain("Swespine");
    expect(evidence.KEY_CITATIONS[4].title).toContain("NORspine");
    expect(evidence.KEY_CITATIONS[5].title).toContain("UK NICE Guidelines");
  });
  it("about page is Dr. Ferree's About Global Spine Evidence text, with educational links and no phone or referral links", () => {
    expect(about.ABOUT_TITLE).toBe("About Global Spine Evidence");
    expect(about.ABOUT_INTRO).toContain("independent, public-interest educational initiative");
    expect([about.ABOUT_MISSION_TITLE, about.ABOUT_METHODOLOGY_TITLE, about.ABOUT_ADVISORY_TITLE, about.ABOUT_INDEPENDENCE_TITLE]).toEqual([
      "Our Mission & 5-Year Goal",
      "Data & Methodology",
      "Clinical Advisory & Educational Video Production",
      "Independence & Editorial Standards",
    ]);
    expect(about.ABOUT_MISSION_ITEMS[1].body).toContain("Reduce unnecessary U.S. spinal fusions by 50% over the next five years");
    expect(about.ABOUT_METHODOLOGY_ITEMS.map((i) => i.label)).toEqual([
      "Public CMS Medicare Claims Data",
      "Patient Privacy (<11 Suppression)",
      "Scope & Clinical Context",
      "International Registry & Trial Benchmarks",
      "Annual Data Updates",
    ]);
    // Milestone 5 edits (Dec 18, 2026): CPT list matches the Phase 1 database groups (no 63081)
    // and Scope says "most patients under age 65" to match the disclaimer.
    const cptBody = about.ABOUT_METHODOLOGY_ITEMS[0].body;
    expect(cptBody).toContain("decompression without fusion (63030, 63047, 63005, 63017, 63020, 63045, 63001, 63015)");
    expect(cptBody).toContain("primary fusion procedures (22633, 22612, 22558, 22630, 22551, 22554, 22600)");
    expect(cptBody).not.toContain("63081");
    const scopeBody = about.ABOUT_METHODOLOGY_ITEMS[2].body;
    expect(scopeBody).toContain("most patients under age 65");
    expect(scopeBody).not.toContain("or patients under age 65");
    expect(about.ABOUT_INDEPENDENCE_ITEMS.map((i) => i.label)).toEqual([
      "Zero Commercial Influence",
      "No Paid Placements or Rankings",
      "Educational Purpose Only",
    ]);
    expect(about.ABOUT_YOUTUBE.href).toBe("https://www.YouTube.com/@DrBretFerree");
    expect(about.ABOUT_LINKEDIN.href).toBe("https://www.linkedin.com/in/bret-ferree-8509b5126/");
    const aboutText = strings(about).join(" ");
    expect(aboutText).not.toMatch(/\b\d{3}[-.\s)]?\d{3}[-.\s]\d{4}\b/);
    expect(aboutText).not.toMatch(/tel:|schedule an appointment|clinic referral|book an appointment/i);
  });
  it("Part 7 states the 5-year goal as cutting unnecessary spinal fusions, as on the About page", () => {
    expect(videos.SERIES_EPISODES[6].summary).toContain("our bold 5-year goal to cut unnecessary U.S. spinal fusions by 50%");
  });
  it("homepage subheadline is Dr. Ferree's Phase 2 wording", () => {
    expect(site.MISSION).toBe(
      "Global Spine Evidence is a free, independent public-interest initiative dedicated to helping patients, families, and clinicians make evidence-based spine care decisions using peer-reviewed randomized trials, international spine registries, and public CMS Medicare data.",
    );
  });
  it("lists the five navigation items (no Nominate a Surgeon) and seven procedures", () => {
    expect(site.NAV_ITEMS.map((n) => n.label)).toEqual([
      "Find a Surgeon",
      "Videos",
      "Pocket Card",
      "Evidence Library",
      "About Global Spine Evidence",
    ]);
    expect(site.NAV_ITEMS.map((n) => n.href)).not.toContain("/nominate");
    expect(site.PROCEDURE_OPTIONS).toHaveLength(7);
    expect(site.RADIUS_OPTIONS).toEqual([10, 25, 50, 100, 300]);
  });
});

describe("Phase 3 (December 19, 2026)", () => {
  it("How to Use This Site has Dr. Ferree's three bullets, one per tab, in the tab order (bullets 1 and 3 as updated December 20, 2026)", () => {
    expect(site.HOW_TO_USE_TITLE).toBe("How to Use This Site");
    expect(site.HOW_TO_USE_ITEMS.map((i) => i.tab)).toEqual(site.SEARCH_TABS.map((t) => t.key));
    expect(site.HOW_TO_USE_ITEMS.map((i) => i.heading)).toEqual(site.SEARCH_TABS.map((t) => t.label));
    expect(site.HOW_TO_USE_ITEMS[0].body).toBe(
      "Choose this tab to check a specific surgeon's Medicare track record or open multiple surgeon profiles one after another to compare them.",
    );
    expect(site.HOW_TO_USE_ITEMS[1].body).toBe(
      "Choose this tab if you want a surgeon who follows the world's best-evidence guidelines on decompression alone vs. fusion—for example, if you have been told you need surgery for lumbar spinal stenosis, especially with degenerative spondylolisthesis. As explained in How to Read These Numbers and our videos, look for surgeons who perform substantially more decompressions alone than fusions (≥ 3.0 : 1).",
    );
    expect(site.HOW_TO_USE_ITEMS[2].body).toBe(
      "Choose this tab if you want a surgeon highly skilled in a specific procedure—for example, if you have been told you need surgery for a herniated disc or spinal stenosis, check Lumbar Microdiscectomy, Lumbar Laminectomy, ACDF, or Posterior Cervical Foraminotomy (PCF). Look for high procedure counts—and for low back procedures, look for a green motion-preserving badge.",
    );
  });

  it("the color badge legend uses Dr. Ferree's green, yellow and red lines, the confirmed red wording, the yellow line's added sentence, and a gray line", () => {
    const items = howToRead.BADGE_LEGEND_ITEMS;
    expect(items.map((i) => i.colour)).toEqual(["Green", "Yellow", "Red", "Gray"]);
    expect(items.map((i) => i.title)).toEqual([
      "Motion-Preserving Focus",
      "Balanced / Mixed Practice",
      "Fusion-Heavy Practice",
      "Low Medicare Volume or Mixed / Unclassified Volume",
    ]);
    expect(items[0].text).toBe(
      "Performs at least 3 decompressions without fusion for every 1 fusion (≥ 3.0 : 1), or consistently avoids fusion (<11 fusions/year with high decompression volume).",
    );
    // The yellow line's second and third sentences were added on Dr. Ferree's approval, December 20, 2026,
    // and its first sentence is the one he updated later that day.
    expect(items[1].text).toBe(
      "Performs at least 1.5 but fewer than 3 decompressions for every 1 fusion. When CMS hid some counts, the badge goes by the lowest ratio those counts allow. Surgeons with at least 30 published decompressions and no published fusion count in any year also get this badge, unless they qualify for green.",
    );
    expect(items[2].text.startsWith("Performs fewer than 1.5 decompressions alone for every 1 fusion")).toBe(true);
    expect(items[2].text).toContain(
      "(Surgeons treating trauma, tumors, or severe deformity may legitimately perform more fusions—ask about their clinical focus.)",
    );
    expect(items[3].text).toContain("(Low Medicare Volume)");
    expect(items[3].text).toContain("(Mixed / Unclassified Volume)");
    // Every badge kind is explained exactly once.
    const kinds = items.flatMap((i) => i.kinds);
    expect([...kinds].sort()).toEqual(Object.keys(profile.BADGE_TITLES).sort());
  });

  it("the screen-reader colour names match the legend", () => {
    for (const item of howToRead.BADGE_LEGEND_ITEMS) {
      for (const kind of item.kinds) expect(profile.BADGE_COLOURS[kind]).toBe(item.colour.toLowerCase());
    }
  });

  it("63030 and 63047 are their own procedure choices next to the combined lumbar decompression choice", () => {
    expect(site.PROCEDURE_OPTIONS.slice(0, 3)).toEqual([
      { key: "lumbar_decomp", label: "Lumbar Decompression Without Fusion" },
      { key: "lumbar_63030", label: "Lumbar Microdiscectomy / Laminotomy (63030)" },
      { key: "lumbar_63047", label: "Lumbar Laminectomy for Stenosis (63047)" },
    ]);
    expect(site.SINGLE_CODE_PROCEDURES.lumbar_63030).toEqual({ code: "63030", group: "lumbar_decomp" });
    expect(site.SINGLE_CODE_PROCEDURES.lumbar_63047).toEqual({ code: "63047", group: "lumbar_decomp" });
    for (const p of site.PROCEDURE_OPTIONS) expect(site.PROCEDURE_REGIONS[p.key]).toMatch(/^(lumbar|cervical)$/);
  });

  it("practice pattern badges are shown for the low back only, and the cervical note names the five codes", () => {
    expect(profile.BADGE_REGIONS).toEqual(["lumbar"]);
    for (const code of ["63020", "63045", "63001", "63015", "22856"]) expect(profile.CERVICAL_NOTE).toContain(code);
    expect(profile.CERVICAL_NOTE).toContain("65 and older");
  });
});

describe("Phase 4 (December 20, 2026)", () => {
  it("the skill and judgment box has Dr. Ferree's title and three points in his words", () => {
    expect(site.SKILL_JUDGMENT_TITLE).toBe("How to Spot Technical Skill + Conservative Surgical Judgment");
    expect(site.SKILL_JUDGMENT_ITEMS.map((i) => `${i.heading}: ${i.body}`)).toEqual([
      "High Procedure Counts = Technical Expertise: Published surgical research consistently links higher procedure counts with lower complication rates and refined technical execution. On this site, high procedure counts are a data-based measure of surgical experience—not an assembly-line practice.",
      "Green Motion-Preserving Badge = Sound Judgment: Some spine operations preserve natural motion (decompression alone), while others permanently lock spinal joints (fusion). Surgeons who favor motion-preserving procedures—performing at least 3 decompressions without fusion for every 1 fusion (≥ 3.0 : 1)—earn a green Motion-Preserving Focus badge.",
      "The Best Combination: Look for surgeons with high procedure counts in your specific operation, particularly paired with a green motion-preserving badge.",
    ]);
  });

  it("the procedure tab is called Surgeons With High Procedure Counts, and the old name is gone from the site's text", () => {
    expect(site.SEARCH_TABS.map((t) => t.label)).toEqual([
      "Look Up a Surgeon by Name",
      "Find Motion-Preserving Surgeons Near You",
      "Surgeons With High Procedure Counts",
    ]);
    expect(site.HOW_TO_USE_ITEMS[2].heading).toBe("Surgeons With High Procedure Counts");
    const all = [site, howToRead, videos, pocket, evidence, about, disclaimer, profile].flatMap((m) => strings(m)).join(" ");
    expect(all).not.toMatch(/highest-volume/i);
  });

  it("neck cards label the low back badge, and Dr. Ferree's note says why it is shown", () => {
    expect(profile.LOW_BACK_BADGE_LABEL).toBe("Low Back Practice Pattern:");
    expect(`${profile.LOW_BACK_NOTE_TITLE} ${profile.LOW_BACK_NOTE}`).toBe(
      "Why we show each surgeon's Low Back Practice Badge here: Because almost all U.S. and Scandinavian surgeons perform more ACDFs than motion-preserving neck procedures in patients 65 and older, neck counts alone do not separate conservative practices from fusion-heavy ones. Showing each surgeon's Low Back Practice Pattern badge helps you identify surgeons who consistently favor motion preservation in the lumbar spine—a strong indicator of conservative, evidence-based surgical judgment across their entire spine practice.",
    );
    // The badge itself is still the low back's only.
    expect(profile.BADGE_REGIONS).toEqual(["lumbar"]);
  });
});
