-- Colunas de controle da verificação de posse
alter table public.projects
  add column if not exists verification_last_checked_at timestamptz,
  add column if not exists verification_last_attempt_at timestamptz;

-- Garante que o cliente autenticado não consiga forjar estado de verificação ou trocar o dono/token.
-- O servidor usa a service role para gravar o resultado após a checagem segura.

revoke update on public.projects from anon, authenticated;
grant update (name, deploy_url, auth_type, features) on public.projects to authenticated;

-- Impede que inserts/updates feitos com JWT de usuário gravem ou forjem campos de verificação.

create or replace function public.protect_project_verification_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare

  -- Usa auth.role() (compatível com PostgREST 12+) com fallback para versões anteriores.

  request_role text := coalesce(auth.role(), current_setting('request.jwt.claim.role', true), '');
begin
  if request_role <> 'service_role' then
    if tg_op = 'INSERT' then

      -- Todo projeto criado diretamente por usuário autenticado começa como não verificado.

      new.verified_at := null;
      new.verification_last_checked_at := null;
      new.verification_last_attempt_at := null;
    elsif tg_op = 'UPDATE' then

      -- Se a URL do deploy mudar, exige nova prova de posse; caso contrário, mantém o estado anterior intacto.

      if new.deploy_url is distinct from old.deploy_url then
        new.verified_at := null;
        new.verification_last_checked_at := null;
        new.verification_last_attempt_at := null;
      else
        new.verified_at := old.verified_at;
        new.verification_last_checked_at := old.verification_last_checked_at;
        new.verification_last_attempt_at := old.verification_last_attempt_at;
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists projects_protect_verification_columns on public.projects;
create trigger projects_protect_verification_columns
before insert or update on public.projects
for each row execute function public.protect_project_verification_columns();

-- Índice simples para consultas por dono/data.

create index if not exists projects_owner_created_at_idx on public.projects (owner_id, created_at);
