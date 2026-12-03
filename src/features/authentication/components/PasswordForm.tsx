import { updatePassword } from "@/actions";
import { Field, Notice, SubmitButton } from "@/shared/components";

// Reutilizado tanto em /account/password quanto em /reset-password; returnTo informa à action para onde voltar em caso de erro.

const PasswordForm = ({ error, returnTo = "/account/password" }: { error?: string; returnTo?: "/account/password" | "/reset-password" }) => (
  <div className="space-y-5">
    <Notice
      code={error}
      kind="error"
    />

    <form
      action={updatePassword}
      className="space-y-5"
    >
      <input
        type="hidden"
        name="returnTo"
        value={returnTo}
      />

      <Field
        label="Nova senha"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="Mínimo de 10 caracteres, com maiúscula, minúscula e número."
      />

      <Field
        label="Confirmar nova senha"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
      />

      <SubmitButton
        full
        pendingLabel="Salvando..."
      >
        Salvar nova senha
      </SubmitButton>
    </form>
  </div>
);

export { PasswordForm };
