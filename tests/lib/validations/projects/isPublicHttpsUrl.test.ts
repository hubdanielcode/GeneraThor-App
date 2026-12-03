import { describe, expect, it } from "vitest";
import { isPublicHttpsUrl } from "@/lib/validations/projects/isPublicHttpsUrl";

/* - Validação de URL pública HTTPS - */

describe("isPublicHttpsUrl", () => {
  it("accepts public https urls only", () => {
    expect(isPublicHttpsUrl("https://app.vercel.app")).toBe(true);
    expect(isPublicHttpsUrl("https://app.vercel.app:443")).toBe(true);
    expect(isPublicHttpsUrl("http://app.vercel.app")).toBe(false);
    expect(isPublicHttpsUrl("https://localhost")).toBe(false);
    expect(isPublicHttpsUrl("https://api.localhost")).toBe(false);
    expect(isPublicHttpsUrl("https://127.0.0.1")).toBe(false);
    expect(isPublicHttpsUrl("https://192.168.0.5")).toBe(false);
    expect(isPublicHttpsUrl("https://100.64.0.1")).toBe(false);
    expect(isPublicHttpsUrl("https://224.0.0.1")).toBe(false);
    expect(isPublicHttpsUrl("https://app.vercel.app:8443")).toBe(false);
    expect(isPublicHttpsUrl("https://user:pass@app.vercel.app")).toBe(false);
  });
});
