"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  CheckCircle2,
  CircleDollarSign,
  ClipboardCheck,
  Database,
  FileStack,
  LoaderCircle,
  Sparkles,
  Users,
} from "lucide-react";

type DashboardData = {
  metrics: {
    programmes: number;
    projects: number;
    indicators: number;
    tasks: number;
    alerts: number;
    budget: string;
  };
  recentTasks: Array<{
    id: string;
    title: string;
    status: string;
    priority: string;
    dueAt: string | null;
    updatedAt: string;
  }>;
  recentRecords: Array<{
    id: string;
    moduleKey: string;
    name: string;
    status: string;
    updatedAt: string;
  }>;
  recentAudit: Array<{
    id: string;
    action: string;
    resource: string;
    createdAt: string;
  }>;
};

const metricConfig = [
  {
    key: "programmes",
    label: "Active programmes",
    icon: BriefcaseBusiness,
    accent: "#167a5b",
    tint: "#e5efe8",
  },
  {
    key: "projects",
    label: "Active projects",
    icon: FileStack,
    accent: "#2f6f8f",
    tint: "#e8f2f7",
  },
  {
    key: "indicators",
    label: "Indicator submissions",
    icon: BarChart3,
    accent: "#a77b24",
    tint: "#f7efd9",
  },
  {
    key: "tasks",
    label: "Open tasks",
    icon: ClipboardCheck,
    accent: "#6f63a8",
    tint: "#eeeafa",
  },
  {
    key: "alerts",
    label: "Intelligence alerts",
    icon: AlertCircle,
    accent: "#c15c45",
    tint: "#faece8",
  },
  {
    key: "budget",
    label: "Budget total",
    icon: CircleDollarSign,
    accent: "#167a5b",
    tint: "#e5efe8",
  },
] as const;

const evidenceColors = [
  { accent: "#167a5b", tint: "#e5efe8" },
  { accent: "#2f6f8f", tint: "#e8f2f7" },
  { accent: "#6f63a8", tint: "#eeeafa" },
  { accent: "#a77b24", tint: "#f7efd9" },
] as const;

