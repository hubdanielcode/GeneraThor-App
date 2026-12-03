"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/server";
import { isOwnerEmailExemptFromVerification } from "@/lib/server/projects/verificationPolicy";
import { projectSchema } from "@/lib/validations";

const addProject = async (projectFormData: FormData) => {
  const parsedProjectFormData = projectSchema.safeParse(Object.fromEntries(projectFormData));

  if (!parsedProjectFormData.success) {
    redirect("/projects?error=invalidData");
  }

  const supabaseServerClient = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabaseServerClient.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Projetos vinculados por e-mails do dono podem ser isentos para evitar alterar produção dos projetos próprios.

  const isExemptOwnerProject = isOwnerEmailExemptFromVerification(user.email);
  let targetSupabaseClient = supabaseServerClient;

  // Só recorre ao admin client quando há isenção controlada no servidor; contas comuns passam diretamente pela RLS.

  if (isExemptOwnerProject) {
    try {
      targetSupabaseClient = createSupabaseAdminClient();
    } catch {
      redirect("/projects?error=generic");
    }
  }

  // Salva apenas a origem (https://domínio) para evitar duplicidade por caminhos e gera token aleatório de 48 caracteres hex.

  const { error: projectInsertError } = await targetSupabaseClient.from("projects").insert({
    owner_id: user.id,
    name: parsedProjectFormData.data.name,
    deploy_url: new URL(parsedProjectFormData.data.deployUrl).origin,
    auth_type: parsedProjectFormData.data.authenticationType,
    verification_token: randomBytes(24).toString("hex"),
    verified_at: isExemptOwnerProject ? new Date().toISOString() : null,
  });

  // O limite máximo de 6 projetos por conta é imposto por trigger no banco de dados.

  if (projectInsertError?.message.includes("project_limit_reached")) {
    redirect("/projects?error=projectLimit");
  }

  // Código 23505 do PostgreSQL indica violação de unicidade (mesmo dono e mesma deploy_url).

  if (projectInsertError?.code === "23505") {
    redirect("/projects?error=projectExists");
  }

  if (projectInsertError) {
    redirect("/projects?error=generic");
  }

  // Revalida tanto a lista de projetos quanto a visão geral para refletir o novo vínculo imediatamente.

  revalidatePath("/projects");
  revalidatePath("/");
  redirect("/projects?message=projectAdded");
};

export { addProject };
