"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { NAV_ITEMS } from "@/content/site";

/**
 * The main menu. On a phone (under 40rem wide, with scripts on) the six links sit behind a
 * "Menu" button that opens and closes them; Escape closes it and puts focus back on the button,
 * and choosing any link closes it, the link of the page already showing included (focus then goes
 * to that page's heading, as it does after a move to another page). With scripts off, or on a wider
 * screen, the links are always shown and the button is not (app/globals.css, "Header, nav, footer").
 */
export function MainNav() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [shownFor, setShownFor] = useState(pathname);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // A new page closes the menu.
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    if (e.key === "Escape" && open) {
      setOpen(false);
      buttonRef.current?.focus();
    }
  }

  // Choosing a link closes the menu. For the page already showing nothing else changes, so focus
  // goes to its heading instead of staying on a link that the closed menu hides.
  function onLinkClick(current: boolean) {
    if (!open) return;
    setOpen(false);
    if (current) {
      const heading = document.querySelector<HTMLElement>("main h1");
      if (heading) {
        if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
        heading.focus();
      }
    }
  }

  return (
    <nav aria-label="Main" className="main-nav" onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        className="btn btn-secondary menu-button"
        aria-expanded={open}
        aria-controls="main-menu"
        onClick={() => setOpen((v) => !v)}
      >
        Menu
      </button>
      <ul id="main-menu" className="nav-list" data-open={open ? "true" : "false"}>
        {NAV_ITEMS.map((item) => {
          const current = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link href={item.href} aria-current={current ? "page" : undefined} onClick={() => onLinkClick(current)}>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
