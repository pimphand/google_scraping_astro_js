import postgres from "postgres";

const SQL = `
create extension if not exists "pgcrypto";
create table if not exists roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  name text,
  email_verified_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists user_roles (
  user_id uuid not null references users(id) on delete cascade,
  role_id uuid not null references roles(id) on delete cascade,
  primary key (user_id, role_id)
);
create table if not exists role_permissions (
  role_id uuid not null references roles(id) on delete cascade,
  permission_id uuid not null references permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);
create table if not exists businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references users(id) on delete cascade,
  place_id text not null,
  name text not null,
  category text, address text, city text,
  lat real, lng real, phone text, website text,
  rating real, review_count integer, maps_url text,
  source text not null default 'mock',
  meta jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_businesses_city on businesses(city);
create index if not exists idx_businesses_category on businesses(category);
alter table businesses add column if not exists owner_id uuid references users(id) on delete cascade;
alter table businesses drop constraint if exists businesses_place_id_key;
create unique index if not exists businesses_owner_place_uq on businesses(owner_id, place_id);
create table if not exists scraping_jobs (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  params jsonb not null,
  status text not null default 'completed',
  result_count integer not null default 0,
  created_by uuid references users(id),
  created_at timestamptz not null default now()
);
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references businesses(id) on delete set null,
  name text not null,
  status text not null default 'new',
  score integer not null default 0,
  tags text[],
  notes text,
  follow_up_at timestamptz,
  assigned_to uuid references users(id),
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_leads_status on leads(status);
create index if not exists idx_leads_business on leads(business_id);
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  action text not null,
  entity text, entity_id text,
  created_at timestamptz not null default now()
);
`;

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
const sql = postgres(url, { max: 1 });
await sql.unsafe(SQL);
await sql.end();
console.log("migrate ok");
