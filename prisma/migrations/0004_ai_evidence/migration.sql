CREATE TABLE "AIMessage" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organisationId" UUID NOT NULL,
  "workspaceId" UUID NOT NULL,
  "conversationId" UUID NOT NULL,
  "role" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "evidence" JSONB NOT NULL,
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AIMessage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AIEvidenceReference" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organisationId" UUID NOT NULL,
  "workspaceId" UUID NOT NULL,
  "messageId" UUID NOT NULL,
  "resource" TEXT NOT NULL,
  "resourceId" UUID NOT NULL,
  "label" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AIEvidenceReference_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AIMessage_organisationId_workspaceId_conversationId_createdAt_idx"
  ON "AIMessage"("organisationId", "workspaceId", "conversationId", "createdAt");
CREATE INDEX "AIEvidenceReference_organisationId_workspaceId_messageId_idx"
  ON "AIEvidenceReference"("organisationId", "workspaceId", "messageId");

ALTER TABLE "AIMessage"
  ADD CONSTRAINT "AIMessage_organisationId_fkey"
  FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "AIMessage_workspaceId_fkey"
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "AIMessage_conversationId_fkey"
  FOREIGN KEY ("conversationId") REFERENCES "AIConversation"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "AIEvidenceReference"
  ADD CONSTRAINT "AIEvidenceReference_organisationId_fkey"
  FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "AIEvidenceReference_workspaceId_fkey"
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "AIEvidenceReference_messageId_fkey"
  FOREIGN KEY ("messageId") REFERENCES "AIMessage"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "AIMessage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AIEvidenceReference" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "AIMessage_tenant_isolation" ON "AIMessage"
  USING ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid
    AND "workspaceId" = NULLIF(current_setting('app.current_workspace_id', true), '')::uuid)
  WITH CHECK ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid
    AND "workspaceId" = NULLIF(current_setting('app.current_workspace_id', true), '')::uuid);

CREATE POLICY "AIEvidenceReference_tenant_isolation" ON "AIEvidenceReference"
  USING ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid
    AND "workspaceId" = NULLIF(current_setting('app.current_workspace_id', true), '')::uuid)
  WITH CHECK ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid
    AND "workspaceId" = NULLIF(current_setting('app.current_workspace_id', true), '')::uuid);
