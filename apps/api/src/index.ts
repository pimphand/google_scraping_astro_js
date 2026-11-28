import { AccessBlocked, scrapeMaps, searchUrl } from "./maps-scraper.js";
import Fastify from "fastify";
import rateLimit from "@fastify/rate-limit";
import { attachMapsProgressWebSocket } from "./maps-websocket.js";
import { and, desc, eq, sql } from "drizzle-orm";
import {
  citySearchSchema,
  coordinatesSearchSchema,
  urlSearchSchema,
  registerSchema,
  loginSchema,
} from "@gmaps/validation";
import { GooglePlacesProvider, MockProvider, parseMapsUrl, type Business } from "@gmaps/providers";
import { getDb, businesses as bizTable, scrapingJobs, users, userRoles, roles } from "@gmaps/database";
import {
  audit,
  currentSession,
  findUserByEmail,
  hasRole,
  hashPassword,
  sessionCookieHeader,
  signToken,
  userRoleNames,
  verifyPassword,
} from "./auth.js";
import { mapsJobs, memBusinesses, memJobs } from "./store.js";
import { registerBusinessRoutes } from "./businesses.js";
import { registerLeadRoutes } from "./leads.js";
import { registerExportRoutes } from "./exports.js";
import { registerBulkRoute } from "./bulk.js";
import { registerDashboardRoutes } from "./dashboard.js";

// Behind Nginx, client IPs come from X-Forwarded-For. Trust it only when TRUST_PROXY is set,
// otherwise any client could spoof its IP to bypass rate limits.
const app = Fastify({ logger: true, trustProxy: process.env.TRUST_PROXY === "true" });
// Global API limit; login/register use a stricter per-route limit below.
await app.register(rateLimit, {
  global: true,
  max: Number(process.env.API_RATE_LIMIT_MAX ?? 300),
  timeWindow: process.env.API_RATE_LIMIT_WINDOW ?? "1 minute",
});
const authRateLimit = { max: Number(process.env.AUTH_RATE_LIMIT_MAX ?? 10), timeWindow: process.env.AUTH_RATE_LIMIT_WINDOW ?? "15 minutes" };
const requestedProvider = process.env.PROVIDER ?? "disabled";
const googleConfigured = Boolean(process.env.GOOGLE_PLACES_API_KEY?.trim());
const provider =
  requestedProvider === "google_places" && googleConfigured ? new GooglePlacesProvider()
    : requestedProvider === "mock" && process.env.NODE_ENV !== "production" ? new MockProvider()
    : null;
app.log.info({ provider: provider?.name ?? "disabled", requestedProvider }, "data provider status");

app.get("/health", async () => ({ ok: true, db: Boolean(process.env.DATABASE_URL) }));

// Which source feeds /api/jobs right now. No secrets: only names + booleans.
app.get("/api/providers/status", async () => ({
  requested: requestedProvider,
  active: provider?.name ?? "disabled",
  googleConfigured,
  fallbackReason: null,
  hasRatingsAndReviews: provider?.name === "google_places",
}));

// ---------- Auth (requires DB) ----------
app.post("/api/auth/register", { config: { rateLimit: authRateLimit } }, async (req, reply) => {
  const db = getDb();
  if (!db) return reply.code(503).send({ error: "database not configured" });
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
  const email = parsed.data.email.toLowerCase();
  if (await findUserByEmail(email)) return reply.code(409).send({ error: "email taken" });
  const [created] = await db
    .insert(users)
    .values({ email, passwordHash: hashPassword(parsed.data.password), name: parsed.data.name })
    .returning({ id: users.id });
  const viewer = await db.select({ id: roles.id }).from(roles).where(eq(roles.name, "viewer"));
  if (viewer[0]) await db.insert(userRoles).values({ userId: created.id, roleId: viewer[0].id }).onConflictDoNothing();
  audit(created.id, "auth.register", "users", created.id);
  return { id: created.id };
});

