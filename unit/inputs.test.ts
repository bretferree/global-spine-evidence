import { describe, expect, it, vi } from "vitest";
import { isValidZip5, nextRadius, parsePage, parseProcedure, parseRadius, parseRegion, parseZip5 } from "@/lib/zip";
import { lookupYouTube, oembedEndpoint, parseYouTubeId } from "@/lib/youtube";
import { isTooFast, validateNomination } from "@/lib/nomination";

describe("ZIP validation", () => {
  it("accepts exactly five digits", () => {
    expect(parseZip5("45202")).toBe("45202");
    expect(parseZip5(" 45202 ")).toBe("45202");
    expect(parseZip5("01234")).toBe("01234");
  });
  it("rejects everything else", () => {
    for (const bad of ["4520", "452022", "4520a", "45202-1234", "", "  ", "abcde", null, undefined]) {
      expect(isValidZip5(bad as string | null | undefined)).toBe(false);
    }
  });
});

describe("search parameters", () => {
  it("clamps radius to the allowed options", () => {
    expect(parseRadius("10")).toBe(10);
    expect(parseRadius("300")).toBe(300);
    expect(parseRadius("77")).toBe(50);
    expect(parseRadius(undefined)).toBe(50);
  });
  it("finds the next radius", () => {
    expect(nextRadius(10)).toBe(25);
    expect(nextRadius(50)).toBe(100);
    expect(nextRadius(100)).toBe(300);
    expect(nextRadius(300)).toBeNull();
  });
  it("defaults region, procedure and page", () => {
    expect(parseRegion("cervical")).toBe("cervical");
    expect(parseRegion("x")).toBe("lumbar");
    expect(parseProcedure("acdf")).toBe("acdf");
    expect(parseProcedure("drop table")).toBe("lumbar_decomp");
    expect(parsePage("3")).toBe(3);
    expect(parsePage("-4")).toBe(1);
    expect(parsePage("abc")).toBe(1);
  });
});

describe("YouTube URL parsing", () => {
  const id = "dQw4w9WgXcQ";
  it("reads every common link form", () => {
    expect(parseYouTubeId(`https://www.youtube.com/watch?v=${id}`)).toBe(id);
    expect(parseYouTubeId(`https://www.youtube.com/watch?v=${id}&t=30s&list=PL1`)).toBe(id);
    expect(parseYouTubeId(`https://youtu.be/${id}?si=abc`)).toBe(id);
    expect(parseYouTubeId(`https://www.youtube.com/shorts/${id}`)).toBe(id);
    expect(parseYouTubeId(`https://www.youtube.com/embed/${id}`)).toBe(id);
    expect(parseYouTubeId(`https://www.youtube-nocookie.com/embed/${id}`)).toBe(id);
    expect(parseYouTubeId(`https://m.youtube.com/watch?v=${id}`)).toBe(id);
    expect(parseYouTubeId(`youtube.com/watch?v=${id}`)).toBe(id);
    expect(parseYouTubeId(id)).toBe(id);
  });
  it("rejects other links and junk", () => {
    expect(parseYouTubeId("https://vimeo.com/12345678901")).toBeNull();
    expect(parseYouTubeId("https://www.youtube.com/watch?v=short")).toBeNull();
    expect(parseYouTubeId("https://evil.com/?u=https://youtu.be/dQw4w9WgXcQ")).toBeNull();
    expect(parseYouTubeId("javascript:alert(1)")).toBeNull();
    expect(parseYouTubeId("")).toBeNull();
    expect(parseYouTubeId(null)).toBeNull();
  });
});

describe("YouTube oEmbed lookup with an injected fetcher", () => {
  it("returns title and thumbnail without any network", async () => {
    const fetcher = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ title: "Spinal Fusion Myths, Part 1", thumbnail_url: "https://example.test/t.jpg", author_name: "Dr. Ferree" }),
    }));
    const r = await lookupYouTube("https://youtu.be/dQw4w9WgXcQ", fetcher, "https://oembed.test/oembed");
    expect(r).toEqual({
      ok: true,
      value: { id: "dQw4w9WgXcQ", title: "Spinal Fusion Myths, Part 1", thumbnailUrl: "https://example.test/t.jpg", authorName: "Dr. Ferree" },
    });
    const called = (fetcher.mock.calls[0] as unknown as [string])[0];
    expect(called).toContain("https://oembed.test/oembed?url=");
    expect(called).toContain(encodeURIComponent("https://www.youtube.com/watch?v=dQw4w9WgXcQ"));
    expect(called).toContain("format=json");
  });
  it("explains a failed lookup", async () => {
    const notFound = await lookupYouTube("https://youtu.be/dQw4w9WgXcQ", async () => ({ ok: false, status: 404, json: async () => ({}) }));
    expect(notFound.ok).toBe(false);
    const boom = await lookupYouTube("https://youtu.be/dQw4w9WgXcQ", async () => {
      throw new Error("offline");
    });
    expect(boom.ok).toBe(false);
    const junk = await lookupYouTube("nope", async () => {
      throw new Error("should not be called");
    });
    expect(junk.ok).toBe(false);
  });
  it("only honours a custom endpoint for the local backend", () => {
    expect(oembedEndpoint({})).toBe("https://www.youtube.com/oembed");
    expect(oembedEndpoint({ YOUTUBE_OEMBED_ENDPOINT: "http://127.0.0.1:1/x" })).toBe("https://www.youtube.com/oembed");
    expect(oembedEndpoint({ DATA_BACKEND: "localpg", YOUTUBE_OEMBED_ENDPOINT: "http://127.0.0.1:1/x" })).toBe("http://127.0.0.1:1/x");
  });
});

describe("nomination validation", () => {
  const ok = { yourName: "Pat Smith", yourEmail: "pat@example.com", surgeonName: "Jane Doe, Dayton", message: "She explained every option." };
  it("accepts a complete form", () => {
    expect(validateNomination(ok)).toEqual({});
  });
  it("flags each missing field", () => {
    const errors = validateNomination({ yourName: " ", yourEmail: "", surgeonName: "", message: "  " });
    expect(Object.keys(errors).sort()).toEqual(["message", "surgeonName", "yourEmail", "yourName"]);
  });
  it("flags a bad email and long text", () => {
    expect(validateNomination({ ...ok, yourEmail: "pat@" }).yourEmail).toBeTruthy();
    expect(validateNomination({ ...ok, yourEmail: "pat example.com" }).yourEmail).toBeTruthy();
    expect(validateNomination({ ...ok, message: "x".repeat(2001) }).message).toBeTruthy();
  });
  it("detects a form submitted too fast", () => {
    expect(isTooFast(1000, 2000)).toBe(true);
    expect(isTooFast(1000, 1000 + 5000)).toBe(false);
    expect(isTooFast(0, 10_000)).toBe(true);
    expect(isTooFast(Number.NaN, 10_000)).toBe(true);
  });
});
