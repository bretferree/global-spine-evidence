// YouTube link parsing and oEmbed lookup (server side only; the fetcher can be injected in tests).

const ID_RE = /^[A-Za-z0-9_-]{11}$/;

/** Returns the 11 character video id from a watch, youtu.be, shorts, embed or live link; else null. */
export function parseYouTubeId(input: string | null | undefined): string | null {
  const text = (input ?? "").trim();
  if (!text) return null;
  if (ID_RE.test(text)) return text;
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
  let candidate: string | null = null;
  if (host === "youtu.be") {
    candidate = url.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0] === "watch") candidate = url.searchParams.get("v");
    else if (["shorts", "embed", "live", "v"].includes(parts[0] ?? "")) candidate = parts[1] ?? null;
  }
  return candidate && ID_RE.test(candidate) ? candidate : null;
}

export function youtubeWatchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}

export function youtubeEmbedUrl(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}`;
}

export function youtubeThumbnailUrl(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export interface OEmbedResult {
  id: string;
  title: string;
  thumbnailUrl: string;
  authorName: string | null;
}

export type Fetcher = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

const DEFAULT_OEMBED = "https://www.youtube.com/oembed";

/** The oEmbed endpoint. A different endpoint is honoured only for local test runs. */
export function oembedEndpoint(env: Record<string, string | undefined> = process.env): string {
  if (env.DATA_BACKEND === "localpg" && env.YOUTUBE_OEMBED_ENDPOINT) return env.YOUTUBE_OEMBED_ENDPOINT;
  return DEFAULT_OEMBED;
}

export async function lookupYouTube(
  link: string,
  fetcher: Fetcher = (u) => fetch(u, { cache: "no-store", signal: AbortSignal.timeout(8000) }),
  endpoint: string = oembedEndpoint(),
): Promise<{ ok: true; value: OEmbedResult } | { ok: false; error: string }> {
  const id = parseYouTubeId(link);
  if (!id) return { ok: false, error: "That does not look like a YouTube link. Paste the address of a video." };
  const target = `${endpoint}?url=${encodeURIComponent(youtubeWatchUrl(id))}&format=json`;
  try {
    const res = await fetcher(target);
    if (!res.ok) {
      return {
        ok: false,
        error:
          res.status === 404 || res.status === 401 || res.status === 403
            ? "YouTube could not find that video, or it is private. Check the link."
            : "YouTube did not answer. You can type the title yourself.",
      };
    }
    const data = (await res.json()) as { title?: unknown; thumbnail_url?: unknown; author_name?: unknown };
    const title = typeof data.title === "string" ? data.title : "";
    const thumbnail = typeof data.thumbnail_url === "string" ? data.thumbnail_url : youtubeThumbnailUrl(id);
    return {
      ok: true,
      value: {
        id,
        title,
        thumbnailUrl: thumbnail,
        authorName: typeof data.author_name === "string" ? data.author_name : null,
      },
    };
  } catch {
    return { ok: false, error: "Could not reach YouTube. You can type the title yourself." };
  }
}
