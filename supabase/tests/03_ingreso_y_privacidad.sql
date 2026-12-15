-- Ingreso del cotizador (validación, consentimiento, límite por origen) y
-- supresión de datos personales.
select no_plan();

create temp table base_payload as
select jsonb_build_object(
  'solutions', jsonb_build_array('gestion'),
  'rubros', jsonb_build_array('salud'),
  'features', jsonb_build_array('agenda', 'clientes'),
  'name', '  Ana Ficticia  ',
  'business', 'Consultorio Ficticio',
  'channel', 'whatsapp',
  'contact', '11 2345-6789',
  'notes', 'Hoy anoto los turnos en papel.',
  'reference', 'proyecto-publicado-de-prueba',
  'consent', true,
  'submissionKey', '00000000-0000-4000-8000-0000000c0001'
) as p;
grant select on base_payload to service_role;

-- Variante n: otra clave de envío y otro contacto (para no caer en duplicados)
create function pg_temp.pl(n int) returns jsonb language sql as $$
  select (select p from base_payload)
    || jsonb_build_object(
      'submissionKey', format('00000000-0000-4000-8000-%s', lpad(to_hex(1000 + n), 12, '0')),
      'contact', format('11 2345-%s', lpad(n::text, 4, '0'))
    )
$$;

-- Válido
select is(
  (tests.run_as('service_role', null, format($$select public.submit_quote_request(%L::jsonb, %L) as r$$, (select p from base_payload), tests.origin(1))) -> 0 -> 'r' ->> 'ok'),
  'true',
  'una solicitud válida se guarda'
);
select is(
  (select row(contact_name, contact_value, status::text, consent_text_version, source::text, reference_label)::text from public.leads where contact_value = '1123456789'),
  '("Ana Ficticia",1123456789,nuevo,2026-12-v1,cotizador,proyecto-publicado-de-prueba)',
  'se normaliza (espacios, teléfono) y guarda estado, versión del consentimiento y origen'
);
select is(
  (select reference_project_id from public.leads where contact_value = '1123456789'),
  '00000000-0000-4000-8000-00000000c001'::uuid,
  'la referencia apunta al proyecto publicado'
);
select is(
  (select count(*)::int from public.lead_status_history h join public.leads l on l.id = h.lead_id where l.contact_value = '1123456789'),
  1,
  'el estado inicial queda en el historial'
);

-- Rechazos (cada uno con un origen distinto para no mezclar con el límite)
select is(
  public.submit_quote_request(pg_temp.pl(2) - 'consent', tests.origin(2)) ->> 'code',
  'consent_required',
  'sin consentimiento no se guarda'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(2), '{consent}', '"true"'), tests.origin(2)) ->> 'code',
  'consent_required',
  'el consentimiento tiene que ser un booleano verdadero'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(3), '{contact}', '"123"'), tests.origin(3)) ->> 'code',
  'invalid',
  'teléfono inválido'
);
select is(
  public.submit_quote_request(jsonb_set(jsonb_set(pg_temp.pl(3), '{channel}', '"email"'), '{contact}', '"no-es-un-correo"'), tests.origin(3)) ->> 'code',
  'invalid',
  'correo inválido'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(3), '{channel}', '"fax"'), tests.origin(3)) ->> 'code',
  'invalid',
  'canal desconocido'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(4), '{solutions}', '["web", "nose"]'), tests.origin(4)) ->> 'code',
  'invalid',
  '«Todavía no sé» no se combina con otras soluciones'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(4), '{solutions}', '["hackear"]'), tests.origin(4)) ->> 'code',
  'invalid',
  'solución fuera del catálogo'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(4), '{features}', '["<script>alert(1)</script>"]'), tests.origin(4)) ->> 'code',
  'invalid',
  'identificadores con caracteres no permitidos'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(5), '{notes}', to_jsonb(repeat('x', 2001))), tests.origin(5)) ->> 'code',
  'invalid',
  'comentario demasiado largo'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(5), '{solutions}', '"gestion"'), tests.origin(5)) ->> 'code',
  'invalid',
  'tipos incorrectos en el JSON'
);
select is(
  public.submit_quote_request(pg_temp.pl(98), 'origen-sin-hash') ->> 'code',
  'invalid',
  'el origen tiene que ser un hash (nunca la IP en claro)'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(6), '{name}', to_jsonb($$Robert'); drop table public.leads; --$$::text)), tests.origin(6)) ->> 'ok',
  'true',
  'un intento de inyección se guarda como texto, sin ejecutarse'
);
select ok(to_regclass('public.leads') is not null, 'la tabla sigue existiendo');

select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(7), '{reference}', '"borrador-de-prueba"'), tests.origin(7)) ->> 'ok',
  'true',
  'una referencia a un borrador no impide guardar la solicitud'
);
select is(
  (select row(reference_project_id, reference_label)::text from public.leads where contact_value = '1123450007'),
  '(,borrador-de-prueba)',
  'un borrador nunca queda vinculado como proyecto de referencia'
);

