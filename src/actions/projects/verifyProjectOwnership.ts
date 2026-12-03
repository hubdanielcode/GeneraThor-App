"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/server";
import { fetchPublishedVerificationTokens } from "@/lib/server/projects/verification";
import { isMatchingVerificationToken } from "@/lib/server/projects/verificationPolicy";
import { projectIdentifierSchema } from "@/lib/validations";

// Intervalo mínimo de 1 minuto entre tentativas por projeto para evitar abuso de requisições externas.

const minimumVerificationAttemptIntervalMilliseconds = 60 * 1000;

const verifyProjectOwnership = async (projectVerificationFormData: FormData) => {
  const parsedProjectIdentifier = projectIdentifierSchema.safeParse({
    id: projectVerificationFormData.get("id"),
  });

  const supabaseServerClient = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabaseServerClient.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (!parsedProjectIdentifier.success) {
    redirect("/projects?error=invalidData");
  }

  // Lê o projeto via cliente do usuário (com RLS) e ainda confere owner_id antes de acionar a service role.

  const { data: projectRow, error: projectReadError } = await supabaseServerClient
    .from("projects")
    .select("id, owner_id, deploy_url, verification_token, verified_at, verification_last_attempt_at")
    .eq("id", parsedProjectIdentifier.data.id)
    .maybeSingle();

  if (projectReadError || !projectRow || projectRow.owner_id !== user.id) {
    redirect("/projects?error=generic");
  }

  if (projectRow.verified_at) {
    redirect("/projects?message=projectAlreadyVerified");
  }

  const lastAttemptAt = projectRow.verification_last_attempt_at ? new Date(projectRow.verification_last_attempt_at).getTime() : 0;
  const nowInMilliseconds = Date.now();

  if (lastAttemptAt && nowInMilliseconds - lastAttemptAt < minimumVerificationAttemptIntervalMilliseconds) {
    redirect("/projects?error=verificationRateLimit");
  }

  // Protege contra ausência de variáveis de ambiente administrativas no servidor sem expor detalhes técnicos ao cliente.

  let supabaseAdminClient;

  try {
    supabaseAdminClient = createSupabaseAdminClient();
  } catch {
    redirect("/projects?error=generic");
  }

  // Registra a tentativa antes da busca externa para que falhas rápidas também contem no rate limit.

  await supabaseAdminClient
    .from("projects")
    .update({
      verification_last_attempt_at: new Date(nowInMilliseconds).toISOString(),
      verification_last_checked_at: new Date(nowInMilliseconds).toISOString(),
    })
    .eq("id", projectRow.id)
    .eq("owner_id", user.id);

  let publishedTokens: string[];

  // Mantém apenas a busca externa dentro do try/catch para que redirect() do Next.js não seja interceptado como erro.

  try {
    publishedTokens = await fetchPublishedVerificationTokens(projectRow.deploy_url, (publishedToken) =>
      isMatchingVerificationToken(projectRow.verification_token, publishedToken),
    );
  } catch {
    redirect(`/projects?error=verificationFailed&project=${encodeURIComponent(projectRow.id)}`);
  }

  // Diferencia ausência total de token publicado de token divergente para orientar melhor o dono do projeto.

  if (publishedTokens.length === 0) {
    redirect(`/projects?error=verificationFailed&project=${encodeURIComponent(projectRow.id)}`);
  }

  const hasMatchingToken = publishedTokens.some((publishedToken) => isMatchingVerificationToken(projectRow.verification_token, publishedToken));

  if (!hasMatchingToken) {
    redirect(`/projects?error=verificationTokenMismatch&project=${encodeURIComponent(projectRow.id)}`);
  }

  // Grava verified_at exclusivamente pelo servidor (service role), já que o trigger bloqueia essa coluna para JWT de usuário.

  const { error: verificationUpdateError } = await supabaseAdminClient
    .from("projects")
    .update({ verified_at: new Date().toISOString(), verification_last_checked_at: new Date().toISOString() })
    .eq("id", projectRow.id)
    .eq("owner_id", user.id);

  if (verificationUpdateError) {
    redirect("/projects?error=generic");
  }

  revalidatePath("/projects");
  revalidatePath("/");
  redirect("/projects?message=projectVerified");
};

export { verifyProjectOwnership };
