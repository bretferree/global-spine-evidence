import { afterEach, describe, expect, it } from "vitest";
import robots from "@/app/robots";

const saved = process.env.NEXT_PUBLIC_SITE_STAGE;

afterEach(() => {
  if (saved === undefined) delete process.env.NEXT_PUBLIC_SITE_STAGE;
  else process.env.NEXT_PUBLIC_SITE_STAGE = saved;
});

describe("robots.txt", () => {
  for (const stage of ["production", "staging", undefined]) {
    it(`lets crawlers read every page but the internal API (stage: ${stage ?? "unset"})`, () => {
      if (stage === undefined) delete process.env.NEXT_PUBLIC_SITE_STAGE;
      else process.env.NEXT_PUBLIC_SITE_STAGE = stage;
      const rules = [robots().rules].flat();
      expect(rules).toEqual([{ userAgent: "*", allow: "/", disallow: "/api/" }]);
    });
  }
});
