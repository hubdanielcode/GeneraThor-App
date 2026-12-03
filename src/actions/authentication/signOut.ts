"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/server";

const signOut = async () => {
  const supabaseServerClient = await createSupabaseServerClient();

  // O signOut limpa os cookies de sessão pelo cliente de servidor, fazendo as páginas protegidas deixarem de aceitar a sessão.

  await supabaseServerClient.auth.signOut();

  redirect("/login");
};

export { signOut };
