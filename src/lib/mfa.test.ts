import { describe, expect, it } from "vitest";
import { generate } from "otplib";
import {
  consumeRecoveryCode,
  createMfaEnrollment,
  decryptMfaSecret,
  encryptMfaSecret,
  hashRecoveryCode,
  verifyMfaCode,
  verifyRecoveryCode,
} from "./mfa";

describe("MFA helpers", () => {
  it("encrypts and decrypts TOTP secrets", () => {
    process.env.AUTH_SECRET = "test-secret-at-least-32-characters";
    const secret = createMfaEnrollment("user@example.com").secret;
    const encrypted = encryptMfaSecret(secret);
    expect(decryptMfaSecret(encrypted)).toBe(secret);
  });

  it("verifies a TOTP code", async () => {
    process.env.AUTH_SECRET = "test-secret-at-least-32-characters";
    const secret = createMfaEnrollment("user@example.com").secret;
    const code = await generate({ secret });
    await expect(verifyMfaCode(secret, code)).resolves.toBe(true);
  });

  it("consumes a recovery code once", () => {
    const code = "ABCD-EFGH-IJKL";
    const stored = [hashRecoveryCode(code)];
    expect(verifyRecoveryCode(code, stored)).toBe(true);
    expect(consumeRecoveryCode(code, stored)).toEqual([]);
    expect(verifyRecoveryCode(code, [])).toBe(false);
  });
});
