import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

type CookieToSet = { name: string; value: string; options: CookieOptions };

/* - Cliente Supabase do servidor - */

const createSupabaseServerClient = async () => {
  const cookieStore = await cookies();

  // Server Components e Server Actions usam cookies do Next.js; setAll pode falhar em Server Components, então a renovação fica no middleware.

  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet: CookieToSet[]) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // O middleware cuida da renovação da sessão quando os cookies não podem ser escritos neste contexto de renderização.
        }
      },
    },
  });
};

export { createSupabaseServerClient };
