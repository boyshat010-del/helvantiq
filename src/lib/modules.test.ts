import { describe, expect, it } from "vitest";
import { getModule, modules } from "./modules";

describe("module registry", () => {
  it("contains unique module keys", () => {
    expect(new Set(modules.map((module) => module.key)).size).toBe(modules.length);
  });

  it("resolves configured modules", () => {
    expect(getModule("programmes")?.label).toBe("Programme Management");
    expect(getModule("unknown")).toBeUndefined();
  });
});
