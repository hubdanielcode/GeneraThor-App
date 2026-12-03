import { describe, expect, it } from "vitest";
import { signUpSchema } from "@/lib/validations/authentication/signUpSchema";

/* - Schema de cadastro - */

describe("signUpSchema", () => {
  const validSignUpInput = { email: " User@Mail.com ", password: "Senha12345", confirmPassword: "Senha12345" };

  it("normalizes the email on sign up", () => {
    expect(signUpSchema.parse(validSignUpInput).email).toBe("user@mail.com");
  });

  it("rejects weak or mismatched passwords", () => {
    expect(signUpSchema.safeParse({ ...validSignUpInput, password: "curta1A", confirmPassword: "curta1A" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...validSignUpInput, confirmPassword: "Outra12345" }).success).toBe(false);
  });
});
