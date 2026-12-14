// "How to Read These Numbers" callout. DRAFT: neutral wording written by the developer,
// awaiting Dr. Ferree's review. The Scandinavian benchmark figures are NOT filled in:
// Dr. Ferree supplies them (see SCANDINAVIAN_BENCHMARK_TEXT).

export const HOW_TO_READ_TITLE = "How to Read These Numbers";

// Placeholder on purpose. Do not invent benchmark figures. Replace this one sentence
// with the figures Dr. Ferree supplies.
export const SCANDINAVIAN_BENCHMARK_TEXT =
  "Benchmark figures from Dr. Ferree will be added here.";

export const HOW_TO_READ_ITEMS: ReadonlyArray<{ heading: string; body: string }> = [
  {
    heading: "Scandinavian benchmarks",
    body: `Spine registries in Scandinavian countries are often used as a point of comparison for how often a fusion is added to a spine operation. ${SCANDINAVIAN_BENCHMARK_TEXT}`,
  },
  {
    heading: "Counts under 11 are hidden",
    body: "To protect patient privacy, CMS does not publish a count for a procedure code when fewer than 11 Medicare patients had it that year. When you see \"fewer than 11\" or \"<11\", the real number for each code could be anywhere from 0 to 10, and it is not known. \"Not published by CMS\" means no count was published in any year.",
  },
  {
    heading: "Original Medicare Part B only",
    body: "These numbers come from Original Medicare Part B claims. They leave out Medicare Advantage plans, private insurance, and patients under 65 who are not on Medicare. A surgeon's whole practice may be larger or different.",
  },
  {
    heading: "Some surgeons need more fusions",
    body: "Surgeons who work at trauma, tumor, or deformity centers may need to do more fusions for good reasons. A lower ratio does not always mean lower quality. Ask the surgeon about the patients they treat.",
  },
];

export const HOW_TO_READ_FOOTNOTE =
  "These numbers are for education. They are not medical advice and do not rate any surgeon.";
