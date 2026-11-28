import type { UrlParseResult } from "./types.js";

const ALLOWED_HOSTS = new Set([
  "google.com",
  "www.google.com",
  "maps.google.com",
  "goo.gl",
  "maps.app.goo.gl",
]);

export function isAllowedMapsHost(host: string): boolean {
  const h = host.toLowerCase();
  if (ALLOWED_HOSTS.has(h)) return true;
  // allow google country domains like google.co.id (shortcut: only google.*)
  return h === "googleusercontent.com" ? false : /^([a-z0-9-]+\.)?google\.[a-z.]{2,}$/.test(h);
}

function decodePath(s: string): string {
  try {
    return decodeURIComponent(s.replace(/\+/g, " "));
  } catch {
    return s;
  }
}

/** Parse Google Maps URL without fetching. Short URLs need resolveShortUrl() separately. */
export function parseMapsUrl(raw: string): UrlParseResult {
  const base: UrlParseResult = {
    kind: "unknown",
    keyword: null,
    location: null,
    lat: null,
    lng: null,
    placeId: null,
    raw,
  };
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return base;
  }
  if (!isAllowedMapsHost(u.hostname)) return base;

  // short URL: can't know target without fetch
  if (u.hostname === "maps.app.goo.gl" || u.hostname === "goo.gl") {
    return { ...base, kind: "short" };
  }

  const path = u.pathname;

  // A place URL's viewport can be centered away from the actual location.
  const isPlace = /\/maps\/place\/[^/]+/.test(path);
  const coordinates = isPlace
    ? path.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)(?=[!/]|$)/)
    : path.match(/\/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?=[,/]|$)/)
      ?? path.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)(?=[!/]|$)/);
  const latitude = Number(coordinates?.[1]);
  const longitude = Number(coordinates?.[2]);
  const validCoordinates = Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
  const lat = validCoordinates ? latitude : null;
  const lng = validCoordinates ? longitude : null;

  // /maps/search/<query>
  const searchMatch = path.match(/\/maps\/search\/([^/?#]+)/);
  if (searchMatch) {
    const keyword = decodePath(searchMatch[1]);
    return { ...base, kind: "search", keyword, location: keyword, lat, lng };
  }

  // /maps/place/<name>/...  or ?q= / ?query=
  const placeMatch = path.match(/\/maps\/place\/([^/?#]+)/);
  if (placeMatch) {
    const name = decodePath(placeMatch[1]);
    const q = u.searchParams.get("q") ?? u.searchParams.get("query");
    return { ...base, kind: "place", keyword: q ?? name, location: name, lat, lng };
  }

  // coords: /maps/@lat,lng  or ?ll= / ?center= / !3dLat!4dLng
  if (lat != null && lng != null) {
    return {
      ...base,
      kind: "coords",
      lat,
      lng,
      keyword: u.searchParams.get("q") ?? u.searchParams.get("query"),
    };
  }

  const q = u.searchParams.get("q") ?? u.searchParams.get("query");
  if (q) return { ...base, kind: "search", keyword: q, location: q };

  return base;
}

/** Block private/localhost/metadata targets before any fetch (SSRF guard). */
export function isBlockedFetchTarget(host: string): boolean {
  const h = host.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost")) return true;
  if (h === "metadata.google.internal" || h === "metadata.google.com") return true;
  if (h === "169.254.169.254") return true; // cloud metadata
  if (/^(10|127)\./.test(h)) return true;
  if (/^192\.168\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  if (h === "::1" || h === "[::1]") return true;
  return false;
}

/**
 * Resolve maps.app.goo.gl short URL. Caller must enforce timeout + no-redirect-to-private-IP.
 * shortcut: no DNS-to-IP pinning here, upgrade to Undici with lookup override before production use.
 */
export async function resolveShortUrl(
  raw: string,
  fetchFn: typeof fetch = fetch,
): Promise<string | null> {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.hostname !== "maps.app.goo.gl" && u.hostname !== "goo.gl") return raw;
  const res = await fetchFn(raw, { method: "HEAD", redirect: "follow" });
  // fetch follows redirects; final URL is what we parse next
  return res.url || null;
}
