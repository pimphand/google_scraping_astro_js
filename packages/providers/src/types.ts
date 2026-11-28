export interface Business {
  businessData?: BusinessData;
  placeId: string;
  name: string;
  category: string | null;
  address: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  website: string | null;
  rating: number | null;
  reviewCount: number | null;
  mapsUrl: string | null;
  source: string;
}

export interface SearchProvider {
  readonly name: string;
  searchByCity(city: string, keyword: string, max: number): Promise<Business[]>;
  searchByCoordinates(lat: number, lng: number, keyword: string, max: number): Promise<Business[]>;
}

export interface UrlParseResult {
  kind: "search" | "place" | "short" | "coords" | "unknown";
  keyword: string | null;
  location: string | null;
  lat: number | null;
  lng: number | null;
  placeId: string | null;
  raw: string;
}

export interface BusinessData {
  name: string;
  phone: string | null;
  email: string | null;
  googleMapUrl: string;
  placeId: string | null;
  rating: number | null;
  reviews: number | null;
  category: string | null;
  address: string | null;
  city: string | null;
  province: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  website: string | null;
  instagram: string | null;
  facebook: string | null;
  tiktok: string | null;
  whatsapp: string | null;
  description: string | null;
  openingHours: Record<string, string> | null;
  thumbnail: string | null;
  coverImage: string | null;
}
