"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/* - Navegação principal - */

const navigationLinks = [
  { href: "/", label: "Visão geral" },
  { href: "/projects", label: "Projetos" },
  { href: "/pause", label: "Pausa" },
  { href: "/account/password", label: "Senha" },
];

const NavigationLinks = () => {
  const currentPathname = usePathname();

  return (
    <nav
      className="flex gap-1 overflow-x-auto lg:flex-col"
      aria-label="Principal"
    >
      {navigationLinks.map(({ href, label }) => {
        // A rota raiz só fica ativa no caminho exato para não marcar todas as páginas como ativas.

        const isCurrentPage = href === "/" ? currentPathname === "/" : currentPathname.startsWith(href);

        return (
          <Link
            key={href}
            href={href}
            aria-current={isCurrentPage ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${isCurrentPage ? "bg-accent/12 text-accent-text" : "text-muted hover:bg-muted/10 hover:text-ink"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
};

export { NavigationLinks };
