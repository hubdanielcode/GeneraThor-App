import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/server/supabase/middleware";

const middleware = (request: NextRequest) => updateSession(request);

export { middleware };

// Ignora assets internos do Next.js e arquivos de imagem públicos para que logo e ilustrações carreguem mesmo em telas sem login.

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
