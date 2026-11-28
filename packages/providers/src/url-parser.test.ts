import { describe, expect, it } from "vitest";
import { isAllowedMapsHost, isBlockedFetchTarget, parseMapsUrl } from "./url-parser.js";

describe("parseMapsUrl", () => {
  it("parses search url", () => {
    const r = parseMapsUrl("https://www.google.com/maps/search/coffee+shop+surabaya/");
    expect(r.kind).toBe("search");
    expect(r.keyword).toMatch(/coffee/i);
  });
  it("parses place url", () => {
    const r = parseMapsUrl("https://www.google.com/maps/place/Starbucks+Surabaya/");
    expect(r.kind).toBe("place");
    expect(r.location).toMatch(/starbucks/i);
  });
  it("flags short url without fetching", () => {
    const r = parseMapsUrl("https://maps.app.goo.gl/abc123");
    expect(r.kind).toBe("short");
  });
  it("uses place coordinates even when the viewport center differs", () => {
    expect(parseMapsUrl("https://www.google.com/maps/place/Sekolah/@-7.8,111.6,13z/data=!3d-7.6!4d111.5!16stest"))
      .toMatchObject({ kind: "place", lat: -7.6, lng: 111.5 });
  });
  it.each(["", "/data=!3d91!4d111.5"])("ignores viewport coordinates for a place with invalid or missing coordinates (%s)", (suffix) => {
    expect(parseMapsUrl(`https://www.google.com/maps/place/Sekolah/@-7.8,111.6,13z${suffix}`))
      .toMatchObject({ kind: "place", lat: null, lng: null });
  });
  it("parses integer search coordinates", () => {
    expect(parseMapsUrl("https://www.google.com/maps/search/sekolah/@-7,111,13z"))
      .toMatchObject({ kind: "search", lat: -7, lng: 111 });
  });
  it("attaches coords to a search url", () => {
    const r = parseMapsUrl(
      "https://www.google.com/maps/search/sekolah/@-7.6388243,111.5297242,13z/data=!3m1!4b1?entry=ttu",
    );
    expect(r.kind).toBe("search");
    expect(r.keyword).toBe("sekolah");
    expect(r.lat).toBeCloseTo(-7.6388243);
    expect(r.lng).toBeCloseTo(111.5297242);
  });
  it("parses @coords", () => {
    const r = parseMapsUrl("https://www.google.com/maps/@-7.2575,112.7521,15z?q=kopi");
    expect(r.kind).toBe("coords");
    expect(r.lat).toBeCloseTo(-7.2575);
  });
  it("rejects evil host", () => {
    const r = parseMapsUrl("https://evil.com/maps/search/kopi");
    expect(r.kind).toBe("unknown");
    expect(isAllowedMapsHost("evil.com")).toBe(false);
  });
});

describe("ssrf guard", () => {
  it("blocks localhost, private nets, metadata", () => {
    expect(isBlockedFetchTarget("localhost")).toBe(true);
    expect(isBlockedFetchTarget("169.254.169.254")).toBe(true);
    expect(isBlockedFetchTarget("192.168.1.1")).toBe(true);
    expect(isBlockedFetchTarget("www.google.com")).toBe(false);
  });
});
