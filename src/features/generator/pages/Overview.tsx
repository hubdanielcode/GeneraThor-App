import Link from "next/link";
import { requireAuthenticatedUser } from "@/lib/server";
import { parseStoredProjectFeatures } from "@/lib/validations";
import { ApplicationShell, PageTitle, Chip, Notice, SubmitButton, DayRail, buttonClassName } from "@/shared/components";
import { setGeneratorPausedState } from "@/actions";
import { authenticationLabels } from "@/shared/utils";

type SearchParameters = Promise<{ error?: string; message?: string }>;

/* - Página de visão geral - */

const Overview = async ({ searchParameters }: { searchParameters: SearchParameters }) => {
  const { supabaseServerClient, authenticatedUser } = await requireAuthenticatedUser();
  const { error: errorCodeFromUrl, message: messageCodeFromUrl } = await searchParameters;

  // Carrega projetos e estado de pausa em paralelo para reduzir o tempo de resposta da página inicial.

  const [{ data: projectRows }, { data: generatorSettingsRow }] = await Promise.all([
    supabaseServerClient.from("projects").select("id, name, deploy_url, auth_type, features, verified_at").order("created_at"),
    supabaseServerClient.from("generator_settings").select("paused").maybeSingle(),
  ]);

  const isGeneratorPaused = generatorSettingsRow?.paused ?? false;
  const projectList = projectRows ?? [];
  const verifiedProjectCount = projectList.filter((project) => project.verified_at).length;

  return (
    <ApplicationShell email={authenticatedUser.email ?? ""}>
      <PageTitle title="Visão geral" />

      <Notice
        code={errorCodeFromUrl}
        kind="error"
      />

      <Notice
        code={messageCodeFromUrl}
        kind="success"
      />

      {/* - Estado do gerador - */}

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-7">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <span className={`size-3 rounded-full ${isGeneratorPaused ? "bg-warn" : "bg-ok"}`} />
            <h2 className="font-display text-2xl font-semibold tracking-tight">{isGeneratorPaused ? "Gerador pausado" : "Gerador ativo"}</h2>
          </div>

          <p className="text-sm text-muted">
            {projectList.length === 0
              ? "Vincule um projeto para começar."
              : `${projectList.length} ${projectList.length === 1 ? "projeto vinculado" : "projetos vinculados"}, ${verifiedProjectCount} com posse verificada.`}
          </p>
        </div>

        <form action={setGeneratorPausedState}>
          <input
            type="hidden"
            name="paused"
            value={String(!isGeneratorPaused)}
          />
          <input
            type="hidden"
            name="returnTo"
            value="/"
          />

          <SubmitButton
            variant="ghost"
            pendingLabel={isGeneratorPaused ? "Retomando..." : "Pausando..."}
          >
            {isGeneratorPaused ? "Retomar" : "Pausar"}
          </SubmitButton>
        </form>
      </section>

      {/* - Projetos vinculados - */}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold tracking-tight">Seus projetos</h2>

          <Link
            href="/projects"
            className="text-sm font-medium text-accent-text hover:underline mt-5"
          >
            Gerenciar
          </Link>
        </div>

        {projectList.length === 0 ? (
          <div className="space-y-3 rounded-2xl border border-dashed border-line p-8 text-center">
            <p className="text-sm text-muted">Nenhum projeto vinculado ainda.</p>

            <Link
              href="/projects"
              className={buttonClassName}
            >
              Vincular primeiro projeto
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {projectList.map((project) => {
              const storedFeatures = parseStoredProjectFeatures(project.features);
              const enabledFeatureCount = storedFeatures.filter((feature) => feature.enabled).length;
              const featureSummaryLabel =
                storedFeatures.length === 0
                  ? "Sem features detectadas"
                  : enabledFeatureCount === storedFeatures.length
                    ? `${enabledFeatureCount} ${enabledFeatureCount === 1 ? "feature ativa" : "features ativas"}`
                    : `${enabledFeatureCount}/${storedFeatures.length} features ativas`;

              return (
                <li
                  key={project.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-6 py-5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{project.name}</p>

                    <p className="truncate text-sm text-muted">{project.deploy_url}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Chip tone="neutral">{authenticationLabels[project.auth_type] ?? project.auth_type}</Chip>

                    <Chip tone={project.verified_at ? "ok" : "warn"}>{project.verified_at ? "Posse verificada" : "Posse pendente"}</Chip>

                    <Chip tone={enabledFeatureCount > 0 ? "ok" : "neutral"}>{featureSummaryLabel}</Chip>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* - Atividade recente - */}

      <section className="space-y-5 rounded-2xl border border-line bg-surface p-7">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-semibold tracking-tight">Atividade nas últimas 24 horas</h2>

          <p className="text-sm text-muted">
            O motor de simulação ainda não foi ligado, então nenhum usuário foi criado. Quando estiver ativo, cada hora aparece preenchida aqui.
          </p>
        </div>
        <DayRail />
      </section>
    </ApplicationShell>
  );
};

export { Overview };
