-- =============================================================================
-- MC. · Migración 9: ingreso real del cotizador (Bloque 4)
--
--  - submission_key: identificador que genera el navegador por cada solicitud.
--    Un reintento (doble clic, corte de conexión) con la misma clave no crea
--    otra fila: devuelve la misma respuesta exitosa (idempotencia).
--  - Además, la misma persona (canal + contacto) pidiendo lo mismo dentro de
--    10 minutos se considera un duplicado.
--  - reference_label: el identificador del proyecto que miró la persona
--    («Pedir presupuesto» desde un proyecto). Se guarda aunque el proyecto
--    todavía no esté cargado en la base (el contenido público se migra en el
--    Bloque 13); reference_project_id se completa solo si existe y está publicado.
--  - WhatsApp internacional: de 8 a 15 dígitos (E.164 sin el «+»).
-- =============================================================================

alter table public.leads
  add column submission_key uuid,
  add column reference_label text check (reference_label is null or reference_label ~ '^[a-z0-9-]{1,80}$');

create unique index leads_submission_key_idx on public.leads (submission_key) where submission_key is not null;
-- Búsqueda de duplicados recientes por contacto
create index leads_contact_recent_idx on public.leads (contact_channel, contact_value, created_at desc) where contact_value is not null;

alter table public.leads drop constraint leads_contact_present;
alter table public.leads add constraint leads_contact_present check (
  (erased_at is not null)
  or (
    contact_name is not null
    and contact_value is not null
    and (
      (contact_channel = 'email' and contact_value ~ '^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$' and char_length(contact_value) <= 254)
      or (contact_channel = 'whatsapp' and contact_value ~ '^[0-9]{8,15}$')
    )
  )
);

-- -----------------------------------------------------------------------------
-- Puerta de entrada del cotizador (reemplaza la de la migración 4).
-- Respuestas: {"ok": true, "duplicate": bool} · {"ok": false, "code": ...}
--   invalid · rate_limited · consent_required
-- No devuelve el id: el visitante no necesita ningún dato de la fila.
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
  v_key uuid;
  v_channel public.contact_channel;
  v_contact text;
  v_ref uuid;
  v_ref_label text;
  v_solutions text[];
  v_rubros text[];
  v_features text[];
  v_error text;
begin
  if origin_hash is null or origin_hash !~ '^[a-f0-9]{64}$' then
    return jsonb_build_object('ok', false, 'code', 'invalid');
  end if;
  if payload is null or jsonb_typeof(payload) <> 'object' or octet_length(payload::text) > 16384 then
    return jsonb_build_object('ok', false, 'code', 'invalid');
  end if;

  -- Reintento de una solicitud ya guardada: misma respuesta, sin otra fila
  -- y sin consumir el límite (un corte de conexión no debe bloquear a nadie)
  if coalesce(payload ->> 'submissionKey', '') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    v_key := (payload ->> 'submissionKey')::uuid;
    if exists (select 1 from public.leads l where l.submission_key = v_key) then
      return jsonb_build_object('ok', true, 'duplicate', true);
    end if;
  else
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

  if jsonb_typeof(payload -> 'consent') is distinct from 'boolean' or (payload ->> 'consent')::boolean is not true then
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
      v_solutions := coalesce(array(select jsonb_array_elements_text(payload -> 'solutions')), '{}');
      v_rubros := coalesce(array(select jsonb_array_elements_text(payload -> 'rubros')), '{}');
      v_features := coalesce(array(select jsonb_array_elements_text(payload -> 'features')), '{}');

      v_ref_label := nullif(payload ->> 'reference', '');
      if v_ref_label is not null then
        select p.id into v_ref
        from public.portfolio_projects p
        where p.slug = v_ref_label and p.visibility = 'publico';
      end if;

      -- La misma persona pidiendo lo mismo hace instantes: duplicado
      if exists (
        select 1 from public.leads l
        where l.contact_channel = v_channel
          and l.contact_value = v_contact
          and l.created_at > now() - interval '10 minutes'
          and l.solutions = v_solutions
          and l.rubros = v_rubros
          and l.features = v_features
      ) then
        insert into public.intake_attempts (origin_hash, accepted) values (submit_quote_request.origin_hash, true);
        return jsonb_build_object('ok', true, 'duplicate', true);
      end if;

      insert into public.leads (
        source, submission_key, contact_name, business_name, contact_channel, contact_value,
        solutions, rubros, rubro_other, features, other_needs, comments,
        reference_project_id, reference_label, consent_given, consent_at, consent_text_version
      ) values (
        'cotizador',
        v_key,
        nullif(btrim(payload ->> 'name'), ''),
        nullif(btrim(payload ->> 'business'), ''),
        v_channel,
        nullif(v_contact, ''),
        v_solutions,
        v_rubros,
        nullif(btrim(payload ->> 'rubroOtro'), ''),
        v_features,
        nullif(btrim(payload ->> 'otherNeeds'), ''),
        nullif(btrim(payload ->> 'notes'), ''),
        v_ref,
        v_ref_label,
        true,
        now(),
        s.consent_text_version
      )
      returning id into new_id;
    exception
      -- Dos reintentos simultáneos con la misma clave: el segundo es duplicado
      when unique_violation then
        return jsonb_build_object('ok', true, 'duplicate', true);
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
  return jsonb_build_object('ok', true, 'duplicate', false);
end;
$$;
revoke all on function public.submit_quote_request(jsonb, text) from public, anon, authenticated;
grant execute on function public.submit_quote_request(jsonb, text) to service_role;
