"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, KeyRound, ShieldCheck, Users } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

type SetupData = {
  secret: string;
  uri: string;
  recoveryCodes: string[];
};

export default function SettingsPage() {
  const [enabled, setEnabled] = useState(false);
  const [setup, setSetup] = useState<SetupData | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "reviewer">("member");
  const [inviteSaving, setInviteSaving] = useState(false);
  const [inviteMessage, setInviteMessage] = useState("");

  useEffect(() => {
    fetch("/api/auth/mfa/status")
      .then(async (response) => {
        if (!response.ok) throw new Error(await response.text());
        return response.json();
      })
      .then((data: { enabled: boolean }) => setEnabled(data.enabled))
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Unable to load MFA status"),
      )
      .finally(() => setLoading(false));
  }, []);

  async function startSetup() {
    setError("");
    const response = await fetch("/api/auth/mfa/setup", { method: "POST" });
    const data = (await response.json()) as SetupData & { error?: string };
    if (!response.ok) {
      setError(data.error ?? "Unable to start MFA setup");
      return;
    }
    setSetup(data);
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setConfirming(true);
    setError("");
    const response = await fetch("/api/auth/mfa/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(data.error ?? "Unable to enable MFA");
    } else {
      setEnabled(true);
      setSetup(null);
      setCode("");
    }

    setConfirming(false);
  }

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInviteSaving(true);
    setInviteMessage("");
    const response = await fetch("/api/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail, roleKey: inviteRole }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setInviteMessage(data.error ?? "Unable to send invitation");
    } else {
      setInviteMessage(`Invitation sent to ${inviteEmail}.`);
      setInviteEmail("");
    }
    setInviteSaving(false);
  }

  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <div className="mb-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#167a5b]">
          Security settings
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">Account security</h1>
        <p className="mt-2 text-sm text-[#61706b]">
          Protect your HELVANTIQ account with Google Authenticator or another TOTP app.
        </p>
      </div>

      <section className="rounded-2xl border border-[#dce7e1] bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#e5efe8] text-[#167a5b]">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Authenticator app</h2>
              <p className="mt-1 max-w-xl text-sm leading-6 text-[#61706b]">
                Add a second verification step to every sign-in. HELVANTIQ supports
                Google Authenticator-compatible TOTP codes.
              </p>
            </div>
          </div>
          {!loading &&
            (enabled ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-[#e5efe8] px-4 py-2 text-sm font-semibold text-[#103d32]">
                <CheckCircle2 size={17} />
                Enabled
              </span>
            ) : (
              <button
                onClick={startSetup}
                className="rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#167a5b]"
              >
                Set up authenticator
              </button>
            ))}
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}

        {setup && (
          <div className="mt-8 grid gap-8 border-t border-[#edf2ef] pt-8 md:grid-cols-2">
            <div>
              <p className="text-sm font-semibold">1. Scan with your authenticator app</p>
              <div className="mt-4 inline-block rounded-2xl border border-[#dce7e1] bg-white p-4">
                <QRCodeSVG value={setup.uri} size={190} level="M" />
              </div>
              <p className="mt-4 text-xs text-[#61706b]">
                Can’t scan? Enter this setup key:
              </p>
              <code className="mt-2 block break-all rounded-xl bg-[#f7f8f5] p-3 text-sm font-semibold">
                {setup.secret}
              </code>
            </div>
            <div>
              <p className="text-sm font-semibold">2. Confirm your first code</p>
              <form onSubmit={confirm} className="mt-4">
                <label className="block text-sm font-medium">
                  Six-digit code
                  <input
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    className="mt-2 w-full rounded-xl border border-[#cbdad3] px-4 py-3 text-lg tracking-[0.35em] outline-none focus:border-[#167a5b]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={confirming || code.length !== 6}
                  className="mt-4 w-full rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#167a5b] disabled:opacity-60"
                >
                  {confirming ? "Verifying…" : "Enable authenticator"}
                </button>
              </form>

              <div className="mt-6 rounded-xl border border-[#c6a45b]/40 bg-[#f7efd9] p-4">
                <div className="flex items-center gap-2 font-semibold text-[#6f5117]">
                  <KeyRound size={18} />
                  Recovery codes
                </div>
                <p className="mt-2 text-xs leading-5 text-[#745b2a]">
                  Store these once. Each code can be used once if your authenticator is
                  unavailable.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {setup.recoveryCodes.map((recoveryCode) => (
                    <code
                      key={recoveryCode}
                      className="rounded-lg bg-white px-2 py-2 text-center text-xs font-semibold"
                    >
                      {recoveryCode}
                    </code>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-[#dce7e1] bg-white p-6 shadow-sm">
        <div className="flex gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#e8f2f7] text-[#2f6f8f]">
            <Users size={24} />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Invite a workspace member</h2>
            <p className="mt-1 text-sm text-[#61706b]">
              Send a secure invitation to an institutional colleague.
            </p>
          </div>
        </div>
        <form onSubmit={invite} className="mt-6 grid gap-4 sm:grid-cols-[1fr_180px_auto]">
          <label className="text-sm font-medium">
            Email address
            <input
              type="email"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
              required
              className="mt-2 w-full rounded-xl border border-[#cbdad3] px-4 py-3 outline-none focus:border-[#167a5b]"
            />
          </label>
          <label className="text-sm font-medium">
            Role
            <select
              value={inviteRole}
              onChange={(event) =>
                setInviteRole(event.target.value as "member" | "reviewer")
              }
              className="mt-2 w-full rounded-xl border border-[#cbdad3] bg-white px-4 py-3 outline-none focus:border-[#167a5b]"
            >
              <option value="member">Member</option>
              <option value="reviewer">Reviewer</option>
            </select>
          </label>
          <button
            type="submit"
            disabled={inviteSaving}
            className="mt-auto rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#167a5b] disabled:opacity-60"
          >
            {inviteSaving ? "Sending…" : "Send invitation"}
          </button>
        </form>
        {inviteMessage && (
          <p className="mt-4 text-sm text-[#61706b]">{inviteMessage}</p>
        )}
      </section>
    </div>
  );
}
