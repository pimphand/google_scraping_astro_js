import type { FastifyInstance } from "fastify";
import { and, desc, eq } from "drizzle-orm";
import { leadCreateSchema, leadUpdateSchema, LEAD_STATUS } from "@gmaps/validation";
import { getDb, leads as leadsTable, businesses as bizTable } from "@gmaps/database";
import { audit, currentSession, hasRole } from "./auth.js";
import { scoreBusiness } from "./scoring.js";

function needDb(reply: { code(n: number): { send(e: unknown): unknown } }) {
  if (!getDb()) {
    reply.code(503).send({ error: "database not configured" });
    return true;
  }
  return false;
}

export function registerLeadRoutes(app: FastifyInstance) {
  // List — any logged-in user; filter ?status=
  app.get("/api/leads", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session) return reply.code(401).send({ error: "login required" });
    if (needDb(reply)) return;
    const status = (req.query as { status?: string }).status;
    const db = getDb();
    const where = and(
      eq(leadsTable.createdBy, session.userId),
      status && (LEAD_STATUS as readonly string[]).includes(status) ? eq(leadsTable.status, status) : undefined,
    );
    const rows = await db!.select().from(leadsTable).where(where).orderBy(desc(leadsTable.createdAt)).limit(100);
    return { total: rows.length, rows };
  });

  // Create — operator+; score auto from linked business
  app.post("/api/leads", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session || !hasRole(session, "operator")) return reply.code(401).send({ error: "operator+ required" });
    if (needDb(reply)) return;
    const parsed = leadCreateSchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    const db = getDb();
    let name = parsed.data.name ?? null;
    let score = 0;
    if (parsed.data.businessId) {
      const b = await db!.select().from(bizTable).where(eq(bizTable.id, parsed.data.businessId)).limit(1);
      if (!b[0]) return reply.code(404).send({ error: "business not found" });
      name = name ?? b[0].name;
      score = scoreBusiness({ phone: b[0].phone, website: b[0].website, rating: b[0].rating, reviewCount: b[0].reviewCount });
    }
    if (!name) return reply.code(400).send({ error: "name or businessId required" });
    const [lead] = await db!
      .insert(leadsTable)
      .values({
        businessId: parsed.data.businessId,
        name,
        status: parsed.data.status,
        score,
        tags: parsed.data.tags,
        notes: parsed.data.notes,
        followUpAt: parsed.data.followUpAt ? new Date(parsed.data.followUpAt) : null,
        assignedTo: parsed.data.assignedTo,
        createdBy: session.userId,
      })
      .returning();
    audit(session.userId, "leads.create", "leads", lead.id);
    return { lead };
  });

  // Update status/notes/tags — operator+; manual status only (no auto-transitions)
  app.patch("/api/leads/:id", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session || !hasRole(session, "operator")) return reply.code(401).send({ error: "operator+ required" });
    if (needDb(reply)) return;
    const parsed = leadUpdateSchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    const id = (req.params as { id: string }).id;
    const patch: Record<string, unknown> = { updatedAt: new Date() };
    if (parsed.data.status !== undefined) patch.status = parsed.data.status;
    if (parsed.data.tags !== undefined) patch.tags = parsed.data.tags;
    if (parsed.data.notes !== undefined) patch.notes = parsed.data.notes;
    if (parsed.data.followUpAt !== undefined) patch.followUpAt = parsed.data.followUpAt ? new Date(parsed.data.followUpAt) : null;
    if (parsed.data.assignedTo !== undefined) patch.assignedTo = parsed.data.assignedTo;
    const rows = await getDb()!.update(leadsTable).set(patch as never)
      .where(and(eq(leadsTable.id, id), eq(leadsTable.createdBy, session.userId))).returning();
    if (!rows[0]) return reply.code(404).send({ error: "not found" });
    audit(session.userId, "leads.update", "leads", id);
    return { lead: rows[0] };
  });

  app.delete("/api/leads/:id", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session || !hasRole(session, "admin")) return reply.code(403).send({ error: "admin required" });
    if (needDb(reply)) return;
    const id = (req.params as { id: string }).id;
    const rows = await getDb()!.delete(leadsTable)
      .where(and(eq(leadsTable.id, id), eq(leadsTable.createdBy, session.userId))).returning({ id: leadsTable.id });
    if (!rows[0]) return reply.code(404).send({ error: "not found" });
    return { ok: true };
  });

  // Kanban view — grouped by status
  app.get("/api/leads/board", async (req, reply) => {
    const session = await currentSession(req as never);
    if (!session) return reply.code(401).send({ error: "login required" });
    if (needDb(reply)) return;
    const rows = await getDb()!.select().from(leadsTable)
      .where(eq(leadsTable.createdBy, session.userId)).orderBy(desc(leadsTable.createdAt)).limit(500);
    const board: Record<string, typeof rows> = {};
    for (const s of LEAD_STATUS) board[s] = [];
    for (const r of rows) (board[r.status] ??= []).push(r);
    return { board };
  });
}
