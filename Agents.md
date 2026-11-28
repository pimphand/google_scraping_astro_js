# Build Google Maps Scraper & Business Lead Generator

Bertindaklah sebagai Senior Full Stack Engineer, Software Architect, UI/UX Designer, dan Data Engineer.

Buat aplikasi Google Maps Scraper & Business Lead Generator berbasis web yang modern, scalable, responsive, aman, dan production-ready untuk mengumpulkan informasi bisnis berdasarkan kota, keyword, dan URL Google Maps.

## 1. Technology Stack

### Frontend
- Astro JS dengan SSR.
- Vue 3 Composition API.
- TypeScript strict mode.
- Tailwind CSS.
- shadcn-vue.
- TanStack Table.
- Pinia State Management.
- Zod Validation.
- Lucide Icons.

Gunakan template dashboard:

`npx shadcn-vue@latest add sidebar-07`

Gunakan template login:

`npx shadcn-vue@latest add login-02`

### Backend
- Node.js.
- Fastify REST API.
- PostgreSQL.
- Drizzle ORM.
- Redis.
- BullMQ untuk background job.
- Server-Sent Events untuk real-time progress.
- Google Places API (New) sebagai data provider utama.
- Playwright untuk otomasi browser pada sumber yang mengizinkan pengambilan data.

### Infrastructure
- Docker.
- Docker Compose.
- Nginx.
- GitHub Actions CI/CD.
- pnpm workspace monorepo.

## 2. Metode Pengambilan Data

Sediakan beberapa mode pengambilan data.

### A. Search by City

Pengguna dapat memasukkan:

- Negara.
- Provinsi.
- Kota atau kabupaten.
- Kecamatan.
- Keyword bisnis.
- Kategori bisnis.
- Radius pencarian.
- Maksimal jumlah hasil.
- Minimum rating.
- Minimum jumlah review.

Contoh:

- Kota: Surabaya.
- Keyword: Coffee Shop.
- Maksimal hasil: 500.
- Minimum rating: 4.0.

Sistem mencari bisnis yang sesuai dengan lokasi dan keyword tersebut menggunakan data provider yang diizinkan.

### B. Search by Google Maps URL

Pengguna dapat memasukkan URL seperti:

`https://www.google.com/maps/search/coffee+shop+surabaya/`

`https://www.google.com/maps/place/...`

`https://maps.app.goo.gl/...`

Dukung:

- Google Maps search URL.
- Google Maps place URL.
- Google Maps short URL.
- URL dengan koordinat latitude dan longitude.
- Multiple URL sekaligus.

Implementasikan URL parser untuk mengekstrak keyword, lokasi, koordinat, dan place identifier jika tersedia.

Untuk short URL, resolve redirect dengan validasi domain dan perlindungan SSRF.

### C. Bulk Search

Mendukung pencarian massal berdasarkan kombinasi beberapa kota dan keyword.

Contoh kota:

- Jakarta.
- Bandung.
- Surabaya.
- Malang.
- Yogyakarta.

Contoh keyword:

- Coffee Shop.
- Restaurant.
- Hotel.
- Klinik.
- Bengkel.

Sistem membuat kombinasi pencarian secara otomatis dan memasukkannya ke background job queue.

### D. Search by Coordinates

- Latitude.
- Longitude.
- Radius.
- Keyword.
- Kategori.

Sediakan interactive map untuk memilih area pencarian.

## 3. Data yang Dikumpulkan

Kumpulkan data berikut jika tersedia dan diizinkan oleh sumber data:

- Place ID.
- Nama bisnis.
- Kategori utama.
- Kategori tambahan.
- Alamat lengkap.
- Negara.
- Provinsi.
- Kota.
- Kecamatan.
- Kode pos.
- Latitude.
- Longitude.
- Nomor telepon bisnis.
- Website.
- Rating.
- Jumlah review.
- Jam operasional.
- Status bisnis.
- Google Maps URL.
- Price level.
- Foto bisnis sesuai ketentuan provider.
- Email bisnis yang dipublikasikan untuk kontak komersial.
- Social media bisnis.
- Sumber data.
- Waktu pengambilan data.
- Waktu terakhir diperbarui.