app.post("/api/auth/login", { config: { rateLimit: authRateLimit } }, async (req, reply) => {
  const db = getDb();
  if (!db) return reply.code(503).send({ error: "database not configured" });
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
  const user = await findUserByEmail(parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return reply.code(401).send({ error: "invalid credentials" });
  }
  const roleNames = await userRoleNames(user.id);
  const token = signToken(user.id, roleNames);
  reply.header("set-cookie", sessionCookieHeader(token));
  audit(user.id, "auth.login", "users", user.id);
  return { id: user.id, email: user.email, roles: roleNames };
});

app.post("/api/auth/logout", async (_req, reply) => {
  reply.header("set-cookie", sessionCookieHeader(null));
  return { ok: true };
});

app.get("/api/auth/me", async (req) => {
  const session = await currentSession(req as never);
  if (!session) return { user: null };
  const db = getDb();
  if (!db) return { user: null };
  const rows = await db.select({ id: users.id, email: users.email, name: users.name }).from(users).where(eq(users.id, session.userId));
  if (!rows[0]) return { user: null };
  return { user: { ...rows[0], roles: session.roles } };
});

// ---------- Jobs ----------
export async function persistResults(results: Business[], jobParams: unknown, userId: string) {
  const db = getDb();
  if (!db) {
    const byId = new Map(memBusinesses.filter(b => b.ownerId === userId).map(b => [b.placeId,b]));
    let inserted = 0;
    for (const b of results) {
      const existing = byId.get(b.placeId);
      if (!existing) {
        byId.set(b.placeId,b);
        memBusinesses.push({ ...b, ownerId: userId });
        inserted++;
      } else if (b.businessData) Object.assign(existing,b);
    }
    const job = {
      id: `job_${crypto.randomUUID()}`,
      status: "completed",
      createdAt: new Date().toISOString(),
      params: jobParams,
      resultCount: inserted,
      duplicateCount: results.length - inserted,
      userId,
    };
    memJobs.set(job.id, job);
    return job;
  }
  let inserted = 0;
  if (results.length > 0) {
    const rows = await db
      .insert(bizTable)
      .values(
        results.map((b) => ({
          ownerId: userId,
          placeId: b.placeId,
          name: b.name,
          category: b.category,
          address: b.address,
          city: b.city,
          lat: b.lat,
          lng: b.lng,
          phone: b.phone,
          website: b.website,
          rating: b.rating,
          reviewCount: b.reviewCount,
          mapsUrl: b.mapsUrl,
          source: b.source,
          meta: b.businessData ? {businessData:b.businessData} : undefined,
        })),
      )
      .onConflictDoNothing({ target: [bizTable.ownerId, bizTable.placeId] })
      .returning({ placeId: bizTable.placeId });
    const newIds = new Set(rows.map(row => row.placeId));
    // Batch the updates for already-existing businesses (one UPDATE per chunk, not per row).
    const toUpdate = results.filter((r) => r.businessData && !newIds.has(r.placeId));
    for (let i = 0; i < toUpdate.length; i += 200) {
      const chunk = toUpdate.slice(i, i + 200);
      const values = sql.join(
        chunk.map((r) => sql`(${r.placeId}::text, ${JSON.stringify(r.businessData)}::jsonb, ${r.rating ?? null}::real, ${r.reviewCount ?? null}::integer, ${r.category ?? null}::text, ${r.phone ?? null}::text, ${r.website ?? null}::text, ${r.address ?? null}::text, ${r.city ?? null}::text)`),
        sql`, `,
      );
      await db.execute(sql`
        UPDATE businesses AS b SET
          meta = coalesce(b.meta, '{}'::jsonb) || jsonb_build_object('businessData', v.bd),
          rating = coalesce(v.rating, b.rating),
          review_count = coalesce(v.review_count, b.review_count),
          category = coalesce(v.category, b.category),
          phone = coalesce(v.phone, b.phone),
          website = coalesce(v.website, b.website),
          address = coalesce(v.address, b.address),
          city = coalesce(v.city, b.city)
        FROM (VALUES ${values}) AS v(place_id, bd, rating, review_count, category, phone, website, address, city)
        WHERE b.place_id = v.place_id AND b.owner_id = ${userId}::uuid
      `);
    }
    inserted = rows.length;
  }
  const [job] = await db
    .insert(scrapingJobs)
    .values({ type: (jobParams as { type?: string })?.type ?? "city", params: (jobParams ?? {}) as Record<string, unknown>, status: "completed", resultCount: inserted, createdBy: userId })
    .returning({ id: scrapingJobs.id, status: scrapingJobs.status, createdAt: scrapingJobs.createdAt, resultCount: scrapingJobs.resultCount });
  return { id: job.id, status: job.status, createdAt: job.createdAt.toISOString(), params: jobParams, resultCount: job.resultCount, duplicateCount: results.length - inserted };
}

