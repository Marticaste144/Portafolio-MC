-- =============================================================================
-- MC. · Migración 6: acuerdos, obligaciones de pago y cobros
-- Un acuerdo recurrente (mensualidad, mantenimiento) genera obligaciones con
-- vencimiento; los pagos se registran contra una obligación en su misma
-- moneda. Un pago nunca se borra: se anula con motivo.
--
-- Qué se considera "vencido", recargos, prórrogas y la generación automática
-- de obligaciones son reglas comerciales pendientes: acá solo hay estructura.
-- =============================================================================

create type public.billing_frequency as enum ('mensual', 'trimestral', 'semestral', 'anual');
create type public.agreement_status as enum ('activo', 'pausado', 'finalizado');
create type public.charge_status as enum ('pendiente', 'pagado', 'anulado');
create type public.payment_method_kind as enum ('transferencia', 'efectivo', 'mercado_pago', 'otro');
create type public.reminder_status as enum ('programado', 'enviado', 'cancelado');
create type public.message_direction as enum ('entrante', 'saliente');
create type public.message_channel as enum ('whatsapp', 'email', 'llamada', 'reunion', 'otro');

create table public.billing_agreements (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete restrict,
  project_id uuid references public.client_projects (id) on delete restrict,
  description text not null check (char_length(description) between 1 and 300),
  amount numeric(14, 2) not null check (amount > 0),
  currency public.currency_code not null,
  frequency public.billing_frequency not null,
  -- Día de vencimiento dentro del período (1–28 para que exista en todos los meses)
  due_day smallint check (due_day between 1 and 28),
  starts_on date not null,
  ends_on date,
  status public.agreement_status not null default 'activo',
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint billing_agreements_dates check (ends_on is null or ends_on >= starts_on)
);
create index billing_agreements_client_idx on public.billing_agreements (client_id);
create index billing_agreements_project_idx on public.billing_agreements (project_id);
create trigger billing_agreements_updated_at before update on public.billing_agreements
  for each row execute function private.set_updated_at();
create trigger billing_agreements_audit after insert or update or delete on public.billing_agreements
  for each row execute function private.audit_row();

create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 80),
  kind public.payment_method_kind not null,
  active boolean not null default true
);

-- Obligación de pago: lo que el cliente debe, con vencimiento
create table public.charges (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete restrict,
  agreement_id uuid references public.billing_agreements (id) on delete restrict,
  quote_id uuid references public.quotes (id) on delete restrict,
  description text not null check (char_length(description) between 1 and 300),
  amount numeric(14, 2) not null check (amount > 0),
  currency public.currency_code not null,
  -- Período al que corresponde (para acuerdos recurrentes)
  period_start date,
  period_end date,
  due_on date not null,
  status public.charge_status not null default 'pendiente',
  void_reason text check (void_reason is null or char_length(void_reason) between 3 and 400),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint charges_period check (period_end is null or period_start is null or period_end >= period_start),
  constraint charges_void_reason check ((status = 'anulado') = (void_reason is not null)),
  -- Un acuerdo no genera dos obligaciones para el mismo período
  constraint charges_unique_period unique nulls not distinct (agreement_id, period_start)
);
create index charges_client_idx on public.charges (client_id, due_on);
create index charges_agreement_idx on public.charges (agreement_id);
create index charges_quote_idx on public.charges (quote_id);
create index charges_pending_idx on public.charges (due_on) where status = 'pendiente';
create trigger charges_updated_at before update on public.charges
  for each row execute function private.set_updated_at();
create trigger charges_audit after insert or update or delete on public.charges
  for each row execute function private.audit_row();

-- La moneda de una obligación generada por un acuerdo es la del acuerdo
create or replace function private.check_charge_currency()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.agreement_id is not null and exists (
    select 1 from public.billing_agreements a where a.id = new.agreement_id and a.currency <> new.currency
  ) then
    raise exception 'la obligación tiene que estar en la moneda del acuerdo' using errcode = 'MC020';
  end if;
  if new.quote_id is not null and exists (
    select 1 from public.quotes q where q.id = new.quote_id and q.currency <> new.currency
  ) then
    raise exception 'la obligación tiene que estar en la moneda del presupuesto' using errcode = 'MC020';
  end if;
  return new;
