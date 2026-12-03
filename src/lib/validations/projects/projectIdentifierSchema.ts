import { z } from "zod";

// Garante formato UUID válido antes de consultar ou remover registros no PostgreSQL.

const projectIdentifierSchema = z.object({
  id: z.string().uuid("Identificador de projeto inválido"),
});

export { projectIdentifierSchema };
