"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { evidenceAction, type EvidenceFormState } from "@/app/admin/actions";
import { EVIDENCE_TYPES } from "@/content/site";
import type { EvidenceValues } from "@/lib/admin-validate";

export function EvidenceForm({ initial, editing }: { initial: EvidenceValues; editing: boolean }) {
  const start: EvidenceFormState = { status: "idle", errors: {}, values: initial };
  const [state, action, pending] = useActionState(evidenceAction, start);
  const messageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status !== "idle") messageRef.current?.focus();
  }, [state]);
  const v = state.values;
  const e = state.errors;
  const formKey = state.status === "saved" ? "saved" : `${v.id}-${state.status}`;

  return (
    <>
      <div ref={messageRef} tabIndex={-1} role={state.status === "error" ? "alert" : "status"} aria-live="polite" data-testid="evidence-message">
        {state.message ? <p className={state.status === "error" ? "error-box" : "ok-box"}>{state.message}</p> : null}
      </div>
      <form action={action} key={formKey} noValidate aria-label={editing ? "Edit evidence item" : "Add an evidence item"}>
        <input type="hidden" name="id" value={v.id} />
        <div className="field">
          <label htmlFor="e-type">Type</label>
          <select id="e-type" name="item_type" className="select" defaultValue={v.itemType} style={{ maxWidth: "18rem" }} aria-invalid={e.itemType ? true : undefined}>
            {EVIDENCE_TYPES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
          {e.itemType ? <p className="error-text">{e.itemType}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="e-title">Title</label>
          <input id="e-title" name="title" type="text" className="input" defaultValue={v.title} aria-invalid={e.title ? true : undefined} aria-describedby={e.title ? "e-title-error" : undefined} />
          {e.title ? <p className="error-text" id="e-title-error">{e.title}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="e-summary">Short summary</label>
          <textarea id="e-summary" name="summary" className="textarea" defaultValue={v.summary} aria-invalid={e.summary ? true : undefined} aria-describedby={e.summary ? "e-summary-error" : undefined} />
          {e.summary ? <p className="error-text" id="e-summary-error">{e.summary}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="e-source">Source (for example the journal)</label>
          <input id="e-source" name="source" type="text" className="input" defaultValue={v.source} aria-invalid={e.source ? true : undefined} aria-describedby={e.source ? "e-source-error" : undefined} />
          {e.source ? <p className="error-text" id="e-source-error">{e.source}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="e-url">Link to the source (optional)</label>
          <input id="e-url" name="source_url" type="text" inputMode="url" className="input" defaultValue={v.sourceUrl} aria-invalid={e.sourceUrl ? true : undefined} aria-describedby={e.sourceUrl ? "e-url-error" : undefined} />
          {e.sourceUrl ? <p className="error-text" id="e-url-error">{e.sourceUrl}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="e-date">Date (year-month-day)</label>
          <p className="hint" id="e-date-hint">For example 2024-03-15.</p>
          <input id="e-date" name="published_on" type="text" inputMode="numeric" className="input" defaultValue={v.publishedOn} style={{ maxWidth: "14rem" }} aria-invalid={e.publishedOn ? true : undefined} aria-describedby={e.publishedOn ? "e-date-hint e-date-error" : "e-date-hint"} />
          {e.publishedOn ? <p className="error-text" id="e-date-error">{e.publishedOn}</p> : null}
        </div>
        <div className="field check">
          <input id="e-published" name="published" type="checkbox" defaultChecked={v.published} />
          <label htmlFor="e-published">Published (visible to visitors)</label>
        </div>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <button type="submit" className="btn" disabled={pending}>
            {editing ? "Save changes" : "Add item"}
          </button>
          {editing ? (
            <Link href="/admin#evidence" className="btn btn-secondary">
              Cancel
            </Link>
          ) : null}
        </div>
      </form>
    </>
  );
}
