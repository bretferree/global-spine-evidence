import { HOME_BRIDGE, MISSION, SEARCH_TABS } from "@/content/site";
import { HomeGuide } from "@/components/HomeGuide";
import { TabList } from "@/components/TabList";
import { NameTab } from "@/components/search/NameTab";
import { ZipTab } from "@/components/search/ZipTab";
import { ProcedureTab } from "@/components/search/ProcedureTab";
import { first, parseTab, type RawParams } from "@/lib/search-params";
import { parsePage, parseProcedure, parseRadius, parseRegion } from "@/lib/zip";

export default async function HomePage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const sp = await searchParams;
  const tab = parseTab(first(sp.tab));
  const submitted = first(sp.zip) !== undefined;
  const activeLabel = SEARCH_TABS.find((t) => t.key === tab)?.label ?? "";

  return (
    <>
      <h1>Make an informed choice before spine surgery</h1>
      <p className="no-print" style={{ fontSize: "1.1rem" }}>
        {MISSION}
      </p>
      <p className="no-print" data-testid="home-bridge">
        {HOME_BRIDGE}
      </p>

      <HomeGuide />
      <TabList active={tab} />
      <div id="tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="tabpanel">
        <h2 style={{ marginTop: 0 }}>{activeLabel}</h2>
        {tab === "name" ? (
          <NameTab query={first(sp.q) ?? ""} />
        ) : tab === "zip" ? (
          <ZipTab
            submitted={submitted}
            zip={first(sp.zip) ?? ""}
            radius={parseRadius(first(sp.radius))}
            region={parseRegion(first(sp.region))}
            page={parsePage(first(sp.page))}
          />
        ) : (
          <ProcedureTab
            submitted={submitted}
            zip={first(sp.zip) ?? ""}
            radius={parseRadius(first(sp.radius))}
            procedure={parseProcedure(first(sp.procedure))}
            page={parsePage(first(sp.page))}
          />
        )}
      </div>
    </>
  );
}
