import { requireAuthenticatedUser } from "@/lib/server";
import {
  ApplicationShell,
  PageTitle,
  Chip,
  ConfirmRemoveButton,
  CopyButton,
  Field,
  LocalDateTime,
  Notice,
  SubmitButton,
  inputClassName,
} from "@/shared/components";
import { addProject, removeProject, verifyProjectOwnership } from "@/actions";
import { parseStoredProjectFeatures } from "@/lib/validations";
import { maximumProjectsPerAccount, authenticationLabels } from "@/shared/utils";
import { verificationFilePath, verificationMetaTagName } from "@/lib/server/projects/verification";
import { DetectedFeaturesSection } from "../components/DetectedFeaturesSection";

type SearchParameters = Promise<{ error?: string; message?: string; project?: string }>;

/* - Página de projetos - */

const Projects = async ({ searchParameters }: { searchParameters: SearchParameters }) => {
  const { supabaseServerClient, authenticatedUser } = await requireAuthenticatedUser();
  const { error: messageCodeFromUrl, message: successCodeFromUrl, project: highlightedProjectId } = await searchParameters;
  const { data: projectRows } = await supabaseServerClient
    .from("projects")
    .select("id, name, deploy_url, auth_type, features, verification_token, verified_at, verification_last_checked_at, features_detected_at")
    .order("created_at");
  const projectList = projectRows ?? [];

  return (
    <ApplicationShell email={authenticatedUser.email ?? ""}>
      <PageTitle
        title="Projetos"
        description={`Você vinculou ${projectList.length} de ${maximumProjectsPerAccount} projetos. As features de cada um são detectadas automaticamente.`}
      />

      <Notice
        code={messageCodeFromUrl}
        kind="error"
      />
      <Notice
        code={successCodeFromUrl}
        kind="success"
      />

      {/* - Formulário de vínculo - */}
      <section className="rounded-2xl border border-line bg-surface p-7">
        <h2 className="mb-5 font-display text-xl font-semibold tracking-tight">Vincular projeto</h2>

        <form
          action={addProject}
          className="grid gap-5 sm:grid-cols-2"
        >
          <Field
            label="Nome"
            name="name"
            placeholder="Meu projeto"
          />
          <Field
            label="URL do deploy"
            name="deployUrl"
            type="url"
            placeholder="https://meu-projeto.vercel.app"
          />

          <label className="flex flex-col gap-3">
            <span className="text-sm font-medium">Tipo de autenticação</span>
            <select
              name="authenticationType"
              className={inputClassName}
              defaultValue="supabase"
            >
              <option value="supabase">Supabase Auth</option>
              <option value="custom">Login próprio</option>
              <option value="none">Sem login</option>
            </select>
          </label>

          <div className="flex items-end">
            <SubmitButton pendingLabel="Vinculando...">Vincular projeto</SubmitButton>
          </div>
        </form>
      </section>

      {/* - Lista de projetos - */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold tracking-tight">Projetos vinculados</h2>

        {projectList.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">
            Nenhum projeto vinculado. Preencha o formulário acima para começar.
          </p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {projectList.map((project) => {
              // Monta a meta tag pronta com o token do projeto para o dono apenas copiar e colar no <head>.

              const verificationMetaTagSnippet = `<meta name="${verificationMetaTagName}" content="${project.verification_token}" />`;

              // Destaca o item específico quando uma tentativa de verificação retorna erro para este projeto.

              const isHighlightedWithError = Boolean(messageCodeFromUrl && highlightedProjectId === project.id);

              return (
                <li
                  key={project.id}
                  className={`space-y-3 px-6 py-5 ${isHighlightedWithError ? "bg-danger/5" : ""}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold">{project.name}</p>
                      <p className="truncate text-sm text-muted">{project.deploy_url}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <Chip tone="neutral">{authenticationLabels[project.auth_type] ?? project.auth_type}</Chip>
                      <Chip tone={project.verified_at ? "ok" : "warn"}>{project.verified_at ? "Posse verificada" : "Posse pendente"}</Chip>

                      {!project.verified_at && (
                        <form action={verifyProjectOwnership}>
                          <input
                            type="hidden"
                            name="id"
                            value={project.id}
                          />
                          <SubmitButton
                            variant="ghost"
                            pendingLabel="Verificando..."
                          >
                            Verificar agora
                          </SubmitButton>
                        </form>
                      )}

                      <form action={removeProject}>
                        <input
                          type="hidden"
                          name="id"
                          value={project.id}
                        />
                        <ConfirmRemoveButton />
                      </form>
                    </div>
                  </div>

                  {/* O token só é exibido enquanto a posse não foi verificada para orientar a prova de domínio. */}
                  {!project.verified_at && (
                    <div className="space-y-3 rounded-lg bg-bg p-4 text-xs text-muted">
                      <p>Para provar que o projeto é seu, publique o token em um dos lugares abaixo:</p>

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p>
                            Arquivo: <code className="font-semibold text-ink">{verificationFilePath}</code> (conteúdo deve ser apenas o token)
                          </p>
                          <CopyButton
                            value={project.verification_token}
                            label="Copiar token"
                          />
                        </div>
                        <code className="block select-all break-all rounded-md border border-line bg-surface px-3 py-2 font-semibold text-ink">
                          {project.verification_token}
                        </code>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p>Ou via meta tag no HTML da página inicial:</p>
                          <CopyButton
                            value={verificationMetaTagSnippet}
                            label="Copiar meta tag"
                          />
                        </div>
                        <code className="block select-all break-all rounded-md border border-line bg-surface px-3 py-2 font-semibold text-ink">
                          {verificationMetaTagSnippet}
                        </code>
                      </div>

                      <p>Depois de publicar, clique em “Verificar agora”.</p>
                    </div>
                  )}

                  {project.verified_at && (
                    <DetectedFeaturesSection
                      projectId={project.id}
                      features={parseStoredProjectFeatures(project.features)}
                      featuresDetectedAt={project.features_detected_at}
                    />
                  )}

                  {project.verified_at && project.verification_last_checked_at && (
                    <p className="text-xs text-muted">
                      Última checagem de posse: <LocalDateTime isoDate={project.verification_last_checked_at} />
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </ApplicationShell>
  );
};

export { Projects };
