"use client";

import { useActionState } from "react";
import { startUpdateAction, type UpdateState } from "@/app/admin/actions";

export function StartUpdateButton() {
  const [state, action, pending] = useActionState<UpdateState, FormData>(startUpdateAction, {});
  return (
    <form action={action}>
      <button type="submit" className="btn" disabled={pending}>
        Start yearly update
      </button>
      <div role="status" aria-live="polite">
        {state.message ? <p className={state.ok ? "ok-box" : "error-box"}>{state.message}</p> : null}
      </div>
    </form>
  );
}
