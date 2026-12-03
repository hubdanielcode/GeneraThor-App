-- Colunas de controle da detecção automática de features (auditoria e rate limit por projeto)
alter table public.projects
  add column if not exists features_detected_at timestamptz,
  add column if not exists features_detection_last_attempt_at timestamptz;

-- Permite que o dono atualize os campos liberados (como features revisadas) respeitando RLS por owner_id.
-- O revoke/grant da migração 002 garante que o cliente autenticado só pode alterar (name, deploy_url, auth_type, features).
drop policy if exists "projects_update_own" on public.projects;
create policy "projects_update_own" on public.projects
  for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Atualiza o trigger de proteção para cobrir também as colunas de controle de detecção de features.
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
      -- Todo projeto criado diretamente por usuário autenticado começa sem verificação e sem detecção gravada.
      new.verified_at := null;
      new.verification_last_checked_at := null;
      new.verification_last_attempt_at := null;
      new.features_detected_at := null;
      new.features_detection_last_attempt_at := null;
    elsif tg_op = 'UPDATE' then
      -- Se a URL do deploy mudar, exige nova prova de posse e nova detecção; caso contrário, preserva os metadados do servidor.
      if new.deploy_url is distinct from old.deploy_url then
        new.verified_at := null;
        new.verification_last_checked_at := null;
        new.verification_last_attempt_at := null;
        new.features_detected_at := null;
        new.features_detection_last_attempt_at := null;
      else
        new.verified_at := old.verified_at;
        new.verification_last_checked_at := old.verification_last_checked_at;
        new.verification_last_attempt_at := old.verification_last_attempt_at;
        new.features_detected_at := old.features_detected_at;
        new.features_detection_last_attempt_at := old.features_detection_last_attempt_at;
      end if;
    end if;
  end if;
  return new;
end;
$$;
