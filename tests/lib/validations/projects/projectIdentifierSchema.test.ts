import { describe, expect, it } from "vitest";
import { projectIdentifierSchema } from "@/lib/validations/projects/projectIdentifierSchema";

/* - Schema de identificador de projeto - */

describe("projectIdentifierSchema", () => {
  it("validates project identifiers as uuids", () => {
    expect(projectIdentifierSchema.safeParse({ id: "550e8400-e29b-41d4-a716-446655440000" }).success).toBe(true);
    expect(projectIdentifierSchema.safeParse({ id: "not-a-uuid" }).success).toBe(false);
  });
});
