import { describe, expect, it } from "vitest";
import * as site from "@/content/site";
import * as howToRead from "@/content/how-to-read";
import * as videos from "@/content/videos";
import * as pocket from "@/content/pocket-card";
import * as evidence from "@/content/evidence";
import * as about from "@/content/about";
import * as disclaimer from "@/content/disclaimer";
import * as profile from "@/content/profile";
import { parseTab } from "@/lib/search-params";
import { parseYouTubeId } from "@/lib/youtube";

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

// House-drafted strings (Dr. Ferree's own verbatim wording keeps his punctuation and phrasing as supplied).
const houseDrafted = [
  // The homepage guide box (December 23, 2026) and the paragraph above it (December 29, 2026) are in Dr. Ferree's words.
  Object.entries(site)
    .filter(([key]) => !key.startsWith("GUIDE_") && key !== "HOME_BRIDGE")
    .map(([, value]) => value),
  disclaimer,
  howToRead.HOW_TO_READ_FOOTNOTE,
  howToRead.HOW_TO_READ_ITEMS.filter((item) => !item.fromClient).map((item) => [item.heading, item.body]),
  howToRead.BADGE_LEGEND_TITLE,
  howToRead.BADGE_LEGEND_LEAD,
  howToRead.BADGE_LEGEND_ITEMS.filter((item) => !item.fromClient).map((item) => [item.colour, item.title, item.text]),
  howToRead.BADGE_RULES_TITLE,
  howToRead.BADGE_RULES_LEAD,
  howToRead.BADGE_RULES.map((rule) => rule.text),
  howToRead.BADGE_REGION_HEADINGS,
  howToRead.NECK_BADGE_LEGEND_LEAD,
  // On the neck's green, yellow and red lines only the colour, dash and name are Dr. Ferree's.
  howToRead.NECK_BADGE_LEGEND_ITEMS.map((item) => [item.colour, item.title, item.text]),
  howToRead.TDR_LEGEND_TITLE,
  howToRead.TDR_LEGEND_TEXT,
  howToRead.NECK_BADGE_RULES_LEAD,
  howToRead.NECK_BADGE_RULES.map((rule) => rule.text),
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
  profile.NECK_SORT_TEXT,
  ...Object.values(profile.NECK_BADGE_SUBLABELS),
  ...Object.values(profile.NECK_BADGE_GROUP_INTROS),
  profile.NECK_NEXT_STEP_TEXT,
  profile.LOW_BACK_ON_PROFILE_NOTE,
  profile.CARD_PROFILE_LINK_NECK,
  profile.CARD_BADGE_LABEL,
  profile.CARD_COUNT_LOW_BACK,
  profile.CARD_COUNT_NECK,
  profile.BOUNDS_NOTE,
  profile.SEARCH_COUNTS_NOTE,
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

/** Every text in the content files. */
const allText = () => [site, howToRead, videos, pocket, evidence, about, disclaimer, profile].flatMap((m) => strings(m)).join(" ");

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
  it("has Dr. Ferree's Scandinavian benchmarks note in How We Calculate Surgical Judgment & Medicare Counts", () => {
    expect(howToRead.SCANDINAVIAN_BENCHMARK_TEXT).toContain("4x to 5x more spinal fusions per capita overall");
    expect(howToRead.SCANDINAVIAN_BENCHMARK_TEXT).toContain("5x to 7x more lumbar fusions");
    expect(howToRead.SCANDINAVIAN_BENCHMARK_TEXT).toContain("only 7% of patients (a ~13:1 decompression-to-fusion ratio)");
    expect(howToRead.SCANDINAVIAN_BENCHMARK_TEXT).toContain("above 3.0 : 1");
    expect(howToRead.HOW_TO_READ_ITEMS[0].body).toBe(howToRead.SCANDINAVIAN_BENCHMARK_TEXT);
  });
  it("no longer has the procedure volume and ratio bullet, taken out on December 20, 2026", () => {
    expect(howToRead.HOW_TO_READ_ITEMS.map((i) => i.heading)).toEqual([
      "Scandinavian benchmarks",
      "Counts under 11 are hidden",
      "Original Medicare Part B only",
      "Some surgeons need more fusions",
    ]);
    expect(strings(howToRead).join(" ")).not.toContain("How procedure volume and ratio work together");
  });
  it("has the 7-part Spinal Fusion Myths video series with valid YouTube links for Parts 1-5 and release dates for Parts 6-7", () => {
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
    expect(videos.SERIES_EPISODES[3].youtubeId).toBe("xsCflZlPV8c");
    expect(parseYouTubeId(videos.SERIES_EPISODES[3].youtubeUrl)).toBe("xsCflZlPV8c");
    expect(videos.SERIES_EPISODES[3].title).toBe("Why U.S. Spine Surgeons Resist Changing: Training, Bias & Pay");
    expect(videos.SERIES_EPISODES[3].releaseStatus).toBeUndefined();
    expect(videos.SERIES_EPISODES[3].summary).toContain("surgeon recall bias, and the $286K annual pay gap plus implant royalties.");
    expect(videos.SERIES_EPISODES[5].summary).toContain("how to request a surgeon's HIPAA-compliant 1-year hospital recertification case log, and how to use");
    expect(videos.SERIES_EPISODES[4].youtubeId).toBe("wLj2yx38bQs");
    expect(parseYouTubeId(videos.SERIES_EPISODES[4].youtubeUrl)).toBe("wLj2yx38bQs");
    expect(videos.SERIES_EPISODES[4].title).toBe("4 Common Myths About Lumbar Fusion, MIS, Alignment & Back Pain");
    expect(videos.SERIES_EPISODES[4].releaseStatus).toBeUndefined();
    expect(videos.SERIES_EPISODES.slice(5).map((ep) => ep.releaseStatus)).toEqual([
      "Releasing January 7, 2027",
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
    expect(pocket.POCKET_CARD_STEPS[0].items.map((i) => i.label)).toEqual(["Action", "Why It Matters", "What to Ask if Their Ratio Is Low", "Action Tip"]);
    for (const step of pocket.POCKET_CARD_STEPS.slice(1)) {
      expect(step.items.map((i) => i.label)).toEqual(["Question to Ask", "Evidence Benchmark", "Watch Out For"]);
    }
    expect(pocket.POCKET_CARD_STEPS[2].items[1].body).toContain("the Swedish Spinal Stenosis Study (SSSS)");
    expect(pocket.POCKET_CARD_STEPS.filter((s) => s.highlighted).map((s) => s.title)).toEqual([
      "Step 5: Request Anonymous Outcome & Case Log Transparency",
    ]);
    expect(pocket.CHECKLIST_TITLE).toBe("Quick Green-Flag vs. Caution Checklist");
    expect(pocket.POCKET_CARD_STEPS[2].items[0].body).toBe(
      '"Did I get standing flexion-extension X-rays? Did they show abnormal motion? Is that a matter of judgment, or would any surgeon I go to for a second opinion find that as well?"',
    );
    expect(pocket.POCKET_CARD_STEPS[4].items[0].body).toBe(
      `"Can you share an anonymous summary of the procedures you have performed over the past year—referred to as 'de-identified' case logs by hospital credentialing and board recertification bodies—and your personal complication/reoperation rates for this operation?"`,
    );
    expect(pocket.POCKET_CARD_STEPS[4].items[1].body).toContain('already maintain anonymous ("de-identified") surgical case logs');
    expect(strings(pocket).join(" ")).not.toMatch(/two years|a de-identified summary|Red-Flag/);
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
      "Transparency & Conflict-of-Interest Disclosure",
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
  it("homepage subheadline and the paragraph under it are Dr. Ferree's wording (December 17 and 29, 2026)", () => {
    expect(site.HOME_BRIDGE).toBe(
      "Based on the world's best clinical trials and international spine registries, the evidence indicates that the best medical practice in most cases is to free pinched nerves without fusion. This website helps you find surgeons whose Medicare practice patterns reflect that motion-preserving approach, and who have the experience to guide your care. Each surgeon receives separate Surgical Judgment badges for the low back and the neck.",
    );
    expect(site.MISSION).toBe(
      "Global Spine Evidence is a free, independent public-interest initiative dedicated to helping patients, families, and clinicians make evidence-based spine care decisions based upon peer-reviewed randomized trials, international spine registries, and public CMS Medicare data.",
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
  it("the color badge legend uses Dr. Ferree's green, yellow and red lines, the confirmed red wording, the yellow line's added sentence, and a gray line", () => {
    const items = howToRead.BADGE_LEGEND_ITEMS;
    expect(items.map((i) => i.colour)).toEqual(["Green", "Yellow", "Red", "Gray"]);
    expect(items.map((i) => i.title)).toEqual([
      "Motion-Preserving Focus",
      "Balanced / Mixed Practice",
      "Fusion-Heavy Practice",
      "Low Medicare Volume or Partial Data",
    ]);
    expect(items[0].text).toBe(
      "Performs at least 3 decompressions without fusion for every 1 fusion (≥ 3.0 : 1), or has at least 30 published decompressions, a lowest possible ratio of at least 2.0 : 1, and a published fusion count in no more than one year.",
    );
    // The yellow line's second and third sentences were added on Dr. Ferree's approval, December 20, 2026,
    // and its first sentence is the one he updated later that day. The last sentence names the green badge's
    // priority for every surgeon since December 29, 2026: a lowest possible ratio from 2.0 can now be green.
    expect(items[1].text).toBe(
      "Performs at least 1.5 but fewer than 3 decompressions for every 1 fusion. When CMS hid some counts, the badge goes by the lowest ratio those counts allow. Surgeons with at least 30 published decompressions and no published fusion count in any year also get this badge. A surgeon who qualifies for green gets the green badge instead.",
    );
    expect(items[2].text.startsWith("Performs fewer than 1.5 decompressions alone for every 1 fusion")).toBe(true);
    expect(items[2].text).toContain(
      "(Surgeons treating trauma, tumors, or severe deformity may legitimately perform more fusions—ask about their clinical focus.)",
    );
    expect(items[3].text).toContain("(Low Medicare Volume)");
    expect(items[3].text).toContain("(Partial Data)");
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

  it("the cervical note names the codes on both sides of the badge and the disc replacement code", () => {
    const note = profile.CERVICAL_NOTE.join(" ");
    for (const code of ["63020", "63045", "63001", "63015", "22551", "22554", "22600", "22856"]) expect(note).toContain(code);
    expect(note).toContain("65 and older");
  });
});

describe("Phase 4 (December 20, 2026)", () => {
  it("the procedure tab is called Surgeons With High Procedure Counts, and the old name is gone from the site's text", () => {
    expect(site.SEARCH_TABS.find((t) => t.key === "procedure")?.label).toBe("Surgeons With High Procedure Counts");
    expect(allText()).not.toMatch(/highest-volume/i);
  });
});

describe("Phase 5 (December 23, 2026)", () => {
  it("the search tabs are in Dr. Ferree's order, and the homepage opens Surgical Judgment Near You", () => {
    expect(site.SEARCH_TABS.map((t) => `${t.key}: ${t.label}`)).toEqual([
      "zip: Surgical Judgment Near You",
      "procedure: Surgeons With High Procedure Counts",
      "name: Look Up a Surgeon by Name",
    ]);
    expect(parseTab(undefined)).toBe("zip");
    expect(parseTab("nonsense")).toBe("zip");
    for (const t of site.SEARCH_TABS) expect(parseTab(t.key)).toBe(t.key);
  });

  it("the homepage guide box has Dr. Ferree's words, with the low back named in the second-opinion rule (December 24, 2026)", () => {
    expect(site.GUIDE_RULES_TITLE).toBe("Two Simple Rules");
    expect(site.GUIDE_RULES.map((r) => `${r.heading} = ${r.body}`)).toEqual([
      "Conservative Surgical Judgment = a Green low back (Motion-Preserving Focus) or neck (Cervical Decompression Focus) badge showing the surgeon favors freeing pinched nerves without fusion.",
      "Technical Experience = Look for higher procedure counts in your specific operation, because decades of surgical research link higher procedure experience with lower complication rates.",
    ]);
    expect(`${site.GUIDE_SEARCH_TITLE}: ${site.GUIDE_SEARCH_TEXT}`).toBe(
      "How to Search: Start with Surgical Judgment Near You to see local surgeons who favor motion preservation. If you don't see your surgeon near the top of that list, select Look Up a Surgeon by Name to check their record.",
    );
    expect(`${site.GUIDE_SECOND_OPINION_TITLE}: ${site.GUIDE_SECOND_OPINION_TEXT}`).toBe(
      "Second-Opinion Rule of Thumb: If a surgeon with a Red (Fusion-Heavy) low back badge recommends a spinal fusion for routine stenosis or back pain, get a second opinion from a surgeon with a Green (Motion-Preserving Focus) low back badge before deciding. Across the top 25 U.S. metro areas, patients have 1 to 16 Green-badge low back surgeons within 50 miles of the city center.",
    );
    // The box names two of the tabs; they must be the tabs' names.
    for (const key of ["zip", "name"]) {
      expect(site.GUIDE_SEARCH_TEXT).toContain(site.SEARCH_TABS.find((t) => t.key === key)!.label);
    }
    // No ratio or "<11" on the box.
    const box = strings([site.GUIDE_RULES, site.GUIDE_SEARCH_TEXT, site.GUIDE_SECOND_OPINION_TEXT]).join(" ");
    expect(box).not.toMatch(/: 1|<11|\bratios?\b/i);
  });

  it("the names taken off the site are gone from every text", () => {
    for (const old of [
      "Mixed / Unclassified",
      "Find Motion-Preserving",
      "How to Read These Numbers",
      "How to Use This Site",
      "How to Spot Technical Skill",
      "Low Back Practice",
      "Why we show each surgeon's Low Back",
      "badges are shown for the low back",
    ]) {
      expect(allText()).not.toContain(old);
    }
    expect(profile.BADGE_TITLES.low_volume).toBe("Low Medicare Volume");
    expect(profile.BADGE_TITLES.unclassified).toBe("Partial Data");
    expect(howToRead.HOW_TO_READ_TITLE).toBe("How We Calculate Surgical Judgment & Medicare Counts");
  });

  it("the exact badge rules cover every badge once, and the texts on the results pages carry no ratio or <11", () => {
    expect(howToRead.BADGE_RULES.map((r) => r.kind).sort()).toEqual(Object.keys(profile.BADGE_TITLES).sort());
    const results = [
      ...Object.values(profile.BADGE_GROUP_INTROS),
      ...Object.values(profile.NECK_BADGE_GROUP_INTROS),
      profile.LOW_BACK_ON_PROFILE_NOTE,
      profile.SEARCH_COUNTS_NOTE,
      profile.SEARCH_BADGES_NOTE,
      profile.NECK_SORT_TEXT,
      profile.CARD_COUNT_LOW_BACK,
      profile.CARD_COUNT_NECK,
    ].join(" ");
    expect(results).not.toMatch(/\d : 1|<11|0 to 10/);
  });

  it("red profiles have Dr. Ferree's Next Step, and Pocket Card Step 1 ends with his Action Tip", () => {
    expect(`${profile.RED_NEXT_STEP_LABEL} ${profile.RED_NEXT_STEP_TEXT}`).toBe(
      "Next Step: If a surgeon with a Fusion-Heavy Practice badge has recommended a spinal fusion—and you do not have spinal trauma, a tumor, or severe deformity—we strongly recommend getting an independent second opinion from a surgeon with a green Motion-Preserving Focus badge using the Surgical Judgment Near You tab.",
    );
    for (const phrase of [...profile.RED_NEXT_STEP_BOLD, profile.RED_NEXT_STEP_TAB]) expect(profile.RED_NEXT_STEP_TEXT).toContain(phrase);
    expect(site.SEARCH_TABS[0].label).toBe(profile.RED_NEXT_STEP_TAB);
    const tip = pocket.POCKET_CARD_STEPS[0].items.at(-1)!;
    expect(`${tip.label}: ${tip.body}`).toBe(
      "Action Tip: If your surgeon has a Red (Fusion-Heavy) badge on GlobalSpineEvidence.org and recommends a fusion for standard spinal stenosis, strongly consider getting a second opinion from a Green-badge (Motion-Preserving Focus) surgeon before scheduling surgery.",
    );
    for (const phrase of tip.bold ?? []) expect(tip.body).toContain(phrase);
  });

  it("the About page has the new fellowship sentence and the disclosure", () => {
    expect(about.ABOUT_ADVISORY_PARAGRAPHS[0]).toContain(
      "Dr. Ferree completed a spine fellowship at Tufts University with orthopedic and neurosurgical clinical faculty from both Harvard University and Tufts University, has treated more than 25,000 patients with complex neck and lower back disorders, and has performed over 7,000 spinal microsurgeries.",
    );
    expect(strings(about).join(" ")).not.toContain("fellowships at Harvard");
    const disclosure = about.ABOUT_INDEPENDENCE_ITEMS.at(-1)!;
    expect(`${disclosure.label}: ${disclosure.body}`).toBe(
      "Transparency & Conflict-of-Interest Disclosure: All surgeon profiles on GlobalSpineEvidence.org are generated automatically from public CMS Medicare claims files without manual curation or alteration. Senior Clinical Advisor Bret A. Ferree, MD appears in the dataset solely on the basis of his public Medicare claims records. Global Spine Evidence receives zero financial benefit from patient consultations or clinical referrals to any surgeon listed on this site.",
    );
  });
});

describe("Neck badges (Milestone 9, December 24, 2026)", () => {
  it("both regions have a badge, and the neck badge has Dr. Ferree's names", () => {
    expect(profile.BADGE_REGIONS).toEqual(["lumbar", "cervical"]);
    expect(profile.NECK_BADGE_TITLES).toEqual({
      low_volume: "Low Medicare Volume",
      motion_preserving: "Cervical Decompression Focus",
      balanced: "Balanced / Selective Cervical Practice",
      fusion_heavy: "Fusion-Predominant Cervical Practice",
      unclassified: "Partial Data",
    });
    expect(`${profile.TDR_BADGE_LABEL} 39 ${profile.TDR_BADGE_UNIT}`).toBe("Cervical Disc Replacement (TDR): 39 Published Cases");
    // The count on the neck cards of Surgical Judgment Near You leaves disc replacements to that badge.
    expect(profile.CARD_COUNT_NECK).toBe("Neck decompressions without fusion");
  });

  it("the neck legend and exact rules cover every badge once, in the colours of the low back legend", () => {
    const kinds = Object.keys(profile.NECK_BADGE_TITLES).sort();
    expect(howToRead.NECK_BADGE_LEGEND_ITEMS.flatMap((i) => i.kinds).sort()).toEqual(kinds);
    expect(howToRead.NECK_BADGE_RULES.map((r) => r.kind).sort()).toEqual(kinds);
    // The same order as the low back rules, which is the order lib/bounds.ts checks them in.
    expect(howToRead.NECK_BADGE_RULES.map((r) => r.kind)).toEqual(howToRead.BADGE_RULES.map((r) => r.kind));
    for (const item of howToRead.NECK_BADGE_LEGEND_ITEMS) {
      for (const kind of item.kinds) expect(profile.BADGE_COLOURS[kind]).toBe(item.colour.toLowerCase());
    }
  });

  it("the neck badge's limits read as estimates, and the texts say the actual share can fall outside them", () => {
    const { motion_preserving, balanced_share, balanced_fewer_cases, fusion_heavy } = profile.NECK_BADGE_SUBLABELS;
    const lines = [motion_preserving, balanced_share, balanced_fewer_cases, fusion_heavy, ...howToRead.NECK_BADGE_LEGEND_ITEMS.slice(0, 3).map((i) => i.text)];
    for (const text of lines) expect(text).toMatch(/(lowest|highest) estimated decompression share/);
    for (const text of [howToRead.NECK_BADGE_LEGEND_LEAD, howToRead.NECK_BADGE_RULES_LEAD]) expect(text).toMatch(/hid several.*the actual share can fall outside/);
  });

  it("the neck note says what the counts mostly are, what CMS hides, and what the disc replacement badge is", () => {
    const note = profile.CERVICAL_NOTE.join(" ");
    expect(note).toContain("mostly reflect posterior laminectomy (63045)");
    expect(note).toContain("355 surgeons have a published count for it, and only 4 have one for posterior foraminotomy (63020)");
    expect(note).toContain("CMS hides any yearly count under 11, which can leave smaller foraminotomy numbers out.");
    expect(note).toContain("Cervical Disc Replacement (TDR) is a separate badge, for information only.");
  });

  it("the Next Step under a red neck badge covers every point Dr. Ferree gave and points to the tab by name", () => {
    const text = profile.NECK_NEXT_STEP_TEXT;
    for (const phrase of [
      ...profile.NECK_NEXT_STEP_BOLD,
      profile.RED_NEXT_STEP_TAB,
      profile.NECK_BADGE_TITLES.motion_preserving,
      profile.NECK_BADGE_TITLES.balanced,
      "you do not have spinal trauma, a tumor, or severe deformity",
      "check their low back badge as well",
      "search again with a larger travel radius",
    ]) {
      expect(text).toContain(phrase);
    }
  });

  it("the note above the neck results and the profile link both name the low back badge", () => {
    for (const text of [profile.LOW_BACK_ON_PROFILE_NOTE, profile.CARD_PROFILE_LINK_NECK]) {
      expect(text).toContain("Low Back Surgical Judgment badge");
    }
  });
});
