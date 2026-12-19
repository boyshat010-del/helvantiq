ALTER TABLE "User"
  ADD COLUMN "mfaEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "mfaSecretEncrypted" TEXT,
  ADD COLUMN "mfaRecoveryCodes" JSONB,
  ADD COLUMN "mfaEnabledAt" TIMESTAMPTZ(6);

CREATE TABLE "EmailToken" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organisationId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "purpose" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMPTZ(6) NOT NULL,
  "consumedAt" TIMESTAMPTZ(6),
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EmailToken_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorkspaceInvitation" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organisationId" UUID NOT NULL,
  "workspaceId" UUID NOT NULL,
  "email" TEXT NOT NULL,
  "roleKey" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "invitedById" UUID NOT NULL,
  "expiresAt" TIMESTAMPTZ(6) NOT NULL,
  "acceptedAt" TIMESTAMPTZ(6),
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkspaceInvitation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WebhookEvent" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organisationId" UUID NOT NULL,
  "workspaceId" UUID NOT NULL,
  "source" TEXT NOT NULL,
  "externalId" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'received',
  "error" TEXT,
  "receivedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processedAt" TIMESTAMPTZ(6),
  CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EmailToken_tokenHash_key" ON "EmailToken"("tokenHash");
CREATE INDEX "EmailToken_organisationId_userId_purpose_consumedAt_idx"
  ON "EmailToken"("organisationId", "userId", "purpose", "consumedAt");

CREATE UNIQUE INDEX "WorkspaceInvitation_tokenHash_key"
  ON "WorkspaceInvitation"("tokenHash");
CREATE UNIQUE INDEX "WorkspaceInvitation_workspaceId_email_status_key"
  ON "WorkspaceInvitation"("workspaceId", "email", "status");
CREATE INDEX "WorkspaceInvitation_organisationId_workspaceId_status_idx"
  ON "WorkspaceInvitation"("organisationId", "workspaceId", "status");

CREATE UNIQUE INDEX "WebhookEvent_organisationId_workspaceId_source_externalId_key"
  ON "WebhookEvent"("organisationId", "workspaceId", "source", "externalId");
CREATE INDEX "WebhookEvent_organisationId_workspaceId_source_status_idx"
  ON "WebhookEvent"("organisationId", "workspaceId", "source", "status");

ALTER TABLE "EmailToken"
  ADD CONSTRAINT "EmailToken_organisationId_fkey"
  FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "EmailToken_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "WorkspaceInvitation"
  ADD CONSTRAINT "WorkspaceInvitation_organisationId_fkey"
  FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "WorkspaceInvitation_workspaceId_fkey"
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "WorkspaceInvitation_invitedById_fkey"
  FOREIGN KEY ("invitedById") REFERENCES "User"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "WebhookEvent"
  ADD CONSTRAINT "WebhookEvent_organisationId_fkey"
  FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "WebhookEvent_workspaceId_fkey"
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "EmailToken" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WorkspaceInvitation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WebhookEvent" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "EmailToken_tenant_isolation" ON "EmailToken"
  USING ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid)
  WITH CHECK ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid);

CREATE POLICY "WorkspaceInvitation_tenant_isolation" ON "WorkspaceInvitation"
  USING ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid
    AND "workspaceId" = NULLIF(current_setting('app.current_workspace_id', true), '')::uuid)
  WITH CHECK ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid
    AND "workspaceId" = NULLIF(current_setting('app.current_workspace_id', true), '')::uuid);

CREATE POLICY "WebhookEvent_tenant_isolation" ON "WebhookEvent"
  USING ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid
    AND "workspaceId" = NULLIF(current_setting('app.current_workspace_id', true), '')::uuid)
  WITH CHECK ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid
    AND "workspaceId" = NULLIF(current_setting('app.current_workspace_id', true), '')::uuid);