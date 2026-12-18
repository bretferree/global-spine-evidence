import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EvidenceForm } from "@/components/admin/EvidenceForm";
import { StartUpdateButton } from "@/components/admin/StartUpdateButton";
import { UpdateSteps } from "@/components/admin/UpdateSteps";
import { VideoForm } from "@/components/admin/VideoForm";
import { EVIDENCE_TYPES } from "@/content/site";
import { deleteEvidenceAction, deleteVideoAction, publishRunAction, signOutAction } from "./actions";
import { getAdminState } from "@/lib/admin-auth";
import { loadRefreshStatus } from "@/lib/admin-data";
import { rpc } from "@/lib/db";
import { actionsPageUrl, dispatchConfigured, repositoryName } from "@/lib/github";
import { formatChange, formatDate, formatDateTime, formatTotal } from "@/lib/format";
import { first, type RawParams } from "@/lib/search-params";
import type { AdminEvidenceRow, AdminVideoRow, NominationRow } from "@/lib/types";
import { EMPTY_EVIDENCE, EMPTY_VIDEO, type EvidenceValues, type VideoValues } from "@/lib/admin-validate";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const NOTICES: Record<string, { ok: boolean; text: string }> = {
  video_updated: { ok: true, text: "The video was updated." },
  evidence_updated: { ok: true, text: "The evidence item was updated." },
  video_deleted: { ok: true, text: "The video was deleted." },
  evidence_deleted: { ok: true, text: "The evidence item was deleted." },
  published: { ok: true, text: "The new data is now live." },
  publish_refused: { ok: false, text: "The database refused to publish the new data, so nothing was changed. Check the run below and try again." },
  publish_unconfirmed: { ok: false, text: "We could not confirm whether the new data was published. Refresh this page and check which run is live before trying again." },
};

const EMAIL_STATUS: Record<string, string> = {
  sent: "Sent",
  failed: "Failed: read it here",
  not_set_up: "Email not set up",
  pending: "Not confirmed",
};

const TOTAL_LABELS: Record<string, string> = {
  lumbar_decomp_total: "Lumbar decompression-only (total)",
  lumbar_fusion_total: "Lumbar fusion (total)",
  cervical_decomp_total: "Cervical decompression-only (total)",
  cervical_fusion_total: "Cervical fusion (total)",
  cervical_cdr_total: "Cervical disc replacement (total)",
  cervical_acdf_total: "ACDF neck fusion (total)",
};

async function load<T>(fn: () => Promise<T>): Promise<{ data: T | null; failed: boolean }> {
  try {
    return { data: await fn(), failed: false };
  } catch {
    return { data: null, failed: true };
  }
}

const admin = { admin: true } as const;

