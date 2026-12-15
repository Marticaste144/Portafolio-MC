-- =============================================================================
-- MC. · Migración 5: presupuestos
-- Un presupuesto tiene versiones; cada versión, secciones e ítems. Una versión
-- enviada queda congelada: para cambiar algo se crea una versión nueva. Todo
-- el presupuesto usa una sola moneda (los ítems no pueden mezclar monedas).
-- Plantillas reutilizables con secciones. El PDF es un documento privado.
-- =============================================================================

create type public.quote_status as enum ('borrador', 'enviado', 'aceptado', 'rechazado', 'vencido', 'anulado');

create sequence public.quote_number_seq;

create table public.quote_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 120),
  default_conditions text not null default '' check (char_length(default_conditions) <= 8000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger quote_templates_updated_at before update on public.quote_templates
  for each row execute function private.set_updated_at();

create table public.quote_template_sections (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.quote_templates (id) on delete cascade,
  position integer not null check (position >= 0),
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 8000),
  unique (template_id, position)
);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  -- Número legible y correlativo, por ejemplo MC-2026-0001
  number text not null unique default ('MC-' || to_char(now() at time zone 'America/Argentina/Buenos_Aires', 'YYYY') || '-' || lpad(nextval('public.quote_number_seq')::text, 4, '0')),
  title text not null check (char_length(title) between 1 and 200),
  lead_id uuid references public.leads (id) on delete set null,
  client_id uuid references public.clients (id) on delete restrict,
  project_id uuid references public.client_projects (id) on delete restrict,
  template_id uuid references public.quote_templates (id) on delete set null,
  currency public.currency_code not null,
  status public.quote_status not null default 'borrador',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint quotes_has_recipient check (lead_id is not null or client_id is not null)
);
create index quotes_lead_idx on public.quotes (lead_id);
create index quotes_client_idx on public.quotes (client_id);
create index quotes_project_idx on public.quotes (project_id);
create index quotes_template_idx on public.quotes (template_id);
create index quotes_status_idx on public.quotes (status, created_at desc) where archived_at is null;
create trigger quotes_updated_at before update on public.quotes
  for each row execute function private.set_updated_at();
create trigger quotes_audit after insert or update or delete on public.quotes
  for each row execute function private.audit_row();

create table public.quote_versions (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes (id) on delete cascade,
  version integer not null check (version >= 1),
  conditions text not null default '' check (char_length(conditions) <= 8000),
  -- Vigencia: fecha concreta (los días por defecto son una decisión pendiente)
  valid_until date,
  notes text not null default '' check (char_length(notes) <= 4000),
  pdf_document_id uuid references public.documents (id) on delete restrict,
  sent_at timestamptz,
  created_by uuid references public.admin_users (user_id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (quote_id, version)
);
create index quote_versions_pdf_idx on public.quote_versions (pdf_document_id);
create index quote_versions_created_by_idx on public.quote_versions (created_by);
create trigger quote_versions_audit after insert or update or delete on public.quote_versions
  for each row execute function private.audit_row();

create table public.quote_sections (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.quote_versions (id) on delete cascade,
  position integer not null check (position >= 0),
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 8000),
  unique (version_id, position)
);

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.quote_versions (id) on delete cascade,
  position integer not null check (position >= 0),
  description text not null check (char_length(description) between 1 and 400),
  quantity numeric(10, 2) not null default 1 check (quantity > 0),
  unit_price numeric(14, 2) not null check (unit_price >= 0),
  -- Importe exacto, calculado por la base: nunca lo escribe la aplicación
  amount numeric(14, 2) generated always as (round(quantity * unit_price, 2)) stored,
  unique (version_id, position)
);

-- Totales por versión (en la moneda del presupuesto)
create view public.quote_version_totals
with (security_invoker = true)
as
select v.id as version_id, v.quote_id, q.currency, coalesce(sum(i.amount), 0)::numeric(14, 2) as total
from public.quote_versions v
join public.quotes q on q.id = v.quote_id
left join public.quote_items i on i.version_id = v.id
group by v.id, v.quote_id, q.currency;

-- Versión enviada = congelada (ítems, secciones y contenido)
create or replace function private.guard_sent_version()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  vid uuid := coalesce(case when tg_op = 'DELETE' then old.version_id else new.version_id end, old.version_id);
begin
  if exists (select 1 from public.quote_versions v where v.id = vid and v.sent_at is not null)
     or (tg_op = 'UPDATE' and exists (select 1 from public.quote_versions v where v.id = old.version_id and v.sent_at is not null)) then
    raise exception 'la versión ya fue enviada: creá una versión nueva' using errcode = 'MC010';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
create trigger quote_items_frozen before insert or update or delete on public.quote_items
  for each row execute function private.guard_sent_version();
create trigger quote_sections_frozen before insert or update or delete on public.quote_sections
  for each row execute function private.guard_sent_version();

create or replace function private.guard_sent_version_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.sent_at is not null then
    if tg_op = 'DELETE' then
      raise exception 'la versión ya fue enviada: no se borra' using errcode = 'MC010';
    end if;
    -- Solo se puede adjuntar el PDF si todavía no tenía
    if (new.conditions, new.valid_until, new.notes, new.sent_at, new.quote_id, new.version)
       is distinct from (old.conditions, old.valid_until, old.notes, old.sent_at, old.quote_id, old.version)
       or (old.pdf_document_id is not null and new.pdf_document_id is distinct from old.pdf_document_id) then
      raise exception 'la versión ya fue enviada: creá una versión nueva' using errcode = 'MC010';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
create trigger quote_versions_frozen before update or delete on public.quote_versions
  for each row execute function private.guard_sent_version_row();
