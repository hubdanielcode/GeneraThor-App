import { describe, expect, it } from "vitest";
import { updatePasswordSchema } from "@/lib/validations/authentication/updatePasswordSchema";

/* - Schema de atualização de senha - */

describe("updatePasswordSchema", () => {
  it("rejects weak passwords", () => {
    expect(updatePasswordSchema.safeParse({ password: "semnumeroAAAA", confirmPassword: "semnumeroAAAA" }).success).toBe(false);
  });
});
