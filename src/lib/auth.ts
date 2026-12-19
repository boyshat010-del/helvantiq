import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type Session = {
  sub: string;
  organisationId: string;
  workspaceId: string;
  roleKey: string;
  name: string;
};

export type PendingMfaSession = Session & {
  pendingMfa: true;
};

const COOKIE_NAME = "helvantiq_session";
const MFA_COOKIE_NAME = "helvantiq_mfa_pending";

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value) {
    throw new Error("AUTH_SECRET is not configured");
  }
  return new TextEncoder().encode(value);
}

export async function createSession(session: Session) {
  const token = await new SignJWT(session)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret());

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as Session;
  } catch {
    return null;
  }
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function createPendingMfa(session: Session) {
  const token = await new SignJWT({ ...session, pendingMfa: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(secret());
  const cookieStore = await cookies();
  cookieStore.set(MFA_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 300,
  });
}

export async function getPendingMfa(): Promise<PendingMfaSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(MFA_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as PendingMfaSession;
  } catch {
    return null;
  }
}

export async function clearPendingMfa() {
  const cookieStore = await cookies();
  cookieStore.delete(MFA_COOKIE_NAME);
}