export default async function AdminPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const state = await getAdminState();
  if (state.kind === "anonymous") redirect("/admin/login");
  if (state.kind === "forbidden") {
    return (
      <>
        <h1>Not authorised</h1>
        <p role="alert" className="error-box">
          You are signed in as {state.who}, but this account is not on the list of site administrators.
        </p>
        <form action={signOutAction}>
          <button type="submit" className="btn">
            Sign out
          </button>
        </form>
      </>
    );
  }

  const sp = await searchParams;
  const notice = NOTICES[first(sp.notice) ?? ""];
  const editVideoId = first(sp.edit_video);
  const editEvidenceId = first(sp.edit_evidence);
  const confirmVideo = first(sp.confirm_delete_video);
  const confirmEvidence = first(sp.confirm_delete_evidence);
  const confirmPublish = first(sp.confirm_publish);

  const [videosRes, evidenceRes, nominationsRes, statusRes] = await Promise.all([
    load(() => rpc<AdminVideoRow[]>("admin_list_videos", {}, admin)),
    load(() => rpc<AdminEvidenceRow[]>("admin_list_evidence", {}, admin)),
    load(() => rpc<NominationRow[]>("admin_list_nominations", { p_limit: 200 }, admin)),
    load(() => loadRefreshStatus(first(sp.status_fixture))),
  ]);
  const videos = videosRes.data ?? [];
  const evidence = evidenceRes.data ?? [];
  const nominations = nominationsRes.data ?? [];
  const status = statusRes.data;

  const editVideo = videos.find((v) => v.id === editVideoId);
  const editEvidence = evidence.find((e) => e.id === editEvidenceId);
  const videoInitial: VideoValues = editVideo
    ? {
        id: editVideo.id,
        link: `https://www.youtube.com/watch?v=${editVideo.youtube_id}`,
        title: editVideo.title,
        summary: editVideo.summary,
        thumbnailUrl: editVideo.thumbnail_url ?? "",
        episode: editVideo.episode_number == null ? "" : String(editVideo.episode_number),
        sortOrder: String(editVideo.sort_order),
        published: editVideo.is_published,
      }
    : EMPTY_VIDEO;
  const evidenceInitial: EvidenceValues = editEvidence
    ? {
        id: editEvidence.id,
        itemType: editEvidence.item_type,
        title: editEvidence.title,
        summary: editEvidence.summary,
        source: editEvidence.source,
        sourceUrl: editEvidence.source_url ?? "",
        publishedOn: editEvidence.published_on,
        published: editEvidence.is_published,
      }
    : EMPTY_EVIDENCE;

  const videoToDelete = videos.find((v) => v.id === confirmVideo);
  const evidenceToDelete = evidence.find((e) => e.id === confirmEvidence);
  const typeLabel = (k: string) => EVIDENCE_TYPES.find((t) => t.key === k)?.label ?? k;
  const staged = status?.staged_run_id ?? null;
  const cmp = status?.comparison ?? null;
  const publishing = staged && confirmPublish === staged ? staged : null;
  const repo = repositoryName();
  const fx = first(sp.status_fixture) === "staged" ? "&status_fixture=staged" : "";

  return (
    <>
      <h1>Admin</h1>
      <p>
        Signed in as {state.who}.{" "}
        {state.local ? <strong>Local test mode: no password is needed.</strong> : null}
      </p>
      <form action={signOutAction} style={{ marginBottom: "1rem" }}>
        <button type="submit" className="btn btn-secondary">
          Sign out
        </button>
      </form>

      <nav aria-label="Admin sections">
        <ul className="nav-list" style={{ paddingLeft: 0 }}>
          <li><a href="#videos">Videos</a></li>
          <li><a href="#evidence">Evidence Library</a></li>
          <li><a href="#data">Yearly Medicare Data</a></li>
          <li><a href="#nominations">Nominations</a></li>
        </ul>
      </nav>

      {notice ? (
        <p role="status" className={notice.ok ? "ok-box" : "error-box"} data-testid="admin-notice">
          {notice.text}
        </p>
      ) : null}

      {/* ---------------------------------------------------------------- Videos */}
      <section id="videos" aria-labelledby="videos-heading">
        <h2 id="videos-heading">Videos</h2>
        {videosRes.failed ? <p className="error-box">The video list could not be loaded.</p> : null}
        {videos.length === 0 && !videosRes.failed ? <p>No videos yet. Add the first one below.</p> : null}
        {videos.length > 0 ? (
          <div className="table-scroll" role="region" aria-labelledby="videos-caption" tabIndex={0}>
            <table className="data-table" data-testid="admin-videos">
              <caption id="videos-caption">All videos</caption>
              <thead>
                <tr>
                  <th scope="col">Part</th>
                  <th scope="col">Title</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {videos.map((v) => (
                  <tr key={v.id}>
                    <td>{v.episode_number ?? ""}</td>
                    <th scope="row">{v.title}</th>
                    <td>{v.is_published ? "Published" : "Hidden"}</td>
                    <td>
                      <Link href={`/admin?edit_video=${v.id}#video-form`}>
                        Edit<span className="sr-only"> {v.title}</span>
                      </Link>{" "}
                      <Link href={`/admin?confirm_delete_video=${v.id}#videos`}>
                        Delete<span className="sr-only"> {v.title}</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {videoToDelete ? (
          <div className="error-box" role="alertdialog" aria-labelledby="del-video-title" data-testid="confirm-delete-video">
            <p id="del-video-title">Delete the video &ldquo;{videoToDelete.title}&rdquo;? This cannot be undone.</p>
            <form action={deleteVideoAction} style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <input type="hidden" name="id" value={videoToDelete.id} />
              <button type="submit" className="btn btn-danger">
                Yes, delete this video
              </button>
              <Link href="/admin#videos" className="btn btn-secondary">
                No, keep it
              </Link>
            </form>
          </div>
        ) : null}
        <h3 id="video-form">{editVideo ? "Edit video" : "Add a video"}</h3>
        <VideoForm key={editVideo?.id ?? "new"} initial={videoInitial} editing={Boolean(editVideo)} />
      </section>

      {/* ---------------------------------------------------------------- Evidence */}
      <section id="evidence" aria-labelledby="evidence-heading">
        <h2 id="evidence-heading">Evidence Library</h2>
        {evidenceRes.failed ? <p className="error-box">The evidence list could not be loaded.</p> : null}
        {evidence.length === 0 && !evidenceRes.failed ? <p>No items yet. Add the first one below.</p> : null}
        {evidence.length > 0 ? (
          <div className="table-scroll" role="region" aria-labelledby="evidence-caption" tabIndex={0}>
            <table className="data-table" data-testid="admin-evidence">
              <caption id="evidence-caption">All evidence items</caption>
              <thead>
                <tr>
                  <th scope="col">Type</th>
                  <th scope="col">Title</th>
                  <th scope="col">Date</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {evidence.map((e) => (
                  <tr key={e.id}>
                    <td>{typeLabel(e.item_type)}</td>
                    <th scope="row">{e.title}</th>
                    <td>{formatDate(e.published_on)}</td>
                    <td>{e.is_published ? "Published" : "Hidden"}</td>
                    <td>
                      <Link href={`/admin?edit_evidence=${e.id}#evidence-form`}>
                        Edit<span className="sr-only"> {e.title}</span>
                      </Link>{" "}
                      <Link href={`/admin?confirm_delete_evidence=${e.id}#evidence`}>
                        Delete<span className="sr-only"> {e.title}</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {evidenceToDelete ? (
          <div className="error-box" role="alertdialog" aria-labelledby="del-evidence-title" data-testid="confirm-delete-evidence">
            <p id="del-evidence-title">Delete the item &ldquo;{evidenceToDelete.title}&rdquo;? This cannot be undone.</p>
            <form action={deleteEvidenceAction} style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <input type="hidden" name="id" value={evidenceToDelete.id} />
              <button type="submit" className="btn btn-danger">
                Yes, delete this item
              </button>
              <Link href="/admin#evidence" className="btn btn-secondary">
                No, keep it
              </Link>
            </form>
          </div>
        ) : null}
        <h3 id="evidence-form">{editEvidence ? "Edit evidence item" : "Add an evidence item"}</h3>
        <EvidenceForm key={editEvidence?.id ?? "new"} initial={evidenceInitial} editing={Boolean(editEvidence)} />
      </section>

      {/* ---------------------------------------------------------------- Yearly data */}
      <section id="data" aria-labelledby="data-heading">
        <h2 id="data-heading">Yearly Medicare Data</h2>
        <p>
          Once a year CMS publishes new Medicare numbers. A yearly update loads them into a waiting area. Nothing goes live until you press Publish.
        </p>
        {statusRes.failed ? <p className="error-box">The data status could not be loaded.</p> : null}

        {status ? (
          <>
            <h3>Recent runs</h3>
            {status.runs.length === 0 ? (
              <p>No runs yet.</p>
            ) : (
              <div className="table-scroll" role="region" aria-labelledby="runs-caption" tabIndex={0}>
                <table className="data-table" data-testid="admin-runs">
                  <caption id="runs-caption">Recent data runs</caption>
                  <thead>
                    <tr>
                      <th scope="col">Run</th>
                      <th scope="col">Status</th>
                      <th scope="col">Started</th>
                      <th scope="col">Published</th>
                      <th scope="col">Years</th>
                    </tr>
                  </thead>
                  <tbody>
                    {status.runs.map((r) => (
                      <tr key={r.run_id}>
                        <th scope="row">
                          {r.run_id.slice(0, 8)}
                          {r.run_id === status.live_run_id ? " (live now)" : ""}
                        </th>
                        <td>{r.status}</td>
                        <td>{formatDateTime(r.started_at)}</td>
                        <td>{formatDateTime(r.published_at)}</td>
                        <td>{r.years_included && r.years_included.length ? `${Math.min(...r.years_included)} to ${Math.max(...r.years_included)}` : ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h3>New data waiting to be published</h3>
            {staged && cmp ? (
              <>
                <p data-testid="staged-run">
                  Run <strong>{staged.slice(0, 8)}</strong> is loaded and waiting. Compare it with the data that is live now.
                </p>
                <div className="table-scroll" role="region" aria-labelledby="cmp-caption" tabIndex={0}>
                  <table className="data-table" data-testid="admin-comparison">
                    <caption id="cmp-caption">Last published data versus the new run</caption>
                    <thead>
                      <tr>
                        <th scope="col">What</th>
                        <th scope="col" className="num">Last published</th>
                        <th scope="col" className="num">New run</th>
                        <th scope="col" className="num">Change</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th scope="row">Surgeons</th>
                        <td className="num">{formatTotal(cmp.live_surgeon_count)}</td>
                        <td className="num">{formatTotal(cmp.staged_surgeon_count)}</td>
                        <td className="num">{formatChange(cmp.live_surgeon_count, cmp.staged_surgeon_count)}</td>
                      </tr>
                      <tr>
                        <th scope="row">Surgeons added</th>
                        <td className="num"></td>
                        <td className="num">{formatTotal(cmp.surgeons_added)}</td>
                        <td className="num"></td>
                      </tr>
                      <tr>
                        <th scope="row">Surgeons removed</th>
                        <td className="num"></td>
                        <td className="num">{formatTotal(cmp.surgeons_removed)}</td>
                        <td className="num"></td>
                      </tr>
                      {Array.from(new Set([...Object.keys(cmp.live_surgeons_by_year), ...Object.keys(cmp.staged_surgeons_by_year)]))
                        .sort()
                        .map((y) => (
                          <tr key={y}>
                            <th scope="row">Surgeons with data in {y}</th>
                            <td className="num">{formatTotal(cmp.live_surgeons_by_year[y] ?? 0)}</td>
                            <td className="num">{formatTotal(cmp.staged_surgeons_by_year[y] ?? 0)}</td>
                            <td className="num">{formatChange(cmp.live_surgeons_by_year[y] ?? 0, cmp.staged_surgeons_by_year[y] ?? 0)}</td>
                          </tr>
                        ))}
                      {Object.keys(cmp.live_procedure_totals).map((k) => (
                        <tr key={k}>
                          <th scope="row">{TOTAL_LABELS[k] ?? k}</th>
                          <td className="num">{formatTotal(cmp.live_procedure_totals[k])}</td>
                          <td className="num">{formatTotal(cmp.staged_procedure_totals[k])}</td>
                          <td className="num">{formatChange(cmp.live_procedure_totals[k], cmp.staged_procedure_totals[k])}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {publishing ? (
                  <div className="error-box" role="alertdialog" aria-labelledby="pub-title" data-testid="confirm-publish">
                    <p id="pub-title">
                      Publish run {publishing.slice(0, 8)}? It has {formatTotal(cmp.staged_surgeon_count)} surgeons (now live: {formatTotal(cmp.live_surgeon_count)}), with {formatTotal(cmp.surgeons_added)} added and {formatTotal(cmp.surgeons_removed)} removed. Visitors will see the new numbers at once.
                    </p>
                    <form action={publishRunAction} style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                      <input type="hidden" name="run_id" value={publishing} />
                      <button type="submit" className="btn btn-danger">
                        Yes, publish now
                      </button>
                      <Link href={`/admin${fx ? "?status_fixture=staged" : ""}#data`} className="btn btn-secondary">
                        No, not yet
                      </Link>
                    </form>
                  </div>
                ) : (
                  <p>
                    <Link className="btn" href={`/admin?confirm_publish=${staged}${fx}#data`}>
                      Publish
                    </Link>
                  </p>
                )}
              </>
            ) : (
              <p data-testid="no-staged-run">No new data is waiting. Start a yearly update to load the newest CMS numbers.</p>
            )}
          </>
        ) : null}

        <h3>Start a yearly update</h3>
        {dispatchConfigured() ? (
          <StartUpdateButton actionsUrl={actionsPageUrl()} repo={repo} />
        ) : (
          <UpdateSteps
            actionsUrl={actionsPageUrl()}
            repo={repo}
            intro="The Start button is not connected to GitHub yet. Do the update from GitHub in two steps:"
          />
        )}
      </section>

      {/* ---------------------------------------------------------------- Nominations */}
      <section id="nominations" aria-labelledby="nominations-heading">
        <h2 id="nominations-heading">Nominations</h2>
        {nominationsRes.failed ? <p className="error-box">The nominations could not be loaded.</p> : null}
        <p>The public nomination form was taken off the site in December 2026, and old links to it now open the homepage. The nominations received before then are listed here. The last column shows whether the site sent each one&apos;s email to the office. &quot;Sent&quot; does not confirm that it reached the inbox.</p>
        {nominations.length === 0 && !nominationsRes.failed ? (
          <p>No nominations yet.</p>
        ) : (
          <div className="table-scroll" role="region" aria-labelledby="nom-caption" tabIndex={0}>
            <table className="data-table" data-testid="admin-nominations">
              <caption id="nom-caption">Recent nominations, newest first</caption>
              <thead>
                <tr>
                  <th scope="col">Received</th>
                  <th scope="col">From</th>
                  <th scope="col">Surgeon</th>
                  <th scope="col">Why</th>
                  <th scope="col">Office email</th>
                </tr>
              </thead>
              <tbody>
                {nominations.map((n) => (
                  <tr key={n.id}>
                    <td>{formatDateTime(n.created_at)}</td>
                    <th scope="row">
                      {n.your_name}
                      <br />
                      <a href={`mailto:${n.your_email}`}>{n.your_email}</a>
                    </th>
                    <td>{n.surgeon_name}</td>
                    <td>{n.message}</td>
                    <td>{EMAIL_STATUS[n.email_status ?? ""] ?? "Not confirmed"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
