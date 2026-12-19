import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  clearPendingMfa,
  createPendingMfa,
  createSession,
  getPendingMfa,
} from "@/lib/auth";
import {
  consumeRecoveryCode,
  decryptMfaSecret,
  verifyMfaCode,
  verifyRecoveryCode,
} from "@/lib/mfa";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  code: z.string().trim().min(6).max(40).optional(),
});

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
  }

  const rate = await checkRateLimit(
    `login:${parsed.data.email.toLowerCase()}`,
    5,
    60,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Try again shortly." },
      { status: 429 },
    );
  }

  let user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
  });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  if (!user.emailVerifiedAt) {
    return NextResponse.json(
      { emailVerificationRequired: true },
      { status: 403 },
    );
  }

  if (parsed.data.code) {
    const pending = await getPendingMfa();
    if (!pending || pending.sub !== user.id) {
      return NextResponse.json(
        { error: "MFA session expired. Sign in again." },
        { status: 401 },
      );
    }
    if (!user.mfaEnabled || !user.mfaSecretEncrypted) {
      return NextResponse.json({ error: "MFA is unavailable" }, { status: 403 });
    }

    let valid = await verifyMfaCode(
      decryptMfaSecret(user.mfaSecretEncrypted),
      parsed.data.code,
    );
    if (!valid) {
      valid = verifyRecoveryCode(parsed.data.code, user.mfaRecoveryCodes);
    }
    if (!valid) {
      return NextResponse.json({ error: "Invalid MFA code" }, { status: 401 });
    }

    if (!/^\d{6}$/.test(parsed.data.code)) {
      const remaining = consumeRecoveryCode(
        parsed.data.code,
        user.mfaRecoveryCodes,
      );
      if (!remaining) {
        return NextResponse.json({ error: "Invalid recovery code" }, { status: 401 });
      }
      user = await prisma.user.update({
        where: { id: user.id },
        data: { mfaRecoveryCodes: remaining },
      });
    }

    await clearPendingMfa();
    await createSession({
      sub: pending.sub,
      organisationId: pending.organisationId,
      workspaceId: pending.workspaceId,
      roleKey: pending.roleKey,
      name: pending.name,
    });
    await prisma.auditEvent.create({
      data: {
        organisationId: pending.organisationId,
        workspaceId: pending.workspaceId,
        actorId: pending.sub,
        action: "auth.mfa_verified",
        resource: "session",
        metadata: { success: true },
      },
    });
    return NextResponse.json({ ok: true });
  }

  const membership = await prisma.membership.findFirst({
    where: {
      organisationId: user.organisationId,
      userId: user.id,
      status: "active",
    },
    orderBy: { createdAt: "asc" },
  });
  if (!membership) {
    return NextResponse.json({ error: "No active workspace" }, { status: 403 });
  }

  if (user.mfaEnabled) {
    await createPendingMfa({
      sub: user.id,
      organisationId: user.organisationId,
      workspaceId: membership.workspaceId,
      roleKey: membership.roleKey,
      name: user.name,
    });
    return NextResponse.json({ mfaRequired: true });
  }

  await createSession({
    sub: user.id,
    organisationId: user.organisationId,
    workspaceId: membership.workspaceId,
    roleKey: membership.roleKey,
    name: user.name,
  });

  await prisma.auditEvent.create({
    data: {
      organisationId: user.organisationId,
      workspaceId: membership.workspaceId,
      actorId: user.id,
      action: "auth.login",
      resource: "session",
      metadata: { success: true },
    },
  });

  return NextResponse.json({ ok: true });
}
