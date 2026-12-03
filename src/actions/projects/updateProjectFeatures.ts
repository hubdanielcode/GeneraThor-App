"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/server";
import { parseStoredProjectFeatures, updateProjectFeaturesSchema } from "@/lib/validations";

/* - Revisão e seleção de features pelo dono - */

const updateProjectFeatures = async (featureSelectionFormData: FormData) => {
  const parsedSelection = updateProjectFeaturesSchema.safeParse({
    id: featureSelectionFormData.get("id"),
    enabledFeatureIds: featureSelectionFormData.getAll("enabledFeatureIds").map(String),
  });

  if (!parsedSelection.success) {
    redirect("/projects?error=invalidData");
  }

  const supabaseServerClient = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabaseServerClient.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Lê as features já detectadas para garantir que o dono só habilite ou desmarque itens legítimos do próprio projeto.
  const { data: projectRow, error: projectReadError } = await supabaseServerClient
    .from("projects")
    .select("id, owner_id, features, verified_at")
    .eq("id", parsedSelection.data.id)
    .maybeSingle();

  if (projectReadError || !projectRow || projectRow.owner_id !== user.id) {
    redirect("/projects?error=generic");
  }

  if (!projectRow.verified_at) {
    redirect(`/projects?error=projectNotVerified&project=${encodeURIComponent(projectRow.id)}`);
  }

  const storedFeatures = parseStoredProjectFeatures(projectRow.features);
  const enabledFeatureIdSet = new Set(parsedSelection.data.enabledFeatureIds);

  // Atualiza apenas a flag enabled; nomes, rotas e categorias continuam controlados pela detecção segura no servidor.
  const updatedFeatures = storedFeatures.map((feature) => ({
    ...feature,
    enabled: enabledFeatureIdSet.has(feature.id),
  }));

  // Usa o cliente comum com RLS (policy projects_update_own) seguindo o princípio do menor privilégio.
  const { error: updateError } = await supabaseServerClient
    .from("projects")
    .update({ features: updatedFeatures })
    .eq("id", projectRow.id)
    .eq("owner_id", user.id);

  if (updateError) {
    redirect("/projects?error=generic");
  }

  revalidatePath("/projects");
  revalidatePath("/");
  redirect("/projects?message=featuresUpdated");
};

export { updateProjectFeatures };
