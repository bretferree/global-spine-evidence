import type { Metadata } from "next";
import { VideoPlayer } from "@/components/VideoPlayer";
import { SERIES_EPISODES, VIDEOS_INTRO, VIDEOS_SERIES_HEADING, VIDEOS_TITLE } from "@/content/videos";
import { listVideos } from "@/lib/data";
import { youtubeThumbnailUrl, youtubeWatchUrl } from "@/lib/youtube";
import type { VideoRow } from "@/lib/types";

export const metadata: Metadata = { title: VIDEOS_TITLE };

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
      <h1>{VIDEOS_TITLE}</h1>
      <p>{VIDEOS_INTRO}</p>

      <section aria-labelledby="series-episodes" data-testid="series-episodes">
        <h2 id="series-episodes">{VIDEOS_SERIES_HEADING}</h2>
        <ol className="series-list">
          {SERIES_EPISODES.map((ep) => (
            <li key={ep.episodeNumber} className="card" data-testid="series-episode">
              <p style={{ margin: "0 0 0.25rem", fontWeight: 700, color: "var(--color-brand)" }}>{ep.partLabel}</p>
              <h3 style={{ marginTop: 0 }}>{ep.title}</h3>
              {ep.youtubeId ? (
                <div className="series-media">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className="thumb"
                    src={youtubeThumbnailUrl(ep.youtubeId)}
                    alt=""
                    width={480}
                    height={270}
                    loading="lazy"
                  />
                </div>
              ) : null}
              <p>{ep.summary}</p>
              {ep.youtubeId ? (
                <>
                  <p style={{ marginBottom: 0 }}>
                    <a href={ep.youtubeUrl ?? youtubeWatchUrl(ep.youtubeId)} target="_blank" rel="noopener noreferrer">
                      Watch on YouTube<span className="sr-only">: {ep.partLabel} — {ep.title}</span> (opens YouTube in a new tab)
                    </a>
                  </p>
                  <div className="series-player">
                    <VideoPlayer youtubeId={ep.youtubeId} title={`${ep.partLabel}: ${ep.title}`} />
                  </div>
                </>
              ) : ep.releaseStatus ? (
                <p className="video-status" style={{ marginBottom: 0 }}>
                  <strong>Status:</strong> {ep.releaseStatus}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      </section>

      {failed ? (
        <p className="error-box" role="alert" style={{ marginTop: "2rem" }}>
          Additional videos could not be loaded. Please try again in a moment.
        </p>
      ) : videos.length > 0 ? (
        <section aria-labelledby="additional-videos" style={{ marginTop: "2rem" }}>
          <h2 id="additional-videos">Additional Videos</h2>
          <ul className="video-grid">
            {videos.map((v) => (
              <li key={v.id} className="card" data-testid="video-card">
                {v.thumbnail_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="thumb" src={v.thumbnail_url} alt="" width={480} height={270} loading="lazy" />
                ) : null}
                {v.episode_number ? <p style={{ margin: "0.75rem 0 0", fontWeight: 700 }}>Part {v.episode_number}</p> : null}
                <h3 style={{ marginTop: "0.25rem", fontSize: "1.25rem" }}>{v.title}</h3>
                {v.summary ? <p>{v.summary}</p> : null}
                <p style={{ marginBottom: 0 }}>
                  <a href={youtubeWatchUrl(v.youtube_id)} target="_blank" rel="noopener noreferrer">
                    Watch on YouTube<span className="sr-only">: {v.title}</span> (opens YouTube in a new tab)
                  </a>
                </p>
                <VideoPlayer youtubeId={v.youtube_id} title={v.title} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
