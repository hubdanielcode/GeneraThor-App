import "server-only";
import { timingSafeEqual } from "node:crypto";

/* - Comparação segura de token - */

// A comparação em tempo constante evita vazamento por timing ao validar o token de posse.

const isMatchingVerificationToken = (expectedToken: string, receivedToken: string) => {
  const expectedBuffer = Buffer.from(expectedToken);
  const receivedBuffer = Buffer.from(receivedToken);

  // O timingSafeEqual do Node lança erro se os buffers tiverem tamanhos diferentes.

  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, receivedBuffer);
};

/* - Isenção de verificação para e-mails do dono - */

// Normaliza a lista de OWNER_EMAILS para evitar falhas por espaços extras ou diferenças de maiúsculas/minúsculas.

const getOwnerEmailsExemptFromVerification = () => {
  const ownerEmailsValue = process.env.OWNER_EMAILS ?? "";

  return ownerEmailsValue
    .split(",")
    .map((ownerEmail) => ownerEmail.trim().toLowerCase())
    .filter(Boolean);
};

const isOwnerEmailExemptFromVerification = (ownerEmail: string | null | undefined) => {
  if (!ownerEmail) return false;
  return getOwnerEmailsExemptFromVerification().includes(ownerEmail.toLowerCase());
};

export { isMatchingVerificationToken, getOwnerEmailsExemptFromVerification, isOwnerEmailExemptFromVerification };
