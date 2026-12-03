import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient, safeRedirectPath } from "@/lib/server";

const emailOtpTypes: EmailOtpType[] = ["signup", "email", "recovery", "invite", "magiclink", "email_change"];

const GET = async (request: NextRequest) => {
  const { searchParams, origin } = request.nextUrl;
  const authenticationCode = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type") as EmailOtpType | null;
  const safeNextPath = safeRedirectPath(searchParams.get("next"));
  const confirmationFailureRedirect = NextResponse.redirect(`${origin}/login?error=confirmFailed`);
  const supabaseServerClient = await createSupabaseServerClient();

  // O fluxo PKCE do Supabase envia "code"; a troca por sessão é feita no servidor para manter os tokens fora do cliente.

  if (authenticationCode) {
    const { error: codeExchangeError } = await supabaseServerClient.auth.exchangeCodeForSession(authenticationCode);
    return codeExchangeError ? confirmationFailureRedirect : NextResponse.redirect(`${origin}${safeNextPath}`);
  }

  // O fluxo com template customizado envia token_hash e type; validamos o tipo antes de chamar verifyOtp.

  if (tokenHash && otpType && emailOtpTypes.includes(otpType)) {
    const { error: otpVerificationError } = await supabaseServerClient.auth.verifyOtp({ type: otpType, token_hash: tokenHash });
    return otpVerificationError ? confirmationFailureRedirect : NextResponse.redirect(`${origin}${safeNextPath}`);
  }

  return confirmationFailureRedirect;
};

export { GET };