Jangan membuat data palsu apabila informasi tidak tersedia. Gunakan null untuk field yang kosong.

## 4. Website Contact Extractor

Tambahkan fitur opsional untuk mengambil informasi kontak publik dari website resmi bisnis.

Ekstrak:

- Email bisnis.
- Nomor telepon bisnis.
- WhatsApp bisnis.
- Instagram.
- Facebook.
- LinkedIn perusahaan.
- TikTok.
- Halaman kontak.

Prioritaskan halaman:

- Homepage.
- Contact Us.
- About Us.
- Footer.

Hormati robots.txt, ketentuan penggunaan website, rate limit, dan privasi.

Jangan mengambil informasi pribadi yang tidak ditujukan sebagai kontak bisnis publik.

## 5. Job Management System

Gunakan BullMQ dan Redis untuk menjalankan proses secara asynchronous.

Job status:

- Pending.
- Queued.
- Running.
- Paused.
- Completed.
- Failed.
- Cancelled.
- Partially Completed.

Fitur:

- Start job.
- Pause job.
- Resume job.
- Cancel job.
- Retry failed job.
- Duplicate job.
- Scheduled job.
- Job priority.
- Configurable concurrency.
- Checkpoint dan resume.
- Exponential backoff.
- Rate limiting.
- Timeout handling.
- Graceful shutdown.

Jangan mengulang request yang sudah berhasil tanpa alasan.

Jika provider mengembalikan CAPTCHA, HTTP 429, atau pembatasan akses, hentikan atau tunda proses sesuai kebijakan provider. Jangan mengimplementasikan mekanisme bypass.

## 6. Real-Time Monitoring

Tampilkan progress pengambilan data secara real-time:

- Progress bar.
- Total target.
- Total data ditemukan.
- Total data berhasil diproses.
- Total data duplikat.
- Total data gagal.
- Elapsed time.
- Estimated remaining time.
- Current keyword.
- Current city.
- API usage.
- Estimated API cost.
- Live activity log.

Gunakan Server-Sent Events dengan mekanisme reconnect.

## 7. Dashboard

Buat dashboard profesional dengan statistik:

- Total businesses.
- Total cities.
- Total jobs.
- Active jobs.
- Completed jobs.
- Failed jobs.
- Businesses with website.
- Businesses without website.
- Businesses with email.
- Businesses with phone number.
- Average rating.
- API usage.
- Estimated API cost.

Tambahkan chart:

- Business growth.
- Businesses by city.
- Businesses by category.
- Rating distribution.
- Job activity.
- Contact availability.

## 8. Business Data Management

Gunakan TanStack Table dan shadcn-vue Data Table.

Fitur:

- Server-side pagination.
- Global search.
- Sorting.
- Advanced filters.
- Column visibility.
- Column resizing.
- Row selection.
- Bulk actions.
- Business detail drawer.
- Edit data yang dimiliki pengguna.
- Delete data.
- Tags.
- Notes.
- Saved filters.
- Favorite businesses.

Filter berdasarkan:

- Kota.
- Kategori.
- Rating.
- Jumlah review.
- Memiliki website.
- Tidak memiliki website.
- Memiliki email.
- Memiliki nomor telepon.
- Status bisnis.
- Tanggal pengambilan data.

## 9. Duplicate Detection

Implementasikan deduplication berdasarkan:

1. Google Place ID.
2. Normalized phone number.
3. Normalized website domain.
4. Nama bisnis dan alamat.
5. Koordinat geografis sebagai sinyal tambahan.

Gunakan PostgreSQL unique constraints dan upsert.

Jangan menggabungkan dua cabang bisnis berbeda hanya karena memiliki nama atau website yang sama.

## 10. Export Data

