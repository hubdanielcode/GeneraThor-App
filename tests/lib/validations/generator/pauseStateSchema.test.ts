import { describe, expect, it } from "vitest";
import { pauseStateSchema } from "@/lib/validations/generator/pauseStateSchema";

/* - Schema de pausa do gerador - */

describe("pauseStateSchema", () => {
  it("accepts valid pause states and return paths", () => {
    expect(pauseStateSchema.safeParse({ paused: "true", returnTo: "/" }).success).toBe(true);
    expect(pauseStateSchema.safeParse({ paused: "false", returnTo: "/pause" }).success).toBe(true);
    expect(pauseStateSchema.safeParse({ paused: "maybe" }).success).toBe(false);
    expect(pauseStateSchema.safeParse({ paused: "true", returnTo: "https://evil.com" }).success).toBe(false);
  });
});
