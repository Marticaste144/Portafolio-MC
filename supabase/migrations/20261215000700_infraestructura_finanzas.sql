-- =============================================================================
-- MC. · Migración 7: infraestructura (dominios, hosting, vencimientos) y finanzas
--
-- Finanzas en ARS y USD por separado. No existe ningún total que sume
-- monedas distintas: los reportes agrupan por moneda y una conversión es un
-- registro explícito con tasa, fuente y los dos movimientos que vincula.
-- =============================================================================

create type public.provider_kind as enum ('dominio', 'hosting', 'base_de_datos', 'email', 'pagos', 'otro');
create type public.infra_kind as enum ('dominio', 'hosting', 'base_de_datos', 'email', 'certificado', 'otro');
create type public.infra_payer as enum ('mc', 'cliente');
create type public.movement_kind as enum ('ingreso', 'egreso');

create table public.providers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 120),
  kind public.provider_kind not null,
  website text check (website is null or website ~ '^https://[^\s]+$'),
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now()
);

create table public.infra_services (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete restrict,
  kind public.infra_kind not null,
  -- Dominio, nombre del plan o del recurso (nunca credenciales)
  name text not null check (char_length(name) between 1 and 200),
  client_id uuid references public.clients (id) on delete restrict,
  project_id uuid references public.client_projects (id) on delete restrict,
  payer public.infra_payer not null,
  billing_cycle public.billing_frequency,
  cost_amount numeric(14, 2) check (cost_amount is null or cost_amount >= 0),
  cost_currency public.currency_code,
  renews_on date,
  auto_renew boolean not null default false,
  notes text not null default '' check (char_length(notes) <= 2000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint infra_cost_currency check ((cost_amount is null) = (cost_currency is null))
);
create index infra_services_provider_idx on public.infra_services (provider_id);
create index infra_services_client_idx on public.infra_services (client_id);
create index infra_services_project_idx on public.infra_services (project_id);
create index infra_services_renewal_idx on public.infra_services (renews_on) where archived_at is null;
create trigger infra_services_updated_at before update on public.infra_services
  for each row execute function private.set_updated_at();
create trigger infra_services_audit after insert or update or delete on public.infra_services
  for each row execute function private.audit_row();

create table public.finance_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  kind public.movement_kind not null,
  archived_at timestamptz,
  unique (name, kind)
);

-- Suscripciones y gastos recurrentes propios (herramientas, servicios)
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  provider_id uuid references public.providers (id) on delete restrict,
  category_id uuid references public.finance_categories (id) on delete restrict,
  amount numeric(14, 2) not null check (amount >= 0),
  currency public.currency_code not null,
  frequency public.billing_frequency not null,
  next_charge_on date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_provider_idx on public.subscriptions (provider_id);
create index subscriptions_category_idx on public.subscriptions (category_id);
create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function private.set_updated_at();

create table public.finance_movements (
  id uuid primary key default gen_random_uuid(),
  kind public.movement_kind not null,
  occurred_on date not null,
  amount numeric(14, 2) not null check (amount > 0),
  currency public.currency_code not null,
  category_id uuid references public.finance_categories (id) on delete restrict,
  description text not null check (char_length(description) between 1 and 300),
  client_id uuid references public.clients (id) on delete restrict,
  project_id uuid references public.client_projects (id) on delete restrict,
  -- Un cobro registrado genera, como mucho, un ingreso
  payment_id uuid unique references public.payments (id) on delete restrict,
  subscription_id uuid references public.subscriptions (id) on delete restrict,
  infra_service_id uuid references public.infra_services (id) on delete restrict,
  receipt_document_id uuid references public.documents (id) on delete restrict,
  voided_at timestamptz,
  created_at timestamptz not null default now(),
  constraint finance_payment_is_income check (payment_id is null or kind = 'ingreso')
);
create index finance_movements_date_idx on public.finance_movements (occurred_on desc);
create index finance_movements_currency_idx on public.finance_movements (currency, kind, occurred_on);
create index finance_movements_category_idx on public.finance_movements (category_id);
create index finance_movements_client_idx on public.finance_movements (client_id);
create index finance_movements_project_idx on public.finance_movements (project_id);
create index finance_movements_subscription_idx on public.finance_movements (subscription_id);
create index finance_movements_infra_idx on public.finance_movements (infra_service_id);
create index finance_movements_receipt_idx on public.finance_movements (receipt_document_id);
create trigger finance_movements_audit after insert or update or delete on public.finance_movements
  for each row execute function private.audit_row();

