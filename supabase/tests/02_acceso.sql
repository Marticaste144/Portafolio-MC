-- Comportamiento real de las políticas: se ejecuta cada consulta con el rol y
-- la sesión que tendría en la API, y se verifica el resultado.
select no_plan();

-- ---------------------------------------------------------------- anon
select is(
  tests.run_as('anon', null, 'select slug from public.portfolio_projects'),
  '[{"slug": "proyecto-publicado-de-prueba"}]'::jsonb,
  'anon: ve solo el proyecto publicado (no el borrador)'
);
select is(
  tests.run_as('anon', null, 'select storage_path from public.portfolio_images order by storage_path'),
  '[{"storage_path": "prueba/aprobada.webp"}]'::jsonb,
  'anon: ve solo capturas aprobadas de proyectos publicados'
);
select is(
  tests.run_as('anon', null, 'select name from public.technologies order by name'),
  '[{"name": "PostgreSQL"}, {"name": "React"}, {"name": "TypeScript"}]'::jsonb,
  'anon: ve solo tecnologías verificadas'
);
select is(
  tests.run_as('anon', null, 'select id from public.leads') ->> 'error',
  '42501',
  'anon: no puede leer solicitudes'
);
select is(
  tests.exec_as('anon', null, $$insert into public.leads (contact_name, contact_channel, contact_value, solutions, consent_given, consent_at, consent_text_version) values ('X', 'email', 'x@ejemplo.test', '{web}', true, now(), 'v')$$) ->> 'error',
  '42501',
  'anon: no puede insertar solicitudes directamente'
);
select is(
  tests.run_as('anon', null, $$select public.submit_quote_request('{}'::jsonb, repeat('a', 64)) as r$$) ->> 'error',
  '42501',
  'anon: no puede llamar al ingreso del cotizador'
);
select is(
  tests.exec_as('anon', null, $$update public.portfolio_projects set name = 'hackeado'$$) ->> 'error',
  '42501',
  'anon: no puede modificar el portafolio'
);
select is(
  (select count(*)::int from (
    select t from unnest(array['clients', 'client_contacts', 'client_projects', 'quotes', 'quote_items', 'charges', 'payments',
                               'finance_movements', 'currency_conversions', 'infra_services', 'documents', 'audit_log', 'admin_users', 'app_settings']) t
    where tests.run_as('anon', null, format('select 1 from public.%I', t)) ->> 'error' is distinct from '42501'
  ) x),
  0,
  'anon: sin acceso a ninguna tabla privada'
);

-- ------------------------------------------- authenticated sin ser administrador
select is(
  tests.run_as('authenticated', tests.user_id(), 'select id from public.leads'),
  '[]'::jsonb,
  'cuenta común: no ve solicitudes'
);
select is(
  tests.run_as('authenticated', tests.user_id(), 'select id from public.clients'),
  '[]'::jsonb,
  'cuenta común: no ve clientes'
);
select is(
  tests.run_as('authenticated', tests.user_id(), 'select slug from public.portfolio_projects'),
  '[{"slug": "proyecto-publicado-de-prueba"}]'::jsonb,
  'cuenta común: ve lo mismo que el público'
);
select is(
  tests.run_as('authenticated', tests.user_id(), 'select user_id from public.admin_users'),
  '[]'::jsonb,
  'cuenta común: no ve a los administradores'
);
select is(
  tests.exec_as('authenticated', tests.user_id(), format($$insert into public.admin_users (user_id, display_name) values (%L, 'intruso')$$, tests.user_id())) ->> 'error',
  '42501',
  'cuenta común: no puede darse de alta como administradora'
);
select is(
  tests.exec_as('authenticated', tests.user_id(), $$insert into public.clients (name) values ('intruso')$$) ->> 'error',
  '42501',
  'cuenta común: no puede crear clientes (RLS)'
);
select is(
  tests.exec_as('authenticated', tests.user_id(), $$update public.leads set status = 'ganado'$$),
  '{"rows": 0}'::jsonb,
  'cuenta común: un UPDATE no alcanza ninguna fila'
);
select is(
  tests.exec_as('authenticated', tests.user_id(), $$select public.erase_lead('00000000-0000-4000-8000-00000000f001')$$) ->> 'error',
  '42501',
  'cuenta común: no puede suprimir datos'
);
select is(
  tests.run_as('authenticated', tests.user_id(), 'select count(*)::int as n from public.audit_log'),
  '[{"n": 0}]'::jsonb,
  'cuenta común: no ve la auditoría'
);

-- Administradora desactivada pierde el acceso
update public.admin_users set active = false where user_id = tests.admin_id();
select is(
  tests.run_as('authenticated', tests.admin_id(), 'select id from public.leads'),
  '[]'::jsonb,
  'administradora desactivada: sin acceso'
);
update public.admin_users set active = true where user_id = tests.admin_id();

-- ---------------------------------------------------------- administradora
select is(
  jsonb_array_length(tests.run_as('authenticated', tests.admin_id(), 'select id from public.leads')),
  1,
  'administradora: ve las solicitudes'
);
select is(
  jsonb_array_length(tests.run_as('authenticated', tests.admin_id(), 'select slug from public.portfolio_projects')),
  2,
  'administradora: ve publicados y borradores'
);
select is(
  tests.exec_as('authenticated', tests.admin_id(), $$insert into public.clients (name) values ('Cliente nuevo ficticio')$$),
  '{"rows": 1}'::jsonb,
  'administradora: crea clientes'
);
select is(
  tests.exec_as('authenticated', tests.admin_id(), $$update public.leads set status = 'en_seguimiento' where id = '00000000-0000-4000-8000-00000000f001'$$),
  '{"rows": 1}'::jsonb,
  'administradora: actualiza el seguimiento'
);
select is(
  (select to_status::text from public.lead_status_history where lead_id = '00000000-0000-4000-8000-00000000f001' order by id desc limit 1),
  'en_seguimiento',
  'el cambio de estado queda en el historial'
);
select is(
  (select actor_id from public.audit_log where table_name = 'leads' and action = 'UPDATE' order by id desc limit 1),
  tests.admin_id(),
  'la auditoría registra quién hizo el cambio'
);
select is(
  tests.exec_as('authenticated', tests.admin_id(), $$delete from public.audit_log$$) ->> 'error',
  '42501',
  'administradora: tampoco puede borrar la auditoría'
);
select is(
  tests.exec_as('authenticated', tests.admin_id(), format($$update public.admin_users set role = 'owner', active = true where user_id = %L$$, tests.admin_id())) ->> 'error',
  '42501',
  'administradora: no cambia roles desde la API'
);
select is(
  tests.exec_as('authenticated', tests.admin_id(), $$insert into public.quotes (title, client_id, currency) values ('Presupuesto ficticio', '00000000-0000-4000-8000-00000000d001', 'ARS')$$),
  '{"rows": 1}'::jsonb,
  'administradora: crea presupuestos (secuencia de numeración accesible)'
);
select ok(
  (select number ~ '^MC-[0-9]{4}-[0-9]{4}$' from public.quotes order by created_at desc limit 1),
  'el número de presupuesto es correlativo y legible'
);

-- --------------------------------------------------------------- service_role
select is(
  jsonb_array_length(tests.run_as('service_role', null, 'select id from public.leads')),
  1,
  'service_role (solo servidor): acceso completo'
);

select * from finish();
