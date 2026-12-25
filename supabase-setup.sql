-- Rode este arquivo no Supabase: SQL Editor > New query > Run
-- (se você já rodou a versão anterior, rode também a parte "TROCAR POLÍTICAS" abaixo)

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

alter table public.avaliacoes enable row level security;

-- TROCAR POLÍTICAS (apaga as antigas, se existirem)
drop policy if exists "enviar avaliacao" on public.avaliacoes;
drop policy if exists "admin ve" on public.avaliacoes;
drop policy if exists "admin avalia" on public.avaliacoes;

-- Qualquer pessoa pode ENVIAR uma avaliação (sempre como pendente)
create policy "enviar avaliacao" on public.avaliacoes
  for insert to anon, authenticated
  with check (status = 'pendente' and nota is null);

-- Somente o administrador (este e-mail) pode VER e AVALIAR
create policy "admin ve" on public.avaliacoes
  for select to authenticated
  using ((auth.jwt() ->> 'email') = 'gabrielfernando.st01@gmail.com');

create policy "admin avalia" on public.avaliacoes
  for update to authenticated
  using ((auth.jwt() ->> 'email') = 'gabrielfernando.st01@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'gabrielfernando.st01@gmail.com');
