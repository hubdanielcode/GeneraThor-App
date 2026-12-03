import { z } from "zod";

const pauseStateSchema = z.object({
  // Aceita apenas strings literais vindas de inputs ocultos e restringe returnTo às páginas internas do gerador.

  paused: z.enum(["true", "false"]),
  returnTo: z.enum(["/", "/pause"]).optional(),
});

export { pauseStateSchema };
