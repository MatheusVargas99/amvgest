-- ============================================================
-- AMV ENGENHARIA - Schema do banco de dados (Supabase / Postgres)
-- Execute este arquivo no SQL Editor do Supabase (uma vez só).
-- ============================================================

-- Extensões (UUID e funções de tempo)
create extension if not exists "pgcrypto";

-- ============================================================
-- 1) CLIENTES
-- ============================================================
create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  tipo text not null default 'PF' check (tipo in ('PF','PJ')),
  documento text,                      -- CPF ou CNPJ
  email text,
  telefone text,
  endereco text,
  cidade text,
  estado text,
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_clientes_nome on public.clientes using gin (to_tsvector('portuguese', nome));

-- ============================================================
-- 2) PROJETOS
-- ============================================================
create table if not exists public.projetos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete restrict,
  titulo text not null,
  tipo text,                           -- Arquitetônico, Estrutural, Hidráulico, Elétrico...
  endereco_obra text,
  responsavel_tecnico text,
  data_inicio date,
  data_entrega_prevista date,
  data_entrega_real date,
  status text not null default 'em_andamento'
    check (status in ('orcamento','em_andamento','aguardando_cliente','concluido','cancelado','suspenso')),
  valor_total numeric(14,2) default 0,
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_projetos_cliente on public.projetos(cliente_id);
create index if not exists idx_projetos_status on public.projetos(status);
create index if not exists idx_projetos_entrega on public.projetos(data_entrega_prevista);

-- ============================================================
-- 3) PROTOCOLOS (vínculos com órgãos públicos / concessionárias)
-- ============================================================
create table if not exists public.protocolos (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid references public.projetos(id) on delete cascade,
  cliente_id uuid references public.clientes(id) on delete set null,
  tipo text not null
    check (tipo in ('prefeitura','bombeiros','crea_art','concessionaria','ambiental','outro')),
  orgao text,                          -- Ex.: Prefeitura SP, CB-SP, CREA-SP, Sabesp, Enel, CETESB
  numero_protocolo text,
  descricao text,
  data_entrada date,
  data_vencimento date,
  status text not null default 'em_analise'
    check (status in ('em_analise','aprovado','exigencia','vencido','arquivado')),
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_protocolos_projeto on public.protocolos(projeto_id);
create index if not exists idx_protocolos_vencimento on public.protocolos(data_vencimento);
create index if not exists idx_protocolos_status on public.protocolos(status);

-- ============================================================
-- 4) FINANCEIRO - lançamentos a receber / a pagar
-- ============================================================
create table if not exists public.financeiro (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('receber','pagar')),
  descricao text not null,
  categoria text,                      -- Ex.: projeto, salario, aluguel, software, ART...
  cliente_id uuid references public.clientes(id) on delete set null,
  projeto_id uuid references public.projetos(id) on delete set null,
  valor numeric(14,2) not null check (valor >= 0),
  data_emissao date not null default current_date,
  data_vencimento date not null,
  data_pagamento date,
  forma_pagamento text,                -- PIX, Boleto, TED, Dinheiro, Cartão
  status text not null default 'pendente'
    check (status in ('pendente','pago','vencido','cancelado')),
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_financeiro_tipo on public.financeiro(tipo);
create index if not exists idx_financeiro_vencimento on public.financeiro(data_vencimento);
create index if not exists idx_financeiro_status on public.financeiro(status);
create index if not exists idx_financeiro_cliente on public.financeiro(cliente_id);

-- ============================================================
-- 5) ITENS PADRÃO (catálogo de serviços para orçamento)
-- ============================================================
create table if not exists public.itens_catalogo (
  id uuid primary key default gen_random_uuid(),
  codigo text unique,
  descricao text not null,
  unidade text default 'un',           -- un, m², m³, h, vb
  valor_unitario numeric(14,2) not null default 0,
  categoria text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Seed sugerido (serviços comuns AMV)
insert into public.itens_catalogo (codigo, descricao, unidade, valor_unitario, categoria) values
  ('PRJ-ARQ', 'Projeto Arquitetônico Residencial', 'm²', 35.00, 'Projetos'),
  ('PRJ-EST', 'Projeto Estrutural', 'm²', 28.00, 'Projetos'),
  ('PRJ-HID', 'Projeto Hidrossanitário', 'm²', 12.00, 'Projetos'),
  ('PRJ-ELE', 'Projeto Elétrico', 'm²', 12.00, 'Projetos'),
  ('PRJ-SPDA', 'Projeto SPDA', 'vb', 1800.00, 'Projetos'),
  ('LAU-AVCB', 'Laudo e Projeto AVCB / CLCB', 'vb', 2500.00, 'Laudos'),
  ('LAU-HAB', 'Levantamento para Habite-se', 'vb', 1500.00, 'Laudos'),
  ('APR-PREF', 'Aprovação em Prefeitura', 'vb', 2200.00, 'Aprovações'),
  ('ART-CREA', 'Anotação de Responsabilidade Técnica (ART)', 'un', 280.00, 'Documentação'),
  ('REG-CART', 'Regularização de Imóvel', 'vb', 3500.00, 'Regularização'),
  ('CONS-TEC', 'Consultoria Técnica (hora)', 'h', 180.00, 'Consultoria')
on conflict (codigo) do nothing;

-- ============================================================
-- 6) ORÇAMENTOS
-- ============================================================
create table if not exists public.orcamentos (
  id uuid primary key default gen_random_uuid(),
  numero text unique,                  -- Ex.: ORC-2026-0001
  cliente_id uuid references public.clientes(id) on delete set null,
  titulo text not null,
  data_emissao date not null default current_date,
  validade_dias int not null default 15,
  prazo_entrega text,                  -- Ex.: 30 dias úteis
  forma_pagamento text,
  condicoes text,                      -- Texto livre de condições
  observacoes text,
  desconto numeric(14,2) default 0,
  valor_total numeric(14,2) default 0,
  status text not null default 'rascunho'
    check (status in ('rascunho','enviado','aprovado','recusado','expirado')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_orcamentos_cliente on public.orcamentos(cliente_id);
create index if not exists idx_orcamentos_status on public.orcamentos(status);

-- ============================================================
-- 7) ITENS DO ORÇAMENTO
-- ============================================================
create table if not exists public.orcamento_itens (
  id uuid primary key default gen_random_uuid(),
  orcamento_id uuid not null references public.orcamentos(id) on delete cascade,
  item_catalogo_id uuid references public.itens_catalogo(id),
  descricao text not null,
  unidade text default 'un',
  quantidade numeric(14,3) not null default 1,
  valor_unitario numeric(14,2) not null default 0,
  subtotal numeric(14,2) generated always as (quantidade * valor_unitario) stored,
  ordem int default 0
);

create index if not exists idx_orcitens_orc on public.orcamento_itens(orcamento_id);

-- ============================================================
-- 8) FUNÇÕES E TRIGGERS
-- ============================================================