function relativeTime(value: string) {
  const elapsed = Date.now() - new Date(value).getTime();
  const minutes = Math.max(1, Math.round(elapsed / 60000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/dashboard")
      .then(async (response) => {
        if (!response.ok) throw new Error(await response.text());
        return response.json();
      })
      .then(setData)
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Unable to load dashboard"),
      );
  }, []);

  if (error) {
    return (
      <div className="grid min-h-[70vh] place-items-center p-8">
        <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="grid min-h-[70vh] place-items-center">
        <LoaderCircle className="animate-spin text-[#167a5b]" />
      </div>
    );
  }

  const portfolio = [
    { label: "Programmes", value: data.metrics.programmes, color: "#103d32" },
    { label: "Projects", value: data.metrics.projects, color: "#167a5b" },
    { label: "Indicators", value: data.metrics.indicators, color: "#c6a45b" },
  ];
  const maxPortfolio = Math.max(...portfolio.map((item) => item.value), 1);

  return (
    <div className="mx-auto max-w-[1500px] p-6 lg:p-10">
      <section
        className="relative mb-8 overflow-hidden rounded-[28px] p-7 text-white shadow-lg sm:p-9"
        style={{
          backgroundImage:
            "linear-gradient(120deg, #103d32 0%, #0f4b3d 58%, #167a5b 130%)",
        }}
      >
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border-[54px] border-white/5" />
        <div className="absolute -bottom-20 right-32 h-48 w-48 rounded-full bg-[#167a5b]/30 blur-2xl" />
        <div className="relative flex flex-col gap-7 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#c6a45b] shadow-[0_0_0_4px_rgba(198,164,91,.18)]" />
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c6a45b]">
                Executive command centre
              </p>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Programme performance
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/70">
              A live, authorised view of your institutional portfolio, evidence and
              accountabilities.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/ai"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#103d32] hover:bg-[#e5efe8]"
            >
              <Sparkles size={17} />
              Ask HELVANTIQ AI
            </Link>
            <Link
              href="/programmes"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/15"
            >
              Explore programmes
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metricConfig.map((metric) => {
          const Icon = metric.icon;
          const value = data.metrics[metric.key];
          const display =
            metric.key === "budget"
              ? new Intl.NumberFormat("en", {
                  notation: "compact",
                  maximumFractionDigits: 1,
                }).format(Number(value))
              : value;
          return (
            <article
              key={metric.key}
              className="group rounded-2xl border p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              style={{
                borderColor: `${metric.accent}35`,
                backgroundImage: `linear-gradient(145deg, ${metric.tint} 0%, #ffffff 72%)`,
              }}
            >
              <div className="flex items-start justify-between">
                <div
                  className="grid h-11 w-11 place-items-center rounded-xl"
                  style={{ backgroundColor: metric.tint, color: metric.accent }}
                >
                  <Icon size={20} />
                </div>
                <span
                  className="rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider"
                  style={{ backgroundColor: metric.tint, color: metric.accent }}
                >
                  Live
                </span>
              </div>
              <p className="mt-5 text-sm text-[#61706b]">{metric.label}</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-[#202b28]">
                {display}
              </p>
            </article>
          );
        })}
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <article className="rounded-2xl border border-[#dce7e1] bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-semibold">Portfolio composition</h2>
              <p className="mt-1 text-sm text-[#61706b]">
                Current authorised records across the workspace
              </p>
            </div>
            <Database size={20} className="text-[#167a5b]" />
          </div>
          <div className="mt-8 space-y-6">
            {portfolio.map((item) => (
              <div key={item.label}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium">{item.label}</span>
                  <span className="font-semibold text-[#103d32]">{item.value}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#edf2ef]">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.max((item.value / maxPortfolio) * 100, item.value ? 8 : 0)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-2xl border border-[#dce7e1] bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-semibold">Evidence-to-action</h2>
              <p className="mt-1 text-sm text-[#61706b]">
                Distinct evidence types preserve accountability
              </p>
            </div>
            <CheckCircle2 size={20} className="text-[#167a5b]" />
          </div>
          <div className="mt-6 space-y-3">
            {[
              ["Verified facts", "Source-linked records"],
              ["Calculated metrics", "Traceable calculations"],
              ["AI interpretations", "Clearly labelled analysis"],
              ["Human decisions", "Authorised approvals"],
            ].map(([title, detail], index) => (
              <div
                key={title}
                className="flex items-center gap-3 rounded-xl p-3"
                style={{ backgroundColor: evidenceColors[index].tint }}
              >
                <span
                  className="grid h-8 w-8 place-items-center rounded-lg text-xs font-semibold"
                  style={{
                    backgroundColor: evidenceColors[index].accent,
                    color: "#ffffff",
                  }}
                >
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-medium">{title}</p>
                  <p className="text-xs text-[#61706b]">{detail}</p>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr_1fr]">
        <article className="rounded-2xl border border-[#dce7e1] bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-semibold">Recent tasks</h2>
            <Link href="/tasks" className="text-xs font-semibold text-[#167a5b]">
              View all
            </Link>
          </div>
          <div className="space-y-2">
            {data.recentTasks.length === 0 && (
              <p className="py-8 text-center text-sm text-[#61706b]">No tasks yet.</p>
            )}
            {data.recentTasks.map((task) => (
              <div key={task.id} className="rounded-xl border border-[#edf2ef] p-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium">{task.title}</p>
                  <span className="rounded-full bg-[#e5efe8] px-2 py-1 text-[10px] font-semibold capitalize text-[#103d32]">
                    {task.status}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#61706b]">
                  {task.priority} priority · {relativeTime(task.updatedAt)}
                </p>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-2xl border border-[#dce7e1] bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-semibold">Workspace records</h2>
            <Users size={18} className="text-[#167a5b]" />
          </div>
          <div className="space-y-2">
            {data.recentRecords.length === 0 && (
              <p className="py-8 text-center text-sm text-[#61706b]">No records yet.</p>
            )}
            {data.recentRecords.map((record) => (
              <Link
                key={record.id}
                href={`/${record.moduleKey}`}
                className="flex items-center justify-between rounded-xl border border-[#edf2ef] p-3 hover:bg-[#f7f8f5]"
              >
                <div>
                  <p className="text-sm font-medium">{record.name}</p>
                  <p className="mt-1 text-xs capitalize text-[#61706b]">
                    {record.moduleKey} · {relativeTime(record.updatedAt)}
                  </p>
                </div>
                <ArrowRight size={16} className="text-[#167a5b]" />
              </Link>
            ))}
          </div>
        </article>

        <article className="rounded-2xl border border-[#dce7e1] bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-semibold">Workspace activity</h2>
            <span className="h-2 w-2 rounded-full bg-[#167a5b]" />
          </div>
          <div className="space-y-4">
            {data.recentAudit.length === 0 && (
              <p className="py-8 text-center text-sm text-[#61706b]">No activity yet.</p>
            )}
            {data.recentAudit.map((event) => (
              <div key={event.id} className="flex gap-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#c6a45b]" />
                <div>
                  <p className="text-sm font-medium">{event.action.replaceAll(".", " ")}</p>
                  <p className="mt-1 text-xs capitalize text-[#61706b]">
                    {event.resource} · {relativeTime(event.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
