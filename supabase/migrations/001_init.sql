-- Tabela de projetos vinculados (um dono por projeto)
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  deploy_url text not null check (deploy_url ~ '^https://'),
  auth_type text not null check (auth_type in ('supabase', 'custom', 'none')),
  features jsonb not null default '[]'::jsonb,
  verification_token text not null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (owner_id, deploy_url)
);

-- Estado de pausa por dono (a pausa só vale para os projetos de quem pausa)
create table public.generator_settings (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  paused boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Limite de projetos por conta, aplicado no banco
create function public.enforce_project_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.projects where owner_id = new.owner_id) >= 6 then
    raise exception 'project_limit_reached';
  end if;
  return new;
end $$;

create trigger projects_limit before insert on public.projects
for each row execute function public.enforce_project_limit();

-- RLS: cada pessoa só enxerga e altera o que é dela
alter table public.projects enable row level security;
alter table public.generator_settings enable row level security;

create policy "projects_select_own" on public.projects for select using (auth.uid() = owner_id);
create policy "projects_insert_own" on public.projects for insert with check (auth.uid() = owner_id);
create policy "projects_delete_own" on public.projects for delete using (auth.uid() = owner_id);

create policy "settings_select_own" on public.generator_settings for select using (auth.uid() = owner_id);
create policy "settings_insert_own" on public.generator_settings for insert with check (auth.uid() = owner_id);
create policy "settings_update_own" on public.generator_settings for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