-- Coherencia: el ingreso de un pago está en la moneda e importe del pago;
-- la categoría corresponde al tipo de movimiento
create or replace function private.check_movement()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.payment_id is not null and not exists (
    select 1 from public.payments p where p.id = new.payment_id and p.currency = new.currency and p.amount = new.amount
  ) then
    raise exception 'el ingreso tiene que coincidir con la moneda y el importe del pago' using errcode = 'MC020';
  end if;
  if new.category_id is not null and not exists (
    select 1 from public.finance_categories c where c.id = new.category_id and c.kind = new.kind
  ) then
    raise exception 'la categoría no corresponde al tipo de movimiento' using errcode = 'MC022';
  end if;
  return new;
end;
$$;
create trigger finance_movements_check before insert or update on public.finance_movements
  for each row execute function private.check_movement();

-- Conversión explícita y trazable entre monedas (por ejemplo, venta de USD)
create table public.currency_conversions (
  id uuid primary key default gen_random_uuid(),
  occurred_on date not null,
  from_currency public.currency_code not null,
  from_amount numeric(14, 2) not null check (from_amount > 0),
  to_currency public.currency_code not null,
  to_amount numeric(14, 2) not null check (to_amount > 0),
  -- Tasa derivada de los importes reales, con precisión suficiente
  rate numeric(18, 6) generated always as (round(to_amount / from_amount, 6)) stored,
  source text not null check (char_length(source) between 2 and 120),
  -- Los dos movimientos que representan la conversión (egreso en una moneda, ingreso en la otra)
  out_movement_id uuid not null unique references public.finance_movements (id) on delete restrict,
  in_movement_id uuid not null unique references public.finance_movements (id) on delete restrict,
  notes text not null default '' check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  constraint conversions_distinct check (from_currency <> to_currency),
  constraint conversions_movements_distinct check (out_movement_id <> in_movement_id)
);
create index currency_conversions_date_idx on public.currency_conversions (occurred_on desc);

create or replace function private.check_conversion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Misma moneda: lo rechaza la restricción conversions_distinct
  if new.from_currency = new.to_currency then
    return new;
  end if;
  if not exists (
    select 1 from public.finance_movements m
    where m.id = new.out_movement_id and m.kind = 'egreso' and m.currency = new.from_currency and m.amount = new.from_amount
  ) or not exists (
    select 1 from public.finance_movements m
    where m.id = new.in_movement_id and m.kind = 'ingreso' and m.currency = new.to_currency and m.amount = new.to_amount
  ) then
    raise exception 'la conversión tiene que vincular un egreso y un ingreso con sus monedas e importes' using errcode = 'MC020';
  end if;
  return new;
end;
$$;
create trigger currency_conversions_check before insert or update on public.currency_conversions
  for each row execute function private.check_conversion();
create trigger currency_conversions_audit after insert or update or delete on public.currency_conversions
  for each row execute function private.audit_row();

-- Totales mensuales SIEMPRE separados por moneda
create view public.finance_monthly_totals
with (security_invoker = true)
as
select
  date_trunc('month', occurred_on)::date as month,
  currency,
  coalesce(sum(amount) filter (where kind = 'ingreso'), 0)::numeric(14, 2) as income,
  coalesce(sum(amount) filter (where kind = 'egreso'), 0)::numeric(14, 2) as expenses,
  (coalesce(sum(amount) filter (where kind = 'ingreso'), 0) - coalesce(sum(amount) filter (where kind = 'egreso'), 0))::numeric(14, 2) as net
from public.finance_movements
where voided_at is null
group by 1, 2;

-- Próximos vencimientos de infraestructura
create view public.infra_upcoming_renewals
with (security_invoker = true)
as
select s.id, s.name, s.kind, s.renews_on, s.payer, s.cost_amount, s.cost_currency, p.name as provider, s.client_id, s.project_id
from public.infra_services s
join public.providers p on p.id = s.provider_id
where s.archived_at is null and s.renews_on is not null;
