import type { Business, SearchProvider } from "./types.js";

const ENDPOINT = "https://places.googleapis.com/v1/places:searchText";
const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.rating",
  "places.userRatingCount",
  "places.primaryType",
  "places.primaryTypeDisplayName",
  "places.nationalPhoneNumber",
  "places.websiteUri",
  "places.googleMapsUri",
  "places.businessStatus",
  "places.addressComponents",
  "nextPageToken",
].join(",");

interface PlacesAddressComponent {
  longText?: string | null;
  shortText?: string | null;
  types?: string[];
}

interface PlacesResult {
  id?: string | null;
  displayName?: { text?: string | null } | null;
  formattedAddress?: string | null;
  location?: { latitude?: number | null; longitude?: number | null } | null;
  rating?: number | null;
  userRatingCount?: number | null;
  primaryType?: string | null;
  primaryTypeDisplayName?: { text?: string | null } | null;
  nationalPhoneNumber?: string | null;
  websiteUri?: string | null;
  googleMapsUri?: string | null;
  businessStatus?: string | null;
  addressComponents?: PlacesAddressComponent[] | null;
}

interface SearchTextResponse {
  places?: PlacesResult[];
  nextPageToken?: string | null;
}

function pickComponent(components: PlacesAddressComponent[] | null | undefined, ...wanted: string[]): string | null {
  if (!components) return null;
  for (const c of components) {
    if (c.types?.some((t) => wanted.includes(t))) return c.longText ?? c.shortText ?? null;
  }
  return null;
}

function toBusiness(p: PlacesResult, fallbackCity: string | null): Business | null {
  if (!p.id || !p.displayName?.text) return null; // never invent a name or id
  const lat = p.location?.latitude ?? null;
  const lng = p.location?.longitude ?? null;
  return {
    placeId: p.id,
    name: p.displayName.text,
    category: p.primaryTypeDisplayName?.text ?? p.primaryType ?? null,
    address: p.formattedAddress ?? null,
    city:
      pickComponent(p.addressComponents, "locality", "administrative_area_level_3", "administrative_area_level_2") ??
      fallbackCity,
    lat: typeof lat === "number" ? lat : null,
    lng: typeof lng === "number" ? lng : null,
    phone: p.nationalPhoneNumber ?? null,
    website: p.websiteUri ?? null,
    rating: typeof p.rating === "number" ? p.rating : null,
    reviewCount: typeof p.userRatingCount === "number" ? p.userRatingCount : null,
    mapsUrl: p.googleMapsUri ?? null,
    source: "google_places",
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Google Places API (New) via Text Search. Requires GOOGLE_PLACES_API_KEY.
 * One billed request per page (max 20 results/page); pagination follows
 * nextPageToken only until `max` is reached. No Place Details calls.
 */
export class GooglePlacesProvider implements SearchProvider {
  readonly name = "google_places";
  private readonly apiKey: string;

  constructor(apiKey?: string) {
    const key = (apiKey ?? process.env.GOOGLE_PLACES_API_KEY ?? "").trim();
    if (!key) throw new Error("GOOGLE_PLACES_API_KEY is not set");
    this.apiKey = key;
  }

  async searchByCity(city: string, keyword: string, max: number): Promise<Business[]> {
    return this.searchText(`${keyword} ${city}`.trim(), null, max, city);
  }

  async searchByCoordinates(lat: number, lng: number, keyword: string, max: number): Promise<Business[]> {
    return this.searchText(keyword, { lat, lng, radiusMeters: 5000 }, max, null);
  }

  private async searchText(
    textQuery: string,
    bias: { lat: number; lng: number; radiusMeters: number } | null,
    max: number,
    fallbackCity: string | null,
  ): Promise<Business[]> {
    const out: Business[] = [];
    let pageToken: string | null = null;
    const target = Math.max(1, Math.min(max, 500));
    // Text Search pages hold at most 20 results.
    while (out.length < target) {
      const body: Record<string, unknown> = {
        textQuery,
        languageCode: "id",
        regionCode: "ID",
        pageSize: Math.min(20, target - out.length),
      };
      if (bias) {
        body.locationBias = {
          circle: { center: { latitude: bias.lat, longitude: bias.lng }, radius: bias.radiusMeters },
        };
      }
      if (pageToken) body.pageToken = pageToken;
      let res: Response;
      try {
        res = await fetch(ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": this.apiKey,
            "X-Goog-FieldMask": FIELD_MASK,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(15000),
        });
      } catch (e) {
        throw new Error(`places request failed: ${e instanceof Error ? e.message : String(e)}`);
      }
      if (!res.ok) {
        const detail = (await res.text()).slice(0, 300);
        throw new Error(`places api ${res.status}: ${detail}`);
      }
      const data = (await res.json()) as SearchTextResponse;
      for (const p of data.places ?? []) {
        const b = toBusiness(p, fallbackCity);
        if (b) out.push(b);
        if (out.length >= target) break;
      }
      pageToken = data.nextPageToken ?? null;
      if (!pageToken) break;
      await sleep(2000); // token needs a moment before it becomes valid
    }
    return out;
  }
}
