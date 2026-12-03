"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/server";
import { updatePasswordSchema } from "@/lib/validations";

// Lista fechada de rotas válidas para retorno de erro, permitindo reutilizar a action em /account/password e /reset-password sem risco de open redirect.

const allowedFailurePaths = new Set(["/account/password", "/reset-password"]);

const updatePassword = async (passwordUpdate: FormData) => {
  const requestedReturnPath = String(passwordUpdate.get("returnTo") ?? "");
  const failureRedirectPath = allowedFailurePaths.has(requestedReturnPath) ? requestedReturnPath : "/account/password";
  const parsedPasswordUpdate = updatePasswordSchema.safeParse(Object.fromEntries(passwordUpdate));

  if (!parsedPasswordUpdate.success) {
    redirect(`${failureRedirectPath}?error=invalidData`);
  }

  const supabaseServerClient = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabaseServerClient.auth.getUser();

  // Alteração de senha exige sessão autenticada ou de recuperação válida; caso não exista sessão, o usuário volta ao login.

  if (!user) {
    redirect("/login");
  }

  const { error: passwordUpdateError } = await supabaseServerClient.auth.updateUser({
    password: parsedPasswordUpdate.data.password,
  });

  if (passwordUpdateError) {
    redirect(`${failureRedirectPath}?error=generic`);
  }

  redirect("/?message=passwordUpdated");
};

export { updatePassword };
