-- =============================================================================
-- MC. · Migración 8: permisos y Row Level Security
--
-- Mínimo privilegio en dos capas:
--  1. GRANT: qué operaciones existen para cada rol de la API.
--  2. RLS: qué filas puede ver o tocar, evaluado en la base para cada consulta.
--
-- Roles de Supabase:
--  - anon: visitante sin sesión. Solo lee contenido publicado.
--  - authenticated: cualquier cuenta con sesión. Sin permisos propios: todo lo
--    privado exige además ser administrador activo (private.is_admin()).
--  - service_role: solo en el servidor (nunca en el navegador). Ignora RLS;
--    se usa únicamente para el ingreso del cotizador y tareas de mantenimiento.
-- =============================================================================

-- 0. Punto de partida: nada abierto
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;

-- RLS en TODAS las tablas de public (la prueba de esquema verifica que no falte ninguna)
do $$
declare
  t record;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r'
  loop
    execute format('alter table public.%I enable row level security', t.relname);
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. Contenido público: anon y authenticated leen solo lo publicado
-- -----------------------------------------------------------------------------
grant select on public.portfolio_projects, public.portfolio_images, public.services_offered,
  public.tech_groups, public.technologies, public.professional_profile to anon, authenticated;
grant insert, update, delete on public.portfolio_projects, public.portfolio_images, public.services_offered,
  public.tech_groups, public.technologies to authenticated;
grant update on public.professional_profile to authenticated;

create policy portfolio_projects_public_read on public.portfolio_projects
  for select to anon, authenticated
  using (visibility = 'publico' and published_at is not null and published_at <= now());
create policy portfolio_projects_admin_all on public.portfolio_projects
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy portfolio_images_public_read on public.portfolio_images
  for select to anon, authenticated
  using (
    review = 'aprobada'
    and exists (
      select 1 from public.portfolio_projects p
      where p.id = project_id and p.visibility = 'publico' and p.published_at is not null and p.published_at <= now()
    )
  );
create policy portfolio_images_admin_all on public.portfolio_images
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy services_offered_public_read on public.services_offered
  for select to anon, authenticated using (visibility = 'publico');
create policy services_offered_admin_all on public.services_offered
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy tech_groups_public_read on public.tech_groups
  for select to anon, authenticated using (true);
create policy tech_groups_admin_all on public.tech_groups
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy technologies_public_read on public.technologies
  for select to anon, authenticated using (verified);
create policy technologies_admin_all on public.technologies
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

create policy professional_profile_public_read on public.professional_profile
  for select to anon, authenticated using (true);
create policy professional_profile_admin_update on public.professional_profile
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- -----------------------------------------------------------------------------
-- 2. Administradores: cada cuenta ve solo su propia fila (para saber si es
--    administradora); nadie se agrega ni se cambia el rol desde la API.
-- -----------------------------------------------------------------------------
grant select on public.admin_users to authenticated;
grant update (display_name) on public.admin_users to authenticated;
create policy admin_users_read_own on public.admin_users
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy admin_users_update_own_name on public.admin_users
  for update to authenticated
  using (user_id = (select auth.uid()) and (select private.is_admin()))
  with check (user_id = (select auth.uid()));

grant select, insert, update on public.admin_preferences to authenticated;
create policy admin_preferences_own on public.admin_preferences
  for all to authenticated
  using (user_id = (select auth.uid()) and (select private.is_admin()))
  with check (user_id = (select auth.uid()) and (select private.is_admin()));

grant select, update on public.app_settings to authenticated;
create policy app_settings_admin_read on public.app_settings
  for select to authenticated using ((select private.is_admin()));
create policy app_settings_admin_update on public.app_settings
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- -----------------------------------------------------------------------------
-- 3. Datos privados del negocio: solo administradores, todas las operaciones
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'leads', 'lead_notes',
    'clients', 'client_contacts', 'client_projects', 'contracted_services', 'project_tasks', 'project_deliveries', 'documents',
    'quote_templates', 'quote_template_sections', 'quotes', 'quote_versions', 'quote_sections', 'quote_items',
    'billing_agreements', 'payment_methods', 'charges', 'payments', 'payment_reminders', 'communications',
    'providers', 'infra_services', 'finance_categories', 'subscriptions', 'finance_movements', 'currency_conversions'
  ]
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))',
      t || '_admin_all', t
    );
  end loop;
end;
$$;

grant usage on sequence public.quote_number_seq to authenticated;

-- Historiales: solo lectura para administradores; los escriben triggers
grant select on public.audit_log, public.lead_status_history to authenticated;
create policy audit_log_admin_read on public.audit_log
  for select to authenticated using ((select private.is_admin()));
create policy lead_status_history_admin_read on public.lead_status_history
  for select to authenticated using ((select private.is_admin()));

-- intake_attempts: sin acceso desde la API (solo la función de ingreso)

-- Vistas (security_invoker: aplican las políticas de las tablas de origen)
grant select on public.quote_version_totals, public.charge_balances,
  public.finance_monthly_totals, public.infra_upcoming_renewals to authenticated;

-- Funciones expuestas
grant execute on function public.erase_lead(uuid) to authenticated;
grant execute on function public.submit_quote_request(jsonb, text) to service_role;

-- -----------------------------------------------------------------------------
-- 4. Storage (solo si el servicio de Storage está instalado: en Supabase lo
--    está; en la base local de pruebas sin Storage este bloque no aplica)
--    - "portafolio": capturas aprobadas, lectura pública.
--    - "privado": PDF, comprobantes y documentación; solo administradores.
-- -----------------------------------------------------------------------------
do $$
begin
  if to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null then
    raise notice 'Storage no disponible: se omiten buckets y políticas de archivos';
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values
    ('portafolio', 'portafolio', true, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
    ('privado', 'privado', false, 10485760, array['application/pdf', 'image/png', 'image/jpeg', 'image/webp'])
  on conflict (id) do nothing;

  execute $p$create policy mc_portafolio_admin_write on storage.objects
    for all to authenticated
    using (bucket_id = 'portafolio' and (select private.is_admin()))
    with check (bucket_id = 'portafolio' and (select private.is_admin()))$p$;
  execute $p$create policy mc_privado_admin_all on storage.objects
    for all to authenticated
    using (bucket_id = 'privado' and (select private.is_admin()))
    with check (bucket_id = 'privado' and (select private.is_admin()))$p$;
end;
$$;
