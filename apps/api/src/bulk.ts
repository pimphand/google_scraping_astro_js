import type { FastifyInstance } from "fastify";
import { bulkSearchSchema } from "@gmaps/validation";
import type { Business, SearchProvider } from "@gmaps/providers";
import { currentSession, hasRole, audit } from "./auth.js";

export function registerBulkRoute(
  app: FastifyInstance,
  provider: SearchProvider | null,
  persist: (results: Business[], params: unknown, userId: string) => Promise<{ id: string } & Record<string, unknown>>,
) {
  // POST /api/jobs/bulk — sync fan-out city×keyword via provider. Cap 25 combos (no queue yet).
  // shortcut: move to BullMQ + per-tenant limits in Phase 6 (needs Redis).
  app.post("/api/jobs/bulk", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session || !hasRole(session, "operator")) {
      return reply.code(401).send({ error: "operator+ required" });
    }
    if (!provider) return reply.code(503).send({ error: "search provider unavailable" });
    const parsed = bulkSearchSchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    const { cities, keywords, maxResultsPerCombo, minRating } = parsed.data;
    const combos: Array<{ city: string; keyword: string }> = [];
    for (const city of cities) for (const keyword of keywords) combos.push({ city, keyword });
    if (combos.length > 25) return reply.code(400).send({ error: "max 25 city×keyword combos per bulk job" });

    let total = 0;
    const jobIds: string[] = [];
    const errors: Array<{ city: string; keyword: string; error: string }> = [];
    for (const c of combos.slice(0, 25)) {
      // Isolate per-combo failures (provider busy, one bad city/keyword)
      // so a single failing combo never aborts the whole bulk job.
      try {
        const results = await provider.searchByCity(c.city, c.keyword, maxResultsPerCombo);
        const filtered = minRating > 0 ? results.filter((b) => (b.rating ?? 0) >= minRating) : results;
        const job = await persist(filtered, { type: "bulk", ...c }, session.userId);
        jobIds.push(job.id);
        total += typeof job.resultCount === "number" ? job.resultCount : filtered.length;
        audit(session.userId, "jobs.create", "scraping_jobs", job.id);
      } catch (e) {
        errors.push({ city: c.city, keyword: c.keyword, error: e instanceof Error ? e.message : "search failed" });
      }
    }
    return { jobs: jobIds, combos: combos.length, totalResults: total, failed: errors.length, errors };
  });
}
