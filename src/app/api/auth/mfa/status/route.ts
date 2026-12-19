import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { mfaEnabled: true, mfaEnabledAt: true },
  });
  return NextResponse.json({
    enabled: user?.mfaEnabled ?? false,
    enabledAt: user?.mfaEnabledAt,
  });
}
