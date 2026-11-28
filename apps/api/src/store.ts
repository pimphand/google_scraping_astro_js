import type { Business, BusinessData } from "@gmaps/providers";

// Memory fallback when DATABASE_URL is unset (dev without DB).
// shortcut: remove once Postgres is mandatory.
export const memBusinesses: (Business & { ownerId?: string | null })[] = [];
export interface MemJob {
  id: string;
  status: string;
  createdAt: string;
  params: unknown;
  resultCount: number;
  duplicateCount: number;
  userId?: string;
}
export const memJobs = new Map<string, MemJob>();
export const mapsJobs = new Map<string, {id:string; status:string; stage:string; progress:number; total:number; processed:number; saveTotal:number; saved:number; results:BusinessData[]; error:string|null; userId:string}>();