app.post("/api/jobs/maps", async (req, reply) => {
  const session = await currentSession(req as never);
  if (!session || !hasRole(session, "operator")) return reply.code(403).send({error:"Operator diperlukan."});
  let url: string;
  try { url = searchUrl((req.body as {url?: unknown} | null)?.url); }
  catch { return reply.code(400).send({error:"URL pencarian tidak valid."}); }
  const job = {id:crypto.randomUUID(),status:"queued",stage:"queued",progress:0,total:0,processed:0,saveTotal:0,saved:0,results:[] as import("@gmaps/providers").BusinessData[],error:null as string|null,userId:session.userId};
  mapsJobs.set(job.id, job);
  const params = {type:"url", url, source:"google_maps"};
  const db = getDb();
  if (db) {
    await db.insert(scrapingJobs).values({id:job.id,type:"url",params,status:"queued",createdBy:session.userId});
  } else memJobs.set(job.id,{id:job.id,status:"queued",createdAt:new Date().toISOString(),params,resultCount:0,duplicateCount:0,userId:session.userId});
  audit(session.userId,"jobs.create","scraping_jobs",job.id);
  void (async () => {
    try {
      job.status = "running";
      job.stage = "searching";
      if (db) await db.update(scrapingJobs).set({status:"running"}).where(eq(scrapingJobs.id,job.id));
      const scraped = await scrapeMaps(url, (progress, stage) => {
        job.stage = stage;
        job.total = progress.total;
        job.processed = progress.processed;
        job.progress = progress.total ? Math.round(progress.processed / progress.total * 100) : 0;
      });
      job.stage = "saving";
      job.saveTotal = scraped.rows.length;
      job.processed = 0;
      job.total = scraped.rows.length;
      job.progress = 0;
      for (let offset=0; offset<scraped.rows.length; offset+=10) {
      const batch = scraped.rows.slice(offset,offset+10);
      await persistResults(batch, params, session.userId);
      job.results.push(...batch.map(row=>row.businessData!));
      job.saved += batch.length;
      job.processed = job.saved;
      job.progress = scraped.rows.length ? Math.floor(job.processed/scraped.rows.length*100) : 100;
    }
      job.progress = 100;
      job.stage = "completed";
      job.status = "completed";
      if (db) await db.update(scrapingJobs).set({status:"completed",resultCount:job.results.length}).where(eq(scrapingJobs.id,job.id));
    } catch (error) {
      const failedStage = job.stage;
      if (job.results.length) job.progress = Math.min(job.progress,99);
      job.stage = "failed";
      job.status = error instanceof AccessBlocked ? "blocked" : "failed";
      job.error = `Gagal saat tahap ${failedStage}: ${error instanceof Error ? error.message : "Scrape gagal"}`;
      req.log.warn({err:error,jobId:job.id},"maps background job failed");
      if (db) await db.update(scrapingJobs).set({status:job.status}).where(eq(scrapingJobs.id,job.id)).catch(()=>{});
    }
  })();
  return reply.code(202).send({job:{id:job.id,status:job.status}});
});
app.get("/api/jobs/maps/:id", async (req, reply) => {
  const session = await currentSession(req as never);
  if (!session) return reply.code(401).send({error:"Login diperlukan."});
  const {id} = req.params as {id:string};
  const job = mapsJobs.get(id);
  if (!job || (job.userId !== session.userId && !hasRole(session,"admin"))) return reply.code(404).send({error:"Job tidak ditemukan."});
  return {job:{id,status:job.status,stage:job.stage,progress:job.progress,total:job.total,processed:job.processed,saveTotal:job.saveTotal,saved:job.saved,error:job.error,results:job.status==="completed"?job.results:undefined}};
});

