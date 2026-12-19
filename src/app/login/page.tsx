"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [verificationSent, setVerificationSent] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const form = new FormData(event.currentTarget);
    const payload =
      mode === "login"
        ? {
            email: String(form.get("email")),
            password: String(form.get("password")),
            ...(mfaRequired ? { code: mfaCode } : {}),
          }
        : mode === "register"
          ? {
            organisation: String(form.get("organisation")),
            name: String(form.get("name")),
            email: String(form.get("email")),
            password: String(form.get("password")),
          }
          : {
              email: String(form.get("email")),
            };

    try {
      const endpoint =
        mode === "forgot"
          ? "/api/auth/password-reset/request"
          : `/api/auth/${mode}`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        error?: string;
        mfaRequired?: boolean;
        verificationRequired?: boolean;
        email?: string;
      };
      if (!response.ok) throw new Error(data.error ?? "Unable to continue");
      if (data.mfaRequired) {
        setMfaRequired(true);
        setError("");
        return;
      }
      if (data.verificationRequired) {
        setVerificationSent(true);
        setRegisteredEmail(data.email ?? "");
        return;
      }
      if (mode === "forgot") {
        setForgotSent(true);
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to continue");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8f5] lg:grid lg:grid-cols-[46%_54%]">
      <section className="flex min-h-screen flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <Image
            src="/helvantiq-logo.png"
            alt="HELVANTIQ"
            width={460}
            height={306}
            className="mb-10 h-auto w-56"
            priority
          />
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#167a5b]">
            Secure institutional access
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#202b28]">
            {mode === "login"
              ? "Welcome back"
              : mode === "register"
                ? "Create your workspace"
                : "Reset your password"}
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#61706b]">
            Connect programmes, communities, facilities, evidence and decisions.
          </p>

          <div className="mt-8 grid grid-cols-2 rounded-xl bg-[#e5efe8] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setMfaRequired(false);
                setVerificationSent(false);
                setForgotSent(false);
              }}
              className={`rounded-lg py-2 text-sm font-semibold ${
                mode === "login" ? "bg-white text-[#103d32] shadow-sm" : "text-[#61706b]"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setMfaRequired(false);
                setVerificationSent(false);
                setForgotSent(false);
              }}
              className={`rounded-lg py-2 text-sm font-semibold ${
                mode === "register" ? "bg-white text-[#103d32] shadow-sm" : "text-[#61706b]"
              }`}
            >
              Register
            </button>
          </div>

          {verificationSent && (
            <div className="mt-6 rounded-xl border border-[#167a5b]/30 bg-[#e5efe8] p-4">
              <p className="font-semibold text-[#103d32]">Check your email</p>
              <p className="mt-2 text-sm leading-6 text-[#61706b]">
                We sent a verification link to {registeredEmail || "your email address"}.
                Open it to activate your account.
              </p>
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/auth/resend-verification", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: registeredEmail }),
                  });
                  setError("");
                }}
                className="mt-3 text-sm font-semibold text-[#167a5b]"
              >
                Resend verification email
              </button>
            </div>
          )}

          {forgotSent && (
            <div className="mt-6 rounded-xl border border-[#167a5b]/30 bg-[#e5efe8] p-4">
              <p className="font-semibold text-[#103d32]">Check your email</p>
              <p className="mt-2 text-sm leading-6 text-[#61706b]">
                If that account exists, a password reset link has been sent.
              </p>
            </div>
          )}

          {!verificationSent && !forgotSent && (
          <form className="mt-6 space-y-4" onSubmit={submit}>
            {mode === "register" && (
              <>
                <label className="block text-sm font-medium">
                  Organisation
                  <input
                    name="organisation"
                    required
                    className="mt-2 w-full rounded-xl border border-[#cbdad3] bg-white px-4 py-3 outline-none focus:border-[#167a5b]"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Full name
                  <input
                    name="name"
                    required
                    className="mt-2 w-full rounded-xl border border-[#cbdad3] bg-white px-4 py-3 outline-none focus:border-[#167a5b]"
                  />
                </label>
              </>
            )}
            <label className="block text-sm font-medium">
              Email address
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                className="mt-2 w-full rounded-xl border border-[#cbdad3] bg-white px-4 py-3 outline-none focus:border-[#167a5b]"
              />
            </label>
            <label className="block text-sm font-medium">
              Password
              <input
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                className="mt-2 w-full rounded-xl border border-[#cbdad3] bg-white px-4 py-3 outline-none focus:border-[#167a5b]"
              />
            </label>
            {mfaRequired && (
              <label className="block text-sm font-medium">
                Google Authenticator code
                <input
                  value={mfaCode}
                  onChange={(event) =>
                    setMfaCode(event.target.value.replace(/[^\dA-Za-z]/g, "").slice(0, 40))
                  }
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  placeholder="6-digit code or recovery code"
                  className="mt-2 w-full rounded-xl border border-[#cbdad3] bg-white px-4 py-3 outline-none focus:border-[#167a5b]"
                />
                <span className="mt-2 block text-xs text-[#61706b]">
                  Enter your authenticator code, or a one-time recovery code.
                </span>
              </label>
            )}
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            {mode === "login" && !mfaRequired && (
              <button
                type="button"
                onClick={() => {
                  setMode("forgot");
                  setError("");
                }}
                className="text-sm font-semibold text-[#167a5b]"
              >
                Forgot password?
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#167a5b] disabled:opacity-60"
            >
              {loading
                ? "Please wait…"
                : mode === "login"
                  ? mfaRequired
                    ? "Verify and sign in"
                    : "Sign in"
                  : mode === "register"
                    ? "Create workspace"
                    : "Send reset link"}
            </button>
          </form>
          )}
        </div>
      </section>

      <section className="relative hidden overflow-hidden lg:block">
        <Image
          src="/helvantiq-dashboard.png"
          alt="HELVANTIQ institutional dashboard inspiration"
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#103d32]/90 via-[#103d32]/20 to-transparent" />
        <div className="absolute bottom-12 left-12 max-w-xl text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c6a45b]">
            Integrated health systems intelligence
          </p>
          <p className="mt-3 text-3xl font-semibold leading-tight">
            Evidence-led programme operations for institutions that serve communities.
          </p>
        </div>
      </section>
    </main>
  );
}
