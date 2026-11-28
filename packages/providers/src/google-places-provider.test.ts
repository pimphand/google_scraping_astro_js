import { describe, expect, it, vi, afterEach } from "vitest";
import { GooglePlacesProvider } from "./google-places-provider.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubFetch(pages: Array<{ places?: unknown[]; nextPageToken?: string } | { status: number; body: string }>) {
  const calls: Array<{ url: string; init: RequestInit; bodyJson: Record<string, unknown> }> = [];
  let n = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      const page = pages[Math.min(n++, pages.length - 1)];
      calls.push({ url, init, bodyJson: JSON.parse(String(init.body)) });
      if ("status" in page) return new Response(page.body, { status: page.status });
      return Response.json(page);
    }),
  );
  return calls;
}

const place = (id: string, name: string) => ({
  id,
  displayName: { text: name },
  formattedAddress: `${name}, Surabaya`,
  location: { latitude: -7.25, longitude: 112.75 },
  rating: 4.5,
  userRatingCount: 120,
  primaryType: "cafe",
  primaryTypeDisplayName: { text: "Coffee Shop" },
  nationalPhoneNumber: "031-123456",
  websiteUri: "https://example.com",
  googleMapsUri: `https://maps.google.com/?cid=${id}`,
  businessStatus: "OPERATIONAL",
  addressComponents: [{ longText: "Surabaya", types: ["locality", "political"] }],
});

describe("GooglePlacesProvider", () => {
  it("maps places and follows pagination until max is reached", async () => {
    const calls = stubFetch([
      { places: [place("a", "Kopi A"), place("b", "Kopi B")], nextPageToken: "tok" },
      { places: [place("c", "Kopi C")] },
    ]);
    const p = new GooglePlacesProvider("test-key");
    const out = await p.searchByCity("Surabaya", "Kopi", 10);
    expect(out).toHaveLength(3);
    expect(out[0]).toMatchObject({
      placeId: "a",
      name: "Kopi A",
      category: "Coffee Shop",
      city: "Surabaya",
      lat: -7.25,
      phone: "031-123456",
      website: "https://example.com",
      rating: 4.5,
      reviewCount: 120,
      source: "google_places",
    });
    expect(out[0].mapsUrl).toContain("maps.google.com");
    expect(calls).toHaveLength(2);
    expect(calls[0].init.headers).toMatchObject({ "X-Goog-Api-Key": "test-key" });
    expect(String((calls[0].init.headers as Record<string, string>)["X-Goog-FieldMask"])).toContain("places.id");
    expect(calls[1].bodyJson.pageToken).toBe("tok");
  });

  it("skips results without id or name instead of inventing data", async () => {
    stubFetch([{ places: [{ displayName: { text: "Tanpa ID" } }, { id: "x" }, place("ok", "Kopi OK")] }]);
    const out = await new GooglePlacesProvider("k").searchByCity("Surabaya", "Kopi", 10);
    expect(out.map((b) => b.placeId)).toEqual(["ok"]);
  });

  it("throws a readable error when the API rejects the key", async () => {
    stubFetch([{ status: 400, body: '{"error":{"message":"API key not valid"}}' }]);
    await expect(new GooglePlacesProvider("bad").searchByCity("Surabaya", "Kopi", 5)).rejects.toThrow(/places api 400/);
  });

  it("requires an API key", () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "");
    expect(() => new GooglePlacesProvider()).toThrow(/GOOGLE_PLACES_API_KEY/);
  });
});
