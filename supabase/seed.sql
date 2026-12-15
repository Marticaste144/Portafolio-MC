-- =============================================================================
-- MC. · Datos de prueba (FICTICIOS) para el entorno local
-- Nada de esto representa clientes, importes ni personas reales. No se aplica
-- nunca sobre una base de producción.
-- La cuenta administradora de prueba no tiene contraseña: no se puede usar
-- para iniciar sesión; las pruebas simulan su sesión con los claims del JWT.
-- =============================================================================

insert into auth.users (id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'admin@ejemplo.test', '{}', '{}', now(), now()),
  ('00000000-0000-4000-8000-0000000000b2', 'authenticated', 'authenticated', 'cuenta-comun@ejemplo.test', '{}', '{}', now(), now());

insert into public.admin_users (user_id, display_name) values ('00000000-0000-4000-8000-0000000000a1', 'Administradora de prueba');

-- Contenido público
insert into public.tech_groups (id, title, sort_order) values
  ('lenguajes', 'Lenguajes', 1), ('frontend', 'Frontend', 2), ('datos', 'Bases de datos', 4);
insert into public.technologies (group_id, name, verified, sort_order) values
  ('lenguajes', 'TypeScript', true, 1), ('frontend', 'React', true, 1), ('datos', 'PostgreSQL', true, 1),
  ('datos', 'Tecnología sin verificar', false, 9);

insert into public.portfolio_projects (id, slug, name, rubro, kind, type_label, short_description, status, access_kind, access_note, sort_order, featured, visibility, published_at)
values
  ('00000000-0000-4000-8000-00000000c001', 'proyecto-publicado-de-prueba', 'Proyecto publicado de prueba', 'Rubro de prueba', 'sistema', 'Sistema de gestión', 'Ficticio.', 'demo', 'pendiente', 'Ficticio.', 1, true, 'publico', now() - interval '1 day'),
  ('00000000-0000-4000-8000-00000000c002', 'borrador-de-prueba', 'Borrador de prueba', 'Rubro de prueba', 'pagina', 'Página web', 'Ficticio.', 'desarrollo', 'pendiente', '', 2, false, 'borrador', null);

insert into public.portfolio_images (project_id, storage_path, alt, width, height, review, sort_order) values
  ('00000000-0000-4000-8000-00000000c001', 'prueba/aprobada.webp', 'Captura aprobada ficticia', 1600, 1000, 'aprobada', 1),
  ('00000000-0000-4000-8000-00000000c001', 'prueba/en-revision.webp', 'Captura en revisión ficticia', 1600, 1000, 'revision', 2),
  ('00000000-0000-4000-8000-00000000c002', 'prueba/borrador.webp', 'Captura de un borrador', 1600, 1000, 'aprobada', 1);

-- Negocio
insert into public.clients (id, kind, name, notes) values
  ('00000000-0000-4000-8000-00000000d001', 'empresa', 'Cliente Ficticio S.R.L.', 'Datos de prueba.');
insert into public.client_contacts (client_id, name, email, is_primary) values
  ('00000000-0000-4000-8000-00000000d001', 'Contacto Ficticio', 'contacto@ejemplo.test', true);
insert into public.client_projects (id, client_id, name, status, started_on) values
  ('00000000-0000-4000-8000-00000000e001', '00000000-0000-4000-8000-00000000d001', 'Sistema ficticio', 'en_curso', date '2026-11-01');

insert into public.leads (id, contact_name, contact_channel, contact_value, solutions, rubros, features, consent_given, consent_at, consent_text_version)
values ('00000000-0000-4000-8000-00000000f001', 'Persona Ficticia', 'email', 'persona@ejemplo.test', '{gestion}', '{salud}', '{agenda}', true, now(), '2026-12-v1');

insert into public.payment_methods (id, name, kind) values
  ('00000000-0000-4000-8000-0000000000f1', 'Transferencia bancaria', 'transferencia');

insert into public.billing_agreements (id, client_id, project_id, description, amount, currency, frequency, due_day, starts_on)
values
  ('00000000-0000-4000-8000-00000000a201', '00000000-0000-4000-8000-00000000d001', '00000000-0000-4000-8000-00000000e001', 'Mantenimiento mensual (ficticio)', 10000.00, 'ARS', 'mensual', 10, date '2026-12-01'),
  ('00000000-0000-4000-8000-00000000a202', '00000000-0000-4000-8000-00000000d001', null, 'Hosting anual (ficticio)', 50.00, 'USD', 'anual', 1, date '2026-12-01');

insert into public.charges (id, client_id, agreement_id, description, amount, currency, period_start, period_end, due_on) values
  ('00000000-0000-4000-8000-00000000a301', '00000000-0000-4000-8000-00000000d001', '00000000-0000-4000-8000-00000000a201', 'Diciembre 2026', 10000.00, 'ARS', date '2026-12-01', date '2026-12-31', date '2026-12-10');

insert into public.providers (id, name, kind, website) values
  ('00000000-0000-4000-8000-00000000a401', 'Proveedor de dominios ficticio', 'dominio', 'https://ejemplo.test');
insert into public.infra_services (provider_id, kind, name, client_id, payer, billing_cycle, cost_amount, cost_currency, renews_on)
values ('00000000-0000-4000-8000-00000000a401', 'dominio', 'cliente-ficticio.test', '00000000-0000-4000-8000-00000000d001', 'cliente', 'anual', 15.00, 'USD', date '2027-03-01');

insert into public.finance_categories (id, name, kind) values
  ('00000000-0000-4000-8000-00000000a501', 'Servicios', 'ingreso'),
  ('00000000-0000-4000-8000-00000000a502', 'Herramientas', 'egreso');