-- Atualizar atualizado_em automaticamente
create or replace function public.set_atualizado_em()
returns trigger language plpgsql as $$
begin
  new.atualizado_em = now();
  return new;
end$$;

drop trigger if exists trg_clientes_upd on public.clientes;
create trigger trg_clientes_upd before update on public.clientes
  for each row execute function public.set_atualizado_em();

drop trigger if exists trg_projetos_upd on public.projetos;
create trigger trg_projetos_upd before update on public.projetos
  for each row execute function public.set_atualizado_em();

drop trigger if exists trg_protocolos_upd on public.protocolos;
create trigger trg_protocolos_upd before update on public.protocolos
  for each row execute function public.set_atualizado_em();

drop trigger if exists trg_financeiro_upd on public.financeiro;
create trigger trg_financeiro_upd before update on public.financeiro
  for each row execute function public.set_atualizado_em();

drop trigger if exists trg_orcamentos_upd on public.orcamentos;
create trigger trg_orcamentos_upd before update on public.orcamentos
  for each row execute function public.set_atualizado_em();

-- Atualizar valor_total do orçamento ao alterar itens
create or replace function public.recalcular_orcamento()
returns trigger language plpgsql as $$
declare
  v_id uuid;
begin
  v_id := coalesce(new.orcamento_id, old.orcamento_id);
  update public.orcamentos
     set valor_total = coalesce((
       select sum(quantidade * valor_unitario) from public.orcamento_itens where orcamento_id = v_id
     ),0) - coalesce(desconto,0)
   where id = v_id;
  return null;
end$$;

drop trigger if exists trg_recalc_orc on public.orcamento_itens;
create trigger trg_recalc_orc after insert or update or delete on public.orcamento_itens
  for each row execute function public.recalcular_orcamento();

-- Marcar como vencido lançamentos passados (executar via cron/manual)
create or replace function public.marcar_vencidos() returns void language sql as $$
  update public.financeiro
     set status = 'vencido'
   where status = 'pendente' and data_vencimento < current_date;
  update public.protocolos
     set status = 'vencido'
   where status not in ('aprovado','arquivado','vencido')
     and data_vencimento is not null and data_vencimento < current_date;
$$;

-- ============================================================
-- 9) RLS (Row Level Security)
-- Habilitamos RLS e criamos policy permissiva para usuários autenticados.
-- ============================================================
alter table public.clientes          enable row level security;
alter table public.projetos          enable row level security;
alter table public.protocolos        enable row level security;
alter table public.financeiro        enable row level security;
alter table public.itens_catalogo    enable row level security;
alter table public.orcamentos        enable row level security;
alter table public.orcamento_itens   enable row level security;

do $$
declare t text;
begin
  for t in select unnest(array['clientes','projetos','protocolos','financeiro','itens_catalogo','orcamentos','orcamento_itens'])
  loop
    execute format('drop policy if exists "auth_all" on public.%I;', t);
    execute format('create policy "auth_all" on public.%I for all to authenticated using (true) with check (true);', t);
  end loop;
end$$;

-- ============================================================
-- 10) VIEWS úteis para o dashboard
-- ============================================================
create or replace view public.v_dashboard_financeiro as
select
  date_trunc('month', data_vencimento)::date as mes,
  sum(case when tipo='receber' and status='pago'      then valor else 0 end) as recebido,
  sum(case when tipo='receber' and status='pendente'  then valor else 0 end) as a_receber,
  sum(case when tipo='pagar'   and status='pago'      then valor else 0 end) as pago,
  sum(case when tipo='pagar'   and status='pendente'  then valor else 0 end) as a_pagar
from public.financeiro
group by 1
order by 1;

create or replace view public.v_alertas_vencimento as
  select 'protocolo' as origem, id, projeto_id, descricao as titulo, data_vencimento, status
    from public.protocolos
   where data_vencimento is not null and data_vencimento <= current_date + interval '30 days'
     and status not in ('aprovado','arquivado')
union all
  select 'projeto' as origem, id, id, titulo, data_entrega_prevista, status
    from public.projetos
   where data_entrega_prevista is not null and data_entrega_prevista <= current_date + interval '30 days'
     and status in ('em_andamento','aguardando_cliente')
union all
  select 'financeiro' as origem, id, projeto_id, descricao, data_vencimento, status
    from public.financeiro
   where status = 'pendente' and data_vencimento <= current_date + interval '15 days';
