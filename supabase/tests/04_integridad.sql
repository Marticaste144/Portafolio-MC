-- Integridad referencial y reglas técnicas del modelo: monedas, presupuestos
-- congelados, pagos, conversiones y publicación de contenido.
select no_plan();

-- ------------------------------------------------------------ monedas
select throws_ok(
  $$insert into public.charges (client_id, agreement_id, description, amount, currency, period_start, due_on)
    values ('00000000-0000-4000-8000-00000000d001', '00000000-0000-4000-8000-00000000a201', 'En otra moneda', 10, 'USD', date '2027-01-01', date '2027-01-10')$$,
  'MC020', null,
  'una obligación no puede estar en otra moneda que su acuerdo'
);
select throws_ok(
  $$insert into public.charges (client_id, agreement_id, description, amount, currency, period_start, due_on)
    values ('00000000-0000-4000-8000-00000000d001', '00000000-0000-4000-8000-00000000a201', 'Duplicada', 10000, 'ARS', date '2026-12-01', date '2026-12-10')$$,
  '23505', null,
  'un acuerdo no genera dos obligaciones para el mismo período'
);
select throws_ok(
  $$insert into public.payments (client_id, charge_id, amount, currency, paid_on)
    values ('00000000-0000-4000-8000-00000000d001', '00000000-0000-4000-8000-00000000a301', 10, 'USD', current_date)$$,
  'MC020', null,
  'un pago no puede estar en otra moneda que la obligación'
);
select throws_ok(
  $$insert into public.charges (client_id, description, amount, currency, due_on) values ('00000000-0000-4000-8000-00000000d001', 'Negativa', -1, 'ARS', current_date)$$,
  '23514', null,
  'los importes son positivos'
);
select throws_ok(
  $$insert into public.charges (client_id, description, amount, currency, due_on) values ('00000000-0000-4000-8000-00000000d001', 'Moneda rara', 1, 'EUR', current_date)$$,
  '22P02', null,
  'solo ARS o USD'
);
select is(
  (select amount from (values (0.1::numeric(14, 2) + 0.2::numeric(14, 2))) v(amount)),
  0.30::numeric(14, 2),
  'aritmética exacta: 0,1 + 0,2 = 0,30'
);

-- Pagos: parciales, saldo exacto y anulación sin borrar
insert into public.payments (id, client_id, charge_id, amount, currency, paid_on, method_id)
values ('00000000-0000-4000-8000-00000000a601', '00000000-0000-4000-8000-00000000d001', '00000000-0000-4000-8000-00000000a301', 3333.33, 'ARS', date '2026-12-05', '00000000-0000-4000-8000-0000000000f1'),
       ('00000000-0000-4000-8000-00000000a602', '00000000-0000-4000-8000-00000000d001', '00000000-0000-4000-8000-00000000a301', 3333.33, 'ARS', date '2026-12-06', '00000000-0000-4000-8000-0000000000f1');
select is(
  (select balance from public.charge_balances where charge_id = '00000000-0000-4000-8000-00000000a301'),
  3333.34::numeric(14, 2),
  'el saldo se calcula sin errores de redondeo'
);
select throws_ok(
  $$delete from public.payments where id = '00000000-0000-4000-8000-00000000a601'$$,
  'MC021', null,
  'un pago no se borra'
);
select throws_ok(
  $$update public.payments set amount = 1 where id = '00000000-0000-4000-8000-00000000a601'$$,
  'MC021', null,
  'un pago registrado no se edita'
);
select throws_ok(
  $$update public.payments set voided_at = now() where id = '00000000-0000-4000-8000-00000000a601'$$,
  '23514', null,
  'anular exige un motivo'
);
update public.payments set voided_at = now(), void_reason = 'Cargado dos veces (prueba)' where id = '00000000-0000-4000-8000-00000000a601';
select is(
  (select balance from public.charge_balances where charge_id = '00000000-0000-4000-8000-00000000a301'),
  6666.67::numeric(14, 2),
  'un pago anulado deja de contar en el saldo'
);
select throws_ok(
  $$delete from public.clients where id = '00000000-0000-4000-8000-00000000d001'$$,
  '23503', null,
  'un cliente con historial comercial no se puede borrar (se archiva)'
);

