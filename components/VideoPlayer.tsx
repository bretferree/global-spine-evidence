"use client";

import { useState } from "react";

/** Privacy-friendly embed: nothing from YouTube loads until the visitor presses the button. */
export function VideoPlayer({ youtubeId, title }: { youtubeId: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return (
      <div style={{ aspectRatio: "16 / 9", width: "100%", marginTop: "0.75rem" }}>
        <iframe
          title={`Video player: ${title}`}
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
          allow="encrypted-media; picture-in-picture"
          allowFullScreen
          style={{ width: "100%", height: "100%", border: "3px solid #111827" }}
        />
      </div>
    );
  }
  return (
    <button type="button" className="btn btn-secondary" style={{ marginTop: "0.75rem" }} onClick={() => setPlaying(true)}>
      Play here (loads YouTube player)
    </button>
  );
}
