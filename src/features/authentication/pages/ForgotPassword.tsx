import Link from "next/link";
import { requestPasswordReset } from "@/actions";
import { AuthenticationLayout, Field, Notice, SubmitButton } from "@/shared/components";

type SearchParameters = Promise<{ error?: string; message?: string }>;

/* - Página de recuperação de senha - */

const ForgotPassword = async ({ searchParameters }: { searchParameters: SearchParameters }) => {
  const { error: messageCodeFromUrl, message: successCodeFromUrl } = await searchParameters;

  return (
    <AuthenticationLayout
      title="Recuperar senha"
      subtitle="Informe seu e-mail e enviaremos um link para criar uma nova senha."
    >
      <Notice
        code={messageCodeFromUrl}
        kind="error"
      />

      <Notice
        code={successCodeFromUrl}
        kind="success"
      />

      <form
        action={requestPasswordReset}
        className="space-y-2"
      >
        <Field
          label="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="Digite seu email"
        />

        <SubmitButton
          full
          pendingLabel="Enviando..."
        >
          Enviar link
        </SubmitButton>
      </form>

      <Link
        className="text-sm font-medium text-accent-text hover:underline mt-2"
        href="/login"
      >
        Voltar para o login
      </Link>
    </AuthenticationLayout>
  );
};

export { ForgotPassword };
