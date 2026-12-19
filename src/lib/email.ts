import { Resend } from "resend";

function resend() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is not configured");
  }
  return new Resend(process.env.RESEND_API_KEY);
}

function from() {
  if (!process.env.EMAIL_FROM) {
    throw new Error("EMAIL_FROM is not configured");
  }
  return process.env.EMAIL_FROM;
}

function appUrl(path: string) {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return `${base.replace(/\/$/, "")}${path}`;
}

async function send(subject: string, to: string, html: string) {
  const result = await resend().emails.send({
    from: from(),
    to,
    subject,
    html,
  });
  if (result.error) {
    throw new Error(result.error.message);
  }
}

export async function sendVerificationEmail(to: string, token: string) {
  await send(
    "Verify your HELVANTIQ email",
    to,
    `<p>Verify your HELVANTIQ account by opening this link:</p>
     <p><a href="${appUrl(`/verify-email?token=${encodeURIComponent(token)}`)}">Verify email</a></p>
     <p>This link expires in 24 hours.</p>`,
  );
}

export async function sendPasswordResetEmail(to: string, token: string) {
  await send(
    "Reset your HELVANTIQ password",
    to,
    `<p>Reset your HELVANTIQ password:</p>
     <p><a href="${appUrl(`/reset-password?token=${encodeURIComponent(token)}`)}">Reset password</a></p>
     <p>This link expires in 30 minutes. If you did not request it, ignore this email.</p>`,
  );
}

export async function sendWorkspaceInvitation(
  to: string,
  token: string,
  organisationName: string,
) {
  await send(
    `You have been invited to ${organisationName}`,
    to,
    `<p>You have been invited to join ${organisationName} on HELVANTIQ.</p>
     <p><a href="${appUrl(`/invite?token=${encodeURIComponent(token)}`)}">Accept invitation</a></p>
     <p>This invitation expires in 7 days.</p>`,
  );
}
