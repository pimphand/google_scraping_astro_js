# GMaps Lead Generator — Phase 1 (ponytail minimal)

Scope terkecil yang jalan: validasi Zod + Google Maps URL parser (SSRF guard) + Mock provider + Fastify API in-memory.

## Run

```bash
npm install
npm run test --workspace=@gmaps/validation
npm run test --workspace=@gmaps/providers
npm run dev --workspace=@gmaps/api   # :3001
```

## API

- `GET /health`
- `POST /api/jobs` `{type:"city", city:"Surabaya", keyword:"Coffee Shop"}`
- `POST /api/jobs` `{type:"coords", lat:-7.25, lng:112.75, keyword:"kopi"}`
- `POST /api/jobs` `{type:"url", urls:["https://www.google.com/maps/search/coffee+shop+surabaya/"]}`
- `GET /api/businesses?q=kopi`
- `GET /api/jobs`, `GET /api/jobs/:id`

Short URL (`maps.app.goo.gl`) tidak di-fetch otomatis — resolve manual via `resolveShortUrl()` karena butuh timeout + IP-pin (lihat `shortcut:` di code).

## Phase 2 — Postgres + Auth

```bash
createdb -h /tmp -U admin gmaps   # sekali saja
DATABASE_URL="postgresql://admin@localhost:5432/gmaps" npm run migrate --workspace=@gmaps/database
DATABASE_URL="postgresql://admin@localhost:5432/gmaps" npm run seed --workspace=@gmaps/database
DATABASE_URL="postgresql://admin@localhost:5432/gmaps" AUTH_SECRET="dev-secret" npm run dev --workspace=@gmaps/api
```

Auth: `POST /api/auth/register` → default role `viewer`; login `admin@example.com` (super_admin) untuk `POST /api/jobs` (butuh operator+). Session via HttpOnly cookie `gmaps_session` (7 hari).

Promote user via SQL: `insert into user_roles select u.id, r.id from users u, roles r where u.email='x' and r.name='operator'`.

## Direktori, Bulk, Export, Leads

- `POST /api/jobs/bulk` `{cities[], keywords[], maxResultsPerCombo}` — maks 25 kombinasi, sync (tanpa Redis).
- `GET /api/businesses?q=&city=&category=&minRating=&minReviews=&hasWebsite=&hasPhone=&sort=rating|reviews|name|created&order=&page=&limit=`
- `GET /api/businesses/:id`, `PATCH` (operator+), `DELETE` (admin+).
- `GET /api/exports/businesses.csv|.json` (login, cap 5000, sel CSV anti formula-injection).
- Leads: `GET /api/leads?status=`, `POST` (operator+), `PATCH`, `DELETE` (admin+), `GET /api/leads/board`.
- Skor lead 0–100: telepon +30, website +20, rating ≥4.5 +20 / ≥4 +10 / ≥3 +5, review ≥100 +15 / ≥10 +5.

## Web Dashboard (Astro SSR :3000)

```bash
API_URL="http://localhost:3001" npm run dev --workspace=@gmaps/web   # atau build + node dist/server/entry.mjs
```

Halaman: `/login`, `/` overview (statistik + bar status), `/businesses` (filter), `/jobs` (form single+bulk + riwayat), `/leads` (kanban pindah status). Auth via cookie sesi API yang diteruskan server-side; tanpa login redirect ke `/login`. CSS polos (shortcut: ganti Tailwind + shadcn-vue sidebar-07 di Phase 3 polish).

## Pratinjau URL Google Maps

Contoh URL yang dapat ditempel di formulir:

```text
https://www.google.com/maps/search/sekolah/@-7.6388243,111.5297242,13z/data=!3m1!4b1?entry=ttu&g_ep=EgoyMDI2MTEyMy4wIKXMDSoASAFQAw%3D%3D
```

Di halaman `/jobs`, operator dapat menempel URL pencarian Google Maps berkoordinat atau memasukkan hingga 20 keyword (satu per baris), latitude, longitude, dan zoom. Pilih **Tampilkan URL** untuk langsung memulai pengambilan daftar tempat. Halaman menampilkan jumlah tempat baru dan duplikat setelah proses selesai. Scraping memakai server Lightpanda lewat CDP. Dengan `docker compose up -d --build`, service `lightpanda` (image `lightpanda/browser`) ikut berjalan otomatis dan API terhubung ke `LIGHTPANDA_CDP_URL=ws://lightpanda:9222`. Untuk menjalankan API di luar Docker, jalankan `lightpanda serve --host 127.0.0.1 --port 9222` lalu set `LIGHTPANDA_CDP_URL` (default `ws://127.0.0.1:9222`). Pratinjau berjalan tanpa provider atau API key.

## Sumber Data

Default `PROVIDER=disabled`. Riwayat dan direktori tetap tersedia. Permintaan pencarian
mengembalikan HTTP 503 saat sumber data tidak tersedia.

`PROVIDER=mock` menjalankan pencarian dengan data uji di luar production.
Integrasi Google Places yang sudah ada hanya aktif jika dipilih secara eksplisit
dengan `PROVIDER=google_places` dan `GOOGLE_PLACES_API_KEY` tersedia.
Cek sumber aktif di `GET /api/providers/status`.

## Next (belum dikerjakan)

BullMQ+Redis (butuh Redis server), SSE progress, contact extractor.
