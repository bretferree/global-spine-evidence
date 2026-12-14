// ZIP and search-parameter validation shared by forms and server code.
import { DEFAULT_RADIUS, PROCEDURE_OPTIONS, RADIUS_OPTIONS, type ProcedureKey } from "@/content/site";

/** Returns the 5 digit ZIP, or null if the text is not exactly 5 digits (after trimming). */
export function parseZip5(input: string | null | undefined): string | null {
  const trimmed = (input ?? "").trim();
  return /^\d{5}$/.test(trimmed) ? trimmed : null;
}

export function isValidZip5(input: string | null | undefined): boolean {
  return parseZip5(input) !== null;
}

export function parseRadius(input: string | null | undefined): number {
  const n = Number(input);
  return (RADIUS_OPTIONS as readonly number[]).includes(n) ? n : DEFAULT_RADIUS;
}

/** The next larger radius option, or null when already at the largest. */
export function nextRadius(current: number): number | null {
  const bigger = RADIUS_OPTIONS.find((r) => r > current);
  return bigger ?? null;
}

export function parseRegion(input: string | null | undefined): "lumbar" | "cervical" {
  return input === "cervical" ? "cervical" : "lumbar";
}

export function parseProcedure(input: string | null | undefined): ProcedureKey {
  const found = PROCEDURE_OPTIONS.find((p) => p.key === input);
  return found ? found.key : "lumbar_decomp";
}

export function parsePage(input: string | null | undefined): number {
  const n = Number.parseInt(input ?? "1", 10);
  return Number.isFinite(n) && n >= 1 && n <= 1000 ? n : 1;
}
