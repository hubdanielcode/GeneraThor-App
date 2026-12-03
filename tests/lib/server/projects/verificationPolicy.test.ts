import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { isMatchingVerificationToken, isOwnerEmailExemptFromVerification } from "@/lib/server/projects/verificationPolicy";

/* - Política de verificação - */

describe("isMatchingVerificationToken", () => {
  it("returns true for identical tokens", () => {
    expect(isMatchingVerificationToken("abc123", "abc123")).toBe(true);
  });

  it("returns false for different tokens", () => {
    expect(isMatchingVerificationToken("abc123", "abc124")).toBe(false);
    expect(isMatchingVerificationToken("abc123", "abc1234")).toBe(false);
  });
});

describe("isOwnerEmailExemptFromVerification", () => {
  const originalOwnerEmails = process.env.OWNER_EMAILS;

  afterEach(() => {
    if (originalOwnerEmails === undefined) {
      delete process.env.OWNER_EMAILS;
    } else {
      process.env.OWNER_EMAILS = originalOwnerEmails;
    }
  });

  it("matches configured owner emails ignoring case and whitespace", () => {
    process.env.OWNER_EMAILS = " Owner@Example.com , second@example.com ";

    expect(isOwnerEmailExemptFromVerification("owner@example.com")).toBe(true);
    expect(isOwnerEmailExemptFromVerification("SECOND@EXAMPLE.COM")).toBe(true);
    expect(isOwnerEmailExemptFromVerification("other@example.com")).toBe(false);
    expect(isOwnerEmailExemptFromVerification(null)).toBe(false);
  });
});
