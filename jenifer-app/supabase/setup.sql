-- ============================================================
-- Jenifer Feito Flor: tabelas de clientes e pedidos
-- ============================================================
-- Como usar:
-- 1. Troque EMAIL_DA_JENIFER abaixo pelo e-mail que a Jenifer
--    vai usar para entrar na área de pedidos do site.
--    Exemplo: 'jenifer@exemplo.com'
--    ATENÇÃO: troque nas DUAS políticas marcadas com
--    "TROQUE AQUI" (leitura e atualização de pedidos).
-- 2. No painel do Supabase, abra SQL Editor, cole este arquivo
--    inteiro e clique em Run.
-- 3. Pronto. As tabelas profiles e orders são criadas com a
--    segurança por linha (RLS) ativada.
--
-- Regras de acesso:
-- - Cada cliente lê e edita só o próprio perfil.
-- - Cada cliente cria e lê só os próprios pedidos.
-- - Só o e-mail da Jenifer lê e atualiza todos os pedidos.
-- - Ninguém apaga perfil nem pedido pelo site.
-- ============================================================

-- Perfil da cliente: nome e telefone ligados à conta de login.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  phone text not null,
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Pedidos feitos no site.
-- O id é o número do pedido mostrado para a cliente.
create table if not exists public.orders (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid not null references auth.users (id),
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null,
  -- Itens do pedido em JSON: produto, quantidade e preço.
  items jsonb not null,
  subtotal numeric(10, 2) not null,
  coupon_code text,
  discount numeric(10, 2) not null default 0,
  shipping_label text not null,
  -- Frete vazio (null) significa valor a calcular.
  shipping_price numeric(10, 2),
  total numeric(10, 2) not null,
  delivery_type text not null check (
    delivery_type in ('Retirada', 'Entrega', 'Envio')
  ),
  cep text,
  street text,
  address_number text,
  complement text,
  district text,
  city text,
  uf text,
  needed_date date,
  notes text,
  status text not null default 'novo' check (
    status in (
      'novo',
      'confirmado',
      'em produção',
      'enviado',
      'entregue',
      'cancelado'
    )
  )
);

-- Índices para as consultas mais comuns.
create index if not exists orders_user_id_idx
  on public.orders (user_id);
create index if not exists orders_created_at_idx
  on public.orders (created_at desc);
create index if not exists orders_status_idx
  on public.orders (status);

-- Segurança por linha (RLS) nas duas tabelas.
alter table public.profiles enable row level security;
alter table public.orders enable row level security;

-- ---------- Políticas da tabela profiles ----------

drop policy if exists "cliente le o proprio perfil" on public.profiles;
create policy "cliente le o proprio perfil"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "cliente cria o proprio perfil" on public.profiles;
create policy "cliente cria o proprio perfil"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "cliente edita o proprio perfil" on public.profiles;
create policy "cliente edita o proprio perfil"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------- Políticas da tabela orders ----------

-- A cliente cria pedido só para ela mesma.
drop policy if exists "cliente cria o proprio pedido" on public.orders;
create policy "cliente cria o proprio pedido"
  on public.orders
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- A cliente lê só os próprios pedidos.
drop policy if exists "cliente le os proprios pedidos" on public.orders;
create policy "cliente le os proprios pedidos"
  on public.orders
  for select
  to authenticated
  using (auth.uid() = user_id);

-- TROQUE AQUI: a Jenifer lê todos os pedidos.
-- Troque EMAIL_DA_JENIFER pelo e-mail dela, entre aspas simples.
drop policy if exists "jenifer le todos os pedidos" on public.orders;
create policy "jenifer le todos os pedidos"
  on public.orders
  for select
  to authenticated
  using ((auth.jwt() ->> 'email') = 'jeniferisabele25@gmail.com');

-- TROQUE AQUI: a Jenifer atualiza o status de todos os pedidos.
-- Troque EMAIL_DA_JENIFER pelo mesmo e-mail dela, entre aspas.
drop policy if exists "jenifer atualiza os pedidos" on public.orders;
create policy "jenifer atualiza os pedidos"
  on public.orders
  for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'jeniferisabele25@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'jeniferisabele25@gmail.com');
