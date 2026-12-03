"use client";

import { useFormStatus } from "react-dom";
import { buttonClassName, ghostButtonClassName } from "./Field";

/* - Botão de envio - */

// O estado pending vem do React DOM para refletir a action do formulário sem estado local duplicado.
const SubmitButton = ({
  children,
  pendingLabel = "Aguarde...",
  variant = "primary",
  full = false,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "ghost";
  full?: boolean;
}) => {
  const { pending } = useFormStatus();

  return (
    <button
      disabled={pending}
      className={`cursor-pointer ${variant === "primary" ? buttonClassName : ghostButtonClassName} ${full ? "mt-2 w-full" : ""}`}
    >
      {pending ? pendingLabel : children}
    </button>
  );
};

export { SubmitButton };