Sediakan export untuk data yang diizinkan oleh lisensi dan ketentuan sumber:

- CSV.
- Excel XLSX.
- JSON.
- Google Sheets melalui API resmi.

Fitur:

- Export all eligible data.
- Export selected rows.
- Export filtered data.
- Custom export columns.
- Export history.
- Background export untuk dataset besar.
- Download file.
- CSV formula injection protection.

Validasi hak penyimpanan dan export berdasarkan masing-masing data provider.

## 11. Lead Management

Tambahkan mini CRM untuk mengelola prospek bisnis.

Lead status:

- New.
- Qualified.
- Contacted.
- Interested.
- Follow Up.
- Converted.
- Rejected.

Fitur:

- Lead scoring.
- Custom tags.
- Business notes.
- Follow-up date.
- Contact history.
- Lead assignment.
- Kanban board.
- Manual status update.

Lead scoring dapat menggunakan:

- Kelengkapan kontak.
- Ketersediaan website.
- Rating.
- Jumlah review.
- Kategori bisnis.
- Kesesuaian dengan target pengguna.

Buat scoring rules yang dapat dikonfigurasi.

## 12. Authentication dan Authorization

Implementasikan:

- Login.
- Register.
- Logout.
- Forgot password.
- Reset password.
- Email verification.
- Role-Based Access Control.
- Session management.
- Secure HTTP-only cookies.
- Audit logs.

Role:

- Super Admin.
- Admin.
- Operator.
- Viewer.

## 13. Database Schema

Buat schema PostgreSQL yang terstruktur untuk:

- users
- roles
- permissions
- user_roles
- businesses
- business_contacts
- business_categories
- business_tags
- locations
- scraping_jobs
- scraping_job_items
- scraping_logs
- scraping_checkpoints
- export_jobs
- export_history
- leads
- lead_notes
- lead_activities
- api_usage
- provider_settings
- audit_logs
- application_settings

Gunakan:

- UUID primary key.
- Foreign keys.
- Database indexes.
- Unique constraints.
- Transactions.
- Database migrations.
- Seeders.
- JSONB untuk metadata tambahan.
- PostGIS jika diperlukan untuk spatial search.

Tambahkan data provenance dan retention policy untuk setiap sumber data.

## 14. Data Provider Architecture

Gunakan adapter pattern agar data provider dapat diganti tanpa mengubah business logic.

Buat interface:

- `SearchProvider`
- `PlaceDetailsProvider`
- `ContactExtractorProvider`
- `GeocodingProvider`
- `ExportPolicyProvider`

Implementasikan:

- Google Places API Provider.
- OpenStreetMap Provider.
- Authorized Website Provider.
- Mock Provider untuk development dan testing.

Setiap provider harus memiliki:

- Rate limit configuration.
- Timeout.
- Retry policy.
- Cost tracking.
- Error handling.
- Data retention rules.
- Export permission rules.

Jangan mengasumsikan Google Places API memberikan izin penyimpanan atau export massal seluruh data.

## 15. Performance Optimization

Pastikan aplikasi mampu menangani dataset besar tanpa membuat dashboard lambat.

Implementasikan:

- Background workers.
- Configurable concurrency.
- Database connection pooling.
- Cursor-based pagination.
- Bulk insert.
- Batch processing.
- Streaming export.
- Query optimization.
- Database indexing.
- Lazy loading.
- Virtualized table.
- Memory leak prevention.
- Automatic browser cleanup jika menggunakan Playwright.
- Resource usage monitoring.

Jangan memuat seluruh dataset ke memory.

## 16. Security

Implementasikan:

- Input validation.
- SQL injection protection.
- XSS protection.
- CSRF protection.
- SSRF protection.
- URL allowlist.
- API rate limiting.
- Secure headers.
- Encrypted API credentials.
- Secret management.
- Audit logging.
- Request timeout.
- Access control.
- Data retention dan deletion policy.

API key tidak boleh terekspos ke frontend.