-- Límite por origen: 5 intentos por hora (valor por defecto de app_settings)
select is(
  (select array_agg(public.submit_quote_request(pg_temp.pl(100 + g), tests.origin(9)) ->> 'ok' order by g) from generate_series(1, 6) g),
  array['true', 'true', 'true', 'true', 'true', 'false'],
  'el sexto intento del mismo origen en la ventana se rechaza'
);
select is(
  public.submit_quote_request(pg_temp.pl(107), tests.origin(9)) ->> 'code',
  'rate_limited',
  'el rechazo se informa como límite alcanzado'
);
select is(
  public.submit_quote_request(pg_temp.pl(10), tests.origin(10)) ->> 'ok',
  'true',
  'otro origen no se ve afectado'
);
select is(
  (select count(*)::int from public.intake_attempts where origin_hash = tests.origin(3) and not accepted),
  3,
  'los intentos rechazados también cuentan para el límite'
);

-- ------------------------------------------------- duplicados (Bloque 4)
select is(
  public.submit_quote_request(pg_temp.pl(20), tests.origin(20)),
  '{"ok": true, "duplicate": false}'::jsonb,
  'primer envío: se guarda'
);
select is(
  public.submit_quote_request(pg_temp.pl(20), tests.origin(20)),
  '{"ok": true, "duplicate": true}'::jsonb,
  'reintento con la misma clave: misma respuesta exitosa, sin otra fila'
);
select is(
  (select count(*)::int from public.leads where contact_value = '1123450020'),
  1,
  'el reintento no duplicó la solicitud'
);
select is(
  (select count(*)::int from public.intake_attempts where origin_hash = tests.origin(20)),
  1,
  'el reintento no consume el límite por origen'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(20), '{submissionKey}', '"00000000-0000-4000-8000-0000000c0fff"'), tests.origin(21)) ->> 'duplicate',
  'true',
  'el mismo pedido de la misma persona minutos después (otra clave) se considera duplicado'
);
select is(
  (select count(*)::int from public.leads where contact_value = '1123450020'),
  1,
  'sigue habiendo una sola solicitud'
);
select is(
  public.submit_quote_request(pg_temp.pl(22) - 'submissionKey', tests.origin(22)) ->> 'code',
  'invalid',
  'sin clave de envío no se acepta'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(23), '{submissionKey}', '"no-es-un-uuid"'), tests.origin(23)) ->> 'code',
  'invalid',
  'clave de envío con formato inválido'
);

-- ------------------------------------------- WhatsApp internacional
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(24), '{contact}', '"+44 20 7946 0958"'), tests.origin(24)) ->> 'ok',
  'true',
  'número internacional con «+» y espacios'
);
select is(
  (select contact_value from public.leads where submission_key = (pg_temp.pl(24) ->> 'submissionKey')::uuid),
  '442079460958',
  'se guarda normalizado, solo dígitos'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(25), '{contact}', '"1234 5678"'), tests.origin(25)) ->> 'ok',
  'true',
  'ocho dígitos es el mínimo aceptado'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(26), '{contact}', '"1234567890123456"'), tests.origin(26)) ->> 'code',
  'invalid',
  'más de 15 dígitos no es un número válido'
);

-- ------------------------------------------------------- referencia
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(27), '{reference}', '"muv"'), tests.origin(27)) ->> 'ok',
  'true',
  'una referencia a un proyecto que todavía no está en la base se acepta'
);
select is(
  (select row(reference_project_id, reference_label)::text from public.leads where submission_key = (pg_temp.pl(27) ->> 'submissionKey')::uuid),
  '(,muv)',
  'se conserva la etiqueta y no se inventa un vínculo'
);
select is(
  public.submit_quote_request(jsonb_set(pg_temp.pl(28), '{reference}', '"<b>x</b>"'), tests.origin(28)) ->> 'code',
  'invalid',
  'una referencia con caracteres no permitidos se rechaza'
);

-- ----------------------------------------------------------- supresión
insert into public.lead_notes (lead_id, body) values ('00000000-0000-4000-8000-00000000f001', 'Nota con datos personales ficticios');
select is(
  tests.exec_as('authenticated', tests.admin_id(), $$select public.erase_lead('00000000-0000-4000-8000-00000000f001')$$),
  '{"rows": 1}'::jsonb,
  'la administradora puede suprimir una solicitud'
);
select is(
  (select row(contact_name, contact_value, business_name, comments, erased_at is not null, consent_given)::text from public.leads where id = '00000000-0000-4000-8000-00000000f001'),
  '(,,,,t,t)',
  'quedan solo la constancia y el consentimiento, sin datos personales'
);
select is(
  (select count(*)::int from public.lead_notes where lead_id = '00000000-0000-4000-8000-00000000f001'),
  0,
  'las notas se eliminan'
);
select is(
  (select count(*)::int from public.audit_log
   where table_name = 'leads' and record_id = '00000000-0000-4000-8000-00000000f001'
     and (coalesce(old_data::text, '') like '%persona@ejemplo.test%' or coalesce(new_data::text, '') like '%persona@ejemplo.test%')),
  0,
  'la auditoría no conserva copias de los datos suprimidos'
);
select throws_ok(
  $$update public.leads set contact_value = 'otra@ejemplo.test' where id = '00000000-0000-4000-8000-00000000f001'$$,
  '23514',
  null,
  'una solicitud suprimida no vuelve a tener datos personales'
);

select * from finish();
