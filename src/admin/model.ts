import type { Currency, DashboardData, ModuleId, Scenario } from './types.ts';

export const MODULES: { id: ModuleId; label: string; group: string; icon: 'home' | 'inbox' | 'users' | 'folder' | 'file' | 'wallet' | 'layers' | 'gauge' | 'globe' | 'settings' | 'layers'; stage?: string; description: string }[] = [
  { id: 'inicio', label: 'Inicio', group: 'Principal', icon: 'home', description: 'Tu actividad, en perspectiva.' },
  { id: 'solicitudes', label: 'Solicitudes', group: 'Gestión', icon: 'inbox', stage: 'Grupo B', description: 'Recepción de consultas y seguimiento comercial.' },
  { id: 'clientes', label: 'Clientes', group: 'Gestión', icon: 'users', stage: 'Grupo B', description: 'Personas, negocios y sus servicios contratados.' },
  { id: 'proyectos', label: 'Proyectos', group: 'Gestión', icon: 'folder', stage: 'Grupo B', description: 'Desarrollos, próximas tareas y entregas.' },
  { id: 'presupuestos', label: 'Presupuestos', group: 'Gestión', icon: 'file', stage: 'Grupo C', description: 'Propuestas a partir de tu futura plantilla maestra.' },
  { id: 'cobros', label: 'Cobros', group: 'Finanzas', icon: 'wallet', stage: 'Grupo D', description: 'Pagos registrados y saldos pendientes, por moneda.' },
  { id: 'gastos', label: 'Gastos', group: 'Finanzas', icon: 'wallet', stage: 'Grupo D', description: 'Egresos y costos de tu actividad profesional.' },
  { id: 'infraestructura', label: 'Infraestructura', group: 'Finanzas', icon: 'layers', stage: 'Grupo D', description: 'Dominios, servicios, suscripciones y renovaciones.' },
  { id: 'estadisticas', label: 'Estadísticas', group: 'Finanzas', icon: 'gauge', stage: 'Grupo D', description: 'Evolución económica e indicadores de actividad.' },
  { id: 'portafolio', label: 'Portafolio', group: 'Mi sitio', icon: 'globe', stage: 'Grupo E', description: 'Contenido y proyectos del portafolio público.' },
  { id: 'configuracion', label: 'Configuración', group: 'Mi sitio', icon: 'settings', description: 'Apariencia y preferencias de este dispositivo.' },
];
export const SCENARIOS: { value: Scenario; label: string }[] = [
  { value: 'demo', label: 'Demo' }, { value: 'worst', label: 'Extremos' }, { value: 'empty', label: 'Vacío' }, { value: 'one', label: 'Un registro' }, { value: 'many', label: '1.000 filas' }, { value: 'loading', label: 'Carga' }, { value: 'error', label: 'Error' },
];
export function parseRoute(hash: string) {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?');
  const params = new URLSearchParams(query);
  const module: ModuleId = MODULES.some(m => m.id === path) || path === 'componentes' ? path as ModuleId : 'inicio';
  const data = params.get('data');
  return { module, scenario: SCENARIOS.some(s => s.value === data) ? data as Scenario : 'demo' as Scenario };
}
export const routeHref = (module: ModuleId, scenario: Scenario) => `#/${module}?data=${scenario}`;
export const dateLabel = (date: string) => new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'));
export const moneyLabel = (value: number, currency: Currency) => `${currency} ${new Intl.NumberFormat('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value)}`;
export const countLabel = (value: number, one: string, many: string) => `${new Intl.NumberFormat('es-AR').format(value)} ${value === 1 ? one : many}`;
export const isOverdue = (due: string, reference: string) => due < reference;
export function monthlySummary(data: DashboardData, currency: Currency) {
  const month = data.referenceDate.slice(0, 7);
  const rows = data.movements.filter(m => m.currency === currency && m.date.startsWith(month) && m.date <= data.referenceDate);
  const income = rows.filter(m => m.kind === 'income').reduce((s, m) => s + m.amount, 0);
  const expense = rows.filter(m => m.kind === 'expense').reduce((s, m) => s + m.amount, 0);
  return { income, expense, result: income - expense, pending: data.receivables.filter(r => r.currency === currency).reduce((s, r) => s + r.amount, 0) };
}
export function chartSeries(data: DashboardData, currency: Currency) {
  const reference = new Date(data.referenceDate + 'T12:00:00Z');
  return Array.from({ length: 6 }, (_, i) => {
    const date = new Date(Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth() - 5 + i, 1));
    const month = date.toISOString().slice(0, 7);
    const movements = data.movements.filter(m => m.currency === currency && m.date.startsWith(month) && m.date <= data.referenceDate);
    return { month, label: new Intl.DateTimeFormat('es-AR', { month: 'short', timeZone: 'UTC' }).format(date).replace('.', ''), income: movements.filter(m => m.kind === 'income').reduce((s, m) => s + m.amount, 0), expense: movements.filter(m => m.kind === 'expense').reduce((s, m) => s + m.amount, 0) };
  });
}
export function filterRequests(data: DashboardData['requests'], query: string, status: string, order: 'asc' | 'desc') {
  const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-AR');
  return data.filter(r => (status === 'all' || status === r.status) && normalize(`${r.business} ${r.industry} ${r.solution}`).includes(normalize(query))).toSorted((a, b) => order === 'asc' ? a.receivedAt.localeCompare(b.receivedAt) : b.receivedAt.localeCompare(a.receivedAt));
}
