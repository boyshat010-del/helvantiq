import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/tokens";

const confirmSchema = z.object({
  token: z.string().min(20).max(100),
  password: z.string().min(8).max(72),
});

export async function POST(request: Request) {
  const parsed = confirmSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid reset details" }, { status: 400 });
  }
  const record = await prisma.emailToken.findUnique({
    where: { tokenHash: hashToken(parsed.data.token) },
  });
  if (
    !record ||
    record.purpose !== "password_reset" ||
    record.consumedAt ||
    record.expiresAt <= new Date()
  ) {
    return NextResponse.json(
      { error: "Reset link is invalid or expired" },
      { status: 400 },
    );
  }
  const membership = await prisma.membership.findFirst({
    where: {
      organisationId: record.organisationId,
      userId: record.userId,
      status: "active",
    },
    orderBy: { createdAt: "asc" },
    select: { workspaceId: true },
  });
  if (!membership) {
    return NextResponse.json({ error: "No active workspace" }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.emailToken.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    }),
    prisma.auditEvent.create({
      data: {
        organisationId: record.organisationId,
        workspaceId: membership.workspaceId,
        actorId: record.userId,
        action: "auth.password_reset",
        resource: "user",
        resourceId: record.userId,
        metadata: { success: true },
      },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