Validasi setiap redirect dan blokir akses ke private IP, localhost, internal network, serta cloud metadata endpoint.

## 17. API Endpoints

Buat REST API yang konsisten:

- `POST /api/auth/login`
- `POST /api/jobs`
- `GET /api/jobs`
- `GET /api/jobs/:id`
- `POST /api/jobs/:id/start`
- `POST /api/jobs/:id/pause`
- `POST /api/jobs/:id/resume`
- `POST /api/jobs/:id/cancel`
- `POST /api/jobs/:id/retry`
- `GET /api/jobs/:id/progress`
- `GET /api/businesses`
- `GET /api/businesses/:id`
- `PATCH /api/businesses/:id`
- `DELETE /api/businesses/:id`
- `POST /api/exports`
- `GET /api/exports`
- `GET /api/leads`
- `POST /api/leads`
- `GET /api/dashboard/statistics`
- `GET /api/providers/usage`

Sediakan Swagger/OpenAPI documentation.

## 18. UI/UX Design

Gunakan desain modern seperti SaaS dashboard premium.

Sidebar menu:

- Overview
- New Scraping Job
- Bulk Search
- Job History
- Live Monitor
- Business Directory
- Map Explorer
- Contact Extractor
- Lead Management
- Export History
- API Usage
- Users & Roles
- Settings

Gunakan:

- Light mode dan dark mode.
- Responsive layout.
- Skeleton loading.
- Empty states.
- Toast notifications.
- Confirmation dialogs.
- Breadcrumbs.
- Accessible components.
- Mobile-friendly dashboard.

## 19. Project Structure

Gunakan monorepo:

- apps/web
- apps/api
- apps/worker
- packages/database
- packages/providers
- packages/shared
- packages/validation
- packages/config
- packages/ui
- infrastructure/docker
- docs
- tests
- .github/workflows

Pisahkan controller, service, repository, provider, worker, validation, dan domain logic.

## 20. Testing

Implementasikan:

- Unit testing menggunakan Vitest.
- Integration testing.
- API testing.
- End-to-end testing menggunakan Playwright.
- URL parser testing.
- Deduplication testing.
- Queue recovery testing.
- Export testing.
- Authorization testing.
- SSRF protection testing.
- Load testing menggunakan k6.

Gunakan mock provider agar testing tidak menghabiskan kuota API.

## 21. Deployment

Sediakan:

- Dockerfile multi-stage.
- docker-compose.yml.
- docker-compose.production.yml.
- .env.example.
- Nginx configuration.
- PostgreSQL service.
- Redis service.
- Worker service.
- Health check.
- Database backup strategy.
- GitHub Actions workflow.
- Production deployment guide.

Aplikasi harus dapat dijalankan menggunakan:

`docker compose up -d --build`

## 22. Implementation Rules

- Gunakan TypeScript strict mode.
- Jangan menggunakan any tanpa alasan yang jelas.
- Jangan membuat fitur dummy.
- Jangan menggunakan hardcoded credentials.
- Jangan membuat tombol yang tidak berfungsi.
- Jangan menggunakan mock data di production.
- Gunakan clean architecture dan SOLID principles secara proporsional.
- Pastikan semua fitur terhubung dengan database.
- Implementasikan error handling secara konsisten.
- Pastikan lint, typecheck, test, dan production build berhasil.
- Hormati Terms of Service, lisensi data, privasi, dan batasan API.
- Jangan melakukan CAPTCHA bypass, fingerprint spoofing, atau menghindari pembatasan akses provider.

## 23. Execution Plan

Kerjakan secara bertahap:

Phase 1: Project initialization dan architecture.

Phase 2: Database, authentication, dan authorization.

Phase 3: Dashboard dan UI components.

Phase 4: Data provider dan Google Maps URL parser.

Phase 5: Search by city, URL, coordinates, dan bulk search.

Phase 6: Background jobs dan real-time monitoring.

Phase 7: Business directory dan deduplication.

