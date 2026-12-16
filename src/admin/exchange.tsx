import { useState, type ReactNode } from 'react';
import { useAmountVisibility } from '../lab/ui/amountContext';
import {Popover} from './Popover';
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
export function ExchangeControls(){const x=useExchange();const {hidden,toggle}=useAmountVisibility();return <div className="r-exchange v3-exchange" role="group" aria-label="Moneda e importes"><Popover label="Moneda de visualización" className="v3-currency" trigger={<><span>{x.currency}</span><Icon name="chevronDown" size={14}/></>}><div className="v3-currency-options" role="radiogroup" aria-label="Moneda de visualización">{(['ARS','USD'] as const).map(c=><button type="button" key={c} role="radio" aria-checked={x.currency===c} onClick={()=>x.setCurrency(c)}><strong>{c}</strong><span>{c==='ARS'?'Pesos argentinos':'Dólares estadounidenses'}</span>{x.currency===c&&<Icon name="check" size={16}/>}</button>)}</div><div className="v3-quote-reference"><strong>Referencia ficticia</strong><p>1 USD = $1.250 ARS</p><span>Fuente: escenario local</span><time>{new Date(x.updated).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'})}</time><p role="status">{x.state==='error'?'No se pudo actualizar. Se conserva la última referencia.':x.state==='stale'?'Referencia desactualizada.':x.state==='loading'?'Actualizando…':'Cotización definitiva pendiente.'}</p><button type="button" disabled={x.state==='loading'} onClick={x.refresh}>Actualizar referencia</button></div></Popover><span className="v3-action-divider"/><button type="button" className="a-icon-button" title={hidden?'Mostrar importes':'Ocultar importes'} aria-label={hidden?'Mostrar importes':'Ocultar importes'} onClick={toggle}><Icon name={hidden?'eyeOff':'eye'} size={19}/></button></div>;}
