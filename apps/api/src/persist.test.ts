import { describe, expect, it, vi } from "vitest";

vi.stubEnv("DATABASE_URL", "");

const { persistResults } = await import("./index.js");
const { memBusinesses } = await import("./store.js");

function biz(placeId: string) {
  return {
    placeId,
    name: placeId,
    category: "Test",
    address: null,
    city: "TestCity",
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

describe("persistResults deduplication counting", () => {
  it("counts only newly inserted rows on repeat persist", async () => {
    const owner = "owner-dedup";
    const before = memBusinesses.length;
    const first = await persistResults([biz("t-dedup-1"), biz("t-dedup-2")], { type: "city" }, owner);
    expect(first.resultCount).toBe(2);
    expect(first.duplicateCount).toBe(0);
    const second = await persistResults([biz("t-dedup-1"), biz("t-dedup-2")], { type: "city" }, owner);
    expect(second.resultCount).toBe(0);
    expect(second.duplicateCount).toBe(2);
    expect(memBusinesses.length).toBe(before + 2);
  });

  it("does not expose or dedupe one owner's results against another owner", async () => {
    const before = memBusinesses.length;
    await persistResults([biz("t-iso-1")], { type: "city" }, "owner-a");
    const bRun = await persistResults([biz("t-iso-1")], { type: "city" }, "owner-b");
    expect(bRun.resultCount).toBe(1);
    expect(memBusinesses.filter((b) => b.ownerId === "owner-a" && b.placeId === "t-iso-1")).toHaveLength(1);
    expect(memBusinesses.filter((b) => b.ownerId === "owner-b" && b.placeId === "t-iso-1")).toHaveLength(1);
    expect(memBusinesses.length).toBe(before + 2);
  });
});
