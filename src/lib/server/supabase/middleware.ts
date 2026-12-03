import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieToSet = { name: string; value: string; options: CookieOptions };

// Rotas acessíveis sem sessão ativa; inclui a rota que troca o código de confirmação/recuperação por sessão.

const publicPathnames = ["/login", "/signup", "/forgot-password", "/authentication/confirm-account"];

/* - Renovação de sessão e proteção de rotas - */

const updateSession = async (request: NextRequest) => {
  let nextResponse = NextResponse.next({ request });

  const supabaseServerClient = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet: CookieToSet[]) => {
        // Espelha os cookies renovados tanto na request (para o Server Component atual) quanto na response enviada ao navegador.
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        nextResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => nextResponse.cookies.set(name, value, options));
      },
    },
  });

  // O getUser valida o token no Supabase; isso evita confiar em um cookie de sessão antigo ou adulterado.

  const {
    data: { user },
  } = await supabaseServerClient.auth.getUser();
  const requestPathname = request.nextUrl.pathname;
  const isPublicPathname = publicPathnames.some(
    (publicPathname) => requestPathname === publicPathname || requestPathname.startsWith(`${publicPathname}/`),
  );

  // Bloqueia qualquer rota privada quando não há usuário autenticado, limpando query strings anteriores.

  if (!user && !isPublicPathname) {
    const loginRedirectUrl = request.nextUrl.clone();
    loginRedirectUrl.pathname = "/login";
    loginRedirectUrl.search = "";
    return NextResponse.redirect(loginRedirectUrl);
  }

  // Evita que um usuário já autenticado permaneça nas telas de entrada e cadastro.

  if (user && (requestPathname === "/login" || requestPathname === "/signup")) {
    const homeRedirectUrl = request.nextUrl.clone();
    homeRedirectUrl.pathname = "/";
    homeRedirectUrl.search = "";
    return NextResponse.redirect(homeRedirectUrl);
  }

  return nextResponse;
};

export { updateSession };
