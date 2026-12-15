-- =============================================================================
-- MC. · Migración 4: solicitudes del cotizador (leads)
--
-- Ingreso seguro: el visitante NO escribe en la tabla. El cotizador enviará
-- los datos a una función del servidor (Vercel), que valida, verifica el
-- anti-spam y llama a public.submit_quote_request con la clave de servicio.
-- Esa función es la única puerta de entrada: valida de nuevo en la base y
-- aplica un límite por origen (hash de IP, nunca la IP en claro).
--
-- Los estados de seguimiento son un mínimo técnico; nombres y transiciones
-- definitivas quedan para confirmar (decisiones-pendientes.md).
-- =============================================================================

create type public.lead_status as enum ('nuevo', 'en_seguimiento', 'presupuestado', 'ganado', 'perdido', 'descartado');
create type public.contact_channel as enum ('whatsapp', 'email');
create type public.lead_source as enum ('cotizador', 'whatsapp', 'manual');

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  source public.lead_source not null default 'cotizador',
  status public.lead_status not null default 'nuevo',

  -- Datos de contacto (personales: se anonimizan con private.erase_lead)
  contact_name text check (contact_name is null or char_length(contact_name) between 1 and 120),
  business_name text check (business_name is null or char_length(business_name) <= 160),
  contact_channel public.contact_channel not null,
  contact_value text,

  -- Lo que pidió (identificadores del catálogo del cotizador)
  solutions text[] not null default '{}',
  rubros text[] not null default '{}',
  rubro_other text check (rubro_other is null or char_length(rubro_other) <= 120),
  features text[] not null default '{}',
  other_needs text check (other_needs is null or char_length(other_needs) <= 2000),
  comments text check (comments is null or char_length(comments) <= 2000),
  reference_project_id uuid references public.portfolio_projects (id) on delete set null,

  -- Consentimiento: obligatorio, con fecha y versión del texto aceptado
  consent_given boolean not null check (consent_given),
  consent_at timestamptz not null,
  consent_text_version text not null check (char_length(consent_text_version) between 1 and 40),

  -- Seguimiento interno
  client_id uuid references public.clients (id) on delete set null,
  archived_at timestamptz,
  erased_at timestamptz,

  constraint leads_solutions_valid check (
    solutions <@ array['web', 'gestion', 'tienda', 'portal', 'automatizacion', 'nose']::text[]
    and cardinality(solutions) between 1 and 6
    and (not ('nose' = any (solutions)) or cardinality(solutions) = 1)
  ),
  constraint leads_catalog_ids check (
    cardinality(rubros) <= 13 and cardinality(features) <= 80
    and array_to_string(rubros, ',') ~ '^([a-z0-9-]+(,[a-z0-9-]+)*)?$'
    and array_to_string(features, ',') ~ '^([a-z0-9-]+(,[a-z0-9-]+)*)?$'
  ),
  -- Mientras no se anonimiza, el contacto es obligatorio y válido para su canal
  constraint leads_contact_present check (
    (erased_at is not null)
    or (
      contact_name is not null
      and contact_value is not null
      and (
        (contact_channel = 'email' and contact_value ~ '^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$' and char_length(contact_value) <= 254)
        or (contact_channel = 'whatsapp' and contact_value ~ '^[0-9]{10,15}$')
      )
    )
  ),
  constraint leads_erased_clean check (
    erased_at is null
    or (contact_name is null and contact_value is null and business_name is null and comments is null and other_needs is null and rubro_other is null)
  )
);
create index leads_status_idx on public.leads (status, created_at desc) where archived_at is null;
create index leads_created_idx on public.leads (created_at desc);
create index leads_reference_idx on public.leads (reference_project_id);
create index leads_client_idx on public.leads (client_id);
create trigger leads_updated_at before update on public.leads
  for each row execute function private.set_updated_at();
create trigger leads_audit after insert or update or delete on public.leads
  for each row execute function private.audit_row();

