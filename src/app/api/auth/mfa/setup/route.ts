import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  createMfaEnrollment,
  createRecoveryCodes,
  encryptMfaSecret,
  hashRecoveryCode,
} from "@/lib/mfa";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { id: session.sub } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  if (user.mfaEnabled) {
    return NextResponse.json({ error: "MFA is already enabled" }, { status: 409 });
  }

  const enrollment = createMfaEnrollment(user.email);
  const recoveryCodes = createRecoveryCodes();
  await prisma.user.update({
    where: { id: user.id },
    data: {
      mfaSecretEncrypted: encryptMfaSecret(enrollment.secret),
      mfaRecoveryCodes: recoveryCodes.map(hashRecoveryCode),
      mfaEnabled: false,
      mfaEnabledAt: null,
    },
  });

  return NextResponse.json({
    secret: enrollment.secret,
    uri: enrollment.uri,
    recoveryCodes,
  });
}
