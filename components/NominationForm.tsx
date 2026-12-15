"use client";

import { useActionState, useEffect, useRef } from "react";
import { submitNominationAction, type NominationState } from "@/app/nominate/actions";
import { NOMINATION_LIMITS } from "@/lib/nomination";

const initial: NominationState = {
  status: "idle",
  errors: {},
  values: { yourName: "", yourEmail: "", surgeonName: "", message: "" },
};

export function NominationForm({ renderedAt }: { renderedAt: number }) {
  const [state, action, pending] = useActionState(submitNominationAction, initial);
  const summaryRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const errorKeys = Object.keys(state.errors) as (keyof typeof state.errors)[];

  useEffect(() => {
    if (state.status === "error") summaryRef.current?.focus();
    if (state.status === "success") successRef.current?.focus();
  }, [state]);

  const err = (key: keyof NominationState["errors"]) => state.errors[key];
  const fieldIds = { yourName: "your_name", yourEmail: "your_email", surgeonName: "surgeon_name", message: "message" } as const;

  return (
    <>
      <div role="status" aria-live="polite" ref={successRef} tabIndex={-1} data-testid="nomination-status">
        {state.status === "success" ? <p className="ok-box">{state.message}</p> : null}
      </div>
      {state.status === "error" ? (
        <div className="error-box" role="alert" tabIndex={-1} ref={summaryRef} data-testid="nomination-errors">
          <p style={{ margin: 0 }}>{state.message}</p>
          {errorKeys.length > 0 ? (
            <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.25rem" }}>
              {errorKeys.map((k) => (
                <li key={k}>
                  <a href={`#${fieldIds[k]}`}>{state.errors[k]}</a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <form action={action} noValidate aria-label="Nominate a surgeon">
        <input type="hidden" name="rendered_at" value={renderedAt} />
        <div className="field">
          <label htmlFor="your_name">Your name</label>
          <input
            id="your_name"
            name="your_name"
            type="text"
            className="input"
            autoComplete="name"
            maxLength={NOMINATION_LIMITS.name}
            defaultValue={state.values.yourName}
            aria-required="true"
            aria-invalid={err("yourName") ? true : undefined}
            aria-describedby={err("yourName") ? "your_name-error" : undefined}
          />
          {err("yourName") ? <p className="error-text" id="your_name-error">{err("yourName")}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="your_email">Your email</label>
          <input
            id="your_email"
            name="your_email"
            type="email"
            className="input"
            autoComplete="email"
            maxLength={NOMINATION_LIMITS.email}
            defaultValue={state.values.yourEmail}
            aria-required="true"
            aria-invalid={err("yourEmail") ? true : undefined}
            aria-describedby={err("yourEmail") ? "your_email-error" : undefined}
          />
          {err("yourEmail") ? <p className="error-text" id="your_email-error">{err("yourEmail")}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="surgeon_name">Surgeon&rsquo;s name and city</label>
          <input
            id="surgeon_name"
            name="surgeon_name"
            type="text"
            className="input"
            maxLength={NOMINATION_LIMITS.surgeon}
            defaultValue={state.values.surgeonName}
            aria-required="true"
            aria-invalid={err("surgeonName") ? true : undefined}
            aria-describedby={err("surgeonName") ? "surgeon_name-error" : undefined}
          />
          {err("surgeonName") ? <p className="error-text" id="surgeon_name-error">{err("surgeonName")}</p> : null}
        </div>
        <div className="field">
          <label htmlFor="message">Why you are nominating them</label>
          <textarea
            id="message"
            name="message"
            className="textarea"
            maxLength={NOMINATION_LIMITS.message}
            defaultValue={state.values.message}
            aria-required="true"
            aria-invalid={err("message") ? true : undefined}
            aria-describedby={err("message") ? "message-error" : undefined}
          />
          {err("message") ? <p className="error-text" id="message-error">{err("message")}</p> : null}
        </div>

        {/* Honeypot: hidden from people. Bots fill it in. */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="website">Leave this field empty</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </div>

        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Sending" : "Send nomination"}
        </button>
      </form>
    </>
  );
}
