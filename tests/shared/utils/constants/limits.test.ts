import { describe, expect, it } from "vitest";
import { readLimit } from "@/shared/utils/constants/limits";

/* - Leitura de limites - */

describe("readLimit", () => {
  it("falls back on invalid values", () => {
    expect(readLimit(undefined, 6)).toBe(6);
    expect(readLimit("abc", 6)).toBe(6);
    expect(readLimit("-3", 6)).toBe(6);
    expect(readLimit("10", 6)).toBe(10);
  });
});
