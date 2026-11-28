import { describe, expect, it, vi } from "vitest";
import Fastify from "fastify";
import { registerBulkRoute } from "./bulk.js";

vi.stubEnv("DATABASE_URL", "");

const { signToken } = await import("./auth.js");

function biz(placeId: string) {
  return {
    placeId,
    name: placeId,
    category: "Test",
    address: null,
    city: "C",
    lat: null,
    lng: null,
    phone: null,
    website: null,
    rating: null,
    reviewCount: null,
    mapsUrl: null,
    source: "test",
  };
}

describe("bulk per-combo isolation", () => {
  it("rejects searches when no provider is active", async () => {
    const app = Fastify();
    const persist = vi.fn();
    registerBulkRoute(app, null, persist);
    try {
      const res = await app.inject({
        method: "POST",
        url: "/api/jobs/bulk",
        headers: { cookie: `gmaps_session=${signToken("u1", ["operator"])}` },
        payload: { cities: ["Surabaya"], keywords: ["Kopi"], maxResultsPerCombo: 5 },
      });
      expect(res.statusCode).toBe(503);
      expect(persist).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it("keeps successful combos when one combo throws", async () => {
    const app = Fastify();
    const provider = {
      name: "stub",
      searchByCity: async (city: string) => {
        if (city === "BadCity") throw new Error("provider busy");
        return [biz(`ok-${city}`)];
      },
      searchByCoordinates: async () => [],
    };
    const persisted: string[] = [];
    await registerBulkRoute(app, provider as never, (async (results: Array<{ placeId: string }>) => {
      persisted.push(...results.map((r) => r.placeId));
      return { id: `job-${persisted.length}` };
    }) as never);

    const token = signToken("u1", ["operator"]);
    const res = await app.inject({
      method: "POST",
      url: "/api/jobs/bulk",
      headers: { cookie: `gmaps_session=${token}` },
      payload: { cities: ["GoodCity", "BadCity"], keywords: ["Kopi"], maxResultsPerCombo: 5 },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { jobs: string[]; totalResults: number; failed: number; errors: unknown[] };
    expect(body.jobs).toHaveLength(1);
    expect(body.totalResults).toBe(1);
    expect(body.failed).toBe(1);
    expect(body.errors).toHaveLength(1);
    expect(persisted).toEqual(["ok-GoodCity"]);
  });
});
