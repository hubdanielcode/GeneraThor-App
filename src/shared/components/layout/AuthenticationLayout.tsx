import Image from "next/image";
import { Wordmark } from "./Wordmark";

/* - Layout das telas de autenticação - */

const AuthenticationLayout = ({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) => (
  <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
    <aside className="relative hidden overflow-hidden border-r border-accent/30 bg-brand p-12 text-brand-fg lg:flex lg:flex-col lg:justify-between">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent via-gold to-lightning" />
      <Wordmark />

      <div className="pointer-events-none absolute right-12 translate-y-[60%]">
        <div className="absolute inset-0 -z-10 scale-125 rounded-full bg-gradient-to-tr from-accent/35 via-lightning/25 to-gold/25 blur-3xl" />

        <Image
          src="/hammer.png"
          alt=""
          width={320}
          height={320}
          className="rounded-[2.5rem] ring-1 ring-lightning/30"
        />
      </div>

      <div className="relative max-w-md space-y-2">
        <h2 className="font-display text-4xl font-semibold leading-[1.1] tracking-tight">
          Seus projetos com usuários ativos a qualquer hora, a qualquer dia.
        </h2>

        <p className="text-base text-brand-fg/70">Vincule seus sites, deixe o gerador simular o uso e acompanhe tudo daqui.</p>
      </div>
    </aside>

    <main className="flex items-center justify-center p-6 sm:p-12">
      <div className="w-full max-w-sm space-y-8">
        <Wordmark className="lg:hidden" />

        <div className="space-y-2">
          <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>

          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>

        {children}
      </div>
    </main>
  </div>
);

export { AuthenticationLayout };