Phase 8: Website contact extractor.

Phase 9: Lead management dan export.

Phase 10: Security, testing, performance optimization, dan deployment.

Sebelum implementasi, analisis repository yang tersedia, buat implementation plan, ERD, dan architecture diagram.

Setelah itu, implementasikan setiap phase secara sistematis. Jalankan testing setelah setiap phase dan perbaiki semua error sebelum melanjutkan.

Jangan berhenti hanya pada pembuatan dokumentasi atau memberikan contoh kode. Buat aplikasi yang benar-benar berjalan.

Sediakan README.md lengkap yang menjelaskan instalasi, konfigurasi API key, database migration, development, testing, deployment, batasan provider, dan estimasi biaya operasional.

# Additional Requirements: Multi-Tenant SaaS Platform

Kembangkan aplikasi Google Maps Scraper & Business Lead Generator menjadi platform SaaS komersial yang production-ready, scalable, secure, dan mendukung sistem berlangganan bulanan maupun tahunan.

Pertahankan seluruh fitur dan technology stack sebelumnya.

## 24. Multi-Tenant Architecture

Implementasikan arsitektur multi-tenant dengan shared database dan tenant isolation.

Setiap pelanggan memiliki workspace yang terisolasi.

Setiap workspace memiliki:

- Business directory.
- Scraping jobs.
- Job history.
- Lead management.
- Export history.
- API credentials.
- Team members.
- Subscription.
- Usage quota.
- Billing history.
- Workspace settings.

Gunakan `tenant_id` pada setiap tabel yang menyimpan data pelanggan.

Implementasikan:

- Tenant resolution middleware.
- PostgreSQL Row-Level Security (RLS).
- Tenant-aware repositories.
- Tenant-aware background workers.
- Tenant-aware Redis keys.
- Tenant-aware file storage.
- Tenant isolation testing.

Pastikan tidak terjadi kebocoran data antar-tenant, termasuk melalui API, background jobs, cache, export, dan real-time events.

## 25. Subscription Plans

Buat sistem paket berlangganan yang dapat dikonfigurasi melalui Super Admin.

Contoh paket awal:

| Feature | Free | Starter | Pro | Business |
|---|---:|---:|---:|---:|
| Harga/bulan | Rp0 | Rp99.000 | Rp249.000 | Rp599.000 |
| Credits/bulan | 100 | 5.000 | 25.000 | 100.000 |
| Concurrent jobs | 1 | 2 | 5 | 10 |
| Team members | 1 | 2 | 5 | 20 |
| Search by city | Yes | Yes | Yes | Yes |
| Search by URL | Yes | Yes | Yes | Yes |
| Bulk search | No | Yes | Yes | Yes |
| Contact extractor | No | Yes | Yes | Yes |
| CSV export | Yes | Yes | Yes | Yes |
| Excel export | No | Yes | Yes | Yes |
| API access | No | No | Yes | Yes |
| Scheduled jobs | No | No | Yes | Yes |
| CRM | Limited | Yes | Yes | Yes |
| Priority queue | No | No | Yes | Yes |

Harga dan kuota di atas merupakan konfigurasi awal, bukan nilai hardcoded.

Dukung:

- Monthly subscription.
- Yearly subscription.
- Free trial.
- Upgrade plan.
- Downgrade plan.
- Cancel subscription.
- Renew subscription.
- Custom enterprise plan.
- Additional credit purchase.
- Promotional discounts.
- Coupon codes.
- Subscription grace period.

## 26. Credit-Based Usage System

Gunakan sistem credit untuk setiap aktivitas yang menggunakan resource atau data provider.

Contoh konfigurasi:

- Business search: berdasarkan jumlah request atau hasil yang diproses.
- Business details: 1 credit.
- Email extraction: 2 credits.
- Website contact extraction: 3 credits.
- Business enrichment: 5 credits.

Seluruh credit cost harus dapat dikonfigurasi melalui Super Admin.

