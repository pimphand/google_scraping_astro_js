import postgres from "postgres";
import { randomBytes, scryptSync } from "node:crypto";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
const email = process.env.SEED_ADMIN_EMAIL ?? "admin@example.com";
const password = process.env.SEED_ADMIN_PASSWORD ?? "admin123";
const sql = postgres(url, { max: 1 });

await sql`insert into roles (name) values ('super_admin'), ('admin'), ('operator'), ('viewer')
  on conflict (name) do nothing`;
await sql`insert into permissions (key) values
  ('jobs.create'), ('jobs.read'), ('businesses.read'), ('businesses.write'), ('users.manage'), ('audit.read')
  on conflict (key) do nothing`;
// super_admin gets all permissions
await sql`
  insert into role_permissions (role_id, permission_id)
  select r.id, p.id from roles r cross join permissions p where r.name = 'super_admin'
  on conflict do nothing`;
const rows = await sql`select id from users where email = ${email}`;
let userId: string = rows[0]?.id as string;
if (!userId) {
  const created = await sql`insert into users (email, password_hash, name) values
    (${email}, ${hashPassword(password)}, 'Super Admin') returning id`;
  userId = created[0].id as string;
}
await sql`
  insert into user_roles (user_id, role_id)
  select ${userId}::uuid, r.id from roles r where r.name = 'super_admin'
  on conflict do nothing`;
await sql.end();
console.log(`seed ok (${email})`);
