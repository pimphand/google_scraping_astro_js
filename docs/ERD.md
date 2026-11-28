# ERD (target, belum diimplementasi di Phase 1)

- businesses(place_id PK, tenant_id, name, category, address, city, lat, lng, phone, website, rating, review_count, maps_url, source, created_at)
- scraping_jobs(id PK, tenant_id, type, params JSONB, status, result_count, created_at)
- Unique: (tenant_id, place_id). Dedupe tambahan: normalized phone, domain, (name, address).

Phase 1 memakai in-memory array dengan dedupe placeId saja.

Phase 2 terimplementasi di `packages/database/src/schema.ts` + `migrate.ts`: roles, permissions, users, user_roles, role_permissions, businesses (unique place_id, index city/category), scraping_jobs, audit_logs. Tabel lain (contacts, leads, exports, dsb.) menyusul Phase 7–9.
