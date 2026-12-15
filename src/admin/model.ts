import type { Currency, ModuleId, PrototypeData, Route, Scenario } from './types.ts';
import type { IconName } from '../lab/ui/Icon';
export const MODULES: { id: ModuleId; label: string; group: string; icon: IconName }[] = [
  { id: 'inicio', label: 'Inicio', group: '', icon: 'home' },
  { id: 'solicitudes', label: 'Solicitudes', group: 'Gestión', icon: 'inbox' },
  { id: 'presupuestos', label: 'Presupuestos', group: 'Gestión', icon: 'file' },
  { id: 'clientes', label: 'Clientes', group: 'Gestión', icon: 'users' },
  { id: 'proyectos', label: 'Proyectos', group: 'Gestión', icon: 'folder' },
  { id: 'cobros', label: 'Cobros', group: 'Finanzas', icon: 'wallet' },
  { id: 'infraestructura', label: 'Infraestructura', group: 'Finanzas', icon: 'layers' },
  { id: 'estadisticas', label: 'Estadísticas', group: 'Finanzas', icon: 'gauge' },
];
export const SCENARIOS: { value: Scenario; label: string }[] = ['demo', 'worst', 'empty', 'one', 'many', 'loading', 'error'].map(value => ({ value: value as Scenario, label: value }));
export function parseRoute(hash: string): Route {
  const [raw, query = ''] = hash.replace(/^#\/?/, '').split('?');
  const [path, id, action] = raw.split('/');
  const params = new URLSearchParams(query);
  const known = [...MODULES.map(m => m.id), 'configuracion'].includes(path);
  const data = params.get('data');
  return { module: known ? path as ModuleId : 'inicio', id: id && id !== 'nuevo' ? id : undefined,
    mode: id === 'nuevo' ? 'new' : action === 'editar' ? 'edit' : action === 'vista-previa' ? 'preview' : undefined,
    tab: params.get('tab') ?? undefined, scenario: SCENARIOS.some(s => s.value === data) ? data as Scenario : 'demo' };
}
export const routeHref = (module: ModuleId, scenario: Scenario = 'demo', id?: string, mode?: Route['mode']) => `#/${module}${mode === 'new' ? '/nuevo' : id ? `/${id}${mode === 'edit' ? '/editar' : mode === 'preview' ? '/vista-previa' : ''}` : ''}${scenario !== 'demo' ? `?data=${scenario}` : ''}`;
export const recordHref = (module: ModuleId, id?: string, mode?: Route['mode']) => routeHref(module, 'demo', id, mode);
export const dateLabel = (date?: string) => { const value = date ? new Date(date + 'T12:00:00Z') : null; return value && Number.isFinite(value.getTime()) ? new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(value) : 'Sin fecha'; };
export const periodLabel = (period: string) => new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(period + '-01T12:00:00Z'));
export const moneyLabel = (value: number, currency: Currency) => `${currency} ${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(value)}`;
export const countLabel = (n: number, one: string, many: string) => `${new Intl.NumberFormat('es-AR').format(n)} ${n === 1 ? one : many}`;
export const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-AR');
export const matches = (query: string, ...values: (string | undefined)[]) => normalize(values.join(' ')).includes(normalize(query));
export const isOverdue = (due: string, reference: string) => due < reference;
export const paymentStatus = (p: PrototypeData['payments'][number], reference: string) => p.paidAt ? 'Cobrado' : isOverdue(p.dueAt, reference) ? 'Vencido' : 'Pendiente';
export function monthlySummary(data: PrototypeData, currency: Currency, period = data.referenceDate.slice(0, 7)) {
  const rows = data.payments.filter(p => p.currency === currency && p.period === period);
  const income = data.payments.filter(p => p.currency === currency && p.paidAt?.startsWith(period)).reduce((s, p) => s + p.amount, 0);
  const expense = data.resources.filter(r => r.payer === 'Propio').flatMap(r => r.renewals).filter(r => r.currency === currency && r.date.startsWith(period)).reduce((s, r) => s + r.cost, 0);
  return { income, expense, result: income - expense, expected: rows.reduce((s, p) => s + p.amount, 0), pending: rows.filter(p => !p.paidAt).reduce((s, p) => s + p.amount, 0) };
}
export function chartSeries(data: PrototypeData, currency: Currency, length = 6, until = data.referenceDate.slice(0,7)) {
  const [year, month] = until.split('-').map(Number);
  return Array.from({ length }, (_, i) => {
    const date = new Date(Date.UTC(year, month - length + i, 1));
    const period = date.toISOString().slice(0, 7);
    return { month: period, label: new Intl.DateTimeFormat('es-AR', { month: 'short', timeZone: 'UTC' }).format(date).replace('.', ''), ...monthlySummary(data, currency, period) };
  });
}
export const clientName = (data: PrototypeData, id?: string) => data.clients.find(c => c.id === id)?.business ?? 'Uso propio';
export const REQUEST_LABELS = { new: 'Nueva', sent: 'Presupuesto enviado', hired: 'Contratada', archived: 'Archivada' } as const;
export const PROJECT_STATES = ['Pendiente de inicio', 'En desarrollo', 'En revisión', 'Publicado', 'Finalizado', 'En mantenimiento'] as const;
export function commercialStats(data: PrototypeData, period: string) {
  const requests = data.requests.filter(r => r.receivedAt.startsWith(period));
  const hired = requests.filter(r => r.status === 'hired').length;
  return { requests: requests.length, sent: data.quotes.filter(q => q.sentAt?.startsWith(period)).length, hired, conversion: requests.length ? Math.round(hired / requests.length * 100) : 0, newClients: data.clients.filter(c => c.joinedAt.startsWith(period)).length };
}

export const options=(values:readonly string[])=>values.map(value=>({value,label:value}));
