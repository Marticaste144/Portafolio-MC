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
  'consent', true
) as p;
grant select on base_payload to service_role;

-- Válido
select is(
  (tests.run_as('service_role', null, format($$select public.submit_quote_request(%L::jsonb, %L) as r$$, (select p from base_payload), tests.origin(1))) -> 0 -> 'r' ->> 'ok'),
  'true',
  'una solicitud válida se guarda'
);
select is(
  (select row(contact_name, contact_value, status::text, consent_text_version, source::text)::text from public.leads where contact_value = '1123456789'),
  '("Ana Ficticia",1123456789,nuevo,2026-12-v1,cotizador)',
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
  public.submit_quote_request((select p from base_payload) - 'consent', tests.origin(2)) ->> 'code',
  'consent_required',
  'sin consentimiento no se guarda'
);
select is(
  public.submit_quote_request(jsonb_set((select p from base_payload), '{consent}', '"true"'), tests.origin(2)) ->> 'code',
  'consent_required',
  'el consentimiento tiene que ser un booleano verdadero'
);
select is(
  public.submit_quote_request(jsonb_set((select p from base_payload), '{contact}', '"123"'), tests.origin(3)) ->> 'code',
  'invalid',
  'teléfono inválido'
);
select is(
  public.submit_quote_request(jsonb_set(jsonb_set((select p from base_payload), '{channel}', '"email"'), '{contact}', '"no-es-un-correo"'), tests.origin(3)) ->> 'code',
  'invalid',
  'correo inválido'
);
select is(
  public.submit_quote_request(jsonb_set((select p from base_payload), '{channel}', '"fax"'), tests.origin(3)) ->> 'code',
  'invalid',
  'canal desconocido'
);
select is(
  public.submit_quote_request(jsonb_set((select p from base_payload), '{solutions}', '["web", "nose"]'), tests.origin(4)) ->> 'code',
  'invalid',
  '«Todavía no sé» no se combina con otras soluciones'
);
select is(
  public.submit_quote_request(jsonb_set((select p from base_payload), '{solutions}', '["hackear"]'), tests.origin(4)) ->> 'code',
  'invalid',
  'solución fuera del catálogo'
);
select is(
  public.submit_quote_request(jsonb_set((select p from base_payload), '{features}', '["<script>alert(1)</script>"]'), tests.origin(4)) ->> 'code',
  'invalid',
  'identificadores con caracteres no permitidos'
);
select is(
  public.submit_quote_request(jsonb_set((select p from base_payload), '{notes}', to_jsonb(repeat('x', 2001))), tests.origin(5)) ->> 'code',
  'invalid',
  'comentario demasiado largo'
);
select is(
  public.submit_quote_request(jsonb_set((select p from base_payload), '{solutions}', '"gestion"'), tests.origin(5)) ->> 'code',
  'invalid',
  'tipos incorrectos en el JSON'
);
select is(
  public.submit_quote_request((select p from base_payload), 'origen-sin-hash') ->> 'code',
  'invalid',
  'el origen tiene que ser un hash (nunca la IP en claro)'
);
select is(
  public.submit_quote_request(jsonb_set((select p from base_payload), '{name}', to_jsonb($$Robert'); drop table public.leads; --$$::text)), tests.origin(6)) ->> 'ok',
  'true',
  'un intento de inyección se guarda como texto, sin ejecutarse'
);
select ok(to_regclass('public.leads') is not null, 'la tabla sigue existiendo');

select is(
  (select reference_project_id from public.leads where id = (public.submit_quote_request(jsonb_set((select p from base_payload), '{reference}', '"borrador-de-prueba"'), tests.origin(7)) ->> 'id')::uuid),
  null,
  'un borrador nunca queda como referencia'
);

-- Límite por origen: 5 intentos por hora (valor por defecto de app_settings)
select is(
  (select array_agg(public.submit_quote_request((select p from base_payload), tests.origin(9)) ->> 'ok' order by g) from generate_series(1, 6) g),
  array['true', 'true', 'true', 'true', 'true', 'false'],
  'el sexto intento del mismo origen en la ventana se rechaza'
);
select is(
  public.submit_quote_request((select p from base_payload), tests.origin(9)) ->> 'code',
  'rate_limited',
  'el rechazo se informa como límite alcanzado'
);
select is(
  public.submit_quote_request((select p from base_payload), tests.origin(10)) ->> 'ok',
  'true',
  'otro origen no se ve afectado'
);
select is(
  (select count(*)::int from public.intake_attempts where origin_hash = tests.origin(3) and not accepted),
  3,
  'los intentos rechazados también cuentan para el límite'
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