Implementasikan:

- Credit balance.
- Monthly credit allocation.
- Purchased credits.
- Credit reservation sebelum job dimulai.
- Credit settlement setelah job selesai.
- Refund unused reserved credits.
- Credit transaction history.
- Credit expiration.
- Atomic credit deduction.
- Idempotency protection.
- Usage alerts pada 50%, 80%, dan 100%.

Gunakan immutable credit ledger untuk menjaga konsistensi transaksi.

Pastikan concurrent jobs tidak menyebabkan saldo negatif atau double deduction.

## 27. Payment Gateway

Integrasikan payment gateway menggunakan adapter pattern.

Dukung:

- Midtrans.
- Xendit.
- Stripe sebagai opsi pembayaran internasional.

Metode pembayaran disesuaikan dengan kemampuan payment gateway:

- QRIS.
- Virtual Account.
- E-Wallet.
- Credit Card.
- Bank Transfer.

Implementasikan:

- Checkout page.
- Payment invoice.
- Payment history.
- Payment webhook.
- Webhook signature verification.
- Idempotent webhook processing.
- Automatic subscription activation.
- Automatic credit allocation.
- Payment reconciliation.
- Failed payment handling.
- Refund management.
- Download invoice.
- Recurring billing jika didukung metode pembayaran.

Jangan mengaktifkan subscription hanya berdasarkan redirect dari halaman pembayaran. Verifikasi status pembayaran melalui backend.

## 28. SaaS Landing Page

Buat landing page modern dan SEO-friendly menggunakan Astro JS.

Halaman publik:

- Home.
- Features.
- Pricing.
- How It Works.
- Use Cases.
- FAQ.
- Documentation.
- API Documentation.
- Contact Us.
- Login.
- Register.
- Privacy Policy.
- Terms of Service.
- Refund Policy.
- Acceptable Use Policy.

Landing page sections:

- Hero section.
- Interactive product demo.
- Product screenshots.
- Feature highlights.
- How it works.
- Pricing comparison.
- FAQ accordion.
- Call to action.
- Footer.

Gunakan desain premium seperti platform SaaS modern dengan light mode dan dark mode.

Optimalkan SEO, Core Web Vitals, sitemap, metadata, Open Graph, dan structured data.

Jangan membuat testimonial, jumlah pelanggan, atau klaim statistik palsu.

## 29. Customer Onboarding

Buat onboarding flow untuk pengguna baru:

1. Register account.
2. Verify email.
3. Create workspace.
4. Select business use case.
5. Select subscription plan.
6. Configure data provider jika diperlukan.
7. Create first scraping job.
8. View business results.
9. Export eligible business data.

Tambahkan onboarding checklist dan guided product tour.

## 30. Workspace & Team Management

Setiap pelanggan dapat membuat workspace sesuai batas subscription.

Fitur:

- Create workspace.
- Switch workspace.
- Invite team members.
- Remove team members.
- Transfer ownership.
- Workspace branding.
- Workspace activity logs.

Workspace roles:

- Owner.
- Admin.
- Manager.
- Operator.
- Viewer.
- Billing Manager.

Implementasikan permission granular untuk scraping, export, billing, API access, dan team management.

## 31. Customer Dashboard

Sidebar menu pelanggan:

- Overview
- New Scraping Job
- Search by City
- Search by URL
- Bulk Search
- Scheduled Jobs
- Job History
- Live Monitor
- Business Directory
- Contact Extractor
- Lead Management
- Export History
- API Keys
- Usage & Credits
- Subscription
- Billing & Invoices
- Team Members
- Notifications
- Settings
- Help Center

Tampilkan informasi:

- Current subscription.
- Remaining credits.
- Credit usage.
- Next billing date.
- Active jobs.
- Total business records.
- Monthly usage.
- Available features.
- Upgrade plan recommendation.

## 32. Super Admin Dashboard

Buat dashboard Super Admin yang terpisah dari customer dashboard.

