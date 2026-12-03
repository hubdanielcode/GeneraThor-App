"use client";

import { useState } from "react";

/* - Botão de cópia - */

const CopyButton = ({ value, label = "Copiar" }: { value: string; label?: string }) => {
  const [hasCopied, setHasCopied] = useState(false);

  const handleCopyClick = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setHasCopied(true);
      // Restaura o rótulo original após 2 segundos para indicar que o botão pode ser usado novamente.

      window.setTimeout(() => setHasCopied(false), 2000);
    } catch {
      // Caso o navegador bloqueie a API de clipboard, o usuário ainda pode selecionar e copiar o texto manualmente.
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopyClick}
      className="cursor-pointer rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-muted/60"
    >
      {hasCopied ? "Copiado" : label}
    </button>
  );
};

export { CopyButton };