-- Notas internas (nunca visibles para el cliente)
create table public.lead_notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_by uuid references public.admin_users (user_id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index lead_notes_lead_idx on public.lead_notes (lead_id, created_at desc);
create index lead_notes_created_by_idx on public.lead_notes (created_by);

-- Historial de estados: lo completa un trigger, no la aplicación
create table public.lead_status_history (
  id bigint generated always as identity primary key,
  lead_id uuid not null references public.leads (id) on delete cascade,
  from_status public.lead_status,
  to_status public.lead_status not null,
  changed_by uuid,
  changed_at timestamptz not null default now()
);
create index lead_status_history_lead_idx on public.lead_status_history (lead_id, changed_at);

create or replace function private.track_lead_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.lead_status_history (lead_id, from_status, to_status, changed_by)
    values (new.id, case when tg_op = 'UPDATE' then old.status end, new.status, (select auth.uid()));
  end if;
  return null;
end;
$$;
revoke all on function private.track_lead_status() from public;
create trigger leads_status_history after insert or update of status on public.leads
  for each row execute function private.track_lead_status();

-- Intentos de envío por origen (solo hash). Ventana corta: se purga sola.
create table public.intake_attempts (
  id bigint generated always as identity primary key,
  origin_hash text not null check (origin_hash ~ '^[a-f0-9]{64}$'),
  attempted_at timestamptz not null default now(),
  accepted boolean not null
);
create index intake_attempts_origin_idx on public.intake_attempts (origin_hash, attempted_at desc);

-- -----------------------------------------------------------------------------
-- Puerta de entrada del cotizador
-- Solo service_role puede ejecutarla (la llama la función del servidor).
-- No lanza errores hacia afuera: devuelve {"ok": true, "id": ...} o
-- {"ok": false, "code": ...}, así cada intento rechazado queda registrado
-- (un RAISE desharía también el registro del intento).
--   invalid · rate_limited · consent_required
-- -----------------------------------------------------------------------------
create or replace function public.submit_quote_request(payload jsonb, origin_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.app_settings;
  recent integer;
  new_id uuid;
  v_channel public.contact_channel;
  v_contact text;
  v_ref uuid;
  v_error text;
begin
  if origin_hash is null or origin_hash !~ '^[a-f0-9]{64}$' then
    return jsonb_build_object('ok', false, 'code', 'invalid');
  end if;

  select * into s from public.app_settings where id;

  -- Límite por origen: cuenta todos los intentos de la ventana
  select count(*) into recent
  from public.intake_attempts a
  where a.origin_hash = submit_quote_request.origin_hash
    and a.attempted_at > now() - make_interval(mins => s.intake_window_minutes);
  if recent >= s.intake_max_per_window then
    insert into public.intake_attempts (origin_hash, accepted) values (submit_quote_request.origin_hash, false);
    return jsonb_build_object('ok', false, 'code', 'rate_limited');
  end if;

  if payload is null or jsonb_typeof(payload) <> 'object' or octet_length(payload::text) > 16384 then
    v_error := 'invalid';
  elsif jsonb_typeof(payload -> 'consent') is distinct from 'boolean' or (payload ->> 'consent')::boolean is not true then
    v_error := 'consent_required';
  end if;

  if v_error is null then
    begin
      v_channel := (payload ->> 'channel')::public.contact_channel;
      v_contact := btrim(coalesce(payload ->> 'contact', ''));
      if v_channel = 'whatsapp' then
        v_contact := regexp_replace(v_contact, '[^0-9]', '', 'g');
      else
        v_contact := lower(v_contact);
      end if;

      -- Solo se acepta como referencia un proyecto publicado
      if nullif(payload ->> 'reference', '') is not null then
        select p.id into v_ref
        from public.portfolio_projects p
        where p.slug = payload ->> 'reference' and p.visibility = 'publico';
      end if;

      insert into public.leads (
        source, contact_name, business_name, contact_channel, contact_value,
        solutions, rubros, rubro_other, features, other_needs, comments,
        reference_project_id, consent_given, consent_at, consent_text_version
      ) values (
        'cotizador',
        nullif(btrim(payload ->> 'name'), ''),
        nullif(btrim(payload ->> 'business'), ''),
        v_channel,
        nullif(v_contact, ''),
        coalesce(array(select jsonb_array_elements_text(payload -> 'solutions')), '{}'),
        coalesce(array(select jsonb_array_elements_text(payload -> 'rubros')), '{}'),
        nullif(btrim(payload ->> 'rubroOtro'), ''),
        coalesce(array(select jsonb_array_elements_text(payload -> 'features')), '{}'),
        nullif(btrim(payload ->> 'otherNeeds'), ''),
        nullif(btrim(payload ->> 'notes'), ''),
        v_ref,
        true,
        now(),
        s.consent_text_version
      )
      returning id into new_id;
    exception
      -- Cualquier dato fuera de formato: el bloque se deshace solo
      when check_violation or not_null_violation or invalid_text_representation
        or string_data_right_truncation or invalid_parameter_value or data_exception then
        v_error := 'invalid';
    end;
  end if;

  insert into public.intake_attempts (origin_hash, accepted) values (submit_quote_request.origin_hash, v_error is null);
  -- Mantenimiento: los intentos de más de un día no sirven para el límite
  delete from public.intake_attempts where attempted_at < now() - interval '1 day';

  if v_error is not null then
    return jsonb_build_object('ok', false, 'code', v_error);
  end if;
  return jsonb_build_object('ok', true, 'id', new_id);
end;
$$;
revoke all on function public.submit_quote_request(jsonb, text) from public, anon, authenticated;
grant execute on function public.submit_quote_request(jsonb, text) to service_role;

-- -----------------------------------------------------------------------------
-- Derecho de supresión: anonimiza una solicitud sin romper la integridad
-- (se conservan fecha, catálogo elegido y consentimiento como constancia).
-- También limpia las copias personales que quedaron en la auditoría.
-- -----------------------------------------------------------------------------
create or replace function private.erase_lead(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.leads
     set contact_name = null,
         contact_value = null,
         business_name = null,
         comments = null,
         other_needs = null,
         rubro_other = null,
         erased_at = now()
   where id = target;
  delete from public.lead_notes where lead_id = target;
  -- Las comunicaciones registradas pueden contener datos personales
  -- (la tabla se crea en la migración 6; plpgsql la resuelve al ejecutar)
  delete from public.communications where lead_id = target and client_id is null;
  update public.audit_log
     set old_data = case when old_data is null then null else jsonb_build_object('erased', true) end,
         new_data = case when new_data is null then null else jsonb_build_object('erased', true) end
   where table_name = 'leads' and record_id = target;
end;
$$;
revoke all on function private.erase_lead(uuid) from public;

-- Llamable desde la administración: verifica el permiso adentro
create or replace function public.erase_lead(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'sin permiso' using errcode = '42501';
  end if;
  perform private.erase_lead(target);
end;
$$;
revoke all on function public.erase_lead(uuid) from public, anon;
grant execute on function public.erase_lead(uuid) to authenticated, service_role;
