import { expect, it, vi } from "vitest";
import { AccessBlocked, cityFromAddress, readListings, searchUrl } from "./maps-scraper.js";
import { errors, type Page } from "playwright";

it("accepts a copied search link and rejects other origins", () => {
  const link = "https://www.google.com/maps/search/sekolah/@-7.6388243,111.5297242,13z/data=!3m1!4b1";
  expect(searchUrl(link+"?entry=ttu")).toBe(link);
  expect(() => searchUrl(link.replace("www.google.com","example.com"))).toThrow();
});
it("derives city from a formatted address and skips missing values", () => {
  expect(cityFromAddress("Jl. Pahlawan No. 1, Kelurahan Pandean, Kota Madiun, Jawa Timur 63118")).toBe("Madiun");
  expect(cityFromAddress("Jl. Raya, Kabupaten Ngawi, Jawa Timur")).toBe("Ngawi");
  expect(cityFromAddress(null)).toBeNull();
  expect(cityFromAddress("Tanpa koma")).toBeNull();
});

function feedFixture(batches: number[][], hasEnd = true) {
  let step = 0;
  const panel = {
    clientHeight: 100, scrollHeight: 100, scrollTop: 0,
  };
  const locator = {
    first: vi.fn().mockReturnThis(), or: vi.fn().mockReturnThis(), waitFor: vi.fn(),
    isVisible: async () => false,
    evaluateAll: async (read: (cards: unknown[]) => unknown) => read(batches[step].map(id => ({
      closest: () => null,
      getAttribute: (key: string) => key === "href" ? `/maps/place/School${id}/data=!3d-7.5!4d111.2` : `School ${id}`,
    }))),
    evaluate: async (scroll: string) => {
      const before = panel.scrollTop;
      panel.scrollTop += Math.max(1, Math.floor(panel.clientHeight * 0.8));
      const moved = step < batches.length - 1;
      if (!moved) panel.scrollTop = before;
      return {moved, bottom: !moved};
    },
  };
  const end = {...locator, first() {return this;}, isVisible: async () => hasEnd && step === batches.length - 1};
  const wait = vi.fn(async () => {step = Math.min(step + 1, batches.length - 1);});
  const page = {locator: () => locator, getByRole: () => locator,
    getByText: (pattern: RegExp) => pattern.test("reached the end of the list") ? end : locator, waitForTimeout: wait};
  return {page: page as unknown as Page, wait, waitFor: locator.waitFor};
}

it("reports a missing results panel after a locator timeout", async () => {
  const {page, waitFor} = feedFixture([[]]);
  waitFor.mockRejectedValue(new errors.TimeoutError("locator timed out"));
  await expect(readListings(page)).rejects.toThrow("Panel hasil tidak muncul.");
  await expect(readListings(page, () => true)).rejects.toBeInstanceOf(AccessBlocked);
});

it("collects replaced and overlapping cards beyond the first 100", async () => {
  const {page} = feedFixture([Array.from({length:100}, (_, i) => i), [99,100,101]]);
  const result = await readListings(page);
  expect(result.stopReason).toBe("end");
  expect(result.rows).toHaveLength(102);
  expect(result.rows[101]).toMatchObject({name:"School 101",lat:-7.5,lng:111.2});
});

it("returns partial results when the panel stops growing without an end marker", async () => {
  const {page, wait} = feedFixture([[1]], false);
  expect((await readListings(page)).stopReason).toBe("idle");
  expect(wait).toHaveBeenCalledTimes(5);
});

it("stops on an access restriction during scrolling", async () => {
  const {page, wait} = feedFixture([[1],[2]]);
  await expect(readListings(page, () => wait.mock.calls.length > 0)).rejects.toBeInstanceOf(AccessBlocked);
  expect(wait).toHaveBeenCalledTimes(1);
});

it("keeps the public place identifier nullable and the listing URL available", async () => {
  const {page} = feedFixture([[1]]);
  const {rows} = await readListings(page);
  expect(rows[0].businessData).toMatchObject({name:"School 1", placeId:null, googleMapUrl:rows[0].mapsUrl,
    latitude:-7.5, longitude:111.2, email:null, openingHours:null});
});
