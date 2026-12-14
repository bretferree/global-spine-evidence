import { DEFAULT_RADIUS, RADIUS_OPTIONS } from "@/content/site";

export function ZipField({ value, error }: { value: string; error?: string }) {
  return (
    <div className="field">
      <label htmlFor="zip">ZIP code</label>
      <p className="hint" id="zip-hint">
        Enter 5 digits, for example 45202.
      </p>
      <input
        id="zip"
        name="zip"
        type="text"
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={10}
        defaultValue={value}
        className="input"
        aria-describedby={error ? "zip-hint zip-error" : "zip-hint"}
        aria-invalid={error ? true : undefined}
        style={{ maxWidth: "14rem" }}
      />
      {error ? (
        <p className="error-text" id="zip-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function RadiusField({ value }: { value: number }) {
  return (
    <div className="field">
      <label htmlFor="radius">Travel radius</label>
      <select id="radius" name="radius" className="select" defaultValue={String(value || DEFAULT_RADIUS)} style={{ maxWidth: "14rem" }}>
        {RADIUS_OPTIONS.map((r) => (
          <option key={r} value={r}>
            {r} miles
          </option>
        ))}
      </select>
    </div>
  );
}
