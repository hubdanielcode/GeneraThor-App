import { describe, expect, it } from "vitest";
import { runDummyPasswordHash, withMinimumDuration } from "@/lib/server/security/dummyHash";

/* - Proteção de tempo e hash fictício - */

describe("dummyHash", () => {
  it("enforces a minimum duration", async () => {
    const startTimeInMilliseconds = Date.now();
    await withMinimumDuration(150, async () => "ok");
    expect(Date.now() - startTimeInMilliseconds).toBeGreaterThanOrEqual(140);
  });

  it("runs the dummy hash without throwing", async () => {
    await expect(runDummyPasswordHash("Senha12345")).resolves.toBeUndefined();
  });
});
