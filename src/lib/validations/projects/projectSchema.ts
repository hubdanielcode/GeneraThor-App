import { z } from "zod";
import { authenticationTypes } from "./authenticationTypes";
import { isPublicHttpsUrl } from "./isPublicHttpsUrl";

// As features são detectadas depois pelo gerador, então o formulário inicial coleta apenas identidade e tipo de autenticação.

const projectSchema = z.object({
  name: z.string().trim().min(2, "Nome muito curto").max(60),
  deployUrl: z.string().trim().max(2048).refine(isPublicHttpsUrl, "Use uma URL https pública"),
  authenticationType: z.enum(authenticationTypes),
});

export { projectSchema };
