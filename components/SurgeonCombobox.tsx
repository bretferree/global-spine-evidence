"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";

interface Option {
  npi: string;
  name: string;
  detail: string;
}

/**
 * Surgeon name autocomplete following the WAI-ARIA APG combobox pattern with list
 * autocomplete: type to get suggestions, Down and Up Arrow move through them (focus stays
 * in the box, aria-activedescendant names the current one), Enter opens the chosen surgeon,
 * Escape closes the list (a second Escape clears the box). The active suggestion is kept
 * scrolled into view. Suggestions from an earlier query are cleared as soon as the text
 * changes, and an answer that arrives after focus has left the box does not open the list.
 * With JavaScript off it is a plain text box in a GET form.
 */
export function SurgeonCombobox({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const listId = `${baseId}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [value, setValue] = useState(initialQuery);
  const [options, setOptions] = useState<Option[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState("");
  const [typed, setTyped] = useState(false);

  useEffect(() => {
    if (!typed) return;
    const q = value.trim();
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/autocomplete?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        const data = (await res.json()) as { options: Option[] };
        if (controller.signal.aborted) return;
        setOptions(data.options);
        setActive(-1);
        // Only open the list while the box still has focus (the user may have tabbed away).
        setOpen(data.options.length > 0 && document.activeElement === inputRef.current);
        setStatus(
          data.options.length === 0
            ? "No suggestions. Press Enter to search the full list."
            : `${data.options.length} ${data.options.length === 1 ? "suggestion" : "suggestions"} available. Use the up and down arrow keys to review, and Enter to select.`,
        );
      } catch {
        /* aborted or offline: the plain form still works */
      }
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, typed]);

  // Keep the active suggestion visible inside the scrolling list.
  useEffect(() => {
    if (!open || active < 0) return;
    const el = listRef.current?.children[active] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function choose(option: Option) {
    setOpen(false);
    router.push(`/surgeon/${option.npi}`);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    switch (e.key) {
      case "ArrowDown":
        if (options.length === 0) return;
        e.preventDefault();
        if (!open) {
          setOpen(true);
          setActive(0);
        } else setActive((i) => (i + 1) % options.length);
        break;
      case "ArrowUp":
        if (options.length === 0) return;
        e.preventDefault();
        if (!open) {
          setOpen(true);
          setActive(options.length - 1);
        } else setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
        break;
      case "Enter":
        if (open && active >= 0) {
          e.preventDefault();
          choose(options[active]);
        }
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          setOpen(false);
          setActive(-1);
        } else if (value) {
          e.preventDefault();
          setValue("");
          setOptions([]);
          setStatus("");
        }
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  }

  const activeId = open && active >= 0 ? `${baseId}-opt-${options[active].npi}` : undefined;

  return (
    <div className="field">
      <label htmlFor={`${baseId}-input`}>Surgeon name</label>
      <p className="hint" id={`${baseId}-hint`}>
        Type at least two letters of a first or last name. For example: Harpring.
      </p>
      <div className="combo">
        <input
          ref={inputRef}
          id={`${baseId}-input`}
          name="q"
          type="text"
          className="input"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={activeId}
          aria-describedby={`${baseId}-hint`}
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => {
            setTyped(true);
            setValue(e.target.value);
            // Suggestions for the old text no longer apply: clear them until the new answer arrives.
            setOptions([]);
            setActive(-1);
            setOpen(false);
            if (e.target.value.trim().length < 2) setStatus("");
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setOpen(false)}
        />
        <ul ref={listRef} id={listId} role="listbox" aria-label="Surgeon suggestions" className="listbox" hidden={!open}>
          {options.map((o, i) => (
            <li
              key={o.npi}
              id={`${baseId}-opt-${o.npi}`}
              role="option"
              aria-selected={i === active}
              className="option"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(o)}
            >
              {o.name}
              <span className="sub">{o.detail}</span>
            </li>
          ))}
        </ul>
      </div>
      <div role="status" aria-live="polite" className="sr-only" data-testid="combobox-status">
        {status}
      </div>
    </div>
  );
}
