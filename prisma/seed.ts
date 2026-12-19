import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  }),
});

async function main() {
  const password = process.env.DEMO_PASSWORD ?? "Demo123!";
  const passwordHash = await bcrypt.hash(password, 12);

  const organisation = await prisma.organisation.upsert({
    where: { slug: "helvantiq-demo" },
    update: { name: "HELVANTIQ Synthetic Demo" },
    create: { name: "HELVANTIQ Synthetic Demo", slug: "helvantiq-demo" },
  });
  const workspace = await prisma.workspace.upsert({
    where: {
      organisationId_slug: {
        organisationId: organisation.id,
        slug: "main",
      },
    },
    update: { name: "Main workspace" },
    create: {
      organisationId: organisation.id,
      name: "Main workspace",
      slug: "main",
    },
  });
  const user = await prisma.user.upsert({
    where: { email: "admin@helvantiq.demo" },
    update: { name: "Demo Administrator", passwordHash },
    create: {
      organisationId: organisation.id,
      email: "admin@helvantiq.demo",
      passwordHash,
      name: "Demo Administrator",
      emailVerifiedAt: new Date(),
    },
  });
  await prisma.membership.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: workspace.id,
        userId: user.id,
      },
    },
    update: { roleKey: "owner", status: "active" },
    create: {
      organisationId: organisation.id,
      workspaceId: workspace.id,
      userId: user.id,
      roleKey: "owner",
    },
  });
  await prisma.role.upsert({
    where: {
      workspaceId_key: {
        workspaceId: workspace.id,
        key: "owner",
      },
    },
    update: { name: "Organisation owner" },
    create: {
      organisationId: organisation.id,
      workspaceId: workspace.id,
      key: "owner",
      name: "Organisation owner",
    },
  });

  const programme = await prisma.programme.upsert({
    where: {
      workspaceId_code: {
        workspaceId: workspace.id,
        code: "SYN-PROG-001",
      },
    },
    update: {
      name: "Synthetic Community Health Programme",
      summary: "Demonstration programme using synthetic records only.",
    },
    create: {
      organisationId: organisation.id,
      workspaceId: workspace.id,
      code: "SYN-PROG-001",
      name: "Synthetic Community Health Programme",
      summary: "Demonstration programme using synthetic records only.",
      createdById: user.id,
    },
  });
  await prisma.project.upsert({
    where: {
      workspaceId_code: {
        workspaceId: workspace.id,
        code: "SYN-PROJ-001",
      },
    },
    update: { name: "Synthetic Facility Coordination Project" },
    create: {
      organisationId: organisation.id,
      workspaceId: workspace.id,
      programmeId: programme.id,
      code: "SYN-PROJ-001",
      name: "Synthetic Facility Coordination Project",
      createdById: user.id,
    },
  });

  const indicator = await prisma.indicatorDefinition.upsert({
    where: {
      workspaceId_code: {
        workspaceId: workspace.id,
        code: "SYN-IND-001",
      },
    },
    update: { name: "Synthetic referral completion rate" },
    create: {
      organisationId: organisation.id,
      workspaceId: workspace.id,
      code: "SYN-IND-001",
      name: "Synthetic referral completion rate",
      unit: "percent",
      calculation: {
        numerator: "completed referrals",
        denominator: "all referrals",
      },
    },
  });
  await prisma.indicatorSubmission.upsert({
    where: {
      workspaceId_indicatorId_reportingPeriod: {
        workspaceId: workspace.id,
        indicatorId: indicator.id,
        reportingPeriod: "2026-Q4",
      },
    },
    update: { value: 78 },
    create: {
      organisationId: organisation.id,
      workspaceId: workspace.id,
      indicatorId: indicator.id,
      reportingPeriod: "2026-Q4",
      value: 78,
      status: "validated",
      source: { provenance: "Synthetic seed data", externalId: "SYN-001" },
      createdById: user.id,
    },
  });

  await prisma.task.upsert({
    where: { id: "00000000-0000-4000-8000-000000000001" },
    update: { title: "Review synthetic programme performance" },
    create: {
      id: "00000000-0000-4000-8000-000000000001",
      organisationId: organisation.id,
      workspaceId: workspace.id,
      title: "Review synthetic programme performance",
      status: "open",
      priority: "high",
      createdById: user.id,
    },
  });

  await prisma.moduleRecord.deleteMany({
    where: {
      organisationId: organisation.id,
      workspaceId: workspace.id,
    },
  });

  const moduleNames: Record<string, string[]> = {
    programmes: ["Synthetic programme portfolio"],
    community: ["Synthetic community coordination case"],
    mel: ["Synthetic indicator review"],
    research: ["Synthetic evidence synthesis"],
    ai: ["Synthetic evidence-grounded question"],
    finance: ["Synthetic budget review"],
    tasks: ["Synthetic accountability action"],
    knowledge: ["Synthetic executive report"],
    people: ["Synthetic governance review"],
    settings: ["Synthetic workspace configuration"],
  };

  for (const [moduleKey, names] of Object.entries(moduleNames)) {
    for (const name of names) {
      await prisma.moduleRecord.create({
        data: {
          organisationId: organisation.id,
          workspaceId: workspace.id,
          moduleKey,
          recordType: "demo",
          name,
          summary: "Synthetic demonstration record.",
          data: { synthetic: true },
          createdById: user.id,
        },
      });
    }
  }

  console.log("HELVANTIQ synthetic demo data seeded.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
