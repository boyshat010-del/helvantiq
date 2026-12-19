"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CheckCircle2, LoaderCircle, XCircle } from "lucide-react";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      queueMicrotask(() => {
        setError("Verification link is missing.");
        setState("error");
      });
      return;
    }
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (response) => {
        if (!response.ok) {
          const data = (await response.json()) as { error?: string };
          throw new Error(data.error ?? "Unable to verify email");
        }
        setState("success");
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "Unable to verify email");
        setState("error");
      });
  }, [searchParams]);

  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f8f5] p-6">
      <section className="w-full max-w-md rounded-2xl border border-[#dce7e1] bg-white p-8 text-center shadow-sm">
        {state === "loading" && (
          <>
            <LoaderCircle className="mx-auto animate-spin text-[#167a5b]" />
            <h1 className="mt-5 text-xl font-semibold">Verifying your email…</h1>
          </>
        )}
        {state === "success" && (
          <>
            <CheckCircle2 className="mx-auto text-[#167a5b]" size={42} />
            <h1 className="mt-5 text-xl font-semibold">Email verified</h1>
            <p className="mt-2 text-sm text-[#61706b]">
              Your HELVANTIQ account is ready.
            </p>
            <Link
              href="/login"
              className="mt-6 inline-flex rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white"
            >
              Sign in
            </Link>
          </>
        )}
        {state === "error" && (
          <>
            <XCircle className="mx-auto text-red-600" size={42} />
            <h1 className="mt-5 text-xl font-semibold">Verification failed</h1>
            <p className="mt-2 text-sm text-red-700">{error}</p>
            <Link
              href="/login"
              className="mt-6 inline-flex rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white"
            >
              Return to sign in
            </Link>
          </>
        )}
      </section>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailContent />
    </Suspense>
  );
}
