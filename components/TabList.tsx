"use client";

import Link from "next/link";
import { useRef, useSyncExternalStore } from "react";
import { SEARCH_TABS, type TabKey } from "@/content/site";

/**
 * ARIA tabs. Each tab is a real link to /?tab=..., so the tabs work with JavaScript
 * off, and Back, sharing and print keep the state. With JavaScript on, the tabs also
 * follow the keyboard pattern: arrow keys, Home and End move between tabs (one tab stop),
 * Enter or Space opens the focused tab.
 */
export function TabList({ active }: { active: TabKey }) {
  // False on the server and during hydration, true afterwards: tab stops become "roving" only with JavaScript.
  const enhanced = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const listRef = useRef<HTMLDivElement>(null);

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const tabs = Array.from(listRef.current?.querySelectorAll<HTMLAnchorElement>('[role="tab"]') ?? []);
    const index = tabs.findIndex((t) => t === document.activeElement);
    if (index < 0) return;
    let next = -1;
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else if (e.key === " ") {
      e.preventDefault();
      tabs[index].click();
      return;
    }
    if (next >= 0) {
      e.preventDefault();
      tabs[next].focus();
    }
  }

  return (
    <div ref={listRef} role="tablist" aria-label="Choose a search" className="tablist" onKeyDown={onKeyDown}>
      {SEARCH_TABS.map((t) => {
        const selected = t.key === active;
        return (
          <Link
            key={t.key}
            id={`tab-${t.key}`}
            role="tab"
            href={`/?tab=${t.key}`}
            aria-selected={selected}
            aria-controls={selected ? "tabpanel" : undefined}
            tabIndex={enhanced ? (selected ? 0 : -1) : undefined}
            className="tab"
            scroll={false}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
