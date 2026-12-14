"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { videoAction, type VideoFormState } from "@/app/admin/actions";
import type { VideoValues } from "@/lib/admin-validate";

export function VideoForm({ initial, editing }: { initial: VideoValues; editing: boolean }) {
  const start: VideoFormState = { status: "idle", errors: {}, values: initial };
  const [state, action, pending] = useActionState(videoAction, start);
  const messageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status !== "idle") messageRef.current?.focus();
  }, [state]);

  const v = state.values;
  const e = state.errors;
  // After a successful save the form starts empty again, so remount it for fresh defaults.
  const formKey = state.status === "saved" ? "saved" : `${v.id}-${state.status}-${v.title}-${v.thumbnailUrl}`;

  return (
    <>
      <div ref={messageRef} tabIndex={-1} role={state.status === "error" ? "alert" : "status"} aria-live="polite" data-testid="video-message">
        {state.message ? <p className={state.status === "error" ? "error-box" : "ok-box"}>{state.message}</p> : null}
      </div>
      <form action={action} key={formKey} noValidate aria-label={editing ? "Edit video" : "Add a video"}>
        <input type="hidden" name="id" value={v.id} />
        <div className="field">
          <label htmlFor="v-link">YouTube link</label>
          <p className="hint" id="v-link-hint">Paste the address of the video, then press Look up.</p>
          <input
            id="v-link"
            name="link"
            type="text"
            className="input"
            defaultValue={v.link}
            aria-describedby={e.link ? "v-link-hint v-link-error" : "v-link-hint"}
            aria-invalid={e.link ? true : undefined}
          />
          {e.link ? <p className="error-text" id="v-link-error">{e.link}</p> : null}
          <button type="submit" name="intent" value="lookup" className="btn btn-secondary" style={{ marginTop: "0.75rem" }} disabled={pending}>
            Look up
          </button>
        </div>
        <div className="field">
          <label htmlFor="v-title">Title</label>
          <input id="v-title" name="title" type="text" className="input" defaultValue={v.title} aria-invalid={e.title ? true : undefined} aria-describedby={e.title ? "v-title-error" : undefined} />
          {e.title ? <p className="error-text" id="v-title-error">{e.title}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="v-summary">Short summary</label>
          <textarea id="v-summary" name="summary" className="textarea" defaultValue={v.summary} aria-invalid={e.summary ? true : undefined} aria-describedby={e.summary ? "v-summary-error" : undefined} />
          {e.summary ? <p className="error-text" id="v-summary-error">{e.summary}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="v-thumb">Picture address (filled in by Look up)</label>
          <input id="v-thumb" name="thumbnail_url" type="text" className="input" defaultValue={v.thumbnailUrl} aria-invalid={e.thumbnailUrl ? true : undefined} aria-describedby={e.thumbnailUrl ? "v-thumb-error" : undefined} />
          {e.thumbnailUrl ? <p className="error-text" id="v-thumb-error">{e.thumbnailUrl}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="v-episode">Episode number</label>
          <input id="v-episode" name="episode" type="text" inputMode="numeric" className="input" defaultValue={v.episode} style={{ maxWidth: "10rem" }} aria-invalid={e.episode ? true : undefined} aria-describedby={e.episode ? "v-episode-error" : undefined} />
          {e.episode ? <p className="error-text" id="v-episode-error">{e.episode}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="v-order">Order on the page (smaller numbers come first)</label>
          <input id="v-order" name="sort_order" type="text" inputMode="numeric" className="input" defaultValue={v.sortOrder} style={{ maxWidth: "10rem" }} aria-invalid={e.sortOrder ? true : undefined} aria-describedby={e.sortOrder ? "v-order-error" : undefined} />
          {e.sortOrder ? <p className="error-text" id="v-order-error">{e.sortOrder}</p> : null}
        </div>
        <div className="field check">
          <input id="v-published" name="published" type="checkbox" defaultChecked={v.published} />
          <label htmlFor="v-published">Published (visible to visitors)</label>
        </div>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <button type="submit" name="intent" value="save" className="btn" disabled={pending}>
            {editing ? "Save changes" : "Add video"}
          </button>
          {editing ? (
            <Link href="/admin#videos" className="btn btn-secondary">
              Cancel
            </Link>
          ) : null}
        </div>
      </form>
    </>
  );
}
