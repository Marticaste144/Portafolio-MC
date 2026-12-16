import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../lab/ui/Controls';
import { IconButton } from './components';
let locks = 0;
let oldOverflow = '';
export function Modal({ title, subtitle, children, onClose, footer, actions, dirty = false, small = false, heading }: {
    title: string;
    subtitle?: ReactNode;
    children?: ReactNode;
    onClose: () => void;
    footer?: ReactNode;
    actions?: ReactNode;
    dirty?: boolean;
    small?: boolean; heading?:ReactNode;
}) { const ref = useRef<HTMLDialogElement>(null); const [discard, setDiscard] = useState(false); const close = () => dirty ? setDiscard(true) : onClose(); useEffect(() => { const el = ref.current!; const previous = document.activeElement as HTMLElement; el.showModal(); if (locks++ === 0) {
    oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
} return () => { el.close(); if (--locks === 0)
    document.body.style.overflow = oldOverflow; if (previous?.isConnected)
    previous.focus({ preventScroll: true }); }; }, []); useEffect(() => { if (!dirty)
    return; const unload = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener('beforeunload', unload); return () => window.removeEventListener('beforeunload', unload); }, [dirty]); return <dialog ref={ref} className={`r-modal ${small ? 'r-modal-small' : ''}`} aria-label={title} onKeyDown={e => { if (e.key !== "Tab")
    return; e.stopPropagation(); const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]')).filter(el => el.getClientRects().length > 0); const first = items[0], last = items.at(-1); if (!first) {
    e.preventDefault();
    e.currentTarget.focus();
    return;
} if (e.shiftKey && (document.activeElement === first || !e.currentTarget.contains(document.activeElement))) {
    e.preventDefault();
    last?.focus();
}
else if (!e.shiftKey && (document.activeElement === last || !e.currentTarget.contains(document.activeElement))) {
    e.preventDefault();
    first.focus();
} }} onCancel={e => { e.preventDefault(); close(); }}><header className="r-modal-head"><div className="v3-modal-heading">{heading}<div><h2>{title}</h2>{subtitle && <div className="a-muted">{subtitle}</div>}</div></div><div className="a-inline">{actions}<IconButton label="Cerrar ventana" icon="x" onClick={close}/></div></header><div className="r-modal-body">{children}</div>{footer && <footer className="r-modal-footer">{footer}</footer>}{discard && <Modal small title="¿Descartar los cambios?" onClose={() => setDiscard(false)} footer={<><Button variant="ghost" onClick={() => setDiscard(false)}>Seguir editando</Button><Button variant="danger" onClick={onClose}>Descartar cambios</Button></>}><p>Los cambios sin guardar se perderán.</p></Modal>}</dialog>; }
