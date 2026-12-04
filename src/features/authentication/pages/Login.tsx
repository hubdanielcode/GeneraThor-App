import Link from "next/link";
import { signIn } from "@/actions";
import { AuthenticationLayout, Field, Notice, SubmitButton } from "@/shared/components";

type SearchParameters = Promise<{ error?: string; message?: string }>;

const Login = async ({ searchParameters }: { searchParameters: SearchParameters }) => {
  const { error: messageCodeFromUrl, message: successCodeFromUrl } = await searchParameters;

  return (
    <AuthenticationLayout
      title="Entrar"
      subtitle="Acesse o painel dos seus projetos."
    >
      {/* Os códigos vêm da URL, mas a Notice só resolve mensagens pré-definidas para evitar refletir conteúdo arbitrário. */}

      <Notice
        code={messageCodeFromUrl}
        kind="error"
      />

      <Notice
        code={successCodeFromUrl}
        kind="success"
      />

      <form
        action={signIn}
        className="space-y-5 mb-2"
      >
        <Field
          label="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="Digite seu email"
        />

        <Field
          label="Senha"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Digite sua senha"
        />

        <SubmitButton
          full
          pendingLabel="Entrando..."
        >
          Entrar
        </SubmitButton>
      </form>

      <div className="flex justify-between text-sm mt-5">
        <Link
          className="font-medium text-accent-text hover:underline"
          href="/signup"
        >
          Criar conta
        </Link>

        <Link
          className="text-muted hover:text-ink hover:underline"
          href="/forgot-password"
        >
          Esqueci a senha
        </Link>
      </div>
    </AuthenticationLayout>
  );
};

export { Login };
