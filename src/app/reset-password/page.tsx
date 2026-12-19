"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [state, setState] = useState<"form" | "success" | "error">("form");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("Reset link is missing.");
      setState("error");
      return;
    }

    const response = await fetch("/api/auth/password-reset/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(data.error ?? "Unable to reset password");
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
              Account recovery
            </p>
            <h1 className="mt-3 text-2xl font-semibold">Set a new password</h1>
            <form onSubmit={submit} className="mt-6">
              <label className="block text-sm font-medium">
                New password
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  required
                  autoComplete="new-password"
                  className="mt-2 w-full rounded-xl border border-[#cbdad3] px-4 py-3 outline-none focus:border-[#167a5b]"
                />
              </label>
              {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
              <button
                type="submit"
                className="mt-5 w-full rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white"
              >
                Update password
              </button>
            </form>
          </>
        )}
        {state === "success" && (
          <div className="text-center">
            <CheckCircle2 className="mx-auto text-[#167a5b]" size={42} />
            <h1 className="mt-5 text-xl font-semibold">Password updated</h1>
            <Link
              href="/login"
              className="mt-6 inline-flex rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white"
            >
              Sign in
            </Link>
          </div>
        )}
        {state === "error" && (
          <div className="text-center">
            <XCircle className="mx-auto text-red-600" size={42} />
            <h1 className="mt-5 text-xl font-semibold">Reset failed</h1>
            <p className="mt-2 text-sm text-red-700">{error}</p>
            <Link
              href="/login"
              className="mt-6 inline-flex rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white"
            >
              Return to sign in
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordContent />
    </Suspense>
  );
}
