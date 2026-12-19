import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function AppShellWithContext({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  let context = {
    organisationName: "HELVANTIQ",
    workspaceName: "Workspace",
    userName: "Account",
    roleLabel: "Signed-in account",
  };

  if (session) {
    const [organisation, workspace, user] = await Promise.all([
      prisma.organisation.findUnique({
        where: { id: session.organisationId },
        select: { name: true },
      }),
      prisma.workspace.findUnique({
        where: { id: session.workspaceId },
        select: { name: true },
      }),
      prisma.user.findUnique({
        where: { id: session.sub },
        select: { name: true },
      }),
    ]);

    context = {
      organisationName: organisation?.name ?? "HELVANTIQ",
      workspaceName: workspace?.name ?? "Workspace",
      userName: user?.name ?? session.name,
      roleLabel:
        session.roleKey === "owner"
          ? "Organisation owner"
          : session.roleKey.replace(/[-_]/g, " "),
    };
  }

  return <AppShell context={context}>{children}</AppShell>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AppShellWithContext>{children}</AppShellWithContext>
    </Suspense>
  );
}
