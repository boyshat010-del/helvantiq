# HELVANTIQ architecture

HELVANTIQ uses a secure modular monolith. Next.js serves the responsive React
frontend and application APIs; NestJS is intentionally not used because the
application is a single deployable unit and Next.js route handlers provide the
smallest maintainable boundary for this repository.

## Core boundaries

- `src/app/(app)` contains authenticated application pages.
- `src/app/api` contains server-side validation, authentication and tenant-scoped
  data access.
- `src/lib` contains shared security, database and module configuration.
- `prisma/schema.prisma` defines the relational model.
- `prisma/migrations` contains versioned PostgreSQL migrations.
- `prisma/seed.ts` creates synthetic demonstration records only.

## Security model

Authentication uses signed HTTP-only cookies. Every tenant-owned query includes
the organisation and workspace IDs from the verified session. PostgreSQL row
level security is provided by migration `0002_tenant_rls`; database sessions
must set `app.current_organisation_id` and `app.current_workspace_id`.

Sensitive operations must continue to enforce server-side permission checks.
The current foundation establishes role/permission records and server-side
tenant scoping; a complete permission-policy middleware is a follow-on milestone.

## Evidence-to-action

Verified facts, calculated metrics, AI interpretations, recommendations and
human-approved decisions are separate evidence classifications. AI providers
must never be treated as authoritative record writers.

## Deployment

The application is designed for Vercel-compatible frontend/API deployment with
managed PostgreSQL and Redis. A private object store and background workers
remain deployment adapters, not simulated live integrations.
