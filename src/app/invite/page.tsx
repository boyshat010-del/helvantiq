"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

function InvitationContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [state, setState] = useState<"form" | "success" | "error">("form");
  const [error, setError] = useState("");

  async function accept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/invitations/accept", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, name, password }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(data.error ?? "Unable to accept invitation");
      setState("error");
    } else {
      setState("success");
    }

  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f8f5] p-6">
      <section className="w-full max-w-md rounded-2xl border border-[#dce7e1] bg-white p-8 shadow-sm">
        {state === "form" && (
          <>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#167a5b]">
              Workspace invitation
            </p>
            <h1 className="mt-3 text-2xl font-semibold">Join HELVANTIQ</h1>
            <p className="mt-2 text-sm text-[#61706b]">
              Create your account to accept this workspace invitation.
            </p>
            <form onSubmit={accept} className="mt-6 space-y-4">
              <label className="block text-sm font-medium">
                Full name
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  className="mt-2 w-full rounded-xl border border-[#cbdad3] px-4 py-3 outline-none focus:border-[#167a5b]"
                />
              </label>
              <label className="block text-sm font-medium">
                Create password
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  required
                  className="mt-2 w-full rounded-xl border border-[#cbdad3] px-4 py-3 outline-none focus:border-[#167a5b]"
                />
              </label>
              {error && <p className="text-sm text-red-700">{error}</p>}
              <button
                type="submit"
                className="w-full rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white"
              >
                Accept invitation
              </button>
            </form>
          </>
        )}
        {state === "success" && (
          <div className="text-center">
            <CheckCircle2 className="mx-auto text-[#167a5b]" size={42} />
            <h1 className="mt-5 text-xl font-semibold">Invitation accepted</h1>
            <Link
              href="/dashboard"
              className="mt-6 inline-flex rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white"
            >
              Open workspace
            </Link>
          </div>
        )}
        {state === "error" && (
          <div className="text-center">
            <XCircle className="mx-auto text-red-600" size={42} />
            <h1 className="mt-5 text-xl font-semibold">Invitation failed</h1>
            <p className="mt-2 text-sm text-red-700">{error}</p>
          </div>
        )}
      </section>
    </main>
  );
}

export default function InvitationPage() {
  return (
    <Suspense fallback={null}>
      <InvitationContent />
    </Suspense>
  );
}
