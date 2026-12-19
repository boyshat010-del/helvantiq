import { NextResponse } from "next/server";
import { z } from "zod";
import { sendPasswordResetEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { generateRawToken, hashToken } from "@/lib/tokens";
import { checkRateLimit } from "@/lib/rate-limit";

const requestSchema = z.object({
  email: z.string().email(),
});

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ ok: true });
  }
  const rate = await checkRateLimit(
    `password-reset:${parsed.data.email.toLowerCase()}`,
    3,
    900,
  );
  if (!rate.allowed) {
    return NextResponse.json({ ok: true });
  }
  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
  });
  if (user) {
    const token = generateRawToken();
    await prisma.emailToken.create({
      data: {
        organisationId: user.organisationId,
        userId: user.id,
        purpose: "password_reset",
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    });
    await sendPasswordResetEmail(user.email, token);
  }
  return NextResponse.json({ ok: true });
}
