import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const searchSchema = z.object({
  q: z.string().trim().min(2).max(100),
});

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const url = new URL(request.url);
  const parsed = searchSchema.safeParse({ q: url.searchParams.get("q") });
  if (!parsed.success) {
    return NextResponse.json({ results: [] });
  }

  const scope = {
    organisationId: session.organisationId,
    workspaceId: session.workspaceId,
  };
  const [records, programmes, tasks] = await Promise.all([
    prisma.moduleRecord.findMany({
      where: {
        ...scope,
        name: { contains: parsed.data.q, mode: "insensitive" },
      },
      take: 6,
      select: {
        id: true,
        moduleKey: true,
        name: true,
        summary: true,
      },
    }),
    prisma.programme.findMany({
      where: {
        ...scope,
        name: { contains: parsed.data.q, mode: "insensitive" },
      },
      take: 4,
      select: {
        id: true,
        name: true,
        code: true,
      },
    }),
    prisma.task.findMany({
      where: {
        ...scope,
        title: { contains: parsed.data.q, mode: "insensitive" },
      },
      take: 4,
      select: {
        id: true,
        title: true,
        status: true,
      },
    }),
  ]);

  return NextResponse.json({
    results: [
      ...records.map((record) => ({
        id: record.id,
        kind: "record",
        title: record.name,
        detail: record.summary ?? record.moduleKey,
        href: `/${record.moduleKey}`,
      })),
      ...programmes.map((programme) => ({
        id: programme.id,
        kind: "programme",
        title: programme.name,
        detail: programme.code,
        href: "/programmes",
      })),
      ...tasks.map((task) => ({
        id: task.id,
        kind: "task",
        title: task.title,
        detail: task.status,
        href: "/tasks",
      })),
    ],
  });
}
