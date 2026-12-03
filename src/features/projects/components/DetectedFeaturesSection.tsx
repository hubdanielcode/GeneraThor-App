import { detectProjectFeatures, updateProjectFeatures } from "@/actions";
import { type DetectedFeature } from "@/lib/validations";
import { Chip, LocalDateTime, SubmitButton } from "@/shared/components";
import { featureCategoryLabels, featureSourceLabels } from "@/shared/utils";

/* - Seção de detecção e revisão de features - */

const DetectedFeaturesSection = ({
  projectId,
  features,
  featuresDetectedAt,
}: {
  projectId: string;
  features: DetectedFeature[];
  featuresDetectedAt: string | null;
}) => {
  const enabledFeatureCount = features.filter((feature) => feature.enabled).length;

  return (
    <div className="space-y-4 rounded-xl border border-line bg-bg/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-ink">
            Features detectadas{" "}
            <span className="font-normal text-muted">
              ({enabledFeatureCount} de {features.length} {enabledFeatureCount === 1 ? "ativa" : "ativas"})
            </span>
          </p>

          {featuresDetectedAt ? (
            <p className="text-xs text-muted">
              Última detecção: <LocalDateTime isoDate={featuresDetectedAt} />
            </p>
          ) : (
            <p className="text-xs text-muted">
              Leitura passiva e segura (sem rotas administrativas). Clique ao lado para detectar automaticamente.
            </p>
          )}
        </div>

        <form action={detectProjectFeatures}>
          <input
            type="hidden"
            name="id"
            value={projectId}
          />
          <SubmitButton
            variant="ghost"
            pendingLabel="Detectando..."
          >
            {features.length > 0 ? "Redetectar features" : "Detectar features"}
          </SubmitButton>
        </form>
      </div>

      {features.length > 0 && (
        <form
          action={updateProjectFeatures}
          className="space-y-4"
        >
          <input
            type="hidden"
            name="id"
            value={projectId}
          />

          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
            {features.map((feature) => (
              <li
                key={feature.id}
                className="px-4 py-3"
              >
                <label className="flex cursor-pointer flex-wrap items-center justify-between gap-3">
                  <span className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      name="enabledFeatureIds"
                      value={feature.id}
                      defaultChecked={feature.enabled}
                      className="mt-1 size-4 cursor-pointer accent-accent"
                    />
                    <span className="space-y-0.5">
                      <span className="block text-sm font-medium text-ink">{feature.name}</span>
                      <code className="block text-xs text-muted">{feature.path}</code>
                    </span>
                  </span>

                  <span className="flex flex-wrap items-center gap-2">
                    <Chip tone="neutral">{featureCategoryLabels[feature.category] ?? feature.category}</Chip>
                    <span className="text-xs text-muted">{featureSourceLabels[feature.source] ?? feature.source}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Relembra a regra do planejamento para projetos com poucas features selecionadas. */}
            <p className="text-xs text-muted">
              {enabledFeatureCount < 3
                ? "Com menos de 3 features ativas, os usuários simulados usarão apenas as features marcadas."
                : "Desmarque qualquer feature que você não queira que o gerador exercite."}
            </p>

            <SubmitButton pendingLabel="Salvando...">Salvar seleção</SubmitButton>
          </div>
        </form>
      )}
    </div>
  );
};

export { DetectedFeaturesSection };
