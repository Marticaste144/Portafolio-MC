import { useState } from 'react';
import { Button, SearchField } from '../lab/ui/Controls';
import { AmountToggle } from '../lab/ui/Data';
import { Badge, EmptyState } from '../lab/ui/Feedback';
import { SelectField } from '../lab/ui/Forms';
import { Icon } from '../lab/ui/Icon';
import { Menu } from '../lab/ui/Overlays';
import { useAmountVisibility } from '../lab/ui/amountContext';
import { AdminSegmented, DataTable, Money, PageHeader, Pagination, Panel, Stat } from './components';
import { chartSeries, countLabel, dateLabel, filterRequests, isOverdue, moneyLabel, monthlySummary, routeHref } from './model';
import type { Currency, DashboardData, ModuleId, RequestItem, Scenario } from './types';

const STATUS = { new: { label: 'Nueva', tone: 'brand' as const }, contacted: { label: 'En conversación', tone: 'info' as const }, sent: { label: 'Propuesta enviada', tone: 'neutral' as const } };
const QUICK: { title: string; module: ModuleId; icon: 'file' | 'users' | 'wallet' | 'folder' }[] = [{ title: 'Crear presupuesto', module: 'presupuestos', icon: 'file' }, { title: 'Agregar cliente', module: 'clientes', icon: 'users' }, { title: 'Registrar pago', module: 'cobros', icon: 'wallet' }, { title: 'Registrar gasto', module: 'gastos', icon: 'wallet' }, { title: 'Agregar proyecto', module: 'proyectos', icon: 'folder' }];
function ModuleLink({ to, scenario, children }: { to: ModuleId; scenario: Scenario; children: React.ReactNode }) {
  return <a className="a-text-link" href={routeHref(to, scenario)}>{children}<Icon name="arrowUpRight" size={14} /></a>;
}
export function EconomicChart({ data, currency }: { data: DashboardData; currency: Currency }) {
  const { hidden } = useAmountVisibility();
  const [details, setDetails] = useState(false);
  const series = chartSeries(data, currency);
  const max = Math.max(1, ...series.flatMap(m => [m.income, m.expense]));
  const summary = monthlySummary(data, currency);
  const firstMonth = series[0];
  const lastMonth = series.at(-1)!;
  const period = `${firstMonth.label[0].toUpperCase()}${firstMonth.label.slice(1)} — ${lastMonth.label} ${lastMonth.month.slice(0, 4)}`;
  return <>
    <div className="a-chart-meta"><div><span className="a-legend"><i className="a-legend-income" />Ingresos cobrados</span><span className="a-legend"><i className="a-legend-expense" />Gastos</span></div><span>{period} · {currency}</span></div>
    {hidden ? <div className="a-chart-hidden"><Icon name="eyeOff" size={24} /><p>La evolución está oculta</p><p className="a-muted">Mostrá los importes para consultar el gráfico.</p></div> : <div className="a-chart" role="img" aria-label={`Ingresos cobrados y gastos en ${currency}, ${period}. Valores disponibles en Ver datos.`}><div className="a-chart-y" aria-hidden><span>{new Intl.NumberFormat('es-AR', { notation: 'compact' }).format(max)}</span><span>{new Intl.NumberFormat('es-AR', { notation: 'compact' }).format(max / 2)}</span><span>0</span></div><div className="a-chart-plot">{series.map((m, i) => <div className={`a-chart-month ${i === 5 ? 'is-current' : ''}`} key={m.month}><div className="a-chart-bars"><span className="a-bar-income" style={{ height: `${m.income / max * 100}%` }} title={`${m.label}: ingresos ${moneyLabel(m.income, currency)}`} /><span className="a-bar-expense" style={{ height: `${m.expense / max * 100}%` }} title={`${m.label}: gastos ${moneyLabel(m.expense, currency)}`} /></div><span>{m.label}</span></div>)}</div></div>}
    <div className="a-chart-foot"><span>Gastos del mes <strong><Money value={summary.expense} currency={currency} /></strong></span><span>Resultado del mes <strong><Money value={summary.result} currency={currency} /></strong></span><button className="a-text-link" type="button" aria-expanded={details} onClick={() => setDetails(v => !v)}>{details ? 'Ocultar datos' : 'Ver datos'}<Icon name="chevronDown" size={14} /></button></div>
    {details && <div className="a-chart-data" role="region" aria-label="Datos del gráfico, desplazamiento horizontal disponible" tabIndex={0}><table><caption className="sr-only">Valores de evolución económica en {currency}</caption><thead><tr><th scope="col">Mes</th><th scope="col">Cobrado</th><th scope="col">Gastos</th></tr></thead><tbody>{series.map(m => <tr key={m.month}><th scope="row">{m.label}</th><td><Money value={m.income} currency={currency} /></td><td><Money value={m.expense} currency={currency} /></td></tr>)}</tbody></table></div>}
  </>;
}
export function RequestsTable({ data, scenario, onDetail }: { data: DashboardData; scenario: Scenario; onDetail: (r: RequestItem) => void }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(false);
  const filtered = filterRequests(data.requests, query, status, order);
  const pages = Math.max(1, Math.ceil(filtered.length / 4));
  const safePage = Math.min(page, pages);
  const rows = filtered.slice((safePage - 1) * 4, safePage * 4);
  const statusBadge = (r: RequestItem) => <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>;
  const recordAction = (r: RequestItem) => <Menu label={`Acciones de ${r.business}`} items={[{ label: 'Ver detalle de demostración', icon: 'eye', onSelect: () => onDetail(r) }, { label: 'Ir al módulo pendiente', icon: 'arrowRight', onSelect: () => { window.location.hash = routeHref('solicitudes', scenario); } }]} trigger={props => <button {...props} type="button" className="a-icon-button" aria-label={`Acciones de ${r.business}`}><Icon name="more" size={18} /></button>} />;
  return <Panel title="Solicitudes recientes" action={<ModuleLink to="solicitudes" scenario={scenario}>Ver módulo</ModuleLink>}>
    <div className="a-table-tools"><SearchField label="Buscar solicitudes de demostración" placeholder="Buscar negocio o rubro…" value={query} onChange={v => { setQuery(v); setPage(1); }} /><Button variant="ghost" size="sm" icon="filter" aria-expanded={filters} onClick={() => setFilters(v => !v)}>Filtros{status !== 'all' ? ' · 1' : ''}</Button></div>
    {filters && <div className="a-filters"><SelectField label="Estado de solicitud" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} options={[{ value: 'all', label: 'Todos los estados' }, ...Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }))]} /><Button variant="quiet" size="sm" onClick={() => { setStatus('all'); setQuery(''); setPage(1); }}>Limpiar filtros</Button></div>}
    <DataTable label="Solicitudes de demostración" rows={rows} emptyAction={query || status !== 'all' ? <Button variant="secondary" size="sm" onClick={() => { setQuery(''); setStatus('all'); }}>Limpiar filtros</Button> : undefined} columns={[
      { key: 'business', label: 'Negocio / rubro', render: r => <><button type="button" className="a-row-title" onClick={() => onDetail(r)}>{r.business}</button><p className="a-muted">{r.industry}</p></> },
      { key: 'solution', label: 'Solución', render: r => <span className="a-secondary">{r.solution}</span> },
      { key: 'received', label: 'Recibida', sort: { direction: order, toggle: () => setOrder(v => v === 'asc' ? 'desc' : 'asc') }, render: r => <time dateTime={r.receivedAt}>{dateLabel(r.receivedAt)}</time> },
      { key: 'status', label: 'Estado', render: statusBadge },
      { key: 'action', label: '', render: recordAction },
    ]} mobileRow={r => <><div className="a-mobile-row-head"><div><button type="button" className="a-row-title" onClick={() => onDetail(r)}>{r.business}</button><p className="a-muted">{r.industry} · {dateLabel(r.receivedAt)}</p></div>{recordAction(r)}</div><div className="a-mobile-row-meta"><span>{r.solution}</span>{statusBadge(r)}</div></>} />
    <Pagination page={safePage} pages={pages} total={filtered.length} onPage={setPage} />
  </Panel>;
}
export function Dashboard({ data, currency, setCurrency, scenario, onDetail, onQuick }: { data: DashboardData; currency: Currency; setCurrency: (v: Currency) => void; scenario: Scenario; onDetail: (r: RequestItem) => void; onQuick: (title: string, module: ModuleId) => void }) {
  const summary = monthlySummary(data, currency);
  const newRequests = data.requests.filter(r => r.status === 'new').length;
  const overdue = data.deadlines.filter(d => isOverdue(d.dueAt, data.referenceDate));
  const reference = new Date(data.referenceDate + 'T12:00:00Z');
  const month = new Intl.DateTimeFormat('es-AR', { month: 'long', timeZone: 'UTC' }).format(reference);
  const period = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(reference);
  const cut = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(reference);
  return <>
    <PageHeader title="Tu trabajo, en un lugar." description="Un vistazo a tu actividad y a lo que sigue."><Menu label="Accesos rápidos" items={QUICK.map(q => ({ label: `${q.title} · pendiente`, icon: q.icon, onSelect: () => onQuick(q.title, q.module) }))} trigger={props => <button {...props} type="button" className="btn btn--primary btn--sm"><Icon name="plus" size={17} />Crear<Icon name="chevronDown" size={14} /></button>} /></PageHeader>
    <div className="a-overview-tools"><div><span className="a-eyebrow">{period.toLocaleUpperCase('es-AR')}</span><span className="a-muted">Al {cut} · escenario ficticio</span></div><div><AdminSegmented label="Moneda del resumen" size="sm" value={currency} onChange={setCurrency} options={[{ value: 'ARS', label: 'ARS' }, { value: 'USD', label: 'USD' }]} /><AmountToggle compact /></div></div>
    <section className="a-stats" aria-label={`Indicadores de ${month}`}><Stat emphasis label="Cobrado este mes" value={<Money value={summary.income} currency={currency} />} detail="Dinero efectivamente recibido" icon="wallet" /><Stat label="Pendiente de cobro" value={<Money value={summary.pending} currency={currency} />} detail="Ingresos esperados, sin sumar al cobrado" icon="clock" /><Stat label="Clientes activos" value={new Intl.NumberFormat('es-AR').format(data.activeClients)} detail="Con servicios en curso" icon="users" /><Stat label="Solicitudes nuevas" value={new Intl.NumberFormat('es-AR').format(newRequests)} detail={newRequests ? 'Para iniciar una conversación' : 'Estás al día con las consultas'} icon="inbox" /></section>
    <div className="a-dashboard-grid"><div className="a-dashboard-main">
      <Panel title="Evolución económica" action={<span className="a-small-tag">{currency}</span>}><EconomicChart data={data} currency={currency} /></Panel>
      <RequestsTable key={scenario} data={data} scenario={scenario} onDetail={onDetail} />
      <Panel title="Proyectos en desarrollo" action={<ModuleLink to="proyectos" scenario={scenario}>Ver módulo</ModuleLink>}>{data.projects.length ? <ul className="a-projects">{data.projects.map(p => <li key={p.id}><span className="a-project-icon"><Icon name="folder" size={19} /></span><div><a href={routeHref('proyectos', scenario)} className="a-row-title">{p.name}</a><p className="a-muted">{p.client}</p>{p.next && <p className="a-project-next"><Icon name="arrowRight" size={13} />{p.next}</p>}</div><Badge tone={p.state === 'En revisión' ? 'warn' : 'neutral'}>{p.state}</Badge></li>)}</ul> : <EmptyState title="Todavía no hay proyectos">Los proyectos en curso aparecerán acá.</EmptyState>}</Panel>
    </div><div className="a-dashboard-side">
      <Panel title="Requiere tu atención" action={<span className="a-small-tag">{[newRequests > 0, overdue.length > 0, data.proposals.length > 0].filter(Boolean).length}</span>}><ul className="a-attention">{newRequests > 0 && <li><span className="a-attention-dot" /><div><a href={routeHref('solicitudes', scenario)}>{countLabel(newRequests, 'consulta sin responder', 'consultas sin responder')}</a><p>El primer contacto empieza acá.</p></div><Icon name="chevronRight" size={15} /></li>}{overdue.length > 0 && <li><span className="a-attention-dot a-dot-danger" /><div><a href={routeHref('cobros', scenario)}>{countLabel(overdue.length, 'cobro vencido', 'cobros vencidos')}</a><p>Revisá el estado con el cliente.</p></div><Icon name="chevronRight" size={15} /></li>}{data.proposals.length > 0 && <li><span className="a-attention-dot a-dot-neutral" /><div><a href={routeHref('presupuestos', scenario)}>{countLabel(data.proposals.length, 'presupuesto sin respuesta', 'presupuestos sin respuesta')}</a><p>{data.proposals.map(p => p.business).join(' · ')}</p></div><Icon name="chevronRight" size={15} /></li>}</ul>{!newRequests && !overdue.length && !data.proposals.length && <EmptyState icon="check" title="Todo al día">No hay pendientes en este escenario.</EmptyState>}</Panel>
      <Panel title="Próximos vencimientos" action={<Icon name="calendar" size={17} className="a-muted" />}>{data.deadlines.length ? <ul className="a-deadlines">{data.deadlines.toSorted((a, b) => a.dueAt.localeCompare(b.dueAt)).map(d => <li key={d.id} className={isOverdue(d.dueAt, data.referenceDate) ? 'is-overdue' : ''}><div className="a-date-tile"><strong>{d.dueAt.slice(-2)}</strong><span>{dateLabel(d.dueAt).split(' ').slice(1).join(' ').replace('.', '')}</span></div><div className="a-deadline-detail"><div><span className="a-eyebrow">{d.kind}</span>{isOverdue(d.dueAt, data.referenceDate) && <span className="a-overdue-label">Vencido</span>}</div><a href={routeHref(d.kind === 'Abono' ? 'cobros' : 'infraestructura', scenario)} className="a-row-title">{d.title}</a><p className="a-muted">{d.detail}</p><Money value={d.amount} currency={d.currency} /></div></li>)}</ul> : <EmptyState icon="calendar" title="Sin vencimientos">No hay fechas próximas para mostrar.</EmptyState>}</Panel>
      <div className="a-workspace-note"><Icon name="shield" size={17} /><div><strong>Tu espacio de trabajo</strong><p>Datos ficticios. Las acciones de gestión se habilitarán en los próximos grupos.</p></div></div>
    </div></div>
  </>;
}
