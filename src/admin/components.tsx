import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from '../lab/ui/Controls';
import { EmptyState } from '../lab/ui/Feedback';
import { TextField, SelectField } from './Fields';
import { Icon, type IconName } from '../lab/ui/Icon';
import { useAmountVisibility } from '../lab/ui/amountContext';
import { useExchange } from './exchangeContext';
import type { Currency } from './types';
export function Panel({ title, eyebrow, action, children, className = '' }: {
    title: string;
    eyebrow?: string;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return <section className={`a-panel ${className}`} aria-label={title}><header className="a-panel-head"><div>{eyebrow && <p className="a-eyebrow">{eyebrow}</p>}<h2>{title}</h2></div>{action}</header>{children}</section>;
}
export function PageHeader({ title, description, children }: {
    title: string;
    description?: string;
    children?: ReactNode;
}) {
    return <div className="a-page-head"><div><h1 tabIndex={-1} id="admin-title">{title}</h1>{description && <p>{description}</p>}</div>{children && <div className="a-page-actions">{children}</div>}</div>;
}
export function IconButton({ label, icon, onClick, pressed, expanded, children, className = '', disabled }: {
    label: string;
    icon: IconName;
    onClick: () => void;
    pressed?: boolean;
    expanded?: boolean;
    children?: ReactNode;
    className?: string;
    disabled?: boolean;
}) {
    return <button type="button" className={`a-icon-button ${className}`} title={label} aria-label={label} aria-pressed={pressed} aria-expanded={expanded} disabled={disabled} onClick={onClick}><Icon name={icon} size={19}/>{children}</button>;
}
export function Money({ value, currency = 'ARS' }: {
    value: number;
    currency?: Currency;
}) { const { hidden } = useAmountVisibility(); const x = useExchange(); return <span className="a-money" data-money aria-label={hidden ? 'Importe oculto' : undefined}>{hidden ? '••••••' : x.format(value, currency)}</span>; }
export function Stat({ label, value, detail, icon, emphasis }: {
    label: string;
    value: ReactNode;
    detail: ReactNode;
    icon: IconName;
    emphasis?: boolean;
}) {
    return <div className={`a-stat v3-stat ${emphasis ? 'a-stat-primary' : ''}`}><div className="v3-stat-art" aria-hidden="true"><i/><i/><i/></div><div className="a-stat-label"><span>{label}</span><Icon name={icon} size={17}/></div><div className="a-stat-value">{value}</div><div className="a-stat-detail">{detail}</div></div>;
}
export function Pagination({ page, pages, total, onPage }: {
    page: number;
    pages: number;
    total: number;
    onPage: (page: number) => void;
}) {
    return <nav className="a-pagination" aria-label="Paginación de solicitudes"><span>{new Intl.NumberFormat('es-AR').format(total)} {total === 1 ? 'solicitud' : 'solicitudes'}</span><div><IconButton label="Página anterior" disabled={page <= 1} icon="chevronLeft" onClick={() => onPage(Math.max(1, page - 1))}/><span aria-live="polite">{page} / {Math.max(1, pages)}</span><IconButton label="Página siguiente" disabled={page >= pages} icon="chevronRight" onClick={() => onPage(Math.min(pages, page + 1))}/></div></nav>;
}
export interface TableColumn<T> {
    key: string;
    label: string;
    render: (row: T) => ReactNode;
    sort?: {
        direction: 'asc' | 'desc';
        toggle: () => void;
    };
}
export function DataTable<T extends {
    id: string;
}>({ label, columns, rows, mobileRow, emptyAction, onRow }: {
    label: string;
    columns: TableColumn<T>[];
    rows: T[];
    mobileRow: (row: T) => ReactNode;
    emptyAction?: ReactNode;
    onRow?: (row: T) => void;
}) {
    if (!rows.length)
        return <EmptyState title="No hay registros para mostrar" action={emptyAction}>Probá con otros filtros o volvé a intentarlo.</EmptyState>;
    return <><div className="a-table-desktop"><table className="a-table"><caption className="sr-only">{label}</caption><thead><tr>{columns.map(c => <th key={c.key} scope="col" aria-sort={c.sort ? c.sort.direction === 'asc' ? 'ascending' : 'descending' : undefined}>{c.sort ? <button type="button" onClick={c.sort.toggle}>{c.label}<Icon name="chevronDown" size={13} className={c.sort.direction === 'asc' ? 'rotate-180' : ''}/></button> : c.label}</th>)}</tr></thead><tbody>{rows.map(row => <tr key={row.id} className={onRow ? "r-click-row" : undefined} onClick={e => { if (!(e.target as HTMLElement).closest("button,a,input,select,summary"))
        onRow?.(row); }}>{columns.map(c => <td key={c.key}>{c.render(row)}</td>)}</tr>)}</tbody></table></div><ul className="a-table-mobile">{rows.map(row => <li key={row.id} onClick={e => { if (!(e.target as HTMLElement).closest("button,a,input,select,summary"))
        onRow?.(row); }}>{mobileRow(row)}</li>)}</ul></>;
}
/** Native modal top layer supplies focus containment, inert background and Escape. */
export function Drawer({ open, title, onClose, children, side = 'right', className = '' }: {
    open: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
    side?: 'left' | 'right';
    className?: string;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const previous = useRef<HTMLElement | null>(null);
    useEffect(() => {
        const dialog = ref.current;
        if (!dialog)
            return;
        if (open && !dialog.open) {
            previous.current = document.activeElement as HTMLElement;
            dialog.showModal();
            const old = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            return () => { document.body.style.overflow = old; if (dialog.open)
                dialog.close(); previous.current?.focus(); };
        }
    }, [open]);
    return <dialog ref={ref} aria-label={title} className={`a-drawer a-drawer-${side} ${className}`} onKeyDown={e => {
            if (e.key !== 'Tab')
                return;
            const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(el => el.getClientRects().length > 0);
            const first = items[0], last = items.at(-1);
            if (!first) {
                e.preventDefault();
                return;
            }
            if (e.shiftKey && (document.activeElement === first || !e.currentTarget.contains(document.activeElement))) {
                e.preventDefault();
                last?.focus();
            }
            if (!e.shiftKey && (document.activeElement === last || !e.currentTarget.contains(document.activeElement))) {
                e.preventDefault();
                first.focus();
            }
        }} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === e.currentTarget) {
        const r = e.currentTarget.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            onClose();
    } }}><div className="a-drawer-head"><h2>{title}</h2><IconButton label={`Cerrar ${title.toLocaleLowerCase('es-AR')}`} icon="x" onClick={onClose}/></div>{children}</dialog>;
}
export function MoneyField({ value, currency, onValue, onCurrency, error }: {
    value: string;
    currency: Currency;
    onValue: (v: string) => void;
    onCurrency: (v: Currency) => void;
    error?: string;
}) {
    return <div className="a-money-field"><TextField label="Importe" type="number" inputMode="decimal" step="0.01" min="0" value={value} onChange={e => onValue(e.target.value)} error={error}/><SelectField label="Moneda" value={currency} onChange={e => onCurrency(e.target.value as Currency)} options={[{ value: 'ARS', label: 'ARS' }, { value: 'USD', label: 'USD' }]}/></div>;
}
export function Confirmation({ title, description, action, onConfirm }: {
    title: string;
    description: string;
    action: string;
    onConfirm: () => void;
}) {
    return <div className="a-confirm"><Icon name="info" size={20}/><div><h3>{title}</h3><p>{description}</p><Button variant="secondary" size="sm" onClick={onConfirm}>{action}</Button></div></div>;
}
/** Roving radio tabs, with immediate feedback for frequent keyboard actions. */
export function AdminSegmented<T extends string>({ label, value, onChange, options }: {
    label: string;
    value: T;
    onChange: (value: T) => void;
    options: {
        value: T;
        label: string;
    }[];
    size?: 'sm' | 'md';
}) {
    return <div className="a-segmented" role="radiogroup" aria-label={label}>{options.map(option => <button type="button" key={option.value} role="radio" aria-checked={option.value === value} tabIndex={option.value === value ? 0 : -1} onClick={() => onChange(option.value)} onKeyDown={e => {
                const direction = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 0;
                if (!direction)
                    return;
                e.preventDefault();
                const index = (options.findIndex(o => o.value === value) + direction + options.length) % options.length;
                onChange(options[index].value);
                e.currentTarget.parentElement?.querySelectorAll('button')[index]?.focus();
            }}>{option.label}</button>)}</div>;
}
export function EditButton({ label, onClick }: {
    label: string;
    onClick: () => void;
}) { return <button className="a-icon-button" type="button" title={label} aria-label={label} onClick={onClick}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4.5-1L20 7.5a2.8 2.8 0 0 0-4-4L4.5 15z"/></svg></button>; }
