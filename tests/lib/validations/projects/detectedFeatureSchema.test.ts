import { describe, expect, it } from "vitest";
import { detectedFeatureSchema, parseStoredProjectFeatures } from "@/lib/validations/projects/detectedFeatureSchema";

/* - Schema de feature detectada - */

describe("detectedFeatureSchema", () => {
  const validFeature = {
    id: "reviews",
    name: "Avaliações e comentários",
    category: "interaction",
    path: "/reviews",
    source: "html_link",
    enabled: true,
    detectedAt: "2026-12-03T20:00:00.000Z",
  };

  it("accepts valid detected feature objects", () => {
    expect(detectedFeatureSchema.safeParse(validFeature).success).toBe(true);
  });

  it("rejects unsafe slugs and external paths", () => {
    expect(detectedFeatureSchema.safeParse({ ...validFeature, id: "../admin" }).success).toBe(false);
    expect(detectedFeatureSchema.safeParse({ ...validFeature, path: "https://evil.com" }).success).toBe(false);
  });

  it("filters malformed entries when parsing stored jsonb features", () => {
    const parsed = parseStoredProjectFeatures([validFeature, { invalid: true }, null, "raw-string"]);
    expect(parsed).toEqual([validFeature]);
    expect(parseStoredProjectFeatures(null)).toEqual([]);
  });
});
