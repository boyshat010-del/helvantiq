import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const sourceSchema = z.string().regex(/^[a-z0-9-]{2,50}$/);
const workspaceSchema = z.string().uuid();

function verifySignature(raw: string, signature: string, secret: string) {
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  const supplied = signature.replace(/^sha256=/, "");
  const expectedBuffer = Buffer.from(expected, "hex");
  const suppliedBuffer = Buffer.from(supplied, "hex");
  return (
    expectedBuffer.length === suppliedBuffer.length &&
    timingSafeEqual(expectedBuffer, suppliedBuffer)
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ source: string }> },
) {
  const { source } = await context.params;
  const sourceParsed = sourceSchema.safeParse(source);
  const url = new URL(request.url);
  const workspaceParsed = workspaceSchema.safeParse(
    url.searchParams.get("workspaceId"),
  );
  if (!sourceParsed.success || !workspaceParsed.success) {
    return NextResponse.json({ error: "Invalid webhook endpoint" }, { status: 400 });
  }

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceParsed.data },
    select: { organisationId: true },
  });
  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }
  const connection = await prisma.integrationConnection.findFirst({
    where: {
      organisationId: workspace.organisationId,
      workspaceId: workspaceParsed.data,
      adapter: sourceParsed.data,
      status: "active",
    },
    select: { config: true },
  });
  if (!connection) {
    return NextResponse.json(
      { error: "Webhook connection is not active" },
      { status: 404 },
    );
  }

  const config =
    typeof connection.config === "object" &&
    connection.config !== null &&
    !Array.isArray(connection.config)
      ? connection.config
      : {};
  const secret =
    typeof config.webhookSecret === "string"
      ? config.webhookSecret
      : process.env.WEBHOOK_SHARED_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "Webhook secret is not configured" },
      { status: 503 },
    );
  }

  const raw = await request.text();
  const signature = request.headers.get("x-helvantiq-signature") ?? "";
  if (!verifySignature(raw, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
  const payloadObject: Record<string, unknown> | null =
    typeof payload === "object" && payload !== null && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : null;
  const externalId =
    request.headers.get("x-helvantiq-id") ??
    (payloadObject && typeof payloadObject.id === "string"
      ? payloadObject.id
      : null);
  if (!externalId || externalId.length > 200) {
    return NextResponse.json(
      { error: "External event ID is required" },
      { status: 400 },
    );
  }

  const existing = await prisma.webhookEvent.findUnique({
    where: {
      organisationId_workspaceId_source_externalId: {
        organisationId: workspace.organisationId,
        workspaceId: workspaceParsed.data,
        source: sourceParsed.data,
        externalId,
      },
    },
  });
  if (existing) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const event = await prisma.webhookEvent.create({
    data: {
      organisationId: workspace.organisationId,
      workspaceId: workspaceParsed.data,
      source: sourceParsed.data,
      externalId,
      payload: payload as object,
      status: "received",
    },
  });
  await prisma.webhookEvent.update({
    where: { id: event.id },
    data: { status: "processed", processedAt: new Date() },
  });
  await prisma.auditEvent.create({
    data: {
      organisationId: workspace.organisationId,
      workspaceId: workspaceParsed.data,
      action: "webhook.processed",
      resource: "webhook_event",
      resourceId: event.id,
      metadata: { source: sourceParsed.data, externalId },
    },
  });

  return NextResponse.json({ ok: true, duplicate: false }, { status: 202 });
}
