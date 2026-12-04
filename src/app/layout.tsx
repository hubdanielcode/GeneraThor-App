import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/instrument-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "GeneraThor",
  description: "Usuários simulados para os seus projetos, 24 horas por dia",
};

/* - Layout raiz - */

const RootLayout = ({ children }: { children: React.ReactNode }) => (
  <html lang="pt-BR">
    <body className="min-h-screen select-none">{children}</body>
  </html>
);

export default RootLayout;
