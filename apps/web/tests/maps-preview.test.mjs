import { test } from "node:test";
import assert from "node:assert/strict";
import { mapsPreview, previewMapUrl } from "../src/lib/maps-preview.ts";

test("manual preview preserves coordinates, encodes keywords and removes duplicates", () => {
  const params = new URLSearchParams({ keywords: "kopi & teh\nC++\nC++", latitude: "-7.1", longitude: "111" });
  const links = mapsPreview(params);
  assert.deepEqual(links, ["kopi%20%26%20teh", "C%2B%2B"].map(k => `https://www.google.com/maps/search/${k}/@-7.1,111,13z`));
  for (const link of links) assert.deepEqual(mapsPreview(new URLSearchParams({ maps: link + "?entry=ttu" })), [link]);
});
test("invalid locations and foreign hosts fail before generating links", () => {
  for (const fields of [{ latitude: "" }, { longitude: "181" }, { zoom: "2.5" }, { keywords: ".." }, { maps: "https://example.com/maps/search/kopi/@0,0,13z" }])
    assert.throws(() => mapsPreview(new URLSearchParams({ keywords: "toko", latitude: "0", longitude: "0", ...fields })));
});

test("accepts a copied Maps search URL with a data segment and tracking parameters", () => {
  const maps = "https://www.google.com/maps/search/sekolah/@-7.6388243,111.5297242,13z/data=!3m1!4b1?entry=ttu&g_ep=EgoyMDI2MTEyMy4wIKXMDSoASAFQAw%3D%3D";
  assert.deepEqual(mapsPreview(new URLSearchParams({ maps })), [
    "https://www.google.com/maps/search/sekolah/@-7.6388243,111.5297242,13z",
  ]);
});

test("map frame uses the first preview's keyword, center and zoom", () => {
  const [link] = mapsPreview(new URLSearchParams({ keywords: "sekolah & kursus", latitude: "-7.6388243", longitude: "111.5297242", zoom: "13" }));
  const url = new URL(previewMapUrl(link));
  assert.equal(url.origin + url.pathname, "https://www.google.com/maps");
  assert.deepEqual(Object.fromEntries(url.searchParams), { q: "sekolah & kursus", ll: "-7.6388243,111.5297242", z: "13", output: "embed" });
});
