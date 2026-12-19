# Production setup

HELVANTIQ is configured for Vercel + Supabase PostgreSQL.

## Supabase

Create a Supabase project and use:

- `DATABASE_URL`: Supabase transaction/pooler connection string for runtime.
- `DIRECT_URL`: Supabase direct connection string for migrations.

Run migrations from a trusted environment:

```bash
npm run db:migrate
```

Do not run the synthetic demo seed in production.

## Vercel environment variables

Add the following variables to the Vercel project:

- `DATABASE_URL`
- `DIRECT_URL`
- `REDIS_URL`
- `AUTH_SECRET`
- `RESEND_API_KEY`
- `EMAIL_FROM`
- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `AI_DATA_PROCESSING_APPROVED=true`
- `WEBHOOK_SHARED_SECRET`
- `NEXT_PUBLIC_APP_URL=https://helvantiq.com`

`AUTH_SECRET` must be a random value of at least 32 characters. Generate it
outside source control and rotate it if exposed.

## Resend

Verify the sending domain in Resend and set `EMAIL_FROM` to an address on that
domain. HELVANTIQ sends email verification, password reset and workspace
invitation messages.

## OpenAI

Set `AI_DATA_PROCESSING_APPROVED=true` only after your OpenAI data-processing
agreement is approved. HELVANTIQ sends only authorised workspace metadata and
evidence summaries. It never writes official records from AI responses.

## Webhooks

Create an active `IntegrationConnection` for the workspace and adapter. The
connection config can contain a per-workspace `webhookSecret`; otherwise
`WEBHOOK_SHARED_SECRET` is used.

Send requests to:

```text
/api/webhooks/<source>?workspaceId=<workspace UUID>
```

Include:

- `x-helvantiq-signature: sha256=<HMAC-SHA256 hex>`
- `x-helvantiq-id: <external event id>`

The receiver rejects invalid signatures and de-duplicates external event IDs.

## Domain

Configure `helvantiq.com` in Vercel, add its DNS records, and set
`NEXT_PUBLIC_APP_URL=https://helvantiq.com`.

## Production checklist

1. Configure Supabase, Redis, Resend, OpenAI and Vercel secrets.
2. Apply migrations.
3. Configure `helvantiq.com`.
4. Verify registration, email verification and password reset.
5. Enable TOTP for the first organisation owner.
6. Invite a test user and accept the invitation.
7. Run a signed webhook event.
8. Confirm AI processing is approved and evidence-linked.
