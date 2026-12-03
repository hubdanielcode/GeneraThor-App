import { AuthenticationLayout } from "@/shared/components";
import { PasswordForm } from "../components/PasswordForm";

type SearchParameters = Promise<{ error?: string; message?: string }>;

/* - Página de redefinição de senha - */

const ResetPassword = async ({ searchParameters }: { searchParameters: SearchParameters }) => {
  const { error: messageCodeFromUrl } = await searchParameters;

  return (
    <AuthenticationLayout
      title="Nova senha"
      subtitle="Escolha uma senha nova para a sua conta."
    >
      <PasswordForm
        error={messageCodeFromUrl}
        returnTo="/reset-password"
      />
    </AuthenticationLayout>
  );
};

export { ResetPassword };
