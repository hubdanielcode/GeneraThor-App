import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  redirectMock,
  revalidatePathMock,
  createSupabaseServerClientMock,
  createSupabaseAdminClientMock,
  fetchPublishedVerificationTokensMock,
} = vi.hoisted(() => ({
  redirectMock: vi.fn((destination: string) => {
    throw new Error(`NEXT_REDIRECT:${destination}`);
  }),
  revalidatePathMock: vi.fn(),
  createSupabaseServerClientMock: vi.fn(),
  createSupabaseAdminClientMock: vi.fn(),
  fetchPublishedVerificationTokensMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("next/cache", () => ({ revalidatePath: revalidatePathMock }));
vi.mock("@/lib/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock,
  createSupabaseAdminClient: createSupabaseAdminClientMock,
}));
vi.mock("@/lib/server/projects/verification", () => ({
  fetchPublishedVerificationTokens: fetchPublishedVerificationTokensMock,
}));

import { verifyProjectOwnership } from "@/actions/projects/verifyProjectOwnership";

const validProjectId = "550e8400-e29b-41d4-a716-446655440000";
const ownerId = "owner-123";

const createMockSupabaseClients = (projectRowOverrides: Record<string, unknown> = {}) => {
  const projectRow = {
    id: validProjectId,
    owner_id: ownerId,
    deploy_url: "https://example.vercel.app",
    verification_token: "expected-token",
    verified_at: null,
    verification_last_attempt_at: null,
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

/* - Fluxo de verificação de posse - */

describe("verifyProjectOwnership", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects with verificationTokenMismatch when published token does not match", async () => {
    createMockSupabaseClients();
    fetchPublishedVerificationTokensMock.mockResolvedValue(["wrong-token"]);

    const formData = new FormData();
    formData.set("id", validProjectId);

    await expect(verifyProjectOwnership(formData)).rejects.toThrow(
      `NEXT_REDIRECT:/projects?error=verificationTokenMismatch&project=${validProjectId}`,
    );
  });

  it("redirects with verificationFailed when no token is published", async () => {
    createMockSupabaseClients();
    fetchPublishedVerificationTokensMock.mockResolvedValue([]);

    const formData = new FormData();
    formData.set("id", validProjectId);

    await expect(verifyProjectOwnership(formData)).rejects.toThrow(
      `NEXT_REDIRECT:/projects?error=verificationFailed&project=${validProjectId}`,
    );
  });

  it("enforces the one-minute rate limit between attempts", async () => {
    createMockSupabaseClients({ verification_last_attempt_at: new Date().toISOString() });

    const formData = new FormData();
    formData.set("id", validProjectId);

    await expect(verifyProjectOwnership(formData)).rejects.toThrow("NEXT_REDIRECT:/projects?error=verificationRateLimit");
    expect(fetchPublishedVerificationTokensMock).not.toHaveBeenCalled();
  });

  it("marks project as verified when token matches", async () => {
    const { updateMock } = createMockSupabaseClients();
    fetchPublishedVerificationTokensMock.mockResolvedValue(["expected-token"]);

    const formData = new FormData();
    formData.set("id", validProjectId);

    await expect(verifyProjectOwnership(formData)).rejects.toThrow("NEXT_REDIRECT:/projects?message=projectVerified");
    expect(updateMock).toHaveBeenCalledTimes(2);
    expect(revalidatePathMock).toHaveBeenCalledWith("/projects");
    expect(revalidatePathMock).toHaveBeenCalledWith("/");
  });
});
