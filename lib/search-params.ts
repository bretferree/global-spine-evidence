import { SEARCH_TABS, type TabKey } from "@/content/site";

export type RawParams = Record<string, string | string[] | undefined>;

export function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** The tab an address asks for; the homepage on its own opens the first one, Surgical Judgment Near You. */
export function parseTab(value: string | undefined): TabKey {
  return SEARCH_TABS.find((t) => t.key === value)?.key ?? SEARCH_TABS[0].key;
}

/** Home page address for a tab with its search parameters; empty values are left out. */
export function homeHref(tab: TabKey, params: Record<string, string | number | boolean | undefined> = {}): string {
  const q = new URLSearchParams();
  q.set("tab", tab);
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "" || v === false) continue;
    q.set(k, v === true ? "1" : String(v));
  }
  return `/?${q.toString()}`;
}
