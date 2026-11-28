import type { FastifyInstance } from "fastify";
import { eq, sql as dsql } from "drizzle-orm";
import { getDb, businesses as bizTable, scrapingJobs, leads as leadsTable } from "@gmaps/database";
import { currentSession } from "./auth.js";
import { memBusinesses, memJobs } from "./store.js";

export function registerDashboardRoutes(app: FastifyInstance) {
  // GET /api/dashboard/statistics — login required (viewer+)
  app.get("/api/dashboard/statistics", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session) return reply.code(401).send({ error: "login required" });
    const db = getDb();
    if (!db) {
      const mine = memBusinesses.filter((b) => b.ownerId === session.userId);
      const withWebsite = mine.filter((b) => b.website).length;
      const withPhone = mine.filter((b) => b.phone).length;
      const byStatus: Record<string, number> = {};
      const myJobs = [...memJobs.values()];
      for (const j of myJobs) byStatus[j.status] = (byStatus[j.status] ?? 0) + 1;
      return {
        businesses: { total: mine.length, withWebsite, withPhone },
        jobs: { total: myJobs.length, byStatus },
        leads: { total: 0, byStatus: {} },
      };
    }
    const biz = await db
      .select({
        total: dsql<number>`count(*)::int`,
        withWebsite: dsql<number>`count(*) filter (where ${bizTable.website} is not null)::int`,
        withPhone: dsql<number>`count(*) filter (where ${bizTable.phone} is not null)::int`,
        avgRating: dsql<number | null>`avg(${bizTable.rating})`,
      })
      .from(bizTable)
      .where(eq(bizTable.ownerId, session.userId));
    const jobRows = await db
      .select({ status: scrapingJobs.status, n: dsql<number>`count(*)::int` })
      .from(scrapingJobs)
      .where(eq(scrapingJobs.createdBy, session.userId))
      .groupBy(scrapingJobs.status);
    const leadRows = await db
      .select({ status: leadsTable.status, n: dsql<number>`count(*)::int` })
      .from(leadsTable)
      .where(eq(leadsTable.createdBy, session.userId))
      .groupBy(leadsTable.status);
    const jobsByStatus: Record<string, number> = {};
    let jobsTotal = 0;
    for (const r of jobRows) {
      jobsByStatus[r.status] = r.n;
      jobsTotal += r.n;
    }
    const leadsByStatus: Record<string, number> = {};
    let leadsTotal = 0;
    for (const r of leadRows) {
      leadsByStatus[r.status] = r.n;
      leadsTotal += r.n;
    }
    return {
      businesses: { ...biz[0], avgRating: biz[0].avgRating == null ? null : Number(biz[0].avgRating) },
      jobs: { total: jobsTotal, byStatus: jobsByStatus },
      leads: { total: leadsTotal, byStatus: leadsByStatus },
    };
  });
}