Super Admin dapat mengelola:

- Customers.
- Tenants.
- Workspaces.
- Users.
- Subscription plans.
- Active subscriptions.
- Transactions.
- Invoices.
- Refunds.
- Credit packages.
- Credit adjustments.
- Coupon codes.
- Scraping jobs.
- Worker instances.
- Queue management.
- Data providers.
- API usage.
- API costs.
- Feature flags.
- System configuration.
- Support tickets.
- Announcements.
- Audit logs.

Super Admin analytics:

- Monthly Recurring Revenue (MRR).
- Annual Recurring Revenue (ARR).
- Average Revenue Per User (ARPU).
- Customer Lifetime Value (LTV).
- Customer Acquisition Cost (CAC), jika datanya tersedia.
- Churn rate.
- Trial conversion rate.
- Active subscribers.
- Total revenue.
- Provider API cost.
- Infrastructure cost.
- Gross profit.
- Profit margin.
- Credit consumption.
- Revenue by subscription plan.

Batasi akses Super Admin terhadap data pelanggan berdasarkan kebutuhan operasional dan catat seluruh akses administratif dalam audit log.

## 33. Feature Entitlement System

Gunakan dynamic feature entitlement berdasarkan subscription.

Contoh feature keys:

- `search.city`
- `search.url`
- `search.bulk`
- `search.coordinates`
- `export.csv`
- `export.xlsx`
- `export.json`
- `contacts.extract`
- `jobs.schedule`
- `jobs.priority`
- `crm.access`
- `api.access`
- `team.invite`

Implementasikan validasi feature pada frontend dan backend.

Jangan hanya menyembunyikan tombol pada frontend. Backend harus menolak request yang tidak memiliki entitlement.

## 34. SaaS API Access

Sediakan public REST API untuk pelanggan dengan paket yang mendukung API access.

Fitur:

- Generate API key.
- Revoke API key.
- Rotate API key.
- API scopes.
- API rate limits.
- API usage statistics.
- API key expiration.
- Webhook configuration.
- API documentation.

API key harus disimpan dalam bentuk hash dan hanya ditampilkan secara lengkap ketika pertama kali dibuat.

## 35. Multi-Tenant Job Queue

Implementasikan sistem background job yang adil untuk seluruh pelanggan.

Fitur:

- Per-tenant concurrency limit.
- Subscription-based priority.
- Fair scheduling.
- Global worker concurrency.
- Provider rate limit.
- Per-tenant rate limit.
- Job timeout.
- Automatic retry.
- Dead letter queue.
- Worker health monitoring.
- Graceful shutdown.
- Automatic job recovery.

Pastikan satu tenant tidak dapat menghabiskan seluruh resource worker.

Jangan menggunakan mekanisme queue untuk menghindari pembatasan akses data provider.

## 36. Data Provider Configuration

Dukung dua model penggunaan provider:

### Managed Provider

Platform menyediakan API credentials dan pelanggan menggunakan credit SaaS.

### Bring Your Own Key (BYOK)

Pelanggan menggunakan API key miliknya sendiri.

Implementasikan:

- Encrypted credential storage.
- Provider connection testing.
- Provider usage tracking.
- Per-tenant provider configuration.
- Cost estimation.
- Monthly budget limit.
- Automatic job suspension saat budget tercapai.

BYOK tidak menghapus kewajiban mematuhi ketentuan penggunaan data provider.

## 37. Notification System

Sediakan in-app notification dan email notification.

Notification events:

- Job completed.
- Job failed.
- Export completed.
- Credit balance low.
- Credit exhausted.
- Payment successful.
- Payment failed.
- Subscription expiring.
- Subscription renewed.
- Team invitation.
- System maintenance.

Tambahkan notification preferences dan email templates.

## 38. Customer Support System

Buat sistem customer support terintegrasi.

Fitur:

- Support tickets.
- Ticket categories.
- Ticket priority.
- Ticket status.
- Customer replies.
- Admin replies.
- Attachments.
- Knowledge base.
- FAQ management.
- Customer feedback.

