import { Icon } from '../lab/ui/Icon';
import { Logo } from '../lab/ui/Logo';
import { IconButton } from './components';
import { MODULES, recordHref } from './model';
import type { ModuleId } from './types';
export function Navigation({ mobile = false, collapsed, module, newRequests, name, onNavigate, onProfile, onSignOut, onCollapse }: {
    mobile?: boolean;
    collapsed: boolean;
    module: ModuleId;
    newRequests: number;
    name: string;
    onNavigate: () => void;
    onProfile: () => void;
    onSignOut: () => void;
    onCollapse: () => void;
}) {
    return <div className="a-nav-content"><div className="a-sidebar-brand"><a href={recordHref('inicio')} onClick={onNavigate} aria-label="MC, inicio de la administración"><Logo size={25} labelled={false}/></a>{!mobile && <IconButton label={collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'} icon={collapsed ? 'menu' : 'chevronLeft'} onClick={onCollapse} expanded={!collapsed}/>}</div><nav aria-label={mobile ? 'Administración móvil' : 'Administración'}>{['', 'Gestión', 'Finanzas'].map(group => <div className="a-nav-group" key={group}>{group && <p>{group}</p>}<ul>{MODULES.filter(m => m.group === group).map(m => <li key={m.id}><a href={recordHref(m.id)} onClick={onNavigate} aria-label={m.label} aria-current={module === m.id ? 'page' : undefined} data-tooltip={collapsed && !mobile ? m.label : undefined}><Icon name={m.icon} size={20}/><span className="a-nav-label">{m.label}</span>{m.id === 'solicitudes' && newRequests > 0 && <span className="a-nav-count">{newRequests}</span>}</a></li>)}</ul></div>)}</nav><div className="a-sidebar-bottom"><button type="button" className="a-profile-link" onClick={onProfile} title="Perfil administrativo"><span className="a-avatar">MC</span><span className="a-nav-label"><strong>{name}</strong><small>Administración</small></span></button><div className="p-session-row"><button type="button" className="a-signout" onClick={onSignOut} title="Cerrar sesión"><Icon name="arrowLeft" size={19}/><span className="a-nav-label">Cerrar sesión</span></button><a href={recordHref('configuracion')} onClick={onNavigate} className="a-icon-button" aria-label="Configuración" title="Configuración" aria-current={module === 'configuracion' ? 'page' : undefined}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9.5 3-.6 2.1-1.8 1-2.1-.5-2.5 4.3 1.5 1.6v2L2.5 15 5 19.4l2.1-.5 1.8 1 .6 2.1h5l.6-2.1 1.8-1 2.1.5 2.5-4.4-1.5-1.5v-2l1.5-1.6L19 5.6l-2.1.5-1.8-1L14.5 3z"/><circle cx="12" cy="12.5" r="3"/></svg></a></div></div></div>;
}
