// Videos page: The 7-Part "Spinal Fusion Myths" Video Series.
// Header, intro, episode descriptions, YouTube links (Parts 1-2), and release dates (Parts 3-7)
// are Dr. Ferree's wording (December 16, 2026). Part 7's goal says "unnecessary" spinal fusions,
// as on the About page (Phase 2, December 17, 2026). Part 3's YouTube link replaced its release
// date on December 20, 2026, Part 4's on December 26, 2026, and Part 5's on January 2, 2027,
// each from the link Dr. Ferree sent that day. He gave the $286K figure in Part 4's description
// on December 26, 2026, and changed the case log in Part 6's description from 2-year to 1-year on
// December 29, 2026.

export interface SeriesEpisode {
  partLabel: string;
  episodeNumber: number;
  title: string;
  summary: string;
  youtubeId?: string;
  youtubeUrl?: string;
  releaseStatus?: string;
}

export const VIDEOS_TITLE = 'The 7-Part "Spinal Fusion Myths" Video Series';

export const VIDEOS_INTRO =
  "Before you or someone you love ever agrees to a spinal fusion, watch this plain-English, 7-part evidence series by orthopedic spine surgeon Dr. Bret Ferree, MD. Each episode compares U.S. surgical practices against landmark New England Journal of Medicine randomized trials and long-term Scandinavian national spine registries.";

export const VIDEOS_SERIES_HEADING = "Episodes 1–7";

export const SERIES_EPISODES: readonly SeriesEpisode[] = [
  {
    partLabel: "Part 1",
    episodeNumber: 1,
    title: "Spinal Fusion 5–10 Year Results: What Studies & Surgeons Don't Tell You",
    summary:
      "Why the U.S. and Sweden perform the exact same rate of hip replacements yet the U.S. performs 4–5x more spinal fusions per capita, why selective 2-year U.S. device trials with 30%–48% patient dropout hide long-term failure, and what high-retention 5- to 10-year registry studies reveal.",
    youtubeId: "-7vxiO2EhNs",
    youtubeUrl: "https://youtu.be/-7vxiO2EhNs",
  },
  {
    partLabel: "Part 2",
    episodeNumber: 2,
    title: "The Truth About Fusion for Degenerative Spondylolisthesis",
    summary:
      'How landmark 2016 Swedish (NEJM) and 2021 Norwegian (NEJM / 2024 BMJ) randomized trials proved that adding fusion to decompression gives zero extra pain or walking benefit—driving Norway\'s fusion rate down to 7%—contrasting 84-year-old "Bill" (microdecompression) against "Bob" (fusion cascade).',
    youtubeId: "vtoa4pmkSzE",
    youtubeUrl: "https://youtu.be/vtoa4pmkSzE",
  },
  {
    partLabel: "Part 3",
    episodeNumber: 3,
    title: "Single-Level vs. Multilevel Spinal Fusion: The Domino Effect",
    summary:
      'Debunking the three common excuses U.S. surgeons use to fuse extra levels—using the 2,521-patient Swespine study proving that extending a fusion increases 10-year repeat surgery (31% vs. 23%)—contrasting 74-year-old "Jill" (outpatient microdecompression) against "Betty" (4-level fusion fractures).',
    youtubeId: "VGciQyrAHM8",
    youtubeUrl: "https://youtu.be/VGciQyrAHM8",
  },
  {
    partLabel: "Part 4",
    episodeNumber: 4,
    title: "Why U.S. Spine Surgeons Resist Changing: Training, Bias & Pay",
    summary:
      "Even though the New England Journal of Medicine is one of the world's most rigorous U.S.-based medical journals, why haven't U.S. spine surgeons adopted its findings? Breaking down the five real reasons—including training habits, surgeon recall bias, and the $286K annual pay gap plus implant royalties.",
    youtubeId: "xsCflZlPV8c",
    youtubeUrl: "https://youtu.be/xsCflZlPV8c",
  },
  {
    partLabel: "Part 5",
    episodeNumber: 5,
    title: "4 Common Myths About Lumbar Fusion, MIS, Alignment & Back Pain",
    summary:
      'Debunking four widespread myths: (1) why minimally invasive/anterior fusion still causes adjacent disc breakdown, (2) why locking a spine into "perfect" standing lordosis fights the 10+ hours a day seniors spend sitting, (3) why "only 1 or 2 levels" still alters spinal mechanics, and (4) why fusion rarely cures axial low back pain.',
    youtubeId: "wLj2yx38bQs",
    youtubeUrl: "https://youtu.be/wLj2yx38bQs",
  },
  {
    partLabel: "Part 6",
    episodeNumber: 6,
    title: "How to Find the Best Spine Surgeon: Case Logs, Medicare Data & Ratios",
    summary:
      "Why referrals from primary care doctors and physical therapists often rely on short-term 3-month recovery rather than 5- to 10-year outcomes, how to request a surgeon's HIPAA-compliant 1-year hospital recertification case log, and how to use GlobalSpineEvidence.org and Medicare.gov.",
    releaseStatus: "Releasing January 7, 2027",
  },
  {
    partLabel: "Part 7 (Series Finale)",
    episodeNumber: 7,
    title: "How to End Unnecessary Spinal Fusions in America: Recap & Action Plan",
    summary:
      "Series recap, the national toll of ~398,000 excess U.S. fusions per year (80,000–160,000+ preventable repeat surgeries, $10.2B–$16.3B in direct surgical costs, and $22B–$45B+ total economic burden), the Starfish Story, and our bold 5-year goal to cut unnecessary U.S. spinal fusions by 50%.",
    releaseStatus: "Releasing January 16, 2027",
  },
];
