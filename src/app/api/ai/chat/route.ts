import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getAIProvider, type EvidenceItem } from "@/lib/ai";
import { prisma } from "@/lib/prisma";

const chatSchema = z.object({
  question: z.string().trim().min(3).max(1000),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const parsed = chatSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid question" }, { status: 400 });
  }
  if (process.env.AI_DATA_PROCESSING_APPROVED !== "true") {
    return NextResponse.json(
      { error: "External AI processing is not approved for this workspace" },
      { status: 403 },
    );
  }

  const scope = {
    organisationId: session.organisationId,
    workspaceId: session.workspaceId,
  };
  const [records, programmes, tasks, indicators, alerts] = await Promise.all([
    prisma.moduleRecord.findMany({
      where: scope,
      take: 40,
      select: {
        id: true,
        moduleKey: true,
        name: true,
        summary: true,
        status: true,
      },
    }),
    prisma.programme.findMany({
      where: scope,
      take: 20,
      select: { id: true, name: true, code: true, status: true, summary: true },
    }),
    prisma.task.findMany({
      where: scope,
      take: 30,
      select: { id: true, title: true, status: true, priority: true, dueAt: true },
    }),
    prisma.indicatorSubmission.findMany({
      where: scope,
      take: 40,
      select: {
        id: true,
        reportingPeriod: true,
        value: true,
        status: true,
        source: true,
      },
    }),
    prisma.intelligenceAlert.findMany({
      where: scope,
      take: 20,
      select: { id: true, title: true, severity: true, status: true, evidence: true },
    }),
  ]);

  const evidence: EvidenceItem[] = [
    ...records.map((record) => ({
      resource: "module_record",
      resourceId: record.id,
      label: record.name,
      data: {
        module: record.moduleKey,
        summary: record.summary,
        status: record.status,
      },
    })),
    ...programmes.map((programme) => ({
      resource: "programme",
      resourceId: programme.id,
      label: programme.name,
      data: {
        code: programme.code,
        status: programme.status,
        summary: programme.summary,
      },
    })),
    ...tasks.map((task) => ({
      resource: "task",
      resourceId: task.id,
      label: task.title,
      data: {
        status: task.status,
        priority: task.priority,
        dueAt: task.dueAt,
      },
    })),
    ...indicators.map((indicator) => ({
      resource: "indicator_submission",
      resourceId: indicator.id,
      label: `Indicator submission ${indicator.reportingPeriod}`,
      data: {
        value: indicator.value.toString(),
        status: indicator.status,
        source: indicator.source,
      },
    })),
    ...alerts.map((alert) => ({
      resource: "intelligence_alert",
      resourceId: alert.id,
      label: alert.title,
      data: {
        severity: alert.severity,
        status: alert.status,
        evidence: alert.evidence,
      },
    })),
  ];

  const result = await getAIProvider().answer(parsed.data.question, evidence);
  const conversation = await prisma.aIConversation.create({
    data: {
      organisationId: session.organisationId,
      workspaceId: session.workspaceId,
      title: parsed.data.question.slice(0, 80),
      provider: "openai",
      createdById: session.sub,
    },
  });
  const userMessage = await prisma.aIMessage.create({
    data: {
      organisationId: session.organisationId,
      workspaceId: session.workspaceId,
      conversationId: conversation.id,
      role: "user",
      content: parsed.data.question,
      evidence: [],
    },
  });
  const assistantMessage = await prisma.aIMessage.create({
    data: {
      organisationId: session.organisationId,
      workspaceId: session.workspaceId,
      conversationId: conversation.id,
      role: "assistant",
      content: result.answer,
      evidence: evidence
        .filter((item) => result.evidenceIds.includes(item.resourceId))
        .map((item) => ({
          resource: item.resource,
          resourceId: item.resourceId,
          label: item.label,
        })),
    },
  });
  const references = evidence.filter((item) =>
    result.evidenceIds.includes(item.resourceId),
  );
  if (references.length > 0) {
    await prisma.aIEvidenceReference.createMany({
      data: references.map((item) => ({
        organisationId: session.organisationId,
        workspaceId: session.workspaceId,
        messageId: assistantMessage.id,
        resource: item.resource,
        resourceId: item.resourceId,
        label: item.label,
      })),
    });
  }

  return NextResponse.json({
    answer: result.answer,
    evidence: references.map((item) => ({
      resource: item.resource,
      resourceId: item.resourceId,
      label: item.label,
    })),
    conversationId: conversation.id,
    userMessageId: userMessage.id,
  });
}
