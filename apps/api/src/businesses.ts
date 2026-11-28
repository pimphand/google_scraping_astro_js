import type { FastifyInstance } from "fastify";
import { and, asc, desc, eq, gte, sql as dsql } from "drizzle-orm";
import { businessQuerySchema } from "@gmaps/validation";
import { getDb, businesses as bizTable } from "@gmaps/database";
import { currentSession, hasRole } from "./auth.js";
import { memBusinesses } from "./store.js";

const SORT_COL = {
  rating: bizTable.rating,
  reviews: bizTable.reviewCount,
  name: bizTable.name,
  created: bizTable.createdAt,
} as const;

export function registerBusinessRoutes(app: FastifyInstance) {
  // GET /api/businesses — server-side filter/sort/pagination, hanya milik user yang login
  app.get("/api/businesses", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session) return reply.code(401).send({ error: "login required" });
    const parsed = businessQuerySchema.safeParse(req.query);
    if (!parsed.success) return { error: parsed.error.flatten() };
    const f = parsed.data;
    const db = getDb();
    if (!db) {
      let rows = memBusinesses.filter((b) => {
        if (b.ownerId !== session.userId) return false;
        if (f.q && !b.name.toLowerCase().includes(f.q.toLowerCase())) return false;
        if (f.city && b.city?.toLowerCase() !== f.city.toLowerCase()) return false;
        if (f.category && b.category?.toLowerCase() !== f.category.toLowerCase()) return false;
        if (f.minRating != null && (b.rating ?? 0) < f.minRating) return false;
        if (f.minReviews != null && (b.reviewCount ?? 0) < f.minReviews) return false;
        if (f.hasWebsite === true && !b.website) return false;
        if (f.hasWebsite === false && b.website) return false;
        if (f.hasPhone === true && !b.phone) return false;
        if (f.hasPhone === false && b.phone) return false;
        return true;
      });
      const dir = f.order === "asc" ? 1 : -1;
      rows = [...rows].sort((a, b) => {
        const av = f.sort === "rating" ? (a.rating ?? -1) : f.sort === "reviews" ? (a.reviewCount ?? -1) : 0;
        const bv = f.sort === "rating" ? (b.rating ?? -1) : f.sort === "reviews" ? (b.reviewCount ?? -1) : 0;
        return f.sort === "name" ? dir * a.name.localeCompare(b.name) : dir * (av - bv);
      });
      const total = rows.length;
      return { total, page: f.page, limit: f.limit, rows: rows.slice((f.page - 1) * f.limit, f.page * f.limit) };
    }
    const conds = [eq(bizTable.ownerId, session.userId)];
    if (f.q) conds.push(dsql`lower(${bizTable.name}) like ${"%" + f.q.toLowerCase() + "%"}`);
    if (f.city) conds.push(dsql`lower(${bizTable.city}) = ${f.city.toLowerCase()}`);
    if (f.category) conds.push(dsql`lower(${bizTable.category}) = ${f.category.toLowerCase()}`);
    if (f.minRating != null) conds.push(gte(bizTable.rating, f.minRating));
    if (f.minReviews != null) conds.push(gte(bizTable.reviewCount, f.minReviews));
    if (f.hasWebsite === true) conds.push(dsql`${bizTable.website} is not null`);
    if (f.hasWebsite === false) conds.push(dsql`${bizTable.website} is null`);
    if (f.hasPhone === true) conds.push(dsql`${bizTable.phone} is not null`);
    if (f.hasPhone === false) conds.push(dsql`${bizTable.phone} is null`);
    const where = conds.length > 0 ? and(...conds) : undefined;
    const col = SORT_COL[f.sort as keyof typeof SORT_COL];
    const orderBy = f.order === "asc" ? asc(col) : desc(col);
    const [{ n }] = await db.select({ n: dsql<number>`count(*)::int` }).from(bizTable).where(where);
    const rows = await db.select().from(bizTable).where(where).orderBy(orderBy).limit(f.limit).offset((f.page - 1) * f.limit);
    return { total: n, page: f.page, limit: f.limit, rows };
  });

  // GET /api/businesses/cities — daftar kota unik untuk dropdown filter (dan titik peta)
  app.get("/api/businesses/cities", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session) return reply.code(401).send({ error: "login required" });
    const db = getDb();
    if (!db) {
      const cities = [...new Set(memBusinesses.filter((b) => b.ownerId === session.userId).map((b) => b.city).filter((c): c is string => !!c))].sort();
      return { cities };
    }
    const rows = await db
      .selectDistinct({ city: bizTable.city })
      .from(bizTable)
      .where(and(eq(bizTable.ownerId, session.userId), dsql`${bizTable.city} is not null`))
      .orderBy(asc(bizTable.city));
    return { cities: rows.map((r) => r.city).filter((c): c is string => !!c) };
  });

  app.get("/api/businesses/:id", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session) return reply.code(401).send({ error: "login required" });
    const id = (req.params as { id: string }).id;
    const db = getDb();
    if (!db) {
      const b = memBusinesses.find((x, i) => (x.placeId === id || String(i) === id) && x.ownerId === session.userId);
      if (!b) return reply.code(404).send({ error: "not found" });
      return { business: b };
    }
    const rows = await db.select().from(bizTable)
      .where(and(eq(bizTable.id, id), eq(bizTable.ownerId, session.userId))).limit(1);
    if (!rows[0]) return reply.code(404).send({ error: "not found" });
    return { business: rows[0] };
  });

  // PATCH — operator+; only user-editable fields (no rating/source spoofing)
  app.patch("/api/businesses/:id", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session || !hasRole(session, "operator")) return reply.code(401).send({ error: "operator+ required" });
    const id = (req.params as { id: string }).id;
    const body = req.body as Record<string, unknown>;
    const allowed: Record<string, unknown> = {};
    for (const k of ["name", "category", "address", "city", "phone", "website"]) {
      if (typeof body[k] === "string" || body[k] === null) allowed[k] = body[k];
    }
    if (Object.keys(allowed).length === 0) return reply.code(400).send({ error: "no editable fields" });
    const db = getDb();
    if (!db) return reply.code(503).send({ error: "database not configured" });
    const rows = await db.update(bizTable).set(allowed as never)
      .where(and(eq(bizTable.id, id), eq(bizTable.ownerId, session.userId))).returning();
    if (!rows[0]) return reply.code(404).send({ error: "not found" });
    return { business: rows[0] };
  });

  // DELETE — admin+
  app.delete("/api/businesses/:id", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session || !hasRole(session, "admin")) return reply.code(403).send({ error: "admin required" });
    const id = (req.params as { id: string }).id;
    const db = getDb();
    if (!db) return reply.code(503).send({ error: "database not configured" });
    const rows = await db.delete(bizTable)
      .where(and(eq(bizTable.id, id), eq(bizTable.ownerId, session.userId))).returning({ id: bizTable.id });
    if (!rows[0]) return reply.code(404).send({ error: "not found" });
    return { ok: true };
  });
}
