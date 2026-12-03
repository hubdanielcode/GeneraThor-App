"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/server";
import { pauseStateSchema } from "@/lib/validations";

const setGeneratorPausedState = async (generatorPause: FormData) => {
  // Valida estado e rota de retorno com Zod para impedir valores arbitrários ou open redirect.

  const parsedPauseState = pauseStateSchema.safeParse({
    paused: generatorPause.get("paused"),
    returnTo: generatorPause.get("returnTo") ?? undefined,
  });

  if (!parsedPauseState.success) {
    redirect("/pause?error=invalidData");
  }

  const isGeneratorPaused = parsedPauseState.data.paused === "true";
  const returnPath = parsedPauseState.data.returnTo ?? "/pause";
  const supabaseServerClient = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabaseServerClient.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // O upsert mantém uma única linha de configuração por dono, garantindo que a pausa afete apenas os projetos dele.

  const { error: generatorSettingsUpsertError } = await supabaseServerClient.from("generator_settings").upsert({
    owner_id: user.id,
    paused: isGeneratorPaused,
    updated_at: new Date().toISOString(),
  });

  if (generatorSettingsUpsertError) {
    redirect(`${returnPath}?error=generic`);
  }

  // Revalida as duas páginas que exibem o estado do gerador e mantém o usuário na tela de origem.

  revalidatePath("/");
  revalidatePath("/pause");
  redirect(`${returnPath}?message=${isGeneratorPaused ? "generatorPaused" : "generatorResumed"}`);
};

export { setGeneratorPausedState };