-- ---------------------------------------------- finanzas por moneda y conversión
insert into public.finance_movements (id, kind, occurred_on, amount, currency, description) values
  ('00000000-0000-4000-8000-00000000a701', 'ingreso', date '2026-12-02', 100.00, 'USD', 'Cobro ficticio en dólares'),
  ('00000000-0000-4000-8000-00000000a702', 'ingreso', date '2026-12-03', 50000.00, 'ARS', 'Cobro ficticio en pesos'),
  ('00000000-0000-4000-8000-00000000a703', 'egreso', date '2026-12-04', 40.00, 'USD', 'Venta de USD (prueba)'),
  ('00000000-0000-4000-8000-00000000a704', 'ingreso', date '2026-12-04', 46000.00, 'ARS', 'Pesos recibidos por la venta (prueba)');
select is(
  (select array_agg(row(currency, income, expenses, net)::text order by currency) from public.finance_monthly_totals where month = date '2026-12-01'),
  array['(ARS,96000.00,0.00,96000.00)', '(USD,100.00,40.00,60.00)'],
  'los totales mensuales nunca mezclan monedas'
);
insert into public.currency_conversions (occurred_on, from_currency, from_amount, to_currency, to_amount, source, out_movement_id, in_movement_id)
values (date '2026-12-04', 'USD', 40.00, 'ARS', 46000.00, 'Cotización de prueba', '00000000-0000-4000-8000-00000000a703', '00000000-0000-4000-8000-00000000a704');
select is(
  (select rate from public.currency_conversions where out_movement_id = '00000000-0000-4000-8000-00000000a703'),
  1150.000000::numeric(18, 6),
  'la conversión guarda la tasa derivada de los importes reales'
);
select throws_ok(
  $$insert into public.currency_conversions (occurred_on, from_currency, from_amount, to_currency, to_amount, source, out_movement_id, in_movement_id)
    values (current_date, 'USD', 10, 'USD', 10, 'x', '00000000-0000-4000-8000-00000000a701', '00000000-0000-4000-8000-00000000a702')$$,
  '23514', null,
  'no existe conversión a la misma moneda'
);
select throws_ok(
  $$insert into public.currency_conversions (occurred_on, from_currency, from_amount, to_currency, to_amount, source, out_movement_id, in_movement_id)
    values (current_date, 'USD', 99, 'ARS', 46000, 'x', '00000000-0000-4000-8000-00000000a701', '00000000-0000-4000-8000-00000000a702')$$,
  'MC020', null,
  'la conversión tiene que coincidir con los movimientos que vincula'
);
select throws_ok(
  $$insert into public.finance_movements (kind, occurred_on, amount, currency, description, category_id)
    values ('egreso', current_date, 1, 'ARS', 'Categoría cruzada', '00000000-0000-4000-8000-00000000a501')$$,
  'MC022', null,
  'una categoría de ingresos no se usa para un egreso'
);

-- ----------------------------------------------------------- presupuestos
insert into public.quotes (id, title, client_id, currency) values ('00000000-0000-4000-8000-00000000a801', 'Presupuesto ficticio', '00000000-0000-4000-8000-00000000d001', 'USD');
insert into public.quote_versions (id, quote_id, version) values ('00000000-0000-4000-8000-00000000a811', '00000000-0000-4000-8000-00000000a801', 1);
insert into public.quote_items (version_id, position, description, quantity, unit_price) values
  ('00000000-0000-4000-8000-00000000a811', 1, 'Diseño (ficticio)', 3, 33.33),
  ('00000000-0000-4000-8000-00000000a811', 2, 'Desarrollo (ficticio)', 1.5, 100.10);
