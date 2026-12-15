import { describe, expect, it, vi } from "vitest";
import { isRealDate, validateEvidence, validateVideo } from "@/lib/admin-validate";
import { buildDispatchRequest, actionsPageUrl, dispatchConfigured, repositoryName, startYearlyUpdate } from "@/lib/github";
import { nominationEmail, sendOfficeEmail } from "@/lib/email";
import { formatChange, formatDate, formatDateTime } from "@/lib/format";
import { publishErrorNotice } from "@/lib/publish-error";

const goodVideo = {
  id: "",
  link: "https://youtu.be/dQw4w9WgXcQ",
  title: "Part 1",
  summary: "",
  thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
  episode: "1",
  sortOrder: "",
  published: true,
};

describe("validateVideo", () => {
  it("accepts a good video and cleans it", () => {
    const { errors, clean } = validateVideo(goodVideo);
    expect(errors).toEqual({});
    expect(clean).toMatchObject({ id: null, youtubeId: "dQw4w9WgXcQ", title: "Part 1", episode: 1, sortOrder: 0, published: true });
  });
  it("reports each problem", () => {
    const r = validateVideo({ ...goodVideo, link: "nope", title: " ", episode: "100", sortOrder: "x", thumbnailUrl: "http://x" });
    expect(Object.keys(r.errors).sort()).toEqual(["episode", "link", "sortOrder", "thumbnailUrl", "title"]);
    expect(r.clean).toBeNull();
  });
  it("keeps an id for an edit", () => {
    expect(validateVideo({ ...goodVideo, id: "abc" }).clean?.id).toBe("abc");
  });
});

describe("validateEvidence", () => {
  const good = {
    id: "",
    itemType: "trial",
    title: "A trial",
    summary: "What it found.",
    source: "Journal",
    sourceUrl: "https://example.org/a",
    publishedOn: "2024-03-15",
    published: true,
  };
  it("accepts a good item", () => {
    expect(validateEvidence(good).clean).toMatchObject({ itemType: "trial", publishedOn: "2024-03-15", sourceUrl: "https://example.org/a" });
    expect(validateEvidence({ ...good, sourceUrl: "" }).clean?.sourceUrl).toBeNull();
  });
  it("reports problems", () => {
    const r = validateEvidence({ ...good, itemType: "x", title: "", summary: "", source: "", sourceUrl: "ftp://x", publishedOn: "2024-02-31" });
    expect(Object.keys(r.errors).sort()).toEqual(["itemType", "publishedOn", "source", "sourceUrl", "summary", "title"]);
  });
  it("checks real dates", () => {
    expect(isRealDate("2024-02-29")).toBe(true);
    expect(isRealDate("2023-02-29")).toBe(false);
    expect(isRealDate("24-1-1")).toBe(false);
  });
});

describe("GitHub dispatch", () => {
  it("builds the stage_only request only when a token is set", () => {
    expect(buildDispatchRequest({})).toBeNull();
    expect(dispatchConfigured({})).toBe(false);
    const req = buildDispatchRequest({ GITHUB_ACTIONS_TOKEN: "t0k" });
    expect(req?.url).toBe("https://api.github.com/repos/bretferree/global-spine-evidence/actions/workflows/cms-annual-refresh.yml/dispatches");
    expect(JSON.parse(req!.init.body)).toEqual({ ref: "main", inputs: { mode: "stage_only", min_year: "2019" } });
    expect(req?.init.headers.Authorization).toBe("Bearer t0k");
  });
  it("uses GITHUB_REPOSITORY when it looks right", () => {
    expect(repositoryName({ GITHUB_REPOSITORY: "acme/spine" })).toBe("acme/spine");
    expect(repositoryName({ GITHUB_REPOSITORY: "bad value" })).toBe("bretferree/global-spine-evidence");
    expect(actionsPageUrl({ GITHUB_REPOSITORY: "acme/spine" })).toBe("https://github.com/acme/spine/actions/workflows/cms-annual-refresh.yml");
  });
  it("does not call GitHub without a token, and reports results", async () => {
    const none = vi.fn();
    expect((await startYearlyUpdate({}, none)).ok).toBe(false);
    expect(none).not.toHaveBeenCalled();
    expect((await startYearlyUpdate({ GITHUB_ACTIONS_TOKEN: "x" }, async () => ({ ok: true, status: 204 }))).ok).toBe(true);
    expect((await startYearlyUpdate({ GITHUB_ACTIONS_TOKEN: "x" }, async () => ({ ok: false, status: 403 }))).ok).toBe(false);
    expect((await startYearlyUpdate({ GITHUB_ACTIONS_TOKEN: "x" }, async () => { throw new Error("x"); })).ok).toBe(false);
  });
  it("does not claim a timed-out start failed: it asks to check GitHub first", async () => {
    const res = await startYearlyUpdate({ GITHUB_ACTIONS_TOKEN: "x" }, async () => { throw new Error("timeout"); });
    expect(res.message).toContain("could not confirm");
    expect(res.message).toContain("before you start another");
  });
});

