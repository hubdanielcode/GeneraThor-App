"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient, runDummyPasswordHash, withMinimumDuration } from "@/lib/server";
import { signInSchema } from "@/lib/validations";

const signIn = async (authentication: FormData) => {
  const parsedSignIn = signInSchema.safeParse(Object.fromEntries(authentication));

  if (!parsedSignIn.success) {
    // Redireciona com código fixo para a interface mostrar uma mensagem segura e pré-definida, sem refletir entrada do usuário.

    redirect("/login?error=invalidCredentials");
  }

  const hasAuthenticationFailed = await withMinimumDuration(600, async () => {
    // Executa o hash fictício antes da tentativa real para que falhas tenham custo de CPU semelhante, o que evita o vazamento de dados. Sem isso, o usuário malicioso pode saber, através da diferença no tempo de resposta, se o email está cadastrado ou não

    await runDummyPasswordHash(parsedSignIn.data.password);

    const supabaseServerClient = await createSupabaseServerClient();
    const { error: signInError } = await supabaseServerClient.auth.signInWithPassword(parsedSignIn.data);

    return Boolean(signInError);
  });

  if (hasAuthenticationFailed) {
    // Usa o mesmo erro genérico para e-mail e senha inválidos para evitar enumeração de contas.

    redirect("/login?error=invalidCredentials");
  }

  redirect("/");
};

export { signIn };

