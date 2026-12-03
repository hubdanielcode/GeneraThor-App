"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

// Usa confirmação em dois cliques no próprio item em vez de window.confirm, mantendo acessibilidade e visual consistente.

const ConfirmRemoveButton = () => {
  const [isConfirmingRemoval, setIsConfirmingRemoval] = useState(false);

  // Lê o estado pending do formulário pai para desabilitar os botões enquanto a remoção acontece no servidor.

  const { pending } = useFormStatus();

  if (!isConfirmingRemoval) {
    return (
      <button
        type="button"
        onClick={() => setIsConfirmingRemoval(true)}
        className="cursor-pointer text-sm font-medium text-danger hover:underline"
      >
        Remover
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <button
        type="submit"
        disabled={pending}
        className="cursor-pointer font-semibold text-danger hover:underline disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Removendo..." : "Confirmar"}
      </button>

      <button
        type="button"
        disabled={pending}
        onClick={() => setIsConfirmingRemoval(false)}
        className="cursor-pointer text-muted hover:text-ink hover:underline disabled:cursor-not-allowed disabled:opacity-60"
      >
        Cancelar
      </button>
    </span>
  );
};

export { ConfirmRemoveButton };
