import { pgTable, uuid, text, timestamp, integer, real, jsonb, primaryKey, uniqueIndex } from "drizzle-orm/pg-core";

// Roles: super_admin | admin | operator | viewer (seeded, not hardcoded in app logic)
export const roles = pgTable("roles", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const permissions = pgTable("permissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(), // e.g. jobs.create, businesses.write, users.manage
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name"),
  emailVerifiedAt: timestamp("email_verified_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const userRoles = pgTable(
  "user_roles",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    roleId: uuid("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.roleId] })],
);

export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleId: uuid("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id").notNull().references(() => permissions.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.roleId, t.permissionId] })],
);

export const businesses = pgTable("businesses", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: uuid("owner_id").references(() => users.id, { onDelete: "cascade" }),
  placeId: text("place_id").notNull(),
  name: text("name").notNull(),
  category: text("category"),
  address: text("address"),
  city: text("city"),
  lat: real("lat"),
  lng: real("lng"),
  phone: text("phone"),
  website: text("website"),
  rating: real("rating"),
  reviewCount: integer("review_count"),
  mapsUrl: text("maps_url"),
  source: text("source").notNull().default("mock"),
  meta: jsonb("meta").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [uniqueIndex("businesses_owner_place_uq").on(t.ownerId, t.placeId)]);

export const leads = pgTable("leads", {
  id: uuid("id").primaryKey().defaultRandom(),
  businessId: uuid("business_id").references(() => businesses.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  status: text("status").notNull().default("new"), // new|qualified|contacted|interested|follow_up|converted|rejected
  score: integer("score").notNull().default(0),
  tags: text("tags").array(),
  notes: text("notes"),
  followUpAt: timestamp("follow_up_at"),
  assignedTo: uuid("assigned_to").references(() => users.id),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const scrapingJobs = pgTable("scraping_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  type: text("type").notNull(), // city | coords | url
  params: jsonb("params").$type<Record<string, unknown>>().notNull(),
  status: text("status").notNull().default("completed"), // pending|running|completed|failed|cancelled
  resultCount: integer("result_count").notNull().default(0),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  action: text("action").notNull(), // auth.login, jobs.create, ...
  entity: text("entity"),
  entityId: text("entity_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
