"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/server";
import { detectFeaturesForProject } from "@/lib/server/projects/featureDetection";
import {
  authenticationTypes,
  detectedFeatureListSchema,
  parseStoredProjectFeatures,
  projectIdentifierSchema,
} from "@/lib/validations";

/* - Detecção automática de features do projeto - */

// Intervalo mínimo de 2 minutos entre detecções do mesmo projeto para respeitar limites e evitar tráfego abusivo.
const minimumFeatureDetectionIntervalMilliseconds = 120000;

const detectProjectFeatures = async (featureDetectionFormData: FormData) => {
  const parsedProjectIdentifier = projectIdentifierSchema.safeParse({
    id: featureDetectionFormData.get("id"),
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

  // Lê o projeto via cliente do usuário (RLS) e confirma posse antes de qualquer requisição externa.
  const { data: projectRow, error: projectReadError } = await supabaseServerClient
    .from("projects")
    .select("id, owner_id, deploy_url, auth_type, features, verified_at, features_detection_last_attempt_at")
    .eq("id", parsedProjectIdentifier.data.id)
    .maybeSingle();

  if (projectReadError || !projectRow || projectRow.owner_id !== user.id) {
    redirect("/projects?error=generic");
  }

  // A detecção só pode rodar em projetos com posse verificada para não gerar tráfego em domínios de terceiros.
  if (!projectRow.verified_at) {
    redirect(`/projects?error=projectNotVerified&project=${encodeURIComponent(projectRow.id)}`);
  }

  const lastAttemptAt = projectRow.features_detection_last_attempt_at
    ? new Date(projectRow.features_detection_last_attempt_at).getTime()
    : 0;
  const nowInMilliseconds = Date.now();

  if (lastAttemptAt && nowInMilliseconds - lastAttemptAt < minimumFeatureDetectionIntervalMilliseconds) {
    redirect(`/projects?error=featureDetectionRateLimit&project=${encodeURIComponent(projectRow.id)}`);
  }

  const authenticationType = authenticationTypes.includes(projectRow.auth_type)
    ? (projectRow.auth_type as (typeof authenticationTypes)[number])
    : "none";

  let supabaseAdminClient;
  try {
    supabaseAdminClient = createSupabaseAdminClient();
  } catch {
    redirect("/projects?error=generic");
  }

  // Registra a tentativa antes da leitura externa para que falhas rápidas também respeitem o cooldown.
  await supabaseAdminClient
    .from("projects")
    .update({
      features_detection_last_attempt_at: new Date(nowInMilliseconds).toISOString(),
    })
    .eq("id", projectRow.id)
    .eq("owner_id", user.id);

  let detectedFeatures;

  // Mantém apenas a detecção externa no try/catch para que redirect() do Next.js nunca seja engolido.
  try {
    detectedFeatures = await detectFeaturesForProject({
      deployUrl: projectRow.deploy_url,
      authenticationType,
      previousFeatures: parseStoredProjectFeatures(projectRow.features),
    });
  } catch {
    redirect(`/projects?error=featureDetectionFailed&project=${encodeURIComponent(projectRow.id)}`);
  }

  const validatedFeatures = detectedFeatureListSchema.safeParse(detectedFeatures);
  if (!validatedFeatures.success) {
    redirect("/projects?error=generic");
  }

  // Persiste features e timestamp de detecção via service role porque o trigger bloqueia metadados para JWT de usuário.
  const { error: featuresUpdateError } = await supabaseAdminClient
    .from("projects")
    .update({
      features: validatedFeatures.data,
      features_detected_at: new Date().toISOString(),
    })
    .eq("id", projectRow.id)
    .eq("owner_id", user.id);

  if (featuresUpdateError) {
    redirect("/projects?error=generic");
  }

  revalidatePath("/projects");
  revalidatePath("/");
  redirect("/projects?message=featuresDetected");
};

export { detectProjectFeatures };
