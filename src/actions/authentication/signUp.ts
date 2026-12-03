"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient, runDummyPasswordHash, withMinimumDuration } from "@/lib/server";
import { signUpSchema } from "@/lib/validations";

const getApplicationSiteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const signUp = async (registration: FormData) => {
  const parsedSignUp = signUpSchema.safeParse(Object.fromEntries(registration));

  if (!parsedSignUp.success) {
    redirect("/signup?error=invalidData");
  }

  await withMinimumDuration(900, async () => {
    // Executa trabalho equivalente mesmo quando o e-mail já pode existir, reduzindo sinais de tempo para enumeração de contas. Sem isso, o usuário malicioso seria capaz de, pela diferença no tempo de resposta, saber se um email está cadastrado ou não no banco de dados

    await runDummyPasswordHash(parsedSignUp.data.password);

    const supabaseServerClient = await createSupabaseServerClient();

    await supabaseServerClient.auth.signUp({
      email: parsedSignUp.data.email,
      password: parsedSignUp.data.password,
      options: { emailRedirectTo: `${getApplicationSiteUrl()}/authentication/confirm-account?next=/` },
    });
  });

  // Sempre redireciona com a mesma mensagem para a resposta não revelar se o e-mail já estava cadastrado.

  redirect("/login?message=signUpSent");
};

export { signUp };

