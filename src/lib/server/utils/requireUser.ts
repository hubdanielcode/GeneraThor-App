import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/server/supabase/server";

/* - Exigência de usuário autenticado - */

const requireAuthenticatedUser = async () => {
  const supabaseServerClient = await createSupabaseServerClient();

  // O getUser valida o token no servidor do Supabase; usar apenas getSession não é suficiente para checagens de autorização confiáveis.

  const {
    data: { user },
  } = await supabaseServerClient.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return { supabaseServerClient, authenticatedUser: user };
};

export { requireAuthenticatedUser };
