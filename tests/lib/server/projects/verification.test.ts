import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  getVerificationTokenFromMetaTag,
  isPrivateIpAddress,
  maximumVerificationHtmlBytes,
  maximumVerificationResponseBytes,
  readResponseTextWithLimit,
} from "@/lib/server/projects/verification";

/* - Verificação segura de posse - */

describe("isPrivateIpAddress", () => {
  it("blocks private, local, and ipv4-mapped ipv6 addresses", () => {
    expect(isPrivateIpAddress("127.0.0.1")).toBe(true);
    expect(isPrivateIpAddress("10.0.0.1")).toBe(true);
    expect(isPrivateIpAddress("192.168.1.10")).toBe(true);
    expect(isPrivateIpAddress("172.16.0.1")).toBe(true);
    expect(isPrivateIpAddress("169.254.169.254")).toBe(true);
    expect(isPrivateIpAddress("100.64.0.1")).toBe(true);
    expect(isPrivateIpAddress("::1")).toBe(true);
    expect(isPrivateIpAddress("0:0:0:0:0:0:0:1")).toBe(true);
    expect(isPrivateIpAddress("fc00::1")).toBe(true);
    expect(isPrivateIpAddress("fe80::1")).toBe(true);
    expect(isPrivateIpAddress("ff02::1")).toBe(true);
    expect(isPrivateIpAddress("::ffff:127.0.0.1")).toBe(true);
    expect(isPrivateIpAddress("::ffff:169.254.169.254")).toBe(true);
    expect(isPrivateIpAddress("::ffff:10.0.0.1")).toBe(true);
    expect(isPrivateIpAddress("::ffff:192.168.1.1")).toBe(true);
    expect(isPrivateIpAddress("::ffff:7f00:1")).toBe(true);
    expect(isPrivateIpAddress("::ffff:a9fe:a9fe")).toBe(true);
    expect(isPrivateIpAddress("64:ff9b::10.0.0.1")).toBe(true);
  });

  it("allows public addresses", () => {
    expect(isPrivateIpAddress("8.8.8.8")).toBe(false);
    expect(isPrivateIpAddress("1.1.1.1")).toBe(false);
    expect(isPrivateIpAddress("2001:4860:4860::8888")).toBe(false);
    expect(isPrivateIpAddress("::ffff:8.8.8.8")).toBe(false);
  });
});

describe("getVerificationTokenFromMetaTag", () => {
  it("reads token from supported meta tag formats", () => {
    expect(getVerificationTokenFromMetaTag('<meta name="generathor-verification" content="abc123" />')).toBe("abc123");
    expect(getVerificationTokenFromMetaTag('<meta content="abc123" name="generathor-verification">')).toBe("abc123");
    expect(getVerificationTokenFromMetaTag("<html></html>")).toBeNull();
  });
});

describe("readResponseTextWithLimit", () => {
  it("rejects plain text responses larger than the file limit", async () => {
    const oversizedResponse = new Response("a".repeat(maximumVerificationResponseBytes + 1));

    await expect(readResponseTextWithLimit(oversizedResponse, maximumVerificationResponseBytes)).rejects.toThrow("response_too_large");
  });

  it("reads meta tags from large html pages by stopping after head", async () => {
    const htmlWithLargeBody = `<!doctype html><html><head><meta name="generathor-verification" content="token-ok" /></head><body>${"x".repeat(20000)}</body></html>`;
    const htmlResponse = new Response(htmlWithLargeBody);
    const readHtml = await readResponseTextWithLimit(htmlResponse, maximumVerificationHtmlBytes, { stopAfterHtmlHead: true });

    expect(getVerificationTokenFromMetaTag(readHtml)).toBe("token-ok");
  });
});
