-- Utilidades de prueba (se cargan dentro de la transacción de cada archivo y
-- se descartan con el ROLLBACK). Simulan lo que hace PostgREST en cada
-- pedido: SET ROLE al rol del JWT y los claims en request.jwt.*.

create schema tests;

-- Ejecuta una consulta (o DML con RETURNING) como un rol, con o sin sesión,
-- y devuelve las filas como jsonb. Si falla, devuelve {"error": SQLSTATE}.
create function tests.run_as(p_role text, p_sub uuid, p_sql text)
returns jsonb
language plpgsql
as $$
declare
  r jsonb;
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_sub::text, ''), true);
  perform set_config('request.jwt.claim.role', p_role, true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', p_role)::text, true);
  perform set_config('role', p_role, true);
  begin
    execute format('with t as (%s) select coalesce(jsonb_agg(t), ''[]''::jsonb) from t', p_sql) into r;
  exception when others then
    r := jsonb_build_object('error', sqlstate, 'message', sqlerrm);
  end;
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claim.role', '', true);
  perform set_config('request.jwt.claims', '', true);
  return r;
end;
$$;

-- Igual, para sentencias sin filas de resultado: devuelve {"rows": n} o {"error": SQLSTATE}
create function tests.exec_as(p_role text, p_sub uuid, p_sql text)
returns jsonb
language plpgsql
as $$
declare
  n bigint;
  r jsonb;
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_sub::text, ''), true);
  perform set_config('request.jwt.claim.role', p_role, true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_sub, 'role', p_role)::text, true);
  perform set_config('role', p_role, true);
  begin
    execute p_sql;
    get diagnostics n = row_count;
    r := jsonb_build_object('rows', n);
  exception when others then
    r := jsonb_build_object('error', sqlstate, 'message', sqlerrm);
  end;
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claim.role', '', true);
  perform set_config('request.jwt.claims', '', true);
  return r;
end;
$$;

grant usage on schema tests to anon, authenticated, service_role;
grant execute on all functions in schema tests to anon, authenticated, service_role;

-- Cuentas ficticias del seed
create function tests.admin_id() returns uuid language sql immutable as $$ select '00000000-0000-4000-8000-0000000000a1'::uuid $$;
create function tests.user_id() returns uuid language sql immutable as $$ select '00000000-0000-4000-8000-0000000000b2'::uuid $$;
grant execute on all functions in schema tests to anon, authenticated, service_role;

-- Hash de origen de prueba (64 hex)
create function tests.origin(n int) returns text language sql immutable as $$ select encode(extensions.digest('origen-' || n, 'sha256'), 'hex') $$;
grant execute on function tests.origin(int) to anon, authenticated, service_role;
