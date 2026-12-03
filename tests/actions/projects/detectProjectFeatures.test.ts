import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  redirectMock,
  revalidatePathMock,
  createSupabaseServerClientMock,
  createSupabaseAdminClientMock,
  detectFeaturesForProjectMock,
} = vi.hoisted(() => ({
  redirectMock: vi.fn((destination: string) => {
    throw new Error(`NEXT_REDIRECT:${destination}`);
  }),
  revalidatePathMock: vi.fn(),
  createSupabaseServerClientMock: vi.fn(),
  createSupabaseAdminClientMock: vi.fn(),
  detectFeaturesForProjectMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("next/cache", () => ({ revalidatePath: revalidatePathMock }));
vi.mock("@/lib/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock,
  createSupabaseAdminClient: createSupabaseAdminClientMock,
}));
vi.mock("@/lib/server/projects/featureDetection", () => ({
  detectFeaturesForProject: detectFeaturesForProjectMock,
}));

import { detectProjectFeatures } from "@/actions/projects/detectProjectFeatures";

const validProjectId = "550e8400-e29b-41d4-a716-446655440000";
const ownerId = "owner-123";

const createMockSupabaseClients = (projectRowOverrides: Record<string, unknown> = {}) => {
  const projectRow = {
    id: validProjectId,
    owner_id: ownerId,
    deploy_url: "https://finanzy.vercel.app",
    auth_type: "supabase",
    features: [],
    verified_at: "2026-12-03T19:00:00.000Z",
    features_detection_last_attempt_at: null,
    ...projectRowOverrides,
  };

  const serverClient = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: ownerId } } }),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn().mockResolvedValue({ data: projectRow, error: null }),
        })),
      })),
    })),
  };

  const updateMock = vi.fn(() => ({
    eq: vi.fn(() => ({
      eq: vi.fn().mockResolvedValue({ error: null }),
    })),
  }));

  const adminClient = {
    from: vi.fn(() => ({
      update: updateMock,
    })),
  };

  createSupabaseServerClientMock.mockResolvedValue(serverClient);
  createSupabaseAdminClientMock.mockReturnValue(adminClient);

  return { updateMock };
};

/* - Fluxo de detecção automática de features - */

describe("detectProjectFeatures", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks detection for unverified projects without calling detector", async () => {
    createMockSupabaseClients({ verified_at: null });

    const formData = new FormData();
    formData.set("id", validProjectId);

    await expect(detectProjectFeatures(formData)).rejects.toThrow(
      `NEXT_REDIRECT:/projects?error=projectNotVerified&project=${validProjectId}`,
    );
    expect(detectFeaturesForProjectMock).not.toHaveBeenCalled();
  });

  it("enforces the cooldown rate limit between detections", async () => {
    createMockSupabaseClients({ features_detection_last_attempt_at: new Date().toISOString() });

    const formData = new FormData();
    formData.set("id", validProjectId);

    await expect(detectProjectFeatures(formData)).rejects.toThrow(
      `NEXT_REDIRECT:/projects?error=featureDetectionRateLimit&project=${validProjectId}`,
    );
    expect(detectFeaturesForProjectMock).not.toHaveBeenCalled();
  });

  it("redirects with featureDetectionFailed when target project is unreachable", async () => {
    createMockSupabaseClients();
    detectFeaturesForProjectMock.mockRejectedValue(new Error("feature_detection_unreachable"));

    const formData = new FormData();
    formData.set("id", validProjectId);

    await expect(detectProjectFeatures(formData)).rejects.toThrow(
      `NEXT_REDIRECT:/projects?error=featureDetectionFailed&project=${validProjectId}`,
    );
  });

  it("persists detected features and revalidates pages on success", async () => {
    const { updateMock } = createMockSupabaseClients();
    detectFeaturesForProjectMock.mockResolvedValue([
      {
        id: "transactions-finance",
        name: "Transações financeiras",
        category: "interaction",
        path: "/transactions",
        source: "html_link",
        enabled: true,
        detectedAt: "2026-12-03T20:00:00.000Z",
      },
    ]);

    const formData = new FormData();
    formData.set("id", validProjectId);

    await expect(detectProjectFeatures(formData)).rejects.toThrow("NEXT_REDIRECT:/projects?message=featuresDetected");
    expect(updateMock).toHaveBeenCalledTimes(2);
    expect(revalidatePathMock).toHaveBeenCalledWith("/projects");
    expect(revalidatePathMock).toHaveBeenCalledWith("/");
  });
});
