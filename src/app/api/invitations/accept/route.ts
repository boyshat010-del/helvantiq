import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/tokens";

const acceptSchema = z.object({
  token: z.string().min(20).max(100),
  name: z.string().trim().min(2).max(100).optional(),
  password: z.string().min(8).max(72).optional(),
});

export async function POST(request: Request) {
  const parsed = acceptSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid invitation" }, { status: 400 });
  }
  const invitation = await prisma.workspaceInvitation.findUnique({
    where: { tokenHash: hashToken(parsed.data.token) },
  });
  if (
    !invitation ||
    invitation.status !== "pending" ||
    invitation.expiresAt <= new Date()
  ) {
    return NextResponse.json(
      { error: "Invitation is invalid or expired" },
      { status: 400 },
    );
  }

  let user = await prisma.user.findUnique({
    where: { email: invitation.email },
  });
  if (!user) {
    if (!parsed.data.name || !parsed.data.password) {
      return NextResponse.json(
        { error: "Name and password are required for a new account" },
        { status: 400 },
      );
    }
    user = await prisma.user.create({
      data: {
        organisationId: invitation.organisationId,
        email: invitation.email,
        passwordHash: await bcrypt.hash(parsed.data.password, 12),
        name: parsed.data.name,
        emailVerifiedAt: new Date(),
      },
    });
  }

  await prisma.$transaction([
    prisma.membership.upsert({
      where: {
        workspaceId_userId: {
          workspaceId: invitation.workspaceId,
          userId: user.id,
        },
      },
      update: {
        roleKey: invitation.roleKey,
        status: "active",
      },
      create: {
        organisationId: invitation.organisationId,
        workspaceId: invitation.workspaceId,
        userId: user.id,
        roleKey: invitation.roleKey,
      },
    }),
    prisma.workspaceInvitation.update({
      where: { id: invitation.id },
      data: {
        status: "accepted",
        acceptedAt: new Date(),
      },
    }),
    prisma.auditEvent.create({
      data: {
        organisationId: invitation.organisationId,
        workspaceId: invitation.workspaceId,
        actorId: user.id,
        action: "workspace.invitation_accepted",
        resource: "workspace_invitation",
        resourceId: invitation.id,
        metadata: { roleKey: invitation.roleKey },
      },
    }),
  ]);

  await createSession({
    sub: user.id,
    organisationId: invitation.organisationId,
    workspaceId: invitation.workspaceId,
    roleKey: invitation.roleKey,
    name: user.name,
  });

  return NextResponse.json({ ok: true });
}