select is(
  (select total from public.quote_version_totals where version_id = '00000000-0000-4000-8000-00000000a811'),
  250.14::numeric(14, 2),
  'el total del presupuesto es exacto (99,99 + 150,15)'
);
select throws_ok(
  $$insert into public.quote_items (version_id, position, description, quantity, unit_price, amount) values ('00000000-0000-4000-8000-00000000a811', 3, 'x', 1, 1, 999)$$,
  '428C9', null,
  'el importe de un ítem lo calcula la base, no la aplicación'
);
update public.quote_versions set sent_at = now() where id = '00000000-0000-4000-8000-00000000a811';
select throws_ok(
  $$update public.quote_items set unit_price = 1 where version_id = '00000000-0000-4000-8000-00000000a811'$$,
  'MC010', null,
  'una versión enviada no se modifica'
);
select throws_ok(
  $$insert into public.quote_items (version_id, position, description, unit_price) values ('00000000-0000-4000-8000-00000000a811', 9, 'Agregado tarde', 1)$$,
  'MC010', null,
  'a una versión enviada no se le agregan ítems'
);
select throws_ok(
  $$update public.quote_versions set conditions = 'cambiadas' where id = '00000000-0000-4000-8000-00000000a811'$$,
  'MC010', null,
  'las condiciones de una versión enviada no cambian'
);
select lives_ok(
  $$insert into public.quote_versions (quote_id, version) values ('00000000-0000-4000-8000-00000000a801', 2)$$,
  'los cambios se hacen en una versión nueva'
);
select throws_ok(
  $$insert into public.quote_versions (quote_id, version) values ('00000000-0000-4000-8000-00000000a801', 2)$$,
  '23505', null,
  'el número de versión no se repite'
);
select throws_ok(
  $$insert into public.quotes (title, currency) values ('Sin destinatario', 'ARS')$$,
  '23514', null,
  'un presupuesto tiene solicitud o cliente'
);

-- ----------------------------------------------------- contenido público
select throws_ok(
  $$update public.portfolio_projects set visibility = 'publico', published_at = null where slug = 'borrador-de-prueba'$$,
  '23514', null,
  'publicar exige una fecha de publicación (acción explícita)'
);
select throws_ok(
  $$update public.portfolio_projects set access_kind = 'publico', access_url = 'http://inseguro.test' where slug = 'borrador-de-prueba'$$,
  '23514', null,
  'un enlace público tiene que ser https'
);
select throws_ok(
  $$insert into public.portfolio_images (project_id, storage_path, alt, width, height) values ('00000000-0000-4000-8000-00000000c001', '../../secreto', 'x', 1, 1)$$,
  '23514', null,
  'las rutas de archivos no pueden salir de su carpeta'
);
select throws_ok(
  $$insert into public.documents (storage_path, file_name, mime_type, size_bytes, sha256) values ('privado/x.exe', 'x.exe', 'application/x-msdownload', 10, repeat('a', 64))$$,
  '23514', null,
  'solo se aceptan PDF e imágenes'
);
select throws_ok(
  $$insert into public.documents (storage_path, file_name, mime_type, size_bytes, sha256) values ('privado/grande.pdf', 'grande.pdf', 'application/pdf', 20000000, repeat('a', 64))$$,
  '23514', null,
  'los archivos tienen un tamaño máximo'
);

-- ------------------------------------------------------------- tareas
select throws_ok(
  $$insert into public.project_tasks (project_id, title, status) values ('00000000-0000-4000-8000-00000000e001', 'Hecha sin fecha', 'hecha')$$,
  '23514', null,
  'una tarea hecha registra cuándo'
);
select throws_ok(
  $$insert into public.client_contacts (client_id, name, is_primary) values ('00000000-0000-4000-8000-00000000d001', 'Segundo principal', true)$$,
  '23505', null,
  'un solo contacto principal por cliente'
);

select * from finish();
