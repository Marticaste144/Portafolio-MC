import { useState, type ReactNode } from 'react';
import { useAmountVisibility } from '../lab/ui/amountContext';
import { Icon } from '../lab/ui/Icon';
import { convertDisplay, moneyLabel } from './model';
import type { Currency } from './types';
import { ExchangeContext as Context, useExchange, type Exchange } from './exchangeContext';
export function ExchangeProvider({ children }: {
    children: ReactNode;
}) { const [currency, set] = useState<Currency>(() => { try {
    return localStorage.getItem('mc-admin-v3-display') === 'USD' ? 'USD' : 'ARS';
}
catch {
    return 'ARS';
} }); const [updated, setUpdated] = useState(() => new Date().toISOString()); const [state, setState] = useState<Exchange['state']>(() => new URLSearchParams(location.search).get('fx') === 'stale' ? 'stale' : 'ready'); const rate = 1250; const setCurrency = (v: Currency) => { set(v); try {
    localStorage.setItem('mc-admin-v3-display', v);
}
catch { /* optional */ } }; const refresh = () => { setState('loading'); setTimeout(() => { if (new URLSearchParams(location.search).get('fx') === 'error')
    setState('error');
else {
    setUpdated(new Date().toISOString());
    setState('ready');
} }, 650); }; const convert = (v: number, c: Currency = 'ARS') => convertDisplay(v, c, currency, rate); return <Context.Provider value={{ currency, setCurrency, rate, updated, state, refresh, convert, format: (v, c = 'ARS') => moneyLabel(convert(v, c), currency) }}>{children}</Context.Provider>; }
export function ExchangeControls() { const x = useExchange(); const { hidden, toggle } = useAmountVisibility(); return <div className="r-exchange"><select aria-label="Moneda de visualización" value={x.currency} onChange={e => x.setCurrency(e.target.value as Currency)}><option>ARS</option><option>USD</option></select><button type="button" className="a-icon-button" aria-label={hidden ? 'Mostrar importes' : 'Ocultar importes'} onClick={toggle}><Icon name={hidden ? "eyeOff" : "eye"} size={19}/></button><details className="r-rate"><summary title="Referencia de conversión" aria-label="Referencia de conversión">ⓘ</summary><div role="status"><strong>Referencia ficticia</strong><p>1 USD = $1.250 ARS</p><p>Fuente: escenario local. Cotización definitiva pendiente.</p><time>{new Date(x.updated).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })}</time><p>{x.state === 'error' ? 'No se pudo actualizar. Se conserva la última referencia.' : x.state === 'stale' ? 'Referencia desactualizada.' : x.state === 'loading' ? 'Actualizando…' : 'Referencia disponible.'}</p><button type="button" disabled={x.state === 'loading'} onClick={x.refresh}>Actualizar referencia</button></div></details></div>; }
