import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { decryptMfaSecret, verifyMfaCode } from "@/lib/mfa";
import { prisma } from "@/lib/prisma";

const confirmSchema = z.object({
  code: z.string().regex(/^\d{6}$/),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const parsed = confirmSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid MFA code" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: session.sub } });
  if (!user?.mfaSecretEncrypted) {
    return NextResponse.json({ error: "MFA setup not started" }, { status: 409 });
  }
  if (
    !(await verifyMfaCode(
      decryptMfaSecret(user.mfaSecretEncrypted),
      parsed.data.code,
    ))
  ) {
    return NextResponse.json({ error: "Invalid MFA code" }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      mfaEnabled: true,
      mfaEnabledAt: new Date(),
    },
  });
  await prisma.auditEvent.create({
    data: {
      organisationId: session.organisationId,
      workspaceId: session.workspaceId,
      actorId: session.sub,
      action: "auth.mfa_enabled",
      resource: "user",
      resourceId: user.id,
      metadata: { method: "totp" },
    },
  });

  return NextResponse.json({ ok: true });
}
