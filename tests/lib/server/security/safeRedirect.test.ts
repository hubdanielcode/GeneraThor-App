import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/server/security/safeRedirect";

/* - Proteção de redirecionamento - */

describe("safeRedirectPath", () => {
  it("allows internal paths", () => {
    expect(safeRedirectPath("/reset-password")).toBe("/reset-password");
  });

  it("blocks external and protocol-relative urls", () => {
    expect(safeRedirectPath("https://evil.com")).toBe("/");
    expect(safeRedirectPath("//evil.com")).toBe("/");
    expect(safeRedirectPath("/\\evil.com")).toBe("/");
    expect(safeRedirectPath(null)).toBe("/");
  });
});
