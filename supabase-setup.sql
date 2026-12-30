-- Rode este arquivo no Supabase: SQL Editor > New query > Run
-- Pode rodar de novo quantas vezes quiser (não duplica nada).

create table if not exists public.avaliacoes (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  nome text not null,
  idade int,
  id_jogo text,
  respostas jsonb not null,
  status text not null default 'pendente' check (status in ('pendente','aprovado','reprovado')),
  nota numeric(3,1) check (nota >= 0 and nota <= 10),
  observacao text
);

-- Colunas do Discord (preenchidas pelo servidor ao enviar a avaliação)
alter table public.avaliacoes add column if not exists discord_id text;
alter table public.avaliacoes add column if not exists discord_nome text;
alter table public.avaliacoes add column if not exists discord_avatar text;

-- Cada pessoa do Discord só pode enviar UMA avaliação
-- (para liberar uma nova tentativa, apague a linha dela em Table Editor > avaliacoes)
create unique index if not exists avaliacoes_discord_id_unico on public.avaliacoes (discord_id);

alter table public.avaliacoes enable row level security;

-- ============ LISTA DE ADMINISTRADORES / CORRETORES ============
-- Quem estiver nesta lista (e tiver usuário criado em Authentication > Users)
-- consegue ver e avaliar as respostas.
create table if not exists public.administradores (
  email text primary key
);
alter table public.administradores enable row level security; -- sem políticas: ninguém lê pelo site

insert into public.administradores (email) values
  ('gabrielfernando.st01@gmail.com'),
  ('TROQUE_PELO_EMAIL_DO_NOVO_USUARIO')   -- <<< troque aqui pelo e-mail do novo usuário
on conflict (email) do nothing;

-- Função que verifica se quem está logado é administrador
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.administradores
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ============ POLÍTICAS ============
drop policy if exists "enviar avaliacao" on public.avaliacoes;
drop policy if exists "admin ve" on public.avaliacoes;
drop policy if exists "admin avalia" on public.avaliacoes;

-- IMPORTANTE: não existe mais política de INSERT pelo navegador.
-- As avaliações só entram pelo servidor (/api/enviar), que confere o cargo Oficial no Discord.

-- Administradores da lista podem VER e AVALIAR
create policy "admin ve" on public.avaliacoes
  for select to authenticated using (public.is_admin());

create policy "admin avalia" on public.avaliacoes
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ============ PARA ADICIONAR OUTRO CORRETOR NO FUTURO ============
-- 1) crie o usuário em Authentication > Users (Auto Confirm User)
-- 2) rode apenas esta linha, com o e-mail dele:
--    insert into public.administradores (email) values ('email@exemplo.com') on conflict do nothing;
-- Para remover o acesso de alguém:
--    delete from public.administradores where email = 'email@exemplo.com';
