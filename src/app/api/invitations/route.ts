import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { sendWorkspaceInvitation } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { generateRawToken, hashToken } from "@/lib/tokens";

const inviteSchema = z.object({
  email: z.string().email(),
  roleKey: z.enum(["member", "reviewer"]),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.roleKey !== "owner") {
    return NextResponse.json({ error: "Insufficient permission" }, { status: 403 });
  }
  const parsed = inviteSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid invitation" }, { status: 400 });
  }

  const [organisation, workspace] = await Promise.all([
    prisma.organisation.findUnique({
      where: { id: session.organisationId },
      select: { name: true },
    }),
    prisma.workspace.findUnique({
      where: { id: session.workspaceId },
      select: { id: true },
    }),
  ]);
  if (!organisation || !workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const token = generateRawToken();
  await prisma.workspaceInvitation.upsert({
    where: {
      workspaceId_email_status: {
        workspaceId: session.workspaceId,
        email: parsed.data.email.toLowerCase(),
        status: "pending",
      },
    },
    update: {
      roleKey: parsed.data.roleKey,
      tokenHash: hashToken(token),
      invitedById: session.sub,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
    create: {
      organisationId: session.organisationId,
      workspaceId: session.workspaceId,
      email: parsed.data.email.toLowerCase(),
      roleKey: parsed.data.roleKey,
      tokenHash: hashToken(token),
      invitedById: session.sub,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });
  await sendWorkspaceInvitation(
    parsed.data.email.toLowerCase(),
    token,
    organisation.name,
  );

  await prisma.auditEvent.create({
    data: {
      organisationId: session.organisationId,
      workspaceId: session.workspaceId,
      actorId: session.sub,
      action: "workspace.invitation_sent",
      resource: "workspace_invitation",
      metadata: {
        email: parsed.data.email.toLowerCase(),
        roleKey: parsed.data.roleKey,
      },
    },
  });

  return NextResponse.json({ ok: true });
}
