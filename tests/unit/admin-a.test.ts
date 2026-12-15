import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, demoSource } from '../../src/admin/demo.ts';
import { chartSeries, filterRequests, isOverdue, monthlySummary, parseRoute, routeHref } from '../../src/admin/model.ts';

test('Grupo A: cobrado, pendiente y gastos se calculan por moneda, mes y fecha de corte', () => {
  const data = fixture('demo');
  assert.deepEqual(monthlySummary(data, 'ARS'), { income: 1280000, expense: 245000, result: 1035000, pending: 535000 });
  assert.deepEqual(monthlySummary(data, 'USD'), { income: 480, expense: 44, result: 436, pending: 200 });
  data.movements.push({ id: 'future', date: '2026-12-30', currency: 'ARS', kind: 'income', amount: 10000 });
  assert.equal(monthlySummary(data, 'ARS').income, 1280000);
  assert.equal(chartSeries(data, 'ARS').at(-1)?.income, 1280000);
});
test('Grupo A: gráfico conserva seis meses y no mezcla ARS y USD', () => {
  const data = fixture('demo');
  assert.equal(chartSeries(data, 'ARS').length, 6);
  assert.equal(chartSeries(data, 'USD')[0].income, 220);
  assert.equal(chartSeries(data, 'USD').at(-1)?.month, '2026-12');
});
test('Grupo A: escenarios aislados, vacío y único coherentes', () => {
  const data = fixture('worst'); data.requests[0].business = 'cambio';
  assert.equal(fixture('demo').requests[0].business, 'Casa Botánica');
  const empty = fixture('empty');
  assert.equal(empty.activeClients, 0);
  for (const key of ['requests', 'projects', 'movements', 'deadlines', 'proposals', 'notifications'] as const) assert.equal(empty[key].length, 0);
  assert.equal(fixture('one').requests.length, 1);
  assert.equal(fixture('many').requests.length, 1000);
});
test('Grupo A: búsqueda sin tildes, filtro y orden sin mutar la fuente', () => {
  const data = fixture('demo');
  assert.equal(filterRequests(data.requests, 'botanica', 'new', 'desc')[0]?.id, 'r1');
  assert.equal(filterRequests(data.requests, '', 'contacted', 'desc').length, 1);
  assert.equal(filterRequests(data.requests, '', 'all', 'asc')[0].id, 'r4');
  assert.equal(data.requests[0].id, 'r1');
});
test('Grupo A: ruta validada y escenario persistido en la URL', () => {
  assert.deepEqual(parseRoute('#/clientes?data=worst'), { module: 'clientes', scenario: 'worst' });
  assert.deepEqual(parseRoute('#/desconocido?data=no-valido'), { module: 'inicio', scenario: 'demo' });
  assert.equal(routeHref('inicio', 'empty'), '#/inicio?data=empty');
});
test('Grupo A: el vencimiento es estricto y no define reglas de mora', () => {
  assert.equal(isOverdue('2026-12-15', '2026-12-15'), false);
  assert.equal(isOverdue('2026-12-14', '2026-12-15'), true);
});
test('Grupo A: adaptador admite cancelación y error sin servicios externos', async () => {
  await assert.rejects(demoSource.load('error'));
  const controller = new AbortController(); controller.abort();
  await assert.rejects(demoSource.load('demo', controller.signal));
  assert.equal((await demoSource.load('demo')).referenceDate, '2026-12-15');
});
