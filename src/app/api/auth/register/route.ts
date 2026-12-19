import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sendVerificationEmail } from "@/lib/email";
import { generateRawToken, hashToken } from "@/lib/tokens";
import { prisma } from "@/lib/prisma";

const registerSchema = z.object({
  organisation: z.string().trim().min(2).max(100),
  name: z.string().trim().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(72),
});

export async function POST(request: Request) {
  const parsed = registerSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid registration data" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email } })) {
    return NextResponse.json({ error: "Email already registered" }, { status: 409 });
  }

  const slug = parsed.data.organisation
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!slug) {
    return NextResponse.json({ error: "Invalid organisation name" }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const result = await prisma.$transaction(async (tx) => {
    const organisation = await tx.organisation.create({
      data: { name: parsed.data.organisation, slug },
    });
    const workspace = await tx.workspace.create({
      data: {
        organisationId: organisation.id,
        name: "Main workspace",
        slug: "main",
      },
    });
    const user = await tx.user.create({
      data: {
        organisationId: organisation.id,
        email,
        passwordHash,
        name: parsed.data.name,
      },
    });
    await tx.membership.create({
      data: {
        organisationId: organisation.id,
        workspaceId: workspace.id,
        userId: user.id,
        roleKey: "owner",
      },
    });
    await tx.role.create({
      data: {
        organisationId: organisation.id,
        workspaceId: workspace.id,
        key: "owner",
        name: "Organisation owner",
      },
    });
    await tx.permission.createMany({
      data: ["programmes", "community", "mel", "research", "ai", "finance", "tasks", "knowledge", "people", "settings"].map(
        (resource) => ({
          organisationId: organisation.id,
          workspaceId: workspace.id,
          roleKey: "owner",
          resource,
          action: "manage",
        }),
      ),
    });
    const verificationToken = generateRawToken();
    await tx.emailToken.create({
      data: {
        organisationId: organisation.id,
        userId: user.id,
        purpose: "email_verification",
        tokenHash: hashToken(verificationToken),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    await tx.auditEvent.create({
      data: {
        organisationId: organisation.id,
        workspaceId: workspace.id,
        actorId: user.id,
        action: "organisation.register",
        resource: "organisation",
        resourceId: organisation.id,
        metadata: { registration: "secure" },
      },
    });

    return { organisation, workspace, user, verificationToken };
  });

  await sendVerificationEmail(email, result.verificationToken);

  return NextResponse.json(
    { verificationRequired: true, email },
    { status: 201 },
  );
}
