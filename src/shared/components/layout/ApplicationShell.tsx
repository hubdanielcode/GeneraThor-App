import { signOut } from "@/actions";
import { Wordmark } from "./Wordmark";
import { NavigationLinks } from "./NavigationLinks";

/* - Estrutura das telas autenticadas - */

const ApplicationShell = ({ email, children }: { email: string; children: React.ReactNode }) => (
  <div className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
    <aside className="flex flex-col gap-4 border-b border-line bg-surface px-4 py-4 lg:sticky lg:top-0 lg:h-screen lg:gap-10 lg:border-b-0 lg:border-r lg:px-5 lg:py-6">
      <div className="flex items-center justify-between">
        <Wordmark />
        <form
          action={signOut}
          className="lg:hidden"
        >
          <button className="cursor-pointer text-sm font-medium text-muted hover:text-ink">Sair</button>
        </form>
      </div>

      <NavigationLinks />

      <div className="mt-auto hidden space-y-2 border-t border-line pt-4 lg:block">
        <p
          className="truncate text-xs text-muted"
          title={email}
        >
          {email}
        </p>
        <form action={signOut}>
          <button className="cursor-pointer text-sm font-medium hover:text-accent-text">Sair da conta</button>
        </form>
      </div>
    </aside>

    <main className="mx-auto w-full max-w-4xl space-y-10 px-5 py-8 sm:px-10 lg:py-14">{children}</main>
  </div>
);

const PageTitle = ({ title, description }: { title: string; description?: string }) => (
  <header className="space-y-2">
    <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
    {description && <p className="max-w-xl text-sm text-muted">{description}</p>}
  </header>
);

export { ApplicationShell, PageTitle };
