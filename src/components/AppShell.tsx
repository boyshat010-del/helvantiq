"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  BrainCircuit,
  BookOpen,
  Bot,
  ChevronRight,
  CircleDollarSign,
  ClipboardCheck,
  ChevronDown,
  FolderKanban,
  Home,
  Landmark,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { CommandPalette } from "@/components/CommandPalette";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/programmes", label: "Programmes", icon: FolderKanban },
  { href: "/community", label: "Community", icon: Users },
  { href: "/mel", label: "MEL", icon: BarChart3 },
  { href: "/research", label: "Research", icon: BookOpen },
  { href: "/ai", label: "HELVANTIQ AI", icon: Bot },
  { href: "/finance", label: "Finance", icon: CircleDollarSign },
  { href: "/tasks", label: "Tasks", icon: ClipboardCheck },
  { href: "/knowledge", label: "Knowledge", icon: Landmark },
  { href: "/people", label: "People", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

type AppShellContext = {
  organisationName: string;
  workspaceName: string;
  userName: string;
  roleLabel: string;
};

export function AppShell({
  children,
  context,
}: {
  children: React.ReactNode;
  context: AppShellContext;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const initials = context.userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f7f8f5] text-[#202b28]">
      <button
        aria-label="Open navigation"
        className="fixed left-4 top-4 z-50 rounded-lg bg-[#103d32] p-2 text-white lg:hidden"
        onClick={() => setOpen(true)}
      >
        <Menu size={22} />
      </button>

      {open && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[270px] bg-[#103d32] text-white transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between px-6">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[#103d32]">
              <BrainCircuit size={24} />
            </div>
            <div>
              <p className="text-lg font-semibold">HELVANTIQ</p>
              <p className="text-[10px] uppercase tracking-[0.16em] text-white/60">
                Intelligence & operations
              </p>
            </div>
          </Link>
          <button
            aria-label="Close navigation"
            className="lg:hidden"
            onClick={() => setOpen(false)}
          >
            <X size={22} />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-4">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                  active
                    ? "bg-[#167a5b] text-white"
                    : "text-white/72 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={18} />
                {item.label}
                {active && <ChevronRight className="ml-auto" size={16} />}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="lg:pl-[270px]">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#dce7e1] bg-white/90 px-6 backdrop-blur lg:px-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#167a5b]">
              Institutional workspace
            </p>
            <p className="text-sm text-[#61706b]">Secure programme intelligence</p>
          </div>
          <div className="flex items-center gap-3">
            <CommandPalette />

            <div className="relative">
              <button
                aria-label="Open notifications"
                onClick={() => setNotificationsOpen((current) => !current)}
                className="relative grid h-10 w-10 place-items-center rounded-xl border border-[#dce7e1] bg-white text-[#61706b] hover:border-[#167a5b]"
              >
                <Bell size={18} />
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 top-12 w-80 rounded-2xl border border-[#dce7e1] bg-white p-3 shadow-xl">
                  <div className="flex items-center justify-between px-2 py-2">
                    <p className="text-sm font-semibold">Notifications</p>
                  </div>
                  <p className="px-2 py-3 text-sm text-[#61706b]">
                    No new notifications
                  </p>
                </div>
              )}
            </div>

            <span className="hidden rounded-full bg-[#e5efe8] px-3 py-1 text-xs font-medium text-[#103d32] sm:block">
              {context.workspaceName}
            </span>
            <div className="relative">
              <button
                onClick={() => setAccountOpen((current) => !current)}
                className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-[#e5efe8]"
              >
                <div className="grid h-10 w-10 place-items-center rounded-full bg-[#103d32] text-sm font-semibold text-white">
                  {initials || "A"}
                </div>
                <ChevronDown size={16} className="hidden text-[#61706b] sm:block" />
              </button>
              {accountOpen && (
                <div className="absolute right-0 top-12 w-64 rounded-2xl border border-[#dce7e1] bg-white p-3 shadow-xl">
                  <div className="flex items-center gap-3 rounded-xl bg-[#f7f8f5] p-3">
                    <ShieldCheck size={20} className="text-[#167a5b]" />
                    <div>
                      <p className="text-sm font-semibold">{context.userName}</p>
                      <p className="text-xs text-[#61706b]">{context.roleLabel}</p>
                      <p className="mt-1 text-xs text-[#61706b]">
                        {context.organisationName}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={logout}
                    className="mt-2 w-full rounded-xl px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
