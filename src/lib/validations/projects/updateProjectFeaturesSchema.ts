import { z } from "zod";

/* - Schema de revisão de features pelo dono - */

// Permite que o dono habilite ou desmarque features já detectadas; apenas IDs em formato slug seguro são aceitos.
const updateProjectFeaturesSchema = z.object({
  id: z.string().uuid("Identificador de projeto inválido"),
  enabledFeatureIds: z.array(z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/)).max(20),
});

export { updateProjectFeaturesSchema };
