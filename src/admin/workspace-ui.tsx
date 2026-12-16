import { useId, useState, type ReactNode } from 'react';
import { Icon } from '../lab/ui/Icon';
import { Button } from '../lab/ui/Controls';
import { EmptyState } from '../lab/ui/Feedback';
import { TextArea } from '../lab/ui/Forms';
import { DataTable, IconButton, PageHeader, type TableColumn } from './components';
import { Modal } from './Modal';
import { dateLabel, recordHref } from './model';
import { whatsappDraftUrl } from './dates';
import type { Activity, ModuleId } from './types';
export function Status({value}:{value:string}){const tone=['Nueva','Borrador'].includes(value)?'violet':['Presupuesto enviado','Enviado','En desarrollo'].includes(value)?'blue':['Pagado','Al día','Activo','Aceptado','Contratada','Finalizado','Publicado'].includes(value)?'green':value==='Pago parcial'?'orange':value==='Vencido'?'red':['Pendiente','En revisión','Pendiente de inicio'].includes(value)?'yellow':'gray';return <span className="v3-status" data-tone={tone}><i aria-hidden="true"/>{value}</span>;}
export function RecordLink({ module, id, children }: {
    module: ModuleId;
    id: string;
    children: ReactNode;
}) { return <a className="a-row-title" href={recordHref(module, id)}>{children}</a>; }
export function Filter({ label, value, onChange, options }: {
    label: string;
    value: string;
    onChange: (s: string) => void;
    options: string[];
}) { return <select aria-label={label} value={value} onChange={e => onChange(e.target.value)}>{options.map(o => <option key={o} value={o}>{o || label}</option>)}</select>; }
export function Collection<T extends {
    id: string;
}>({ label, rows, columns, query, onQuery, filters, emptyTitle = 'Todavía no hay registros', emptyAction, pageSize = 8, onRow }: {
    label: string;
    rows: T[];
    columns: TableColumn<T>[];
    query: string;
    onQuery: (q: string) => void;
    filters?: ReactNode;
    emptyTitle?: string;
    emptyAction?: ReactNode;
    pageSize?: number;
    onRow?: (r: T) => void;
}) { const [page, setPage] = useState(1); const pages = Math.max(1, Math.ceil(rows.length / pageSize)); const current = Math.min(page, pages); const visible = rows.slice((current - 1) * pageSize, current * pageSize); return <section className="a-panel p-collection" aria-label={label}><div className="p-collection-tools"><div className="r-search"><label className="sr-only" htmlFor={`search-${label}`}>Buscar en {label.toLowerCase()}</label><input id={`search-${label}`} type="search" placeholder="Buscar por nombre o negocio" value={query} onChange={e => { onQuery(e.target.value); setPage(1); }}/>{query && <button aria-label="Limpiar búsqueda" onClick={() => { onQuery(''); setPage(1); }}>×</button>}</div>{filters}</div>{rows.length ? <DataTable label={label} rows={visible} columns={columns} onRow={onRow} mobileRow={row => <div className="p-mobile-record">{columns.map(c => <div key={c.key}><span className="a-muted">{c.label}</span><div>{c.render(row)}</div></div>)}</div>}/> : <EmptyState title={query ? 'No encontramos coincidencias' : emptyTitle} action={query ? <Button variant="secondary" onClick={() => onQuery('')}>Limpiar búsqueda</Button> : emptyAction}>Probá con otros filtros o agregá un registro.</EmptyState>}<nav className="p-pagination" aria-label={`Paginación de ${label}`}><span>{rows.length} {rows.length===1?'registro':'registros'}</span><div><IconButton label="Página anterior" icon="chevronLeft" disabled={current <= 1} onClick={() => setPage(current - 1)}/><span>{current} de {pages}</span><IconButton label="Página siguiente" icon="chevronRight" disabled={current >= pages} onClick={() => setPage(current + 1)}/></div></nav></section>; }
export function RecordTabs({ tabs, value, onChange, children }: {
    tabs: string[];
    value: string;
    onChange: (v: string) => void;
    children: ReactNode;
}) { const id = useId(); return <div className="p-record-tabs"><div role="tablist" aria-label="Secciones de la ficha">{tabs.map((tab, i) => <button type="button" key={tab} role="tab" id={`${id}-${i}`} aria-selected={value === tab} tabIndex={value === tab ? 0 : -1} aria-controls={`${id}-panel`} onClick={() => onChange(tab)} onKeyDown={e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d)
    return; e.preventDefault(); const n = (i + d + tabs.length) % tabs.length; onChange(tabs[n]); e.currentTarget.parentElement?.querySelectorAll('button')[n]?.focus(); }}>{tab}</button>)}</div><div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${tabs.indexOf(value)}`}>{children}</div></div>; }
export function DetailList({ items }: {
    items: {
        label: string;
        value: ReactNode;
    }[];
}) { return <dl className="p-detail-grid">{items.map(i => <div key={i.label}><dt>{i.label}</dt><dd>{i.value || 'Sin completar'}</dd></div>)}</dl>; }
export function Timeline({ items }: {
    items: Activity[];
}) { return items.length ? <ol className="p-timeline">{items.map((i, n) => <li key={`${i.id}-${n}`}><time>{dateLabel(i.date)}</time><span>{i.text}</span></li>)}</ol> : <p className="a-muted">Todavía no hay movimientos.</p>; }
export function FormSection({ title, description, children }: {
    title: string;
    description?: string;
    children: ReactNode;
}) { return <fieldset className="p-form-section"><legend>{title}</legend>{description && <p className="a-muted">{description}</p>}<div className="p-form-grid">{children}</div></fieldset>; }
export function FormActions({ cancel = '#/inicio', label = 'Guardar cambios', onCancel }: {
    cancel?: string;
    label?: string;
    onCancel?: () => void;
}) { return <div className="p-form-actions">{onCancel ? <Button variant="ghost" onClick={e => { const d = e.currentTarget.closest("dialog"); if (d)
    d.dispatchEvent(new Event("cancel", { cancelable: true }));
else
    onCancel(); }}>Cancelar</Button> : <a href={cancel}>Cancelar</a>}<Button type="submit">{label}</Button></div>; }
export function DetailHeader({ module, title, description, children }: {
    module: ModuleId;
    title: string;
    description: string;
    children?: ReactNode;
}) { return <><a href={recordHref(module)}>Volver al listado</a><PageHeader title={title} description={description}>{children}</PageHeader></>; }
export function ConfirmDialog({ open, title, description, onClose, onConfirm, label = 'Confirmar', danger = false }: {
    open: boolean;
    title: string;
    description: string;
    onClose: () => void;
    onConfirm: () => void;
    label?: string;
    danger?: boolean;
}) { return open ? <Modal small title={title} onClose={onClose} footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button variant={danger ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose(); }}>{label}</Button></>}><p>{description}</p></Modal> : null; }
interface ContactProps {
    open: boolean;
    business: string;
    person: string;
    draft?: string;
    onClose: () => void;
    onPrepared: (s: string) => void;
}
function ContactEditor({ business, person, draft, onClose, onPrepared }: ContactProps) { const [message, setMessage] = useState(draft ?? `Hola, ${person.split(' ')[0]}! ¿Cómo estás? Te escribo por la propuesta de ${business}.`); return <Modal small title="Contacto por WhatsApp" onClose={onClose} footer={<a className="btn btn--primary" href={whatsappDraftUrl(message)} target="_blank" rel="noopener noreferrer" onClick={() => onPrepared(message)}><Icon name="whatsapp" size={17}/> Abrir WhatsApp</a>}><TextArea label="Mensaje" value={message} onChange={e => setMessage(e.target.value)} rows={6}/><p className="a-muted">Se abre un borrador sin destinatario. Abrirlo no registra un envío.</p></Modal>; }
export function ContactDialog(props: ContactProps) { return props.open ? <ContactEditor {...props}/> : null; }
export function MissingRecord() { return <EmptyState title="No encontramos este registro">Volvé al listado para elegir otro.</EmptyState>; }
export function RelatedList({ items, empty = 'No hay elementos vinculados.' }: {
    items: {
        id: string;
        title: string;
        description: string;
        href: string;
        extra?: ReactNode;
    }[];
    empty?: string;
}) { return <div className="p-related-list">{items.length ? items.map(i => <a key={i.id} href={i.href}><div><strong>{i.title}</strong><span>{i.description}</span></div>{i.extra ?? 'Ver →'}</a>) : <p>{empty}</p>}</div>; }
