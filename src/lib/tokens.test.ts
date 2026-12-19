import { describe, expect, it } from "vitest";
import { generateRawToken, hashToken } from "./tokens";

describe("email tokens", () => {
  it("creates unique raw tokens and stable hashes", () => {
    const token = generateRawToken();
    expect(token).not.toBe(generateRawToken());
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).not.toBe(token);
  });
});
