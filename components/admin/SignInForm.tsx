"use client";

import { useActionState } from "react";
import { signInAction, type SignInState } from "@/app/admin/actions";

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(signInAction, {});
  return (
    <form action={action} noValidate aria-label="Sign in">
      {state.error ? (
        <p className="error-box" role="alert" id="signin-error">
          {state.error}
        </p>
      ) : null}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" className="input" aria-describedby={state.error ? "signin-error" : undefined} />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" className="input" aria-describedby={state.error ? "signin-error" : undefined} />
      </div>
      <button type="submit" className="btn" disabled={pending}>
        Sign in
      </button>
    </form>
  );
}
