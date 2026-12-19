import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getModule } from "@/lib/modules";
import { prisma } from "@/lib/prisma";

const updateRecordSchema = z
  .object({
    name: z.string().trim().min(2).max(150).optional(),
    summary: z.string().trim().max(500).optional(),
    recordType: z.string().trim().min(2).max(50).optional(),
    status: z.enum(["active", "review", "archived"]).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export async function PATCH(
  request: Request,
  context: { params: Promise<{ module: string; record: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.roleKey !== "owner") {
    return NextResponse.json({ error: "Insufficient permission" }, { status: 403 });
  }

  const { module, record } = await context.params;
  if (!getModule(module)) {
    return NextResponse.json({ error: "Module not found" }, { status: 404 });
  }

  const parsed = updateRecordSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid record data" }, { status: 400 });
  }

  const scope = {
    id: record,
    organisationId: session.organisationId,
    workspaceId: session.workspaceId,
    moduleKey: module,
  };
  const existing = await prisma.moduleRecord.findFirst({
    where: scope,
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Record not found" }, { status: 404 });
  }

  const updated = await prisma.moduleRecord.update({
    where: { id: record },
    data: parsed.data,
    select: {
      id: true,
      name: true,
      summary: true,
      status: true,
      recordType: true,
    },
  });

  await prisma.auditEvent.create({
    data: {
      organisationId: session.organisationId,
      workspaceId: session.workspaceId,
      actorId: session.sub,
      action: "module_record.update",
      resource: module,
      resourceId: record,
      metadata: { fields: Object.keys(parsed.data) },
    },
  });

  return NextResponse.json({ record: updated });
}
