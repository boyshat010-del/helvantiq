import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getModule } from "@/lib/modules";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ module: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { module } = await context.params;
  if (!getModule(module)) {
    return NextResponse.json({ error: "Module not found" }, { status: 404 });
  }

  const records = await prisma.moduleRecord.findMany({
    where: {
      organisationId: session.organisationId,
      workspaceId: session.workspaceId,
      moduleKey: module,
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      summary: true,
      status: true,
      recordType: true,
    },
  });

  return NextResponse.json({ records });
}

const createRecordSchema = z.object({
  name: z.string().trim().min(2).max(150),
  summary: z.string().trim().max(500).optional(),
  recordType: z.string().trim().min(2).max(50),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ module: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.roleKey !== "owner") {
    return NextResponse.json({ error: "Insufficient permission" }, { status: 403 });
  }

  const { module } = await context.params;
  if (!getModule(module)) {
    return NextResponse.json({ error: "Module not found" }, { status: 404 });
  }

  const parsed = createRecordSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid record data" }, { status: 400 });
  }

  const record = await prisma.moduleRecord.create({
    data: {
      organisationId: session.organisationId,
      workspaceId: session.workspaceId,
      moduleKey: module,
      recordType: parsed.data.recordType,
      name: parsed.data.name,
      summary: parsed.data.summary,
      data: { source: "application" },
      createdById: session.sub,
    },
  });

  await prisma.auditEvent.create({
    data: {
      organisationId: session.organisationId,
      workspaceId: session.workspaceId,
      actorId: session.sub,
      action: "module_record.create",
      resource: module,
      resourceId: record.id,
      metadata: { recordType: parsed.data.recordType },
    },
  });

  return NextResponse.json({ record }, { status: 201 });
}
