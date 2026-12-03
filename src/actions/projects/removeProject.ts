"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/server";
import { projectIdentifierSchema } from "@/lib/validations";

const removeProject = async (projectRemoval: FormData) => {
  // Valida o identificador como UUID antes de consultar o banco para rejeitar entradas malformadas cedo.

  const parsedProjectIdentifier = projectIdentifierSchema.safeParse({
    id: projectRemoval.get("id"),
  });

  if (!parsedProjectIdentifier.success) {
    redirect("/projects?error=invalidData");
  }

  const supabaseServerClient = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabaseServerClient.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // O RLS já restringe a exclusão ao dono, mas reforçamos o filtro por id e owner_id na query.

  const { error: projectDeleteError } = await supabaseServerClient
    .from("projects")
    .delete()
    .eq("id", parsedProjectIdentifier.data.id)
    .eq("owner_id", user.id);

  if (projectDeleteError) {
    redirect("/projects?error=generic");
  }

  // Revalida /projects e / para atualizar a contagem de projetos na visão geral.

  revalidatePath("/projects");
  revalidatePath("/");
  redirect("/projects?message=projectRemoved");
};

export { removeProject };
