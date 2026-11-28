# Architecture (Phase 1 minimal)

```
apps/api (Fastify) ──uses──> packages/validation (Zod)
                    ──uses──> packages/providers (SearchProvider, UrlParser, Mock)
```

- Phase 1: in-memory store, mock provider only. No DB, no queue, no auth.
- Phase 2: Postgres + Drizzle (`businesses`, `scraping_jobs`), RLS per `tenant_id`.
- Phase 3+: BullMQ + Redis, SSE progress, Google Places API (New) adapter, contact extractor.

Flow: `POST /api/jobs {type: city|coords|url}` → validate → mock search → dedupe by placeId → store in memory → `GET /api/businesses?q=`.
