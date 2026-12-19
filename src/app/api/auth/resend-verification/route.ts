import { NextResponse } from "next/server";
import { z } from "zod";
import { sendVerificationEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { generateRawToken, hashToken } from "@/lib/tokens";

const resendSchema = z.object({
  email: z.string().email(),
});

export async function POST(request: Request) {
  const parsed = resendSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ ok: true });
  }
  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
  });
  if (user && !user.emailVerifiedAt) {
    const token = generateRawToken();
    await prisma.emailToken.create({
      data: {
        organisationId: user.organisationId,
        userId: user.id,
        purpose: "email_verification",
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    await sendVerificationEmail(user.email, token);
  }
  return NextResponse.json({ ok: true });
}
