# HELVANTIQ

HELVANTIQ is an institutional health systems intelligence and programme
operations platform. It connects programmes, communities, facilities,
evidence and decisions.

The repository contains a responsive Next.js application, tenant-scoped API
routes, PostgreSQL schema/migrations, real-user authentication, Resend email,
TOTP MFA, OpenAI evidence-grounded chat, signed webhooks, synthetic demo data,
Docker services and CI configuration.

## Supplied visual assets

- `public/helvantiq-logo.png` uses the supplied official HELVANTIQ logo.
- `public/helvantiq-dashboard.png` uses the supplied dashboard artwork as the
  login visual reference. The application dashboard itself is built from live
  API data and reusable components, not as a static screenshot.

## Local setup

Requirements:

- Node.js 24+
- npm 11+
- Docker with Compose

```bash
cp .env.example .env
docker compose up -d postgres redis
npm ci
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Open `http://localhost:3000`. Demo login:

- Email: `admin@helvantiq.demo`
- Password: `Demo123!` (or `DEMO_PASSWORD` from `.env`)

## Commands

- `npm run dev` - development server
- `npm run build` - production build
- `npm run typecheck` - strict TypeScript check
- `npm run lint` - ESLint
- `npm test` - Vitest tests
- `npm run db:generate` - generate Prisma client
- `npm run db:migrate` - deploy PostgreSQL migrations
- `npm run db:seed` - seed synthetic demo records
- `npm run db:studio` - open Prisma Studio

## Database

The schema is in `prisma/schema.prisma`. Migration
`prisma/migrations/0001_init/migration.sql` creates the relational tables and
tenant foreign keys. Migration `0002_tenant_rls` enables PostgreSQL row level
security for tenant-owned tables.

Database sessions must set:

```sql
SELECT set_config('app.current_organisation_id', '<organisation uuid>', true);
SELECT set_config('app.current_workspace_id', '<workspace uuid>', true);
```

Application queries also enforce organisation/workspace scope in server code.

## Production deployment

1. Create Supabase PostgreSQL and Redis services.
2. Set `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `REDIS_URL`,
   `RESEND_API_KEY`, `EMAIL_FROM`, `OPENAI_API_KEY`,
   `AI_DATA_PROCESSING_APPROVED`, `WEBHOOK_SHARED_SECRET`, and
   `NEXT_PUBLIC_APP_URL`.
3. Run `npm run db:migrate`.
4. Deploy to Vercel using `vercel.json`.
5. Configure `helvantiq.com` and its DNS records.

See [docs/production.md](docs/production.md) for the complete production
checklist.

Never commit production credentials. Rotate `AUTH_SECRET` and database credentials
after any suspected exposure.

## Current implementation status

This repository provides the connected working surfaces:

- Login, registration, email verification, password reset and invitations
- TOTP MFA with Google Authenticator-compatible setup and recovery codes
- Resend transactional email
- OpenAI evidence-grounded chat with stored evidence references
- Signed, idempotent webhook ingestion
- Tenant-scoped dashboard and module APIs
- Programme, community, MEL, research, AI, finance, tasks, knowledge, people
  and settings pages
- PostgreSQL schema/migrations, RLS, seed data and audit events
- Docker, CI, tests, type checking and production build configuration

Advanced document indexing, asynchronous workers and every advanced workflow
remain controlled follow-on milestones.
