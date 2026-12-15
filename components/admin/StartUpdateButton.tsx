"use client";

import { useActionState } from "react";
import { startUpdateAction, type UpdateState } from "@/app/admin/actions";
import { UpdateSteps } from "./UpdateSteps";

export function StartUpdateButton({ actionsUrl, repo }: { actionsUrl: string; repo: string }) {
  const [state, action, pending] = useActionState<UpdateState, FormData>(startUpdateAction, {});
  return (
    <form action={action}>
      <button type="submit" className="btn" disabled={pending}>
        Start yearly update
      </button>
      <div role="status" aria-live="polite">
        {state.message ? <p className={state.ok ? "ok-box" : "error-box"}>{state.message}</p> : null}
      </div>
      {state.message && !state.ok ? (
        <UpdateSteps actionsUrl={actionsUrl} repo={repo} intro="You can also start the update from GitHub in two steps:" />
      ) : null}
    </form>
  );
}
