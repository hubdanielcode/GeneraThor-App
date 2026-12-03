import { z } from "zod";

/* - Categorias e origens das features detectadas - */

const featureCategories = ["authentication", "navigation", "interaction", "content"] as const;
const featureDetectionSources = ["auth_type", "html_link", "html_form", "sitemap"] as const;

/* - Schema de feature detectada - */

// Define o formato persistido na coluna jsonb projects.features para manter compatibilidade entre detecção, revisão e simulação.
const detectedFeatureSchema = z.object({
  id: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(80),
  category: z.enum(featureCategories),
  path: z.string().trim().min(1).max(200).startsWith("/"),
  source: z.enum(featureDetectionSources),
  enabled: z.boolean(),
  detectedAt: z.string().datetime(),
});

const detectedFeatureListSchema = z.array(detectedFeatureSchema).max(20);

type DetectedFeature = z.infer<typeof detectedFeatureSchema>;

// Faz a leitura defensiva da coluna jsonb do banco, descartando itens malformados sem quebrar a interface.
const parseStoredProjectFeatures = (rawFeatures: unknown): DetectedFeature[] => {
  if (!Array.isArray(rawFeatures)) {
    return [];
  }

  return rawFeatures
    .map((candidateFeature) => detectedFeatureSchema.safeParse(candidateFeature))
    .filter((parsedFeature) => parsedFeature.success)
    .map((parsedFeature) => parsedFeature.data);
};

export {
  featureCategories,
  featureDetectionSources,
  detectedFeatureSchema,
  detectedFeatureListSchema,
  parseStoredProjectFeatures,
  type DetectedFeature,
};
