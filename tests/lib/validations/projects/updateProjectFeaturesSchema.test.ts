import { describe, expect, it } from "vitest";
import { updateProjectFeaturesSchema } from "@/lib/validations/projects/updateProjectFeaturesSchema";

/* - Schema de revisão de features - */

describe("updateProjectFeaturesSchema", () => {
  const validProjectId = "550e8400-e29b-41d4-a716-446655440000";

  it("accepts a valid project uuid and slug feature ids", () => {
    expect(updateProjectFeaturesSchema.safeParse({ id: validProjectId, enabledFeatureIds: ["auth-login", "reviews"] }).success).toBe(true);
    expect(updateProjectFeaturesSchema.safeParse({ id: validProjectId, enabledFeatureIds: [] }).success).toBe(true);
  });

  it("rejects invalid ids or malformed feature slugs", () => {
    expect(updateProjectFeaturesSchema.safeParse({ id: "bad-id", enabledFeatureIds: ["reviews"] }).success).toBe(false);
    expect(updateProjectFeaturesSchema.safeParse({ id: validProjectId, enabledFeatureIds: ["../admin"] }).success).toBe(false);
  });
});
