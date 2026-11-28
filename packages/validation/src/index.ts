import { z } from "zod";

export const citySearchSchema = z.object({
  country: z.string().min(1).default("Indonesia"),
  province: z.string().optional(),
  city: z.string().min(1, "city required"),
  district: z.string().optional(),
  keyword: z.string().min(1, "keyword required"),
  category: z.string().optional(),
  radiusMeters: z.number().int().min(100).max(50000).default(5000),
  maxResults: z.number().int().min(1).max(500).default(50),
  minRating: z.number().min(0).max(5).default(0),
  minReviews: z.number().int().min(0).default(0),
});

export type CitySearchInput = z.infer<typeof citySearchSchema>;

export const coordinatesSearchSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radiusMeters: z.number().int().min(100).max(50000).default(5000),
  keyword: z.string().min(1),
  category: z.string().optional(),
  maxResults: z.number().int().min(1).max(500).default(50),
});

export type CoordinatesSearchInput = z.infer<typeof coordinatesSearchSchema>;

export const urlSearchSchema = z.object({
  urls: z.array(z.string().url().max(2048)).min(1).max(20),
});

export type UrlSearchInput = z.infer<typeof urlSearchSchema>;

export const bulkSearchSchema = z.object({
  cities: z.array(z.string().min(1)).min(1).max(25),
  keywords: z.array(z.string().min(1)).min(1).max(25),
  maxResultsPerCombo: z.number().int().min(1).max(200).default(50),
  minRating: z.number().min(0).max(5).default(0),
});

export type BulkSearchInput = z.infer<typeof bulkSearchSchema>;

export const registerSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  name: z.string().min(1).max(100).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(1).max(128),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const businessQuerySchema = z.object({
  q: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  category: z.string().max(100).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  minReviews: z.coerce.number().int().min(0).optional(),
  hasWebsite: z.coerce.boolean().optional(),
  hasPhone: z.coerce.boolean().optional(),
  sort: z.enum(["rating", "reviews", "name", "created"]).default("created"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type BusinessQuery = z.infer<typeof businessQuerySchema>;

export const LEAD_STATUS = ["new", "qualified", "contacted", "interested", "follow_up", "converted", "rejected"] as const;

export const leadCreateSchema = z.object({
  businessId: z.string().uuid().optional(),
  name: z.string().min(1).max(200).optional(),
  status: z.enum(LEAD_STATUS).default("new"),
  tags: z.array(z.string().min(1).max(50)).max(20).default([]),
  notes: z.string().max(5000).optional(),
  followUpAt: z.string().datetime().optional(),
  assignedTo: z.string().uuid().optional(),
});

export type LeadCreateInput = z.infer<typeof leadCreateSchema>;

export const leadUpdateSchema = z.object({
  status: z.enum(LEAD_STATUS).optional(),
  tags: z.array(z.string().min(1).max(50)).max(20).optional(),
  notes: z.string().max(5000).optional(),
  followUpAt: z.string().datetime().nullable().optional(),
  assignedTo: z.string().uuid().nullable().optional(),
});

export type LeadUpdateInput = z.infer<typeof leadUpdateSchema>;
