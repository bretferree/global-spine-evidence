import type { Metadata } from "next";
import { VideoPlayer } from "@/components/VideoPlayer";
import { listVideos } from "@/lib/data";
import { noDashes } from "@/lib/format";
import { youtubeWatchUrl } from "@/lib/youtube";
import type { VideoRow } from "@/lib/types";

export const metadata: Metadata = { title: "Videos: Spinal Fusion Myths" };

export default async function VideosPage() {
  let videos: VideoRow[] = [];
  let failed = false;
  try {
    videos = await listVideos();
  } catch {
    failed = true;
  }
  return (
    <>
      <h1>Spinal Fusion Myths: a 7-part video series</h1>
      <p>
        A video series about common beliefs on spinal fusion, explained in plain English. Each video opens on YouTube.
      </p>
      {failed ? (
        <p className="error-box" role="alert">
          The video list could not be loaded. Please try again in a moment.
        </p>
      ) : videos.length === 0 ? (
        <div className="card" data-testid="videos-empty">
          <p style={{ marginBottom: 0 }}>The videos are being added. Please check back soon.</p>
        </div>
      ) : (
        <ul className="video-grid">
          {videos.map((v) => (
            <li key={v.id} className="card" data-testid="video-card">
              {v.thumbnail_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="thumb" src={v.thumbnail_url} alt="" width={480} height={270} loading="lazy" />
              ) : null}
              {v.episode_number ? <p style={{ margin: "0.75rem 0 0", fontWeight: 700 }}>Part {v.episode_number}</p> : null}
              <h2 style={{ marginTop: "0.25rem", fontSize: "1.25rem" }}>{noDashes(v.title)}</h2>
              {v.summary ? <p>{noDashes(v.summary)}</p> : null}
              <p style={{ marginBottom: 0 }}>
                <a href={youtubeWatchUrl(v.youtube_id)} target="_blank" rel="noopener noreferrer">
                  Watch on YouTube<span className="sr-only">: {v.title}</span> (opens YouTube in a new tab)
                </a>
              </p>
              <VideoPlayer youtubeId={v.youtube_id} title={v.title} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
