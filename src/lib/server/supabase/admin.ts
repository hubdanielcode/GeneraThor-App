import "server-only";
import { createClient } from "@supabase/supabase-js";

// A service role ignora RLS e só deve ser usada no servidor após validações explícitas de autorização e posse.

const createSupabaseAdminClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing Supabase admin environment variables.");
  }

  // Desativa persistência e refresh porque o cliente administrativo roda por requisição no servidor, sem sessão de usuário.

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
};

export { createSupabaseAdminClient };
