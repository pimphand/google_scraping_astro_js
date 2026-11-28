import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, users, userRoles, roles, auditLogs } from "@gmaps/database";

export const ROLE_RANK: Record<string, number> = {
  viewer: 1,
  operator: 2,
  admin: 3,
  super_admin: 4,
};

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [algo, salt, hash] = stored.split(":");
  if (algo !== "scrypt" || !salt || !hash) return false;
  const check = scryptSync(password, salt, 64).toString("hex");
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(check, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET is required");
  return "dev-secret-change-me";
}

interface TokenPayload {
  sub: string;
  roles: string[];
  exp: number;
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

export function signToken(userId: string, roleNames: string[]): string {
  const payload: TokenPayload = {
    sub: userId,
    roles: roleNames,
    exp: Date.now() + 7 * 24 * 3600 * 1000,
  };
  const body = b64url(JSON.stringify(payload));
  const sig = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyToken(token: string): TokenPayload | null {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expect = createHmac("sha256", secret()).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as TokenPayload;
    if (p.exp < Date.now()) return null;
    return p;
  } catch {
    return null;
  }
}

export function getSessionCookie(req: { headers: Record<string, string | string[] | undefined> }): string | null {
  const raw = req.headers.cookie;
  const header = Array.isArray(raw) ? raw[0] : raw;
  if (!header) return null;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === "gmaps_session") return decodeURIComponent(v.join("="));
  }
  return null;
}

export function sessionCookieHeader(token: string | null): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  if (!token) return `gmaps_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
  return `gmaps_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${secure}`;
}

export interface Session {
  userId: string;
  roles: string[];
}

export async function currentSession(req: {
  headers: Record<string, string | string[] | undefined>;
}): Promise<Session | null> {
  const token = getSessionCookie(req);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  return { userId: payload.sub, roles: payload.roles };
}

export function hasRole(session: Session | null, required: keyof typeof ROLE_RANK): boolean {
  if (!session) return false;
  const need = ROLE_RANK[required];
  return session.roles.some((r) => (ROLE_RANK[r] ?? 0) >= need);
}

export async function userRoleNames(userId: string): Promise<string[]> {
  const db = getDb();
  if (!db) return [];
  const rows = await db
    .select({ name: roles.name })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(eq(userRoles.userId, userId));
  return rows.map((r) => r.name);
}

/** Fire-and-forget audit; never throws. */
export function audit(userId: string | null, action: string, entity?: string, entityId?: string): void {
  const db = getDb();
  if (!db) return;
  db.insert(auditLogs)
    .values({ userId, action, entity, entityId })
    .then(
      () => {},
      () => {},
    );
}

export async function findUserByEmail(email: string) {
  const db = getDb();
  if (!db) return null;
  const rows = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
  return rows[0] ?? null;
}
