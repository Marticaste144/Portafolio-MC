import type { DashboardData, DashboardSource, Scenario } from './types.ts';

const demo: DashboardData = {
  referenceDate: '2026-12-15', activeClients: 8,
  requests: [
    { id: 'r1', business: 'Casa Botánica', industry: 'Decoración', solution: 'Tienda online', receivedAt: '2026-12-15', status: 'new' },
    { id: 'r2', business: 'Estudio Norte', industry: 'Arquitectura', solution: 'Página web', receivedAt: '2026-12-14', status: 'new' },
    { id: 'r3', business: 'Movimiento Pilates', industry: 'Bienestar', solution: 'Sistema de turnos', receivedAt: '2026-12-12', status: 'contacted' },
    { id: 'r4', business: 'Lima Almacén', industry: 'Gastronomía', solution: 'Sistema de gestión', receivedAt: '2026-12-10', status: 'sent' },
  ],
  movements: [
    ...[620000, 810000, 740000, 1060000, 940000, 1280000].flatMap((income, i) => [
      { id: `i${i}`, date: `2026-${String(i + 7).padStart(2, '0')}-05`, currency: 'ARS' as const, kind: 'income' as const, amount: income },
      { id: `e${i}`, date: `2026-${String(i + 7).padStart(2, '0')}-06`, currency: 'ARS' as const, kind: 'expense' as const, amount: [180000, 210000, 190000, 260000, 235000, 245000][i] },
      { id: `u${i}`, date: `2026-${String(i + 7).padStart(2, '0')}-08`, currency: 'USD' as const, kind: 'income' as const, amount: [220, 400, 0, 650, 350, 480][i] },
      { id: `v${i}`, date: `2026-${String(i + 7).padStart(2, '0')}-09`, currency: 'USD' as const, kind: 'expense' as const, amount: [30, 45, 38, 50, 42, 44][i] },
    ]),
  ],
  receivables: [ { id: 'c1', amount: 85000, currency: 'ARS', dueAt: '2026-12-12' }, { id: 'c2', amount: 450000, currency: 'ARS', dueAt: '2026-12-20' }, { id: 'c3', amount: 200, currency: 'USD', dueAt: '2026-12-22' } ],
  projects: [
    { id: 'p1', name: 'Una nueva tienda para Casa Oliva', client: 'Casa Oliva', state: 'En desarrollo', next: 'Entrega del catálogo · 18 dic' },
    { id: 'p2', name: 'Portal de pacientes', client: 'Consultorio Vértice', state: 'En revisión', next: 'Revisar devoluciones del cliente' },
    { id: 'p3', name: 'Sitio de Estudio Sur', client: 'Estudio Sur', state: 'En desarrollo', next: 'Presentar la página de servicios · 21 dic' },
  ],
  deadlines: [
    { id: 'd1', title: 'Movimiento Pilates', detail: 'Abono de diciembre', kind: 'Abono', dueAt: '2026-12-12', amount: 85000, currency: 'ARS' },
    { id: 'd2', title: 'casaoliva.example.com', detail: 'Renovación anual del dominio', kind: 'Dominio', dueAt: '2026-12-18', amount: 18, currency: 'USD' },
    { id: 'd3', title: 'Hosting de proyectos', detail: 'Servicio mensual', kind: 'Infraestructura', dueAt: '2026-12-20', amount: 20, currency: 'USD' },
    { id: 'd4', title: 'Herramienta de diseño', detail: 'Suscripción mensual', kind: 'Herramienta', dueAt: '2026-12-22', amount: 12, currency: 'USD' },
  ],
  proposals: [{ id: 'P-0024', business: 'Lima Almacén', sentAt: '2026-12-10' }, { id: 'P-0025', business: 'Taller Madera', sentAt: '2026-12-13' }],
  notifications: [
    { id: 'n1', category: 'Nueva solicitud', title: 'Casa Botánica quiere una tienda', description: 'Recibiste una consulta para una tienda online.', date: '2026-12-15', module: 'solicitudes' },
    { id: 'n2', category: 'Cobro vencido', title: 'Abono de Movimiento Pilates', description: 'El vencimiento registrado fue el 12 de diciembre.', date: '2026-12-13', module: 'cobros' },
    { id: 'n3', category: 'Renovación', title: 'Un dominio vence esta semana', description: 'casaoliva.example.com · 18 de diciembre.', date: '2026-12-15', module: 'infraestructura' },
    { id: 'n4', category: 'Presupuesto pendiente', title: 'Propuesta enviada a Taller Madera', description: 'Todavía no tiene una respuesta registrada.', date: '2026-12-13', module: 'presupuestos' },
    { id: 'n5', category: 'Cobro próximo', title: 'Próxima cuota de Casa Oliva', description: 'El vencimiento registrado es el 20 de diciembre.', date: '2026-12-14', module: 'cobros' },
    { id: 'n6', category: 'Tareas y proyectos', title: 'Catálogo listo para revisar', description: 'Próxima entrega del proyecto de Casa Oliva.', date: '2026-12-15', module: 'proyectos' },
  ],
};
export function fixture(scenario: Scenario): DashboardData {
  const data = structuredClone(demo);
  if (scenario === 'empty') return { ...data, activeClients: 0, requests: [], movements: [], receivables: [], projects: [], deadlines: [], proposals: [], notifications: [] };
  if (scenario === 'one') return { ...data, activeClients: 1, requests: data.requests.slice(0, 1), projects: data.projects.slice(0, 1), proposals: data.proposals.slice(0, 1), notifications: data.notifications.slice(0, 1), deadlines: data.deadlines.slice(0, 1) };
  if (scenario === 'worst') {
    data.activeClients = 1284;
    data.requests[0].business = 'Cooperativa de Arquitectura y Diseño del Litoral — Wiśniewska-Kowalczyk';
    data.requests[1].business = 'Jo';
    data.requests[2].business = '工房さくら · Diseño y bienestar 🌿';
    data.requests[3].solution = 'Automatización de facturación, inventario y seguimiento de entregas';
    data.projects[0].name = 'Plataforma de coordinación de servicios profesionales para organizaciones del Litoral';
    data.projects[1].next = undefined;
    data.deadlines[1].title = 'cooperativa-arquitectura-litoral.example.com';
    data.movements.find(m => m.id === 'i5')!.amount = 987654321098.75;
    data.receivables[0].amount = 123456789012.25;
    data.notifications[0].title = data.requests[0].business;
  }
  if (scenario === 'many') data.requests = Array.from({ length: 1000 }, (_, i) => ({ ...data.requests[i % 4], id: `many-${i}`, business: `Negocio de demostración ${i + 1}` }));
  return data;
}
// No fetch, auth, remote clients or automatic jobs. A real source can replace
// this interface after service contracts and access control are integrated.
export const demoSource: DashboardSource = {
  async load(scenario, signal) {
    signal?.throwIfAborted();
    if (scenario === 'error') throw new Error('Error de demostración');
    return fixture(scenario);
  },
};
