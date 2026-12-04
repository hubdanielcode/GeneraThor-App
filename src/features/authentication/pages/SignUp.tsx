import Link from "next/link";
import { signUp } from "@/actions";
import { AuthenticationLayout, Field, Notice, SubmitButton } from "@/shared/components";

type SearchParameters = Promise<{ error?: string; message?: string }>;

const SignUp = async ({ searchParameters }: { searchParameters: SearchParameters }) => {
  const { error: messageCodeFromUrl } = await searchParameters;

  return (
    <AuthenticationLayout
      title="Criar conta"
      subtitle="Você recebe um e-mail para confirmar o cadastro."
    >
      <Notice
        code={messageCodeFromUrl}
        kind="error"
      />

      <form
        action={signUp}
        className="space-y-5"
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
          autoComplete="new-password"
          placeholder="Digite sua senha"
          hint="Mínimo de 10 caracteres, com maiúscula, minúscula e número."
        />

        <Field
          label="Confirmar senha"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          placeholder="Confirme sua senha"
        />

        <SubmitButton
          full
          pendingLabel="Criando conta..."
        >
          Criar conta
        </SubmitButton>
      </form>

      <p className="text-sm text-muted">
        Já tem conta?{" "}
        <Link
          className="font-medium text-accent-text hover:underline"
          href="/login"
        >
          Entrar
        </Link>
      </p>
    </AuthenticationLayout>
  );
};

export { SignUp };
