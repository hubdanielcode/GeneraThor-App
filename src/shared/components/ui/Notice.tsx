import { getMessage } from "@/shared/utils";

/* - Aviso de feedback - */

const Notice = ({ code, kind }: { code?: string; kind: "error" | "success" }) => {
  const messageText = getMessage(code);
  if (!messageText) {
    return null;
  }

  // O tom visual acompanha o papel semântico para acessibilidade e consistência.

  const toneClassName = kind === "error" ? "border-danger/40 bg-danger/10 text-danger" : "border-ok/40 bg-ok/10 text-ok";

  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={`rounded-lg border px-4 py-3 text-sm font-medium leading-relaxed ${toneClassName}`}
    >
      {messageText}
    </p>
  );
};

export { Notice };