## 39. Additional Database Schema

Tambahkan tabel:

- tenants
- workspaces
- workspace_members
- workspace_invitations
- subscription_plans
- plan_prices
- plan_features
- plan_limits
- subscriptions
- subscription_events
- payments
- payment_methods
- payment_webhook_events
- invoices
- invoice_items
- refunds
- credit_wallets
- credit_ledger
- credit_reservations
- credit_packages
- credit_purchases
- usage_records
- usage_limits
- coupons
- coupon_redemptions
- api_keys
- api_key_scopes
- webhook_endpoints
- webhook_deliveries
- notifications
- notification_preferences
- support_tickets
- support_messages
- feature_flags
- system_announcements

Gunakan transaction, foreign key, unique constraint, index, dan tenant isolation yang konsisten.

## 40. SaaS Security & Compliance

Implementasikan:

- Multi-tenant data isolation.
- Two-factor authentication.
- Session management.
- Login rate limiting.
- Brute force protection.
- Suspicious activity detection.
- Secure API key management.
- Encryption at rest.
- Encryption in transit.
- Payment webhook verification.
- Account deletion.
- Workspace deletion.
- Data portability sesuai hak pengguna.
- Data retention policies.
- Audit logging.
- Backup and disaster recovery.
- Abuse prevention.
- Compliance dengan UU Perlindungan Data Pribadi Indonesia.

Pastikan penyimpanan, pengambilan, penggunaan komersial, dan export data sesuai lisensi masing-masing provider.

## 41. Observability & Monitoring

Gunakan:

- OpenTelemetry.
- Prometheus.
- Grafana.
- Structured logging menggunakan Pino.
- Error tracking menggunakan Sentry atau alternatif yang kompatibel.

Monitor:

- CPU usage.
- Memory usage.
- Database connections.
- Redis usage.
- Queue size.
- Worker throughput.
- API latency.
- Error rate.
- Provider API cost.
- Revenue.
- Cost per job.
- Cost per tenant.
- Cost per business record.

Tambahkan alert untuk resource exhaustion, failed payment webhook, queue backlog, dan provider budget limit.

## 42. SaaS Deployment Architecture

Pisahkan aplikasi menjadi:

- Public landing page.
- Customer dashboard.
- Super Admin dashboard.
- REST API.
- Background workers.
- PostgreSQL.
- Redis.
- S3-compatible object storage.
- Monitoring services.

Gunakan Docker Compose untuk development dan deployment awal.

Dukung horizontal scaling untuk API dan worker tanpa mengubah business logic.

Gunakan subdomain:

- `example.com` untuk landing page.
- `app.example.com` untuk customer dashboard.
- `admin.example.com` untuk Super Admin.
- `api.example.com` untuk REST API.

## 43. SaaS Implementation Requirements

- Semua harga, kuota, dan fitur subscription dapat dikonfigurasi.
- Jangan hardcode subscription logic.
- Semua transaksi pembayaran dan credit harus idempotent.
- Pastikan tenant isolation pada seluruh layer.
- Implementasikan unit, integration, dan end-to-end testing.
- Buat automated tests untuk subscription lifecycle.
- Buat automated tests untuk concurrent credit deduction.
- Buat automated tests untuk cross-tenant data access.
- Buat automated tests untuk payment webhook.
- Sediakan seed data untuk development.
- Sediakan Super Admin initialization command.
- Buat ERD dan architecture diagram.
- Dokumentasikan deployment dan operational procedures.
- Jangan membuat fitur dummy atau tombol yang tidak berfungsi.
- Pastikan lint, typecheck, test, dan production build berhasil.

Bangun aplikasi sebagai produk SaaS yang benar-benar siap digunakan pelanggan, bukan sekadar prototype dashboard.

Lakukan implementasi bertahap dan selesaikan setiap modul sebelum melanjutkan ke modul berikutnya.
