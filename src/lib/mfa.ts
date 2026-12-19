import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomUUID,
} from "node:crypto";
import { generateSecret, generateURI, verify } from "otplib";

const ALGORITHM = "aes-256-gcm";

function encryptionKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not configured");
  return createHash("sha256").update(secret).digest();
}

export function encryptMfaSecret(secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, encryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);
  return [
    iv.toString("base64url"),
    encrypted.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
  ].join(".");
}

export function decryptMfaSecret(value: string) {
  const [ivValue, encryptedValue, tagValue] = value.split(".");
  if (!ivValue || !encryptedValue || !tagValue) {
    throw new Error("Invalid MFA secret");
  }
  const decipher = createDecipheriv(
    ALGORITHM,
    encryptionKey(),
    Buffer.from(ivValue, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedValue, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

export function createMfaEnrollment(email: string) {
  const secret = generateSecret();
  return {
    secret,
    uri: generateURI({
      issuer: "HELVANTIQ",
      label: email,
      secret,
    }),
  };
}

export async function verifyMfaCode(secret: string, code: string) {
  const result = await verify({
    secret,
    token: code,
    epochTolerance: 30,
  });
  return result.valid;
}

export function createRecoveryCodes() {
  return Array.from({ length: 8 }, () =>
    `${randomUUID().replaceAll("-", "").slice(0, 10)}${randomBytes(2).toString("hex")}`,
  );
}

export function hashRecoveryCode(code: string) {
  return createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
}

export function verifyRecoveryCode(code: string, stored: unknown) {
  if (!Array.isArray(stored)) return false;
  const hash = hashRecoveryCode(code);
  return stored.some((item) => typeof item === "string" && item === hash);
}

export function consumeRecoveryCode(code: string, stored: unknown) {
  if (!Array.isArray(stored)) return null;
  const hash = hashRecoveryCode(code);
  const remaining = stored.filter(
    (item) => typeof item !== "string" || item !== hash,
  );
  return remaining.length === stored.length ? null : remaining;
}
