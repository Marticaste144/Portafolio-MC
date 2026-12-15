-- Estructura: RLS en todas las tablas, claves, índices de claves foráneas,
-- tipos monetarios exactos y funciones privilegiadas acotadas.
select no_plan();

select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0,
  'todas las tablas de public tienen RLS activado'
);

select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r'
     and not exists (select 1 from pg_constraint k where k.conrelid = c.oid and k.contype = 'p')),
  0,
  'todas las tablas tienen clave primaria'
);

-- Toda clave foránea tiene un índice que empieza por sus columnas (borrados y joins rápidos)
select is(
  (select coalesce(string_agg(format('%s(%s)', k.conrelid::regclass, k.conkey::text), ', '), '')
   from pg_constraint k
   join pg_namespace n on n.oid = (select relnamespace from pg_class where oid = k.conrelid)
   where k.contype = 'f' and n.nspname = 'public'
     and not exists (
       select 1 from pg_index i
       where i.indrelid = k.conrelid
         and (i.indkey::int2[])[0:cardinality(k.conkey) - 1] = k.conkey
     )),
  '',
  'cada clave foránea está indexada'
);

select is(
  (select count(*)::int from information_schema.columns
   where table_schema = 'public' and data_type in ('real', 'double precision', 'money')),
  0,
  'ninguna columna usa punto flotante ni el tipo money'
);

select is(
  (select count(*)::int from information_schema.columns
   where table_schema = 'public'
     and column_name in ('amount', 'unit_price', 'cost_amount', 'from_amount', 'to_amount', 'paid', 'balance', 'total', 'income', 'expenses', 'net')
     and not (data_type = 'numeric' and numeric_precision = 14 and numeric_scale = 2)),
  0,
  'todos los importes son numeric(14,2)'
);

-- Tablas con importe tienen moneda explícita
select is(
  (select coalesce(string_agg(c.table_name, ', '), '') from information_schema.columns c
   where c.table_schema = 'public' and c.column_name = 'amount'
     and c.table_name in (select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE')
     and c.table_name <> 'quote_items'
     and not exists (select 1 from information_schema.columns d where d.table_schema = 'public' and d.table_name = c.table_name and d.column_name = 'currency')),
  '',
  'cada tabla con importe tiene su moneda'
);

select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('public', 'private') and p.prosecdef
     and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')),
  0,
  'toda función SECURITY DEFINER fija su search_path'
);

select ok(
  not has_function_privilege('anon', 'public.submit_quote_request(jsonb, text)', 'execute')
  and not has_function_privilege('authenticated', 'public.submit_quote_request(jsonb, text)', 'execute')
  and has_function_privilege('service_role', 'public.submit_quote_request(jsonb, text)', 'execute'),
  'el ingreso del cotizador solo lo ejecuta service_role'
);

select ok(
  not has_function_privilege('anon', 'public.erase_lead(uuid)', 'execute'),
  'anon no puede ejecutar la supresión de datos'
);

select ok(
  not has_table_privilege('anon', 'public.leads', 'select')
  and not has_table_privilege('anon', 'public.leads', 'insert')
  and not has_table_privilege('anon', 'public.intake_attempts', 'select')
  and not has_table_privilege('authenticated', 'public.intake_attempts', 'select'),
  'sin permisos directos sobre solicitudes ni intentos'
);

select ok(
  not has_table_privilege('authenticated', 'public.admin_users', 'insert')
  and not has_table_privilege('authenticated', 'public.admin_users', 'delete')
  and not has_column_privilege('authenticated', 'public.admin_users', 'role', 'update')
  and not has_column_privilege('authenticated', 'public.admin_users', 'active', 'update'),
  'nadie se da de alta ni cambia su rol desde la API'
);

select ok(
  not has_table_privilege('authenticated', 'public.audit_log', 'update')
  and not has_table_privilege('authenticated', 'public.audit_log', 'delete')
  and not has_table_privilege('authenticated', 'public.audit_log', 'insert'),
  'la auditoría no se edita ni se borra desde la API'
);

select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'v'
     and not coalesce(c.reloptions @> array['security_invoker=true'], false)),
  0,
  'las vistas aplican las políticas de quien consulta (security_invoker)'
);

select * from finish();
