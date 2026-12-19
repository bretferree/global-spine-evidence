"use client";

import { useState, useSyncExternalStore } from "react";
import { PROCEDURE_CHOICE_PREFIX, PROCEDURE_OPTIONS, type ProcedureKey } from "@/content/site";

/**
 * The procedure dropdown of Highest-Volume Surgeons by Procedure. On a phone a closed dropdown
 * cuts long procedure names short, often before the CPT code, so the whole name of the chosen
 * procedure is also written out under it (the line is hidden on wider screens, see .select-echo).
 * The line appears only once scripts run, so it always names the current choice; with scripts off
 * the dropdown works as before. Screen readers already read the dropdown's value, so the line is
 * hidden from them.
 */
export function ProcedureField({ value }: { value: ProcedureKey }) {
  // False on the server and during hydration, true afterwards (as in TabList).
  const enhanced = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [chosen, setChosen] = useState<string>(value);
  const label = PROCEDURE_OPTIONS.find((p) => p.key === chosen)?.label ?? "";
  const sync = (e: React.SyntheticEvent<HTMLSelectElement>) => setChosen(e.currentTarget.value);

  return (
    <div className="field">
      <label htmlFor="procedure">Procedure</label>
      <select id="procedure" name="procedure" className="select" defaultValue={value} onChange={sync} onBlur={sync}>
        {PROCEDURE_OPTIONS.map((p) => (
          <option key={p.key} value={p.key}>
            {p.label}
          </option>
        ))}
      </select>
      {enhanced && label ? (
        <p className="select-echo" aria-hidden="true" data-testid="procedure-chosen">
          {PROCEDURE_CHOICE_PREFIX} {label}
        </p>
      ) : null}
    </div>
  );
}
