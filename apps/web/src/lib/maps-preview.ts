const decimal = /^-?\d+(?:\.\d+)?$/;
const urlPattern = /^\/maps\/search\/([^/]+)\/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(\d+)z(?:\/data=![^/]+)?\/?$/;

export function mapsPreview(params: URLSearchParams): string[] {
  let keywords = (params.get("keywords") ?? "").split("\n").map(k => k.trim()).filter(Boolean);
  let lat = params.get("latitude")?.trim() ?? "";
  let lng = params.get("longitude")?.trim() ?? "";
  let zoom = params.get("zoom")?.trim() || "13";
  const direct = params.get("maps")?.trim();
  if (direct) {
    let url: URL;
    try { url = new URL(direct); } catch { throw new Error("URL Google Maps tidak valid."); }
    const match = urlPattern.exec(url.pathname);
    if (url.origin !== "https://www.google.com" || url.username || url.password || !match)
      throw new Error("Gunakan URL https://www.google.com/maps/search/keyword/@latitude,longitude,13z.");
    try { keywords = [decodeURIComponent(match[1].replace(/\+/g, " ")).trim()]; }
    catch { throw new Error("Encoding keyword pada URL tidak valid."); }
    [, , lat, lng, zoom] = match;
  }
  if (!keywords.length || keywords.length > 20 || keywords.some(k => !k || k.length > 200 || k === "." || k === ".."))
    throw new Error("Masukkan 1–20 keyword yang valid, maksimal 200 karakter per keyword.");
  if (!decimal.test(lat) || !decimal.test(lng) || Math.abs(Number(lat)) > 90 || Math.abs(Number(lng)) > 180)
    throw new Error("Latitude harus antara −90 dan 90, longitude antara −180 dan 180.");
  if (!/^\d+$/.test(zoom) || Number(zoom) < 1 || Number(zoom) > 21)
    throw new Error("Zoom harus bilangan bulat antara 1 dan 21.");
  return [...new Set(keywords)].map(k =>
    `https://www.google.com/maps/search/${encodeURIComponent(k)}/@${lat},${lng},${Number(zoom)}z`);
}

export function previewMapUrl(searchLink: string): string {
  const match = urlPattern.exec(new URL(searchLink).pathname);
  if (!match) throw new Error("Lokasi pratinjau tidak valid.");
  const [, keyword, latitude, longitude, zoom] = match;
  const query = new URLSearchParams({
    q: decodeURIComponent(keyword), ll: `${latitude},${longitude}`, z: zoom, output: "embed",
  });
  return `https://www.google.com/maps?${query}`;
}
