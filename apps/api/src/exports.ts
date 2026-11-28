import type { FastifyInstance } from "fastify";
import { businessQuerySchema } from "@gmaps/validation";
import { getDb, businesses as bizTable } from "@gmaps/database";
import { currentSession } from "./auth.js";
import { gte, sql as dsql, and, eq } from "drizzle-orm";

const COLUMNS = [
  "id", "place_id", "name", "category", "address", "city", "lat", "lng",
  "phone", "website", "rating", "reviews", "maps_url", "source",
] as const;

/** CSV formula-injection guard: prefix cells starting with = + - @ tab CR. */
export function csvCell(v: unknown): string {
  if (v == null) return "";
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function filteredRows(query: unknown, cap: number, ownerId: string) {
  // Export cap (5000) exceeds the directory `limit` max (100), so strip paging before validating.
  const { page: _p, limit: _l, ...filters } = (query ?? {}) as Record<string, unknown>;
  void _p;
  void _l;
  const parsed = businessQuerySchema.safeParse(filters);
  if (!parsed.success) return { error: parsed.error.flatten() as unknown } as const;
  const f = parsed.data;
  const db = getDb();
  if (!db) return { error: "database not configured" } as const;
  const conds = [eq(bizTable.ownerId, ownerId)];
  if (f.q) conds.push(dsql`lower(${bizTable.name}) like ${"%" + f.q.toLowerCase() + "%"}`);
  if (f.city) conds.push(dsql`lower(${bizTable.city}) = ${f.city.toLowerCase()}`);
  if (f.category) conds.push(dsql`lower(${bizTable.category}) = ${f.category.toLowerCase()}`);
  if (f.minRating != null) conds.push(gte(bizTable.rating, f.minRating));
  if (f.minReviews != null) conds.push(gte(bizTable.reviewCount, f.minReviews));
  if (f.hasWebsite === true) conds.push(dsql`${bizTable.website} is not null`);
  if (f.hasPhone === true) conds.push(dsql`${bizTable.phone} is not null`);
  const where = conds.length > 0 ? and(...conds) : undefined;
  const rows = await db.select().from(bizTable).where(where).limit(cap);
  return { rows } as const;
}

export function registerExportRoutes(app: FastifyInstance) {

  app.get("/api/exports/businesses.csv", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session) return reply.code(401).send({ error: "login required" });
    const res = await filteredRows(req.query, 5000, session.userId);
    if ("error" in res) return reply.code(400).send({ error: res.error });
    const lines = [COLUMNS.join(",")];
    for (const b of res.rows) {
      lines.push(
        [b.id, b.placeId, b.name, b.category, b.address, b.city, b.lat, b.lng, b.phone, b.website, b.rating, b.reviewCount, b.mapsUrl, b.source]
          .map(csvCell)
          .join(","),
      );
    }
    reply.header("content-type", "text/csv; charset=utf-8");
    reply.header("content-disposition", 'attachment; filename="businesses.csv"');
    return lines.join("\n");
  });

  app.get("/api/exports/businesses.json", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session) return reply.code(401).send({ error: "login required" });
    const res = await filteredRows(req.query, 5000, session.userId);
    if ("error" in res) return reply.code(400).send({ error: res.error });
    reply.header("content-disposition", 'attachment; filename="businesses.json"');
    return { total: res.rows.length, rows: res.rows };
  });
}
