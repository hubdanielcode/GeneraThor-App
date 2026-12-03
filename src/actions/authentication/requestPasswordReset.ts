"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient, withMinimumDuration } from "@/lib/server";
import { forgotPasswordSchema } from "@/lib/validations";

const getApplicationSiteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const requestPasswordReset = async (passwordReset: FormData) => {
  const parsedPasswordReset = forgotPasswordSchema.safeParse(Object.fromEntries(passwordReset));

  if (!parsedPasswordReset.success) {
    redirect("/forgot-password?error=invalidData");
  }

  // Para evitar o vazamento de dados, caso o usuário tente recuperar a senha de um email que não é o dele, é estipulado um tempo de resposta mínimo. Sem isso, o usuário malicioso seria capaz de, pela diferença no tempo de resposta, saber se um email está cadastrado ou não no banco de dados. Caso o tempo de validação seja inferior a esse limite, a resposta vai aguardar até durar o tempo necessário.

  await withMinimumDuration(900, async () => {
    const supabaseServerClient = await createSupabaseServerClient();

    await supabaseServerClient.auth.resetPasswordForEmail(parsedPasswordReset.data.email, {
      // Após confirmar o token, a rota de confirmação redireciona o usuário para a definição da nova senha.

      redirectTo: `${getApplicationSiteUrl()}/authentication/confirm-account?next=/reset-password`,
    });
  });

  redirect("/forgot-password?message=resetSent");
};

export { requestPasswordReset };

