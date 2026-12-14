"use client";

import { useEffect, useState } from "react";

/**
 * A polite live region that announces result counts, and moves focus to the results
 * heading after a search so keyboard and screen reader users land on the answer.
 * The text is set after the page loads so that screen readers announce it.
 */
export function Announcer({ message, focusId }: { message: string; focusId?: string }) {
  const [text, setText] = useState("");
  useEffect(() => {
    const t = window.setTimeout(() => setText(message), 50);
    if (focusId) document.getElementById(focusId)?.focus();
    return () => window.clearTimeout(t);
  }, [message, focusId]);
  return (
    <div role="status" aria-live="polite" aria-atomic="true" className="sr-only" data-testid="live-status">
      {text}
    </div>
  );
}
