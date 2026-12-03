import { describe, expect, it } from "vitest";
import { signInSchema } from "@/lib/validations/authentication/signInSchema";

/* - Schema de login - */

describe("signInSchema", () => {
  it("does not enforce strength on sign in", () => {
    expect(signInSchema.safeParse({ email: "a@b.com", password: "x" }).success).toBe(true);
  });
});
