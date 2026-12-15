import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTheme } from '../lab/themeContext';
import { Button } from '../lab/ui/Controls';
import { Badge, EmptyState, ErrorState, Skeleton } from '../lab/ui/Feedback';
import { Icon } from '../lab/ui/Icon';
import { Navigation } from './Navigation';
import { Menu } from '../lab/ui/Overlays';
import { Dashboard } from './Dashboard';
import { ComponentLibrary, PendingModule, Settings } from './Pages';
import { Drawer, IconButton, PageHeader } from './components';
import { usePreference } from './usePreference';
import { MODULES, SCENARIOS, countLabel, dateLabel, parseRoute, routeHref } from './model';
import type { Currency, DashboardData, DashboardSource, ModuleId, RequestItem, Scenario } from './types';
import './admin.css';

const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
const isCurrency = (value: unknown): value is Currency => value === 'ARS' || value === 'USD';
const isStringArray = (value: unknown): value is string[] => Array.isArray(value) && value.every(v => typeof v === 'string');

type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: DashboardData };
/** Auth-independent presentation. Mount later INSIDE the existing authorized route. */
export function AdminWorkspace({ source }: { source: DashboardSource }) {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  const [collapsed, setCollapsed, sidebarStored] = usePreference('mc-admin-a-sidebar', false, isBoolean);
  const [dense, setDense, densityStored] = usePreference('mc-admin-a-dense', false, isBoolean);
  const [currency, setCurrency, currencyStored] = usePreference<Currency>('mc-admin-a-currency', 'ARS', isCurrency);
  const [noticePreference, setNoticePreference, noticeStored] = usePreference('mc-admin-a-notice-dot', true, isBoolean);
  const [readIds, setReadIds, readsStored] = usePreference('mc-admin-a-read-notices', [] as string[], isStringArray);
  const [drawer, setDrawer] = useState<'navigation' | 'notifications' | 'profile' | null>(null);
  const [request, setRequest] = useState<RequestItem | null>(null);
  const [quick, setQuick] = useState<{ title: string; module: ModuleId } | null>(null);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [toast, setToast] = useState('');
  const [onlyUnread, setOnlyUnread] = useState(false);
  const { theme, setPref } = useTheme();
  const main = useRef<HTMLElement>(null);
  const previousModule = useRef(route.module);
  const { module, scenario } = route;
  useEffect(() => {
    const onHash = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useLayoutEffect(() => {
    document.title = `${MODULES.find(m => m.id === module)?.label ?? 'Componentes'} · Administración MC.`;
    if (previousModule.current !== module) {
      setDrawer(null); setRequest(null); setQuick(null);
      window.scrollTo(0, 0);
      requestAnimationFrame(() => document.getElementById('admin-title')?.focus({ preventScroll: true }));
      previousModule.current = module;
    }
  }, [module]);
  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    if (scenario !== 'loading') {
      source.load(scenario, controller.signal).then(data => { if (!controller.signal.aborted) setState({ status: 'ready', data }); }).catch(() => { if (!controller.signal.aborted) setState({ status: 'error' }); });
    }
    return () => controller.abort();
  }, [source, scenario, attempt]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(''), 5000); return () => clearTimeout(timer); }, [toast]);
  const navigate = (to: ModuleId, data: Scenario = scenario) => { setDrawer(null); window.location.hash = routeHref(to, data); };
  const notifications = state.status === 'ready' ? state.data.notifications : [];
  const unread = notifications.filter(n => !readIds.includes(n.id));
  const shownNotices = onlyUnread ? unread : notifications;
  const newRequests = state.status === 'ready' ? state.data.requests.filter(r => r.status === 'new').length : 0;
  const currentLabel = MODULES.find(m => m.id === module)?.label ?? 'Componentes';
  const keyboardMode = () => { document.documentElement.dataset.adminKeyboard = 'true'; };
  return <div className="mc a-app" data-collapsed={collapsed} data-dense={dense} onKeyDown={keyboardMode} onPointerDown={() => { delete document.documentElement.dataset.adminKeyboard; }}>
    <a className="a-skip" href="#admin-content" onClick={e => { e.preventDefault(); main.current?.focus(); }}>Saltar al contenido</a>
    <aside className="a-sidebar glass glass--quiet"><Navigation {...{ collapsed, scenario, module, newRequests }} onNavigate={() => setDrawer(null)} onProfile={() => setDrawer('profile')} /></aside>
    <div className="a-workspace"><header className="a-topbar"><div className="a-topbar-location"><IconButton className="a-desktop-toggle" label={collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'} icon={collapsed ? 'chevronRight' : 'chevronLeft'} onClick={() => setCollapsed(!collapsed)} expanded={!collapsed} /><IconButton className="a-mobile-toggle" label="Abrir menú de administración" icon="menu" onClick={() => setDrawer('navigation')} expanded={drawer === 'navigation'} /><span className="a-breadcrumb">Administración<Icon name="chevronRight" size={12} /></span><span>{currentLabel}</span></div><div className="a-topbar-actions"><span className="a-dev-pill"><i />Vista de desarrollo</span><IconButton label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema oscuro'} icon={theme === 'dark' ? 'sun' : 'moon'} onClick={() => setPref(theme === 'dark' ? 'light' : 'dark')} /><IconButton label={`Notificaciones, ${countLabel(unread.length, 'sin leer', 'sin leer')}`} icon="bell" onClick={() => setDrawer('notifications')} expanded={drawer === 'notifications'}>{noticePreference && unread.length > 0 && <span className="a-notice-dot" />}</IconButton><button type="button" className="a-avatar a-header-avatar" aria-label="Abrir perfil administrativo" onClick={() => setDrawer('profile')}>MC</button></div></header>
      <main id="admin-content" ref={main} tabIndex={-1} className="a-main"><div className="a-demo-banner"><span><Icon name="info" size={14} />Datos de demostración · negocios e importes ficticios</span><span>Sin conexión a servicios reales</span></div>{![sidebarStored, densityStored, currencyStored, noticeStored, readsStored].every(Boolean) && <p role="status" className="a-storage-note">El navegador bloqueó el almacenamiento. Las preferencias duran solo esta visita.</p>}
        {module === 'configuracion' ? <Settings {...{ collapsed, setCollapsed, dense, setDense, currency, setCurrency, noticePreference, setNoticePreference }} notify={setToast} /> : module === 'componentes' ? <ComponentLibrary notify={setToast} /> : module !== 'inicio' ? <PendingModule module={module} scenario={scenario} /> : state.status === 'ready' ? <Dashboard data={state.data} currency={currency} setCurrency={setCurrency} scenario={scenario} onDetail={setRequest} onQuick={(title, target) => setQuick({ title, module: target })} /> : <><PageHeader title="Tu trabajo, en un lugar." description="Un vistazo a tu actividad y a lo que sigue." />{state.status === 'error' ? <ErrorState title="No pudimos cargar el resumen" onRetry={() => { navigate('inicio', 'demo'); setAttempt(a => a + 1); }}>Este es un error de demostración. Reintentar carga el escenario normal.</ErrorState> : <div className="a-loading" aria-label="Cargando dashboard" role="status" aria-busy="true"><span className="sr-only">Cargando dashboard de demostración</span><div className="a-stats">{[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 w-full" />)}</div><Skeleton className="h-64 w-full mt-5" /><Skeleton className="h-64 w-full mt-5" /></div>}</>}
        <footer className="a-footer"><span>MC. · Administración privada</span><a href={routeHref('componentes', scenario)}>Biblioteca de componentes<Icon name="arrowUpRight" size={13} /></a></footer>
      </main>
    </div>
    <Drawer open={drawer === 'navigation'} title="Menú de administración" side="left" onClose={() => setDrawer(null)} className="a-mobile-nav"><Navigation mobile {...{ collapsed, scenario, module, newRequests }} onNavigate={() => setDrawer(null)} onProfile={() => setDrawer('profile')} /></Drawer>
    <Drawer open={drawer === 'notifications'} title="Notificaciones" onClose={() => setDrawer(null)}><div className="a-notification-tools"><p className="a-muted">Datos ficticios · lectura guardada en este navegador</p><div className="a-inline"><Button variant="secondary" size="sm" disabled={!unread.length} onClick={() => { setReadIds([...new Set([...readIds, ...notifications.map(n => n.id)])]); setToast('Notificaciones de demostración marcadas como leídas.'); }}>Marcar todas como leídas</Button><button type="button" className="a-text-link" aria-pressed={onlyUnread} onClick={() => setOnlyUnread(v => !v)}>{onlyUnread ? 'Ver todas' : 'Solo sin leer'}</button></div></div>{shownNotices.length ? <ul className="a-notifications">{shownNotices.map(n => <li key={n.id} data-unread={!readIds.includes(n.id)}><div><span className="a-eyebrow">{n.category}</span><time dateTime={n.date}>{dateLabel(n.date)}</time></div><h3>{n.title}</h3><p>{n.description}</p><div><a className="a-text-link" href={routeHref(n.module, scenario)} onClick={() => { setReadIds([...new Set([...readIds, n.id])]); setDrawer(null); }}>Ver módulo pendiente<Icon name="arrowUpRight" size={13} /></a>{!readIds.includes(n.id) && <button className="a-text-link" type="button" onClick={() => setReadIds([...readIds, n.id])}>Marcar como leída</button>}</div></li>)}</ul> : <EmptyState icon="bell" title={onlyUnread ? 'Estás al día' : 'Sin notificaciones'}>No hay notificaciones {onlyUnread ? 'sin leer' : 'en este escenario'}.</EmptyState>}</Drawer>
    <Drawer open={drawer === 'profile'} title="Perfil administrativo" onClose={() => setDrawer(null)}><div className="a-drawer-body"><span className="a-avatar a-avatar-large">MC</span><h3>Martina Castellani</h3><Badge tone="neutral">Previsualización · sin sesión real</Badge><p>Esta vista no inicia ni cierra sesiones. El perfil, correo y cierre de sesión se conectarán al acceso existente durante la integración.</p><Button variant="secondary" size="sm" onClick={() => navigate('configuracion')}>Abrir configuración</Button><Button variant="ghost" size="sm" onClick={() => { setDrawer(null); setToast('Previsualización sin sesión. Cerrar sesión está pendiente de integrar con el acceso existente.'); }}>Cerrar sesión · pendiente</Button></div></Drawer>
    <Drawer open={request !== null} title="Detalle de solicitud" onClose={() => setRequest(null)}>{request && <div className="a-drawer-body"><Badge tone="brand">Registro ficticio</Badge><h3>{request.business}</h3><dl className="a-detail-list"><div><dt>Rubro</dt><dd>{request.industry}</dd></div><div><dt>Solución</dt><dd>{request.solution}</dd></div><div><dt>Recibida</dt><dd>{dateLabel(request.receivedAt)} {request.receivedAt.slice(0, 4)}</dd></div><div><dt>Estado</dt><dd>{{ new: 'Nueva', contacted: 'En conversación', sent: 'Propuesta enviada' }[request.status]}</dd></div></dl><p>No hay guardado ni edición comercial en esta etapa.</p><Button variant="secondary" size="sm" onClick={() => { setRequest(null); navigate('solicitudes'); }}>Ver módulo pendiente</Button></div>}</Drawer>
    <Drawer open={quick !== null} title={quick?.title ?? 'Acceso rápido'} onClose={() => setQuick(null)}>{quick && <div className="a-drawer-body"><Badge tone="neutral">Funcionalidad pendiente</Badge><h3>Este paso llega en {MODULES.find(m => m.id === quick.module)?.stage}.</h3><p>El acceso está preparado. Todavía no se pueden crear ni guardar registros.</p><Button variant="secondary" size="sm" onClick={() => { const target = quick.module; setQuick(null); navigate(target); }}>Ver preparación del módulo</Button></div>}</Drawer>
    {import.meta.env.DEV && <div className="a-review-tools" aria-label="Herramientas de revisión de desarrollo"><span>ESCENARIO</span><select aria-label="Escenario de datos de demostración" value={scenario} onChange={e => navigate(module, e.target.value as Scenario)}>{SCENARIOS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select><Menu label="Opciones de revisión" align="end" side="top" items={[{ label: 'Biblioteca de componentes', icon: 'layers', onSelect: () => navigate('componentes') }]} trigger={props => <button {...props} type="button" aria-label="Opciones de revisión"><Icon name="more" size={16} /></button>} /></div>}
    <div className="a-toast-region" role="status" aria-live="polite" aria-atomic="true">{toast && <div className="a-toast"><Icon name="check" size={18} /><span>{toast}</span><IconButton label="Cerrar mensaje" icon="x" onClick={() => setToast('')} /></div>}</div>
  </div>;
}
