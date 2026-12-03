import { describe, expect, it } from "vitest";
import { projectSchema } from "@/lib/validations/projects/projectSchema";

/* - Schema de projeto - */

describe("projectSchema", () => {
  it("rejects unknown authentication types", () => {
    expect(projectSchema.safeParse({ name: "App", deployUrl: "https://a.vercel.app", authenticationType: "oauth" }).success).toBe(false);
  });
});
