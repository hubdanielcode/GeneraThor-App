import { afterEach, describe, expect, it, vi } from "vitest";

const { dnsLookupMock } = vi.hoisted(() => ({
  dnsLookupMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("node:dns/promises", () => ({
  default: {
    lookup: dnsLookupMock,
  },
}));

import {
  classifyObservableFeatures,
  detectFeaturesForProject,
  extractSameOriginPathsFromHtml,
  extractSameOriginPathsFromSitemap,
  isRestrictedOrAdminPath,
  mergeWithPreviousFeatureSelections,
  parseRobotsTxt,
} from "@/lib/server/projects/featureDetection";

/* - Filtro anti-admin e parsers - */

describe("featureDetection helpers", () => {
  it("blocks admin routes, api paths, static assets, and specific robots disallow prefixes", () => {
    expect(isRestrictedOrAdminPath("/admin")).toBe(true);
    expect(isRestrictedOrAdminPath("/dashboard/admin/users")).toBe(true);
    expect(isRestrictedOrAdminPath("/backoffice")).toBe(true);
    expect(isRestrictedOrAdminPath("/api/orders")).toBe(true);
    expect(isRestrictedOrAdminPath("/logo.png")).toBe(true);
    expect(isRestrictedOrAdminPath("/secret-panel/items", ["/secret-panel"])).toBe(true);
    expect(isRestrictedOrAdminPath("/reviews", ["/"])).toBe(false);
    expect(isRestrictedOrAdminPath("/reviews")).toBe(false);
  });

  it("parses robots.txt disallow rules and same-origin sitemap only", () => {
    const robots = [
      "User-agent: *",
      "Disallow: /admin",
      "Disallow: /staging-only",
      "Sitemap: https://evil.example.com/sitemap.xml",
      "Sitemap: https://app.vercel.app/custom-sitemap.xml",
    ].join("\n");

    const parsed = parseRobotsTxt(robots, "https://app.vercel.app");
    expect(parsed.disallowedPrefixes).toEqual(["/admin", "/staging-only"]);
    expect(parsed.sameOriginSitemapUrl).toBe("https://app.vercel.app/custom-sitemap.xml");
  });

  it("extracts only same-origin paths from html links and sitemap", () => {
    const html = `
      <a href="/shows">Shows</a>
      <a href="https://app.vercel.app/reviews?page=2">Reviews</a>
      <a href="https://external.com/other">External</a>
      <a href="mailto:test@example.com">Mail</a>
    `;
    const sitemap = `
      <urlset>
        <url><loc>https://app.vercel.app/medals/</loc></url>
        <url><loc>https://other.com/ignore</loc></url>
      </urlset>
    `;

    expect(extractSameOriginPathsFromHtml(html, "https://app.vercel.app")).toEqual(["/shows", "/reviews"]);
    expect(extractSameOriginPathsFromSitemap(sitemap, "https://app.vercel.app")).toEqual(["/medals"]);
  });
});

/* - Classificação e preservação da revisão - */

describe("classifyObservableFeatures", () => {
  const detectedAt = "2026-12-03T20:00:00.000Z";

  it("detects features by auth type and observable routes while excluding admin routes", () => {
    const features = classifyObservableFeatures({
      authenticationType: "custom",
      htmlPaths: ["/entrar", "/shows", "/reviews", "/admin", "/admin/dashboard"],
      sitemapPaths: ["/medalhas"],
      htmlContent: `<form><input type="search" name="q" /></form>`,
      disallowedPrefixes: ["/admin"],
      detectedAt,
    });

    const featureIds = features.map((feature) => feature.id);
    expect(featureIds).toContain("auth-login");
    expect(featureIds).toContain("auth-signup");
    expect(featureIds).toContain("checkout-events");
    expect(featureIds).toContain("reviews");
    expect(featureIds).toContain("badges-ranking");
    expect(featureIds).toContain("search");
    expect(features.some((feature) => feature.path.includes("admin"))).toBe(false);
    // Verifica que a rota real "/entrar" sobrescreveu o fallback "/login".
    expect(features.find((feature) => feature.id === "auth-login")?.path).toBe("/entrar");
  });

  it("skips authentication features for projects with auth_type none", () => {
    const features = classifyObservableFeatures({
      authenticationType: "none",
      htmlPaths: ["/login", "/quiz", "/ranking"],
      sitemapPaths: [],
      htmlContent: "<html><body>Quiz</body></html>",
      disallowedPrefixes: [],
      detectedAt,
    });

    const featureIds = features.map((feature) => feature.id);
    expect(featureIds).toEqual(["quiz-play", "badges-ranking"]);
  });

  it("preserves owner disabled choices when redetecting features", () => {
    const detected = classifyObservableFeatures({
      authenticationType: "none",
      htmlPaths: ["/quiz", "/ranking"],
      sitemapPaths: [],
      htmlContent: "",
      disallowedPrefixes: [],
      detectedAt,
    });

    const merged = mergeWithPreviousFeatureSelections(detected, [{ ...detected[1], enabled: false }]);
    expect(merged.find((feature) => feature.id === "quiz-play")?.enabled).toBe(true);
    expect(merged.find((feature) => feature.id === "badges-ranking")?.enabled).toBe(false);
  });
});

/* - Execução segura com limite de requisições - */

describe("detectFeaturesForProject", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    dnsLookupMock.mockReset();
  });

  it("rejects domains resolving to private ip addresses before fetching", async () => {
    dnsLookupMock.mockResolvedValue([{ address: "169.254.169.254", family: 4 }]);
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    await expect(
      detectFeaturesForProject({
        deployUrl: "https://internal.example.com",
        authenticationType: "supabase",
      }),
    ).rejects.toThrow("unsafe_host");

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("performs at most 3 passive GET requests and extracts observable features", async () => {
    dnsLookupMock.mockResolvedValue([{ address: "76.76.21.21", family: 4 }]);
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("User-agent: *\nDisallow: /admin\n", { status: 200 }))
      .mockResolvedValueOnce(
        new Response('<html><body><a href="/transactions">Transações</a><a href="/categories">Categorias</a><a href="/admin">Admin</a></body></html>', {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(new Response("<urlset><url><loc>https://finanzy.vercel.app/charts</loc></url></urlset>", { status: 200 }));

    const features = await detectFeaturesForProject({
      deployUrl: "https://finanzy.vercel.app",
      authenticationType: "supabase",
    });

    expect(fetchSpy).toHaveBeenCalledTimes(3);
    const featureIds = features.map((feature) => feature.id);
    expect(featureIds).toContain("auth-login");
    expect(featureIds).toContain("transactions-finance");
    expect(featureIds).toContain("categories-filters");
    expect(featureIds).toContain("charts-reports");
    expect(features.some((feature) => feature.path.includes("admin"))).toBe(false);
  });
});
