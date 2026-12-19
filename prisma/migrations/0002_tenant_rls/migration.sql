ALTER TABLE "Organisation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Workspace" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Organisation_tenant_isolation" ON "Organisation"
  USING ("id" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid)
  WITH CHECK ("id" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid);

CREATE POLICY "Workspace_tenant_isolation" ON "Workspace"
  USING ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid)
  WITH CHECK ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid);

CREATE POLICY "User_tenant_isolation" ON "User"
  USING ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid)
  WITH CHECK ("organisationId" = NULLIF(current_setting('app.current_organisation_id', true), '')::uuid);

DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'Membership','Role','Permission','Programme','Project','Objective','Activity',
    'Milestone','Partner','Risk','Location','Facility','CommunityUnit','ServiceCase',
    'Referral','IndicatorDefinition','IndicatorSubmission','LearningRecord',
    'ResearchProject','Document','IntelligenceAlert','Task','Budget','Expenditure',
    'IntegrationConnection','ImportBatch','AIConversation','ModuleRecord','AuditEvent'
  ]
  LOOP
    EXECUTE format(
      'CREATE POLICY %I ON %I USING ("organisationId" = NULLIF(current_setting(''app.current_organisation_id'', true), '''')::uuid AND "workspaceId" = NULLIF(current_setting(''app.current_workspace_id'', true), '''')::uuid) WITH CHECK ("organisationId" = NULLIF(current_setting(''app.current_organisation_id'', true), '''')::uuid AND "workspaceId" = NULLIF(current_setting(''app.current_workspace_id'', true), '''')::uuid)',
      table_name || '_tenant_isolation',
      table_name
    );
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);
  END LOOP;
END
$$;
