-- =============================================================================
-- MC. · Migración 1: base
-- Extensiones, esquema privado, tipos compartidos, administradores,
-- configuración general y auditoría.
--
-- Convenciones (ver docs/arquitectura/modelo-de-datos.md):
--  - Claves: uuid generado en la base (gen_random_uuid).
--  - Fechas de negocio (vencimientos, renovaciones): `date`, interpretadas en
--    la zona horaria de app_settings (America/Argentina/Buenos_Aires).
--    Eventos (creación, pagos registrados, cambios): `timestamptz` en UTC.
--  - Dinero: numeric(14,2) + una columna `currency` por fila. Nunca float.
--    Nunca se suman monedas distintas: las conversiones son registros
--    explícitos (currency_conversions).
--  - Borrado: los documentos comerciales no se borran, se archivan
--    (archived_at). Los datos personales de solicitudes se pueden anonimizar
--    a pedido (private.erase_lead).
--  - Todo vive en `public` con RLS; las funciones internas, en `private`
--    (no expuesto por la API).
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
-- Las políticas RLS llaman a funciones de `private`: los roles de la API
-- necesitan USAGE para evaluarlas, pero el esquema no se expone por REST.
grant usage on schema private to anon, authenticated, service_role;

-- Por defecto, nada nuevo en `public` queda abierto a anon/authenticated:
-- cada tabla otorga explícitamente lo que necesita.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated, public;

-- -----------------------------------------------------------------------------
-- Tipos compartidos
-- -----------------------------------------------------------------------------
create type public.currency_code as enum ('ARS', 'USD');

-- Un único rol al comienzo. Se amplía con ALTER TYPE ... ADD VALUE cuando
-- exista una necesidad real (decisión pendiente: docs/arquitectura/decisiones-pendientes.md).
create type public.admin_role as enum ('owner');

-- -----------------------------------------------------------------------------
-- Utilidades
-- -----------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Administradores
-- Vincula cuentas de Supabase Auth con permisos de administración. No hay
-- registro público: las filas se crean con la clave de servicio o por SQL.
-- -----------------------------------------------------------------------------
create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  role public.admin_role not null default 'owner',
  active boolean not null default true,
  mfa_required boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger admin_users_updated_at before update on public.admin_users
  for each row execute function private.set_updated_at();

comment on table public.admin_users is 'Cuentas con acceso a la administración. Se gestionan solo con service_role o SQL.';

/**
 * ¿La sesión actual pertenece a un administrador activo?
 * SECURITY DEFINER para poder leer admin_users sin depender de sus propias
 * políticas (evita recursión). search_path vacío contra secuestro de objetos.
 */
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users a
    where a.user_id = (select auth.uid())
      and a.active
  );
$$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Configuración general (una sola fila)
-- -----------------------------------------------------------------------------
create table public.app_settings (
  id boolean primary key default true check (id),
  business_name text not null default 'MC.',
  timezone text not null default 'America/Argentina/Buenos_Aires',
  default_currency public.currency_code not null default 'ARS',
  -- Límite técnico anti abuso del cotizador. Ajustable sin migración.
  intake_max_per_window integer not null default 5 check (intake_max_per_window between 1 and 100),
  intake_window_minutes integer not null default 60 check (intake_window_minutes between 1 and 1440),
  -- Versión vigente del texto de consentimiento del cotizador
  consent_text_version text not null default '2026-12-v1',
  updated_at timestamptz not null default now()
);
create trigger app_settings_updated_at before update on public.app_settings
  for each row execute function private.set_updated_at();
insert into public.app_settings (id) values (true);

-- Preferencias por administrador (tema, densidad, vistas guardadas)
create table public.admin_preferences (
  user_id uuid primary key references public.admin_users (user_id) on delete cascade,
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  preferences jsonb not null default '{}'::jsonb check (jsonb_typeof(preferences) = 'object'),
  updated_at timestamptz not null default now()
);
create trigger admin_preferences_updated_at before update on public.admin_preferences
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- Auditoría
-- Registro de solo agregado: lo escribe un trigger con privilegios propios;
-- nadie lo edita ni lo borra desde la API (ni siquiera un administrador).
-- -----------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id uuid,
  actor_role text not null default current_user,
  table_name text not null,
  record_id uuid,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  old_data jsonb,
  new_data jsonb
);
create index audit_log_record_idx on public.audit_log (table_name, record_id, occurred_at desc);
create index audit_log_occurred_idx on public.audit_log (occurred_at desc);

comment on table public.audit_log is 'Historial de cambios. Solo lectura para administradores; lo escribe private.audit_row().';

create or replace function private.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into public.audit_log (actor_id, actor_role, table_name, record_id, action, old_data, new_data)
  values (
    (select auth.uid()),
    coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), current_user),
    tg_table_name,
    nullif(rec ->> 'id', '')::uuid,
    tg_op,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return null;
end;
$$;
revoke all on function private.audit_row() from public;

-- Cambios en administradores siempre auditados
create trigger admin_users_audit after insert or update or delete on public.admin_users
  for each row execute function private.audit_row();