end;
$$;
create trigger charges_currency before insert or update on public.charges
  for each row execute function private.check_charge_currency();

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete restrict,
  charge_id uuid references public.charges (id) on delete restrict,
  amount numeric(14, 2) not null check (amount > 0),
  currency public.currency_code not null,
  paid_on date not null,
  method_id uuid references public.payment_methods (id) on delete restrict,
  reference text check (reference is null or char_length(reference) <= 120),
  receipt_document_id uuid references public.documents (id) on delete restrict,
  voided_at timestamptz,
  void_reason text check (void_reason is null or char_length(void_reason) between 3 and 400),
  recorded_by uuid references public.admin_users (user_id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  constraint payments_void check ((voided_at is null) = (void_reason is null))
);
create index payments_client_idx on public.payments (client_id, paid_on desc);
create index payments_charge_idx on public.payments (charge_id);
create index payments_method_idx on public.payments (method_id);
create index payments_receipt_idx on public.payments (receipt_document_id);
create index payments_recorded_by_idx on public.payments (recorded_by);
create trigger payments_audit after insert or update or delete on public.payments
  for each row execute function private.audit_row();

-- Pago: misma moneda y mismo cliente que la obligación; solo se modifica para anularlo
create or replace function private.guard_payment()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'los pagos no se borran: se anulan con motivo' using errcode = 'MC021';
  end if;
  if tg_op = 'UPDATE' then
    if old.voided_at is not null then
      raise exception 'el pago ya está anulado' using errcode = 'MC021';
    end if;
    if (new.client_id, new.charge_id, new.amount, new.currency, new.paid_on, new.method_id, new.reference)
       is distinct from (old.client_id, old.charge_id, old.amount, old.currency, old.paid_on, old.method_id, old.reference) then
      raise exception 'un pago registrado no se edita: anulalo y cargá uno nuevo' using errcode = 'MC021';
    end if;
  end if;
  if new.charge_id is not null and not exists (
    select 1 from public.charges c
    where c.id = new.charge_id and c.currency = new.currency and c.client_id = new.client_id
  ) then
    raise exception 'el pago tiene que estar en la moneda y el cliente de la obligación' using errcode = 'MC020';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
create trigger payments_guard before insert or update or delete on public.payments
  for each row execute function private.guard_payment();

-- Saldo por obligación (siempre en su propia moneda, pagos anulados excluidos)
create view public.charge_balances
with (security_invoker = true)
as
select
  c.id as charge_id,
  c.client_id,
  c.currency,
  c.amount,
  coalesce(sum(p.amount) filter (where p.voided_at is null), 0)::numeric(14, 2) as paid,
  (c.amount - coalesce(sum(p.amount) filter (where p.voided_at is null), 0))::numeric(14, 2) as balance,
  c.due_on,
  c.status
from public.charges c
left join public.payments p on p.charge_id = c.id
group by c.id;

create table public.payment_reminders (
  id uuid primary key default gen_random_uuid(),
  charge_id uuid not null references public.charges (id) on delete cascade,
  channel public.message_channel not null,
  scheduled_for timestamptz not null,
  status public.reminder_status not null default 'programado',
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  constraint payment_reminders_sent check ((status = 'enviado') = (sent_at is not null))
);
create index payment_reminders_charge_idx on public.payment_reminders (charge_id);
create index payment_reminders_due_idx on public.payment_reminders (scheduled_for) where status = 'programado';

-- Historial de comunicaciones con clientes y solicitudes
create table public.communications (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients (id) on delete cascade,
  lead_id uuid references public.leads (id) on delete cascade,
  charge_id uuid references public.charges (id) on delete set null,
  channel public.message_channel not null,
  direction public.message_direction not null,
  summary text not null check (char_length(summary) between 1 and 4000),
  occurred_at timestamptz not null default now(),
  recorded_by uuid references public.admin_users (user_id) on delete set null default auth.uid(),
  constraint communications_subject check (client_id is not null or lead_id is not null)
);
create index communications_client_idx on public.communications (client_id, occurred_at desc);
create index communications_lead_idx on public.communications (lead_id, occurred_at desc);
create index communications_charge_idx on public.communications (charge_id);
create index communications_recorded_by_idx on public.communications (recorded_by);
