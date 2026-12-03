import { requireAuthenticatedUser } from "@/lib/server";
import { ApplicationShell, PageTitle } from "@/shared/components";
import { PasswordForm } from "../components/PasswordForm";

type SearchParameters = Promise<{ error?: string; message?: string }>;

/* - Página de troca de senha da conta - */

const AccountPassword = async ({ searchParameters }: { searchParameters: SearchParameters }) => {
  const { authenticatedUser } = await requireAuthenticatedUser();
  const { error: messageCodeFromUrl } = await searchParameters;

  return (
    <ApplicationShell email={authenticatedUser.email ?? ""}>
      <PageTitle
        title="Trocar senha"
        description="Use uma senha que você não usa em outros sites."
      />

      <section className="max-w-sm rounded-2xl border border-line bg-surface p-7">
        <PasswordForm
          error={messageCodeFromUrl}
          returnTo="/account/password"
        />
      </section>
    </ApplicationShell>
  );
};

export { AccountPassword };
