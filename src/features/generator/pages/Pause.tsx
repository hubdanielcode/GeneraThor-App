import { requireAuthenticatedUser } from "@/lib/server";
import { ApplicationShell, PageTitle, Notice, SubmitButton } from "@/shared/components";
import { setGeneratorPausedState } from "@/actions";

type SearchParameters = Promise<{ error?: string; message?: string }>;

/* - Página de pausa do gerador - */

const Pause = async ({ searchParameters }: { searchParameters: SearchParameters }) => {
  const { supabaseServerClient, authenticatedUser } = await requireAuthenticatedUser();
  const { error: errorCodeFromUrl, message: messageCodeFromUrl } = await searchParameters;
  const { data: generatorSettingsRow } = await supabaseServerClient.from("generator_settings").select("paused").maybeSingle();
  const isGeneratorPaused = generatorSettingsRow?.paused ?? false;

  return (
    <ApplicationShell email={authenticatedUser.email ?? ""}>
      <PageTitle
        title="Pausar o gerador"
        description="Pause quando precisar testar algo nos seus projetos sem interferência. A pausa vale somente para os seus projetos."
      />

      <Notice
        code={errorCodeFromUrl}
        kind="error"
      />

      <Notice
        code={messageCodeFromUrl}
        kind="success"
      />

      <section className="max-w-md space-y-5 rounded-2xl border border-line bg-surface p-7">
        <div className="flex items-center gap-3">
          <span className={`size-3 rounded-full ${isGeneratorPaused ? "bg-warn" : "bg-ok"}`} />

          <p className="font-display text-2xl font-semibold tracking-tight">{isGeneratorPaused ? "Gerador pausado" : "Gerador ativo"}</p>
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
            value="/pause"
          />

          <SubmitButton pendingLabel={isGeneratorPaused ? "Retomando..." : "Pausando..."}>
            {isGeneratorPaused ? "Retomar gerador" : "Pausar gerador"}
          </SubmitButton>
        </form>
      </section>
    </ApplicationShell>
  );
};

export { Pause };
