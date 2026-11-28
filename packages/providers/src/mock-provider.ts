import type { Business, SearchProvider } from "./types.js";

/** Deterministic mock: no network, no fake reviews. Used for dev/test only. */
export class MockProvider implements SearchProvider {
  readonly name = "mock";
  async searchByCity(city: string, keyword: string, max: number): Promise<Business[]> {
    return Array.from({ length: Math.min(max, 3) }, (_, i) => ({
      placeId: `mock-${city}-${keyword}-${i}`.toLowerCase().replace(/\s+/g, "-"),
      name: `${keyword} ${i + 1} (${city})`,
      category: keyword,
      address: `${i + 1} Jl. Contoh, ${city}`,
      city,
      lat: -7.2575 + i * 0.001,
      lng: 112.7521 + i * 0.001,
      phone: null,
      website: null,
      rating: null,
      reviewCount: null,
      mapsUrl: null,
      source: "mock",
    }));
  }
  async searchByCoordinates(lat: number, lng: number, keyword: string, max: number): Promise<Business[]> {
    return Array.from({ length: Math.min(max, 3) }, (_, i) => ({
      placeId: `mock-coords-${i}`,
      name: `${keyword} ${i + 1}`,
      category: keyword,
      address: null,
      city: null,
      lat: lat + i * 0.001,
      lng: lng + i * 0.001,
      phone: null,
      website: null,
      rating: null,
      reviewCount: null,
      mapsUrl: null,
      source: "mock",
    }));
  }
}
