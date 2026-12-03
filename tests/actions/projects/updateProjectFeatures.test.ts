import { beforeEach, describe, expect, it, vi } from "vitest";

const { redirectMock, revalidatePathMock, createSupabaseServerClientMock } = vi.hoisted(() => ({
  redirectMock: vi.fn((destination: string) => {
    throw new Error(`NEXT_REDIRECT:${destination}`);
  }),
  revalidatePathMock: vi.fn(),
  createSupabaseServerClientMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("next/cache", () => ({ revalidatePath: revalidatePathMock }));
vi.mock("@/lib/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock,
}));

import { updateProjectFeatures } from "@/actions/projects/updateProjectFeatures";

const validProjectId = "550e8400-e29b-41d4-a716-446655440000";
const ownerId = "owner-123";

const storedFeaturesFixture = [
  {
    id: "auth-login",
    name: "Login de conta",
    category: "authentication",
    path: "/login",
    source: "auth_type",
    enabled: true,
    detectedAt: "2026-12-03T20:00:00.000Z",
  },
  {
    id: "reviews",
    name: "Avaliações e comentários",
    category: "interaction",
    path: "/reviews",
    source: "html_link",
    enabled: true,
    detectedAt: "2026-12-03T20:00:00.000Z",
  },
];

const createMockServerClient = (projectRowOverrides: Record<string, unknown> = {}) => {
  const projectRow = {
    id: validProjectId,
    owner_id: ownerId,
    features: storedFeaturesFixture,
    verified_at: "2026-12-03T19:00:00.000Z",
    ...projectRowOverrides,
  };

  const updateMock = vi.fn(() => ({
    eq: vi.fn(() => ({
      eq: vi.fn().mockResolvedValue({ error: null }),
    })),
  }));

  createSupabaseServerClientMock.mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: ownerId } } }),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn().mockResolvedValue({ data: projectRow, error: null }),
        })),
      })),
      update: updateMock,
    })),
  });

  return { updateMock };
};

/* - Fluxo de revisão de features pelo dono - */

describe("updateProjectFeatures", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("toggles enabled flags strictly on stored features and ignores injected ids", async () => {
    const { updateMock } = createMockServerClient();

    const formData = new FormData();
    formData.set("id", validProjectId);
    formData.append("enabledFeatureIds", "reviews");
    formData.append("enabledFeatureIds", "injected-admin-feature");

    await expect(updateProjectFeatures(formData)).rejects.toThrow("NEXT_REDIRECT:/projects?message=featuresUpdated");

    expect(updateMock).toHaveBeenCalledWith({
      features: [
        { ...storedFeaturesFixture[0], enabled: false },
        { ...storedFeaturesFixture[1], enabled: true },
      ],
    });
    expect(revalidatePathMock).toHaveBeenCalledWith("/projects");
    expect(revalidatePathMock).toHaveBeenCalledWith("/");
  });

  it("rejects updates on unverified projects", async () => {
    const { updateMock } = createMockServerClient({ verified_at: null });

    const formData = new FormData();
    formData.set("id", validProjectId);

    await expect(updateProjectFeatures(formData)).rejects.toThrow(
      `NEXT_REDIRECT:/projects?error=projectNotVerified&project=${validProjectId}`,
    );
    expect(updateMock).not.toHaveBeenCalled();
  });
});
