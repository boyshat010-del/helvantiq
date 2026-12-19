export type ModuleDefinition = {
  key: string;
  label: string;
  description: string;
  accent: string;
};

export const modules: ModuleDefinition[] = [
  {
    key: "programmes",
    label: "Programme Management",
    description: "Plan programmes, projects, objectives, activities and milestones.",
    accent: "Programme",
  },
  {
    key: "community",
    label: "Community Coordination",
    description: "Coordinate locations, facilities, cases, referrals and follow-ups.",
    accent: "Community",
  },
  {
    key: "mel",
    label: "Monitoring, Evaluation & Learning",
    description: "Manage indicators, evidence submissions and learning records.",
    accent: "MEL",
  },
  {
    key: "research",
    label: "Research & Knowledge",
    description: "Organise research projects, outputs, policy and documents.",
    accent: "Knowledge",
  },
  {
    key: "ai",
    label: "HELVANTIQ AI",
    description: "Ask evidence-grounded organisational questions.",
    accent: "AI",
  },
  {
    key: "finance",
    label: "Finance & Resources",
    description: "Track budgets, expenditure, assets and resource requests.",
    accent: "Finance",
  },
  {
    key: "tasks",
    label: "Tasks & Accountability",
    description: "Assign decisions, owners, deadlines and implementation updates.",
    accent: "Tasks",
  },
  {
    key: "knowledge",
    label: "Reports & Knowledge",
    description: "Generate traceable reports and manage institutional knowledge.",
    accent: "Reporting",
  },
  {
    key: "people",
    label: "People & Governance",
    description: "Manage users, memberships, roles and governance records.",
    accent: "Governance",
  },
  {
    key: "settings",
    label: "Settings",
    description: "Configure workspace, retention and integration preferences.",
    accent: "Settings",
  },
];

export function getModule(key: string) {
  return modules.find((module) => module.key === key);
}