describe("publish errors", () => {
  it("a database answer means the publish was rolled back", () => {
    expect(publishErrorNotice({ code: "P0001" })).toBe("publish_refused");
    expect(publishErrorNotice({ code: "42501" })).toBe("publish_refused");
    expect(publishErrorNotice({ code: "PGRST202" })).toBe("publish_refused");
  });
  it("anything else leaves it unknown whether the publish went through", () => {
    expect(publishErrorNotice(new Error("fetch failed"))).toBe("publish_unconfirmed");
    expect(publishErrorNotice({ code: "" })).toBe("publish_unconfirmed");
    expect(publishErrorNotice(undefined)).toBe("publish_unconfirmed");
  });
});

describe("office email", () => {
  const msg = nominationEmail({ yourName: "Pat", yourEmail: "pat@example.com", surgeonName: "Jane Doe, Dayton", message: "Kind and clear." });
  it("is not attempted without RESEND_API_KEY and NOMINATION_INBOX", async () => {
    const f = vi.fn();
    expect(await sendOfficeEmail(msg, {}, f)).toEqual({ sent: false, reason: "not_configured" });
    expect(await sendOfficeEmail(msg, { RESEND_API_KEY: "k" }, f)).toEqual({ sent: false, reason: "not_configured" });
    expect(await sendOfficeEmail(msg, { NOMINATION_INBOX: "a@b.org" }, f)).toEqual({ sent: false, reason: "not_configured" });
    expect(f).not.toHaveBeenCalled();
  });
  it("posts to Resend when configured and never throws", async () => {
    const f = vi.fn(async () => ({ ok: true, status: 200 }));
    expect(await sendOfficeEmail(msg, { RESEND_API_KEY: "k", NOMINATION_INBOX: "office@example.org" }, f)).toEqual({ sent: true });
    const [url, init] = f.mock.calls[0] as unknown as [string, { body: string; headers: Record<string, string> }];
    expect(url).toBe("https://api.resend.com/emails");
    const body = JSON.parse(init.body);
    expect(body.from).toBe("Global Spine Evidence <onboarding@resend.dev>");
    expect(body.to).toEqual(["office@example.org"]);
    expect(body.reply_to).toBe("pat@example.com");
    expect(init.headers.Authorization).toBe("Bearer k");
    const custom = vi.fn(async () => ({ ok: false, status: 500 }));
    expect(await sendOfficeEmail(msg, { RESEND_API_KEY: "k", NOMINATION_INBOX: "o@x.org", NOMINATION_FROM: "Me <me@x.org>" }, custom)).toEqual({ sent: false, reason: "failed" });
    expect(JSON.parse((custom.mock.calls[0] as unknown as [string, { body: string }])[1].body).from).toBe("Me <me@x.org>");
    const boom = async () => {
      throw new Error("offline");
    };
    expect(await sendOfficeEmail(msg, { RESEND_API_KEY: "k", NOMINATION_INBOX: "o@x.org" }, boom)).toEqual({ sent: false, reason: "failed" });
  });
});

describe("date and change formatting", () => {
  it("formats dates without shifting the day", () => {
    expect(formatDate("2024-03-01")).toBe("March 1, 2024");
    expect(formatDate("2024-12-31T23:59:00Z")).toBe("December 31, 2024");
    expect(formatDate(null)).toBe("");
    expect(formatDateTime("2026-12-14T15:01:24.9Z")).toBe("2026-12-14 15:01 UTC");
  });
  it("formats a change", () => {
    expect(formatChange(100, 112)).toBe("+12");
    expect(formatChange(100, 97)).toBe("-3");
    expect(formatChange(5, 5)).toBe("0");
    expect(formatChange(null, 5)).toBe("N/A");
  });
});
