// Validation for the admin forms (videos and evidence items). Pure, so it is unit tested.
import { EVIDENCE_TYPES } from "@/content/site";
import { parseYouTubeId } from "@/lib/youtube";

export interface VideoValues {
  id: string;
  link: string;
  title: string;
  summary: string;
  thumbnailUrl: string;
  episode: string;
  sortOrder: string;
  published: boolean;
}

export type VideoErrors = Partial<Record<"link" | "title" | "summary" | "thumbnailUrl" | "episode" | "sortOrder", string>>;

export interface VideoClean {
  id: string | null;
  youtubeId: string;
  title: string;
  summary: string;
  thumbnailUrl: string | null;
  episode: number | null;
  sortOrder: number;
  published: boolean;
}

export function validateVideo(v: VideoValues): { errors: VideoErrors; clean: VideoClean | null } {
  const errors: VideoErrors = {};
  const youtubeId = parseYouTubeId(v.link);
  if (!v.link.trim()) errors.link = "Paste the YouTube link of the video.";
  else if (!youtubeId) errors.link = "That does not look like a YouTube video link.";

  const title = v.title.trim();
  if (!title) errors.title = "Enter a title.";
  else if (title.length > 200) errors.title = "Use 200 characters or fewer for the title.";

  const summary = v.summary.trim();
  if (summary.length > 2000) errors.summary = "Use 2000 characters or fewer for the summary.";

  const thumb = v.thumbnailUrl.trim();
  if (thumb && !/^https:\/\//i.test(thumb)) errors.thumbnailUrl = "The picture address must start with https://";

  let episode: number | null = null;
  if (v.episode.trim()) {
    const n = Number(v.episode);
    if (!Number.isInteger(n) || n < 1 || n > 99) errors.episode = "Episode number must be a whole number from 1 to 99.";
    else episode = n;
  }

  let sortOrder = 0;
  if (v.sortOrder.trim()) {
    const n = Number(v.sortOrder);
    if (!Number.isInteger(n) || Math.abs(n) > 100000) errors.sortOrder = "Order must be a whole number.";
    else sortOrder = n;
  }

  if (Object.keys(errors).length > 0 || !youtubeId) return { errors, clean: null };
  return {
    errors,
    clean: {
      id: v.id.trim() || null,
      youtubeId,
      title,
      summary,
      thumbnailUrl: thumb || null,
      episode,
      sortOrder,
      published: v.published,
    },
  };
}

export interface EvidenceValues {
  id: string;
  itemType: string;
  title: string;
  summary: string;
  source: string;
  sourceUrl: string;
  publishedOn: string;
  published: boolean;
}

export type EvidenceErrors = Partial<Record<"itemType" | "title" | "summary" | "source" | "sourceUrl" | "publishedOn", string>>;

export interface EvidenceClean {
  id: string | null;
  itemType: string;
  title: string;
  summary: string;
  source: string;
  sourceUrl: string | null;
  publishedOn: string;
  published: boolean;
}

export function isRealDate(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]);
}

export function validateEvidence(v: EvidenceValues): { errors: EvidenceErrors; clean: EvidenceClean | null } {
  const errors: EvidenceErrors = {};
  if (!EVIDENCE_TYPES.some((t) => t.key === v.itemType)) errors.itemType = "Choose a type.";
  const title = v.title.trim();
  if (!title) errors.title = "Enter a title.";
  else if (title.length > 300) errors.title = "Use 300 characters or fewer for the title.";
  const summary = v.summary.trim();
  if (!summary) errors.summary = "Enter a short summary.";
  else if (summary.length > 4000) errors.summary = "Use 4000 characters or fewer for the summary.";
  const source = v.source.trim();
  if (!source) errors.source = "Enter the source, for example the journal name.";
  else if (source.length > 300) errors.source = "Use 300 characters or fewer for the source.";
  const url = v.sourceUrl.trim();
  if (url && !/^https?:\/\/\S+$/i.test(url)) errors.sourceUrl = "The link must start with http:// or https://";
  if (!v.publishedOn.trim()) errors.publishedOn = "Enter the date.";
  else if (!isRealDate(v.publishedOn.trim())) errors.publishedOn = "Enter the date as year-month-day, for example 2024-03-15.";

  if (Object.keys(errors).length > 0) return { errors, clean: null };
  return {
    errors,
    clean: {
      id: v.id.trim() || null,
      itemType: v.itemType,
      title,
      summary,
      source,
      sourceUrl: url || null,
      publishedOn: v.publishedOn.trim(),
      published: v.published,
    },
  };
}

export const EMPTY_VIDEO: VideoValues = {
  id: "",
  link: "",
  title: "",
  summary: "",
  thumbnailUrl: "",
  episode: "",
  sortOrder: "",
  published: true,
};

export const EMPTY_EVIDENCE: EvidenceValues = {
  id: "",
  itemType: "trial",
  title: "",
  summary: "",
  source: "",
  sourceUrl: "",
  publishedOn: "",
  published: true,
};
