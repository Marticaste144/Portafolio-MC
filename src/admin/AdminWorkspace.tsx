import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../lab/ui/Controls';
import { EmptyState, ErrorState, Skeleton } from '../lab/ui/Feedback';
import { useTheme } from '../lab/themeContext';
import { Drawer, IconButton, PageHeader } from './components';
import { StoreProvider } from './StoreProvider';
import { useDemo } from './storeContext';
import { usePreference } from './usePreference';
import { Navigation } from './Navigation';
import { Dashboard } from './Dashboard';
import { Requests } from './modules/Requests';
import { Quotes } from './modules/Quotes';
import { Clients } from './modules/Clients';
import { Payments } from './modules/Payments';
import { Statistics } from './modules/Statistics';
import { Settings } from './modules/Settings';
import { ConfirmDialog, Timeline } from './workspace-ui';
import { MODULES, dateLabel, parseRoute, recordHref } from './model';
import type { Route } from './types';
import './admin.css';
import './prototype.css';
import './revision.css';
const boolean = (v: unknown): v is boolean => typeof v === 'boolean';
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === 'string');
function Workspace({ route }: {
    route: Route;
}) {
    const { data, persisted } = useDemo();
    const [collapsed, setCollapsed] = usePreference('mc-admin-a-sidebar', false, boolean);
    const [dense, setDense] = usePreference('mc-admin-a-dense', false, boolean);
    const [noticePreference, setNoticePreference] = usePreference('mc-admin-a-notice-dot', true, boolean);
    const [read, setRead] = usePreference('mc-admin-a-read-notices', [] as string[], strings);
    const [drawer, setDrawer] = useState<'menu' | 'notifications' | null>(null);
    const [signout, setSignout] = useState(false);
    const [toast, setToast] = useState('');
    const [unreadOnly, setUnreadOnly] = useState(false);
    const [signedOut, setSignedOut] = useState(false);
    const { theme, setPref } = useTheme();
    const main = useRef<HTMLElement>(null);
    const previous = useRef('');
    useLayoutEffect(() => { const key = route.module; document.title = `${MODULES.find(m => m.id === route.module)?.label ?? 'Configuración'} · MC.`; if (previous.current && previous.current !== key) {
        setDrawer(null);
        window.scrollTo(0, 0);
        requestAnimationFrame(() => document.getElementById('admin-title')?.focus({ preventScroll: true }));
    } previous.current = key; }, [route.module]);
    useEffect(() => { document.querySelectorAll('meta[name="theme-color"]').forEach(el => el.setAttribute('content', theme === 'dark' ? '#1d2028' : '#e4e6eb')); }, [theme]);
    useEffect(() => { if (!toast)
        return; const timer = setTimeout(() => setToast(''), 5000); return () => clearTimeout(timer); }, [toast]);
    const nav = { collapsed, module: route.module, newRequests: data.requests.filter(r => !r.read && r.status === 'new').length, name: data.profile.name, onNavigate: () => setDrawer(null), onProfile: () => { setDrawer(null); window.location.hash = recordHref('configuracion'); }, onSignOut: () => { setDrawer(null); setSignout(true); }, onCollapse: () => setCollapsed(!collapsed) };
    const settings = { collapsed, setCollapsed, dense, setDense, noticePreference, setNoticePreference, notify: setToast, resetNotices: () => setRead([]) };
    const unread = data.notices.filter(n => !read.includes(n.id));
    let content;
    if (route.scenario === 'loading')
        content = <><PageHeader title="Cargando tu actividad" description="Estamos preparando la información."/><div role="status" aria-busy="true" aria-label="Cargando administración"><Skeleton className="h-32 w-full"/><Skeleton className="h-64 w-full mt-5"/></div></>;
    else if (route.scenario === 'error')
        content = <><PageHeader title="No pudimos cargar la información" description="Podés volver a intentarlo sin perder tus cambios."/><ErrorState title="El resumen no está disponible" onRetry={() => { window.location.hash = recordHref('inicio'); }}>Volvé a intentar en unos instantes.</ErrorState></>;
    else
        switch (route.module) {
            case 'inicio':
                content = <Dashboard notify={setToast}/>;
                break;
            case 'solicitudes':
                content = <Requests route={route} notify={setToast}/>;
                break;
            case 'presupuestos':
                content = <Quotes route={route} notify={setToast}/>;
                break;
            case 'clientes':
                content = <Clients route={route} notify={setToast}/>;
                break;
            case 'cobros':
                content = <Payments route={route} notify={setToast}/>;
                break;
            case 'estadisticas':
                content = <Statistics />;
                break;
            default: content = <Settings {...settings}/>;
        }
    if (signedOut)
        return <div className="mc a-app p-session-closed"><div><h1>Vista cerrada</h1><p>Se cerró este espacio de revisión. La sesión real de tu cuenta no se modificó.</p><Button onClick={() => setSignedOut(false)}>Volver a la administración</Button></div></div>;
    return <div className="mc a-app p-prototype" data-collapsed={collapsed} data-dense={dense} onKeyDown={() => { document.documentElement.dataset.adminKeyboard = 'true'; }} onPointerDown={() => { delete document.documentElement.dataset.adminKeyboard; }}><a className="a-skip" href="#admin-content" onClick={e => { e.preventDefault(); main.current?.focus(); }}>Saltar al contenido</a><aside className="a-sidebar glass glass--quiet"><Navigation {...nav}/></aside><div className="a-workspace"><header className="a-topbar"><IconButton className="a-mobile-toggle" label="Abrir menú de administración" icon="menu" onClick={() => setDrawer('menu')} expanded={drawer === 'menu'}/><div className="a-topbar-actions"><IconButton label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema oscuro'} icon={theme === 'dark' ? 'sun' : 'moon'} onClick={() => setPref(theme === 'dark' ? 'light' : 'dark')}/><IconButton label={`Notificaciones, ${unread.length} sin leer`} icon="bell" onClick={() => setDrawer('notifications')} expanded={drawer === 'notifications'}>{noticePreference && unread.length > 0 && <span className="a-notice-dot"/>}</IconButton></div></header><main id="admin-content" ref={main} tabIndex={-1} className="a-main">{!persisted && <p role="status" className="a-storage-note">El navegador bloqueó el almacenamiento. Los cambios duran solo esta visita.</p>}{content}</main></div><Drawer open={drawer === 'menu'} title="Menú de administración" side="left" className="a-mobile-nav" onClose={() => setDrawer(null)}><Navigation {...nav} mobile/></Drawer><Drawer open={drawer === 'notifications'} title="Notificaciones" onClose={() => setDrawer(null)}><div className="a-notification-tools a-inline"><Button variant="secondary" size="sm" disabled={!unread.length} onClick={() => { setRead([...new Set([...read, ...data.notices.map(n => n.id)])]); setToast('Notificaciones marcadas como leídas.'); }}>Marcar todas como leídas</Button><button type="button" className="a-text-link" aria-pressed={unreadOnly} onClick={() => setUnreadOnly(v => !v)}>{unreadOnly ? 'Ver todas' : 'Solo sin leer'}</button></div>{(unreadOnly ? unread : data.notices).length ? <ul className="a-notifications">{(unreadOnly ? unread : data.notices).map(n => <li key={n.id} data-unread={!read.includes(n.id)}><div><span className="a-eyebrow">{n.category}</span><time>{dateLabel(n.date)}</time></div><h3>{n.title}</h3><p>{n.description}</p><div><a className="a-text-link" href={recordHref(n.module, n.recordId)} onClick={() => { setRead([...new Set([...read, n.id])]); setDrawer(null); }}>Ver detalle →</a>{!read.includes(n.id) && <button type="button" className="a-text-link" onClick={() => setRead([...read, n.id])}>Marcar como leída</button>}</div></li>)}</ul> : <EmptyState icon="bell" title="Estás al día">No hay notificaciones para mostrar.</EmptyState>}<div className="p-panel-content"><h3>Últimos movimientos</h3><Timeline items={data.activity.slice(0, 3)}/></div></Drawer><ConfirmDialog open={signout} onClose={() => setSignout(false)} title="Cerrar esta vista" description="Se cerrará únicamente el espacio de revisión. Los registros locales se conservarán y la autenticación real no se modificará." label="Cerrar vista" onConfirm={() => setSignedOut(true)}/><div className="a-toast-region" role="status" aria-live="polite" aria-atomic="true">{toast && <div className="a-toast"><span>{toast}</span><IconButton label="Cerrar mensaje" icon="x" onClick={() => setToast('')}/></div>}</div></div>;
}
export function AdminWorkspace() { const [route, setRoute] = useState(() => parseRoute(window.location.hash)); useEffect(() => { const on = () => setRoute(parseRoute(window.location.hash)); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []); return <StoreProvider key={route.scenario} scenario={route.scenario}><Workspace route={route}/></StoreProvider>; }
