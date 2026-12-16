import type { Currency, ModuleId, PrototypeData, Route, Scenario } from './types.ts';
import type { IconName } from '../lab/ui/Icon';
import { activeAt, incomeFor, roundMoney, termsAt } from './billing.ts';
import { shiftPeriod } from './dates.ts';
export const MODULES: {
    id: ModuleId;
    label: string;
    group: string;
    icon: IconName;
}[] = [{ id: 'inicio', label: 'Inicio', group: '', icon: 'home' }, { id: 'solicitudes', label: 'Solicitudes', group: 'Gestión', icon: 'inbox' }, { id: 'presupuestos', label: 'Presupuestos', group: 'Gestión', icon: 'file' }, { id: 'clientes', label: 'Clientes', group: 'Gestión', icon: 'users' }, { id: 'cobros', label: 'Cobros', group: 'Finanzas', icon: 'wallet' }, { id: 'estadisticas', label: 'Estadísticas', group: 'Finanzas', icon: 'gauge' }];
export function parseRoute(hash: string): Route { const [raw, query = ''] = hash.replace(/^#\/?/, '').split('?'); const [path, id, action] = raw.split('/'); const params = new URLSearchParams(query); const known = [...MODULES.map(m => m.id), 'configuracion'].includes(path); const scenario = params.get('data'); return { module: known ? path as ModuleId : 'inicio', id: known && id && id !== 'nuevo' ? id : undefined, mode: known ? (id === 'nuevo' ? 'new' : action === 'editar' ? 'edit' : action === 'vista-previa' ? 'preview' : undefined) : undefined, scenario: ['demo', 'worst', 'empty', 'one', 'many', 'loading', 'error'].includes(scenario ?? '') ? scenario as Scenario : 'demo', tab: params.get('tab') ?? undefined }; }
export const routeHref = (module: ModuleId, scenario: Scenario = 'demo', id?: string, mode?: Route['mode']) => `#/${module}${mode === 'new' ? '/nuevo' : id ? `/${id}${mode === 'edit' ? '/editar' : mode === 'preview' ? '/vista-previa' : ''}` : ''}${scenario !== 'demo' ? `?data=${scenario}` : ''}`;
export const recordHref = (module: ModuleId, id?: string, mode?: Route['mode']) => routeHref(module, 'demo', id, mode);
export const dateLabel = (date?: string) => { const d = date ? new Date(date.length === 10 ? date + 'T12:00:00Z' : date) : null; return d && Number.isFinite(d.getTime()) ? new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: 'short', timeZone: 'America/Argentina/Buenos_Aires' }).format(d) : 'Sin fecha'; };
export const periodLabel = (period: string) => new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(period + '-01T12:00:00Z'));
export const moneyLabel = (value: number, currency: Currency) => `${currency === 'ARS' ? '$' : 'USD '}${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(value)}`;
export const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-AR');
export const matches = (q: string, ...values: (string | undefined)[]) => normalize(values.join(' ')).includes(normalize(q));
export const options = (values: readonly string[]) => values.map(value => ({ value, label: value }));
export const clientName = (d: PrototypeData, id?: string) => d.clients.find(c => c.id === id)?.business ?? 'Sin cliente';
export const REQUEST_LABELS = { new: 'Nueva', sent: 'Presupuesto enviado', hired: 'Contratada', archived: 'Archivada' } as const;
export function financialSummary(data: PrototypeData, period: string, rate: number, cutoffDay?: number) { const costs = data.resources.filter(r => r.payer === 'Propio').flatMap(r => r.renewals).filter(r => r.date.startsWith(period) && (!cutoffDay || Number(r.date.slice(-2)) <= cutoffDay)); const expense = roundMoney(costs.reduce((s, c) => s + c.cost * (c.currency === 'USD' ? rate : 1), 0)); const income = incomeFor(data, period, cutoffDay); const recurring = data.clients.filter(c => activeAt(c, period)).reduce((s, c) => s + (termsAt(c, period)?.monthly ?? 0), 0); return { income, expense, costCount: costs.length, result: income - expense, recurring }; }
export function chartSeries(data: PrototypeData, length: number, until: string, rate: number, cutoffDay?: number) { return Array.from({ length }, (_, i) => { const month = shiftPeriod(until, i - length + 1); return { month, label: new Intl.DateTimeFormat('es-AR', { month: 'short', timeZone: 'UTC' }).format(new Date(month + '-01T12:00:00Z')).replace('.', ''), ...financialSummary(data, month, rate, month === until ? cutoffDay : undefined) }; }); }
export function comparison(current: number, previous: number) { return previous > 0 ? Math.round((current - previous) / previous * 100) : null; }
export function serviceDistribution(data: PrototypeData, period: string, cutoffDay?: number) { const sums = new Map<string, number>(); for (const r of data.receipts.filter(r => !r.voidedAt && r.paidAt.startsWith(period) && (!cutoffDay || Number(r.paidAt.slice(-2)) <= cutoffDay))) {
    const charge = data.charges.find(c => c.id === r.chargeId);
    const client = data.clients.find(c => c.id === charge?.clientId);
    const key = client?.service ?? 'Otros servicios';
    sums.set(key, (sums.get(key) ?? 0) + r.amount);
} const total = [...sums.values()].reduce((s, v) => s + v, 0); return [...sums].map(([label, value], i) => ({ label, value, percent: total ? value / total * 100 : 0, color: ['#8864d9', '#448c96', '#ba825c', '#789755', '#af6e99', '#6b82b4'][i % 6] })); }
export function convertDisplay(value: number, original: Currency, display: Currency, rate: number) { if (!Number.isFinite(rate) || rate <= 0)
    throw Error('Referencia de conversión inválida'); return original === display ? value : original === 'ARS' ? value / rate : value * rate; }

/** Keep the router synchronized when a directly linked modal returns to its list. */
export function replaceRoute(module:ModuleId){history.replaceState(null,'',recordHref(module));window.dispatchEvent(new HashChangeEvent('hashchange'));}