// POST /api/jobs — requires operator+. Provider execution, sync.
// shortcut: queue + SSE progress in Phase 6 (needs Redis).
app.post("/api/jobs", async (req, reply) => {
  const session = await currentSession(req as never);
  if (!session || !hasRole(session, "operator")) {
    return reply.code(401).send({ error: "login required (operator+)" });
  }
  if (!provider) return reply.code(503).send({ error: "search provider unavailable" });
  const body = req.body as { type?: string; [k: string]: unknown };
  const type = body?.type ?? "city";
  let results: Business[] = [];

  let minRating = 0;
  let minReviews = 0;
  try {
    if (type === "city") {
      const parsed = citySearchSchema.safeParse(body);
      if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
      results = await provider.searchByCity(parsed.data.city, parsed.data.keyword, parsed.data.maxResults);
      minRating = parsed.data.minRating;
      minReviews = parsed.data.minReviews;
    } else if (type === "coords") {
      const parsed = coordinatesSearchSchema.safeParse(body);
      if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
      results = await provider.searchByCoordinates(parsed.data.lat, parsed.data.lng, parsed.data.keyword, parsed.data.maxResults);
    } else if (type === "url") {
      const parsed = urlSearchSchema.safeParse(body);
      if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
      for (const u of parsed.data.urls.slice(0, 5)) {
        const p = parseMapsUrl(u);
        if (p.kind === "unknown" || p.kind === "short") continue;
        // URLs that carry coordinates (e.g. /maps/search/<keyword>/@lat,lng,z)
        // search around that point; pure search/place URLs fall back to city text.
        if (p.lat != null && p.lng != null) {
          results.push(...(await provider.searchByCoordinates(p.lat, p.lng, p.keyword ?? "business", 20)));
        } else {
          results.push(...(await provider.searchByCity(p.location ?? "Surabaya", p.keyword ?? "business", 20)));
        }
      }
    } else {
      return reply.code(400).send({ error: "unknown job type" });
    }
  } catch (e) {
    app.log.warn({ provider: provider.name, err: e }, "provider search failed");
    return reply.code(502).send({ error: `data provider error: ${e instanceof Error ? e.message : "search failed"}` });
  }
  if (minRating > 0 || minReviews > 0) {
    results = results.filter((b) => (b.rating ?? 0) >= minRating && (b.reviewCount ?? 0) >= minReviews);
  }

  const job = await persistResults(results, body, session.userId);
  audit(session.userId, "jobs.create", "scraping_jobs", job.id);
  return { job };
});

app.get("/api/jobs", async (req, reply) => {
  const session = await currentSession(req as never);
  if (!session) return reply.code(401).send({ error: "login required" });
  const db = getDb();
  if (!db) return { jobs: [...memJobs.values()] };
  const rows = await db.select().from(scrapingJobs).where(eq(scrapingJobs.createdBy, session.userId)).orderBy(desc(scrapingJobs.createdAt)).limit(100);
  return { jobs: rows };
});

app.get("/api/jobs/:id", async (req, reply) => {
  const session = await currentSession(req as never);
  if (!session) return reply.code(401).send({ error: "login required" });
  const id = (req.params as { id: string }).id;
  const db = getDb();
  if (!db) {
    const job = memJobs.get(id);
    if (!job || job.userId !== session.userId) return reply.code(404).send({ error: "not found" });
    return { job };
  }
  const rows = await db.select().from(scrapingJobs)
    .where(and(eq(scrapingJobs.id, id), eq(scrapingJobs.createdBy, session.userId))).limit(1);
  if (!rows[0]) return reply.code(404).send({ error: "not found" });
  return { job: rows[0] };
});

registerBusinessRoutes(app);
registerLeadRoutes(app);
registerExportRoutes(app);
registerBulkRoute(app, provider, persistResults);
registerDashboardRoutes(app);

export { app };

// Only auto-listen when run directly, never when imported (test/inject).
const entry = process.argv[1] ?? "";
if (/(apps[/\\]api[/\\](src[/\\]index\.ts|dist[/\\]index\.js)|^\/app\/dist\/index\.js)$/.test(entry)) {
  const port = Number(process.env.PORT ?? 3001);
  await app.listen({ port, host: "0.0.0.0" });
  attachMapsProgressWebSocket(app.server);
}
