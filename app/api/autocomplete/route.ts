import { NextResponse } from "next/server";
import { searchAutocomplete } from "@/lib/data";

export const dynamic = "force-dynamic";

/** Surgeon name suggestions for the Tab 1 combobox. The browser never talks to the database. */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ options: [] });
  try {
    const rows = await searchAutocomplete(q, 10);
    return NextResponse.json({
      options: rows.map((r) => ({
        npi: r.npi,
        name: r.full_name,
        detail: [[r.city, r.state_code].filter(Boolean).join(", "), r.primary_specialty ?? r.cms_specialty]
          .filter(Boolean)
          .join(", "),
      })),
    });
  } catch {
    return NextResponse.json({ options: [], error: true }, { status: 503 });
  }
}
