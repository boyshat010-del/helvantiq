import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const scope = {
    organisationId: session.organisationId,
    workspaceId: session.workspaceId,
  };
  const [
    programmes,
    projects,
    indicators,
    tasks,
    alerts,
    budget,
    recentTasks,
    recentRecords,
    recentAudit,
  ] = await Promise.all([
    prisma.programme.count({ where: scope }),
    prisma.project.count({ where: scope }),
    prisma.indicatorSubmission.count({ where: scope }),
    prisma.task.count({ where: scope }),
    prisma.intelligenceAlert.count({ where: scope }),
    prisma.budget.aggregate({
      where: scope,
      _sum: { amount: true },
    }),
    prisma.task.findMany({
      where: scope,
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        dueAt: true,
        updatedAt: true,
      },
    }),
    prisma.moduleRecord.findMany({
      where: scope,
      orderBy: { updatedAt: "desc" },
      take: 6,
      select: {
        id: true,
        moduleKey: true,
        name: true,
        status: true,
        updatedAt: true,
      },
    }),
    prisma.auditEvent.findMany({
      where: scope,
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        action: true,
        resource: true,
        createdAt: true,
      },
    }),
  ]);

  return NextResponse.json({
    metrics: {
      programmes,
      projects,
      indicators,
      tasks,
      alerts,
      budget: budget._sum.amount?.toString() ?? "0",
    },
    recentTasks,
    recentRecords,
    recentAudit,
  });
}
