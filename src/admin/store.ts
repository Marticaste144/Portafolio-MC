import type { Client, Development, ModuleId, PrototypeData, Quote, RequestItem } from './types.ts';
import {scheduleError,refreshScheduledCharges} from './client-model.ts';
import { event, fixture } from './demo.ts';
import { balance, cents, ensureCharges, roundMoney, termsAt, validateReceipt } from './billing.ts';
import { validDate, validPeriod } from './dates.ts';
export const STORAGE_KEY = 'mc-admin-prototype-v3';
export type DemoAction = {type:'client.info';item:Client}|{type:'client.schedule';id:string;amount:number;effectiveFrom:string}|{
    type: 'request.save';
    item: RequestItem;
} | {
    type: 'request.read' | 'request.archive' | 'request.restore';
    id: string;
} | {
    type: 'request.hire';
    id: string;
    monthly?: number;
    conditions?: string;
} | {
    type: 'client.save';
    item: Client;
    effectiveFrom: string;
} | {
    type: 'quote.save';
    item: Quote;
} | {
    type: 'quote.send' | 'quote.duplicate' | 'quote.archive' | 'quote.restore' | 'quote.accept';
    id: string;
} | {
    type: 'period.ensure';
    period: string;
} | {
    type: 'receipt.add';
    id: string;
    chargeId?: string;
    clientId: string;
    period: string;
    kind: 'subscription' | 'extra';
    concept: string;
    amount: number;
    paidAt: string;
    method: string;
    notes: string;
} | {
    type: 'receipt.void';
    id: string;
    reason: string;
    at: string;
} | {
    type: 'development.update';
    item: Development;
} | {
    type: 'reminder.open' | 'reminder.confirm';
    chargeId: string;
    message: string;
    at: string;
} | {
    type: 'templates.save';
    templates: PrototypeData['templates'];
} | {
    type: 'profile.save';
    profile: PrototypeData['profile'];
} | {
    type: 'contact.prepare';
    module: ModuleId;
    recordId: string;
    text: string;
} | {
    type: 'reset';
};
export function nextId(prefix: string, rows: {
    id: string;
}[]) { const max = Math.max(0, ...rows.map(r => Number(r.id.replace(/^\D+/, ''))).filter(Number.isFinite)); return prefix === 'P-' ? `${prefix}${String(max + 1).padStart(4, '0')}` : `${prefix}${max + 1}`; }
const upsert = <T extends {
    id: string;
}>(rows: T[], item: T) => rows.some(r => r.id === item.id) ? rows.map(r => r.id === item.id ? item : r) : [item, ...rows];
export function billingEditError(data: PrototypeData, client: Client, effectiveFrom: string) { if (!validPeriod(effectiveFrom))
    return 'Elegí un período válido.'; const prior = data.clients.find(c => c.id === client.id); if (!prior)
    return undefined; const old = termsAt(prior, effectiveFrom); if (old && cents(old.monthly) !== cents(client.monthly) && data.charges.some(c => c.clientId === client.id && c.period === effectiveFrom && data.receipts.some(r => r.chargeId === c.id)))
    return 'Ese período ya tiene pagos o anulaciones. Aplicá el nuevo abono desde un período futuro.'; return undefined; }
export function reduceDemo(state: PrototypeData, action: DemoAction): PrototypeData {
    if (action.type === 'reset')
        return fixture();
    const data = structuredClone(state);
    const add = (text: string, module: ModuleId, id?: string) => { const entry = event(`evt${data.activity.length + 1}`, text, module, id, data.referenceDate); data.activity.unshift(entry); return entry; };
    switch (action.type) {
        case 'request.save': {
            const exists = data.requests.some(r => r.id === action.item.id);
            const item = { ...action.item, status: exists ? action.item.status : 'new' as const, history: [add(exists ? 'Se actualizaron los datos de la solicitud.' : 'Se creó la solicitud manual.', 'solicitudes', action.item.id), ...action.item.history] };
            data.requests = upsert(data.requests, item);
            break;
        }
        case 'request.read': {
            const r = data.requests.find(r => r.id === action.id);
            if (r && !r.read) {
                r.read = true;
                r.history.unshift(add('Se abrió la solicitud.', 'solicitudes', r.id));
            }
            break;
        }
        case 'request.archive': {
            const r = data.requests.find(r => r.id === action.id);
            if (r && r.status !== 'archived' && r.status !== 'hired') {
                r.previousStatus = r.status;
                r.status = 'archived';
                r.history.unshift(add('Se archivó la solicitud.', 'solicitudes', r.id));
            }
            break;
        }
        case 'request.restore': {
            const r = data.requests.find(r => r.id === action.id);
            if (r?.status === 'archived') {
                r.status = r.previousStatus ?? 'new';
                r.history.unshift(add('Se reabrió la solicitud.', 'solicitudes', r.id));
            }
            break;
        }
        case 'request.hire': {
            const r = data.requests.find(r => r.id === action.id);
            if (!r || r.status === 'archived' || r.status === 'hired')
                break;
            const existing = data.clients.find(c => c.id === r.clientId || c.business.trim().toLocaleLowerCase('es-AR') === r.business.trim().toLocaleLowerCase('es-AR'));
            const id = existing?.id ?? nextId('c', data.clients);
            if (!existing) {
                const monthly = action.monthly ?? 0;
                data.clients.unshift({ id, business: r.business, person: r.person, industry: r.industry, service: r.service, email: r.email, phone: r.phone, status: 'Activo', monthly, currency: 'ARS', joinedAt: data.referenceDate, conditions: action.conditions ?? '', terms: [{ effectiveFrom: data.referenceDate.slice(0, 7), monthly, dueDay: 5 }], notes: r.notes, history: [add('Cliente creado desde una solicitud.', 'clientes', id), ...r.history] });
            }
            if(existing)existing.history.unshift(add(`Cliente vinculado desde la solicitud ${r.id}.`,'clientes',id),...r.history);
            r.clientId = id;
            r.status = 'hired';
            r.read = true;
            r.history.unshift(add('La solicitud se convirtió en cliente.', 'solicitudes', r.id));
            data.quotes.filter(q => q.requestId === r.id).forEach(q => q.clientId = id);
            ensureCharges(data, data.referenceDate.slice(0, 7));
            break;
        }
        case 'client.info': {
            const client=data.clients.find(c=>c.id===action.item.id);if(!client)break;
            const {business,person,industry,service,email,phone,city,site,notes,conditions,logo,status}=action.item;
            Object.assign(client,{business,person,industry,service,email,phone,city,site,notes,conditions,logo,status,pausedFrom:status==='Pausado'?(client.pausedFrom??data.referenceDate.slice(0,7)):undefined});
            client.history.unshift(add('Se actualizaron los datos del cliente.','clientes',client.id));break;
        }
        case 'client.schedule': {
            if(scheduleError(data,action.id,action.effectiveFrom,action.amount))break;
            const client=data.clients.find(c=>c.id===action.id)!;const dueDay=termsAt(client,action.effectiveFrom)?.dueDay??5;
            client.terms=[...client.terms.filter(t=>t.effectiveFrom!==action.effectiveFrom),{effectiveFrom:action.effectiveFrom,monthly:roundMoney(action.amount),dueDay}].sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom));
            refreshScheduledCharges(data,client,action.effectiveFrom);
            client.history.unshift(add(`Se programó el abono desde ${action.effectiveFrom}.`,'clientes',client.id));break;
        }
        case 'client.save': {
            if (billingEditError(data, action.item, action.effectiveFrom))
                break;
            const prior = data.clients.find(c => c.id === action.item.id);
            const item = { ...action.item, currency: 'ARS' as const, terms: [...(prior?.terms ?? []).filter(t => t.effectiveFrom !== action.effectiveFrom), { effectiveFrom: action.effectiveFrom, monthly: action.item.monthly, dueDay: action.item.terms.at(-1)?.dueDay ?? 5 }], pausedFrom: action.item.status === 'Pausado' ? (prior?.pausedFrom ?? action.effectiveFrom) : undefined, history: [add('Se actualizaron los datos y condiciones del cliente.', 'clientes', action.item.id), ...(prior?.history ?? [])] };
            data.clients = upsert(data.clients, item);
            for (const charge of data.charges.filter(c => c.clientId === item.id && c.kind === 'subscription' && c.period >= action.effectiveFrom && !data.receipts.some(r => r.chargeId === c.id))) {
                const term = termsAt(item, charge.period);
                if (term) {
                    charge.amount = term.monthly;
                    charge.dueAt = `${charge.period}-${String(term.dueDay).padStart(2, '0')}`;
                    charge.history.unshift(add('Se actualizó un abono sin movimientos previos.', 'cobros', charge.id));
                }
            }
            ensureCharges(data, data.referenceDate.slice(0, 7));
            break;
        }
        case 'quote.save': {
            const old = data.quotes.find(q => q.id === action.item.id);
            const item = { ...action.item, currency: 'ARS' as const, updatedAt: data.referenceDate, versions: old ? [...old.versions, { number: old.versions.length + 1, date: data.referenceDate, description: 'Edición de contenido y alcance' }] : action.item.versions, history: [add('Se guardó una versión de la propuesta.', 'presupuestos', action.item.id), ...(old?.history ?? [])] };
            data.quotes = upsert(data.quotes, item);
            const r = data.requests.find(r => r.id === item.requestId);
            if (r)
                r.history.unshift(add(`Se vinculó el presupuesto ${item.id}.`, 'solicitudes', r.id));
            break;
        }
        case 'quote.send': {
            const q = data.quotes.find(q => q.id === action.id);
            if (q && !q.sentAt && !q.archived) {
                q.sentAt = data.referenceDate;
                q.status = q.status === 'Aceptado' ? 'Aceptado' : 'Enviado';
                q.history.unshift(add('Se confirmó el envío del presupuesto.', 'presupuestos', q.id));
                const r = data.requests.find(r => r.id === q.requestId);
                if (r && r.status !== 'hired' && r.status !== 'archived') {
                    r.status = 'sent';
                    r.history.unshift(add(`Se confirmó el envío de ${q.id}.`, 'solicitudes', r.id));
                }
            }
            break;
        }
        case 'quote.duplicate': {
            const q = data.quotes.find(q => q.id === action.id);
            if (q) {
                const id = nextId('P-', data.quotes);
                data.quotes.unshift({ ...q, id, status: 'Borrador', archived: false, sentAt: undefined, createdAt: data.referenceDate, updatedAt: data.referenceDate, versions: [{ number: 1, date: data.referenceDate, description: `Copia de ${q.id}` }], history: [add(`Se duplicó ${q.id}.`, 'presupuestos', id)] });
            }
            break;
        }
        case 'quote.archive':
        case 'quote.restore':
        case 'quote.accept': {
            const q = data.quotes.find(q => q.id === action.id);
            if (q) {
                if (action.type === 'quote.accept')
                    q.status = 'Aceptado';
                else
                    q.archived = action.type === 'quote.archive';
                q.history.unshift(add(action.type === 'quote.accept' ? 'Se aceptó la propuesta.' : q.archived ? 'Se archivó el presupuesto.' : 'Se recuperó el presupuesto.', 'presupuestos', q.id));
            }
            break;
        }
        case 'period.ensure':
            ensureCharges(data, action.period);
            break;
        case 'receipt.add': {
            if (data.receipts.some(r => r.id === action.id) || !data.clients.some(c => c.id === action.clientId))
                break;
            if (!validDate(action.paidAt) || !validPeriod(action.period))
                break;
            let charge = data.charges.find(c => c.id === action.chargeId);
            if (action.kind === 'extra' && !action.chargeId && action.amount > 0 && Number.isFinite(action.amount) && validPeriod(action.period)) {
                const id = nextId('extra', data.charges);
                charge = { id, clientId: action.clientId, concept: action.concept || 'Pago adicional', period: action.period, amount: action.amount, currency: 'ARS', kind: 'extra', dueAt: action.paidAt, history: [] };
                data.charges.push(charge);
            }
            if (validateReceipt(data, charge, action.amount, action.paidAt) || !charge || charge.clientId !== action.clientId || charge.period !== action.period)
                break;
            data.receipts.push({ id: action.id, chargeId: charge.id, amount: roundMoney(action.amount), paidAt: action.paidAt, method: action.method, notes: action.notes });
            charge.history.unshift(add('Se registró un pago recibido.', 'cobros', charge.id));
            data.clients.find(c => c.id === charge!.clientId)!.history.unshift(add('Se registró un pago del cliente.', 'clientes', charge.clientId));
            break;
        }
        case 'receipt.void': {
            const receipt = data.receipts.find(r => r.id === action.id);
            if (receipt && !receipt.voidedAt && action.reason.trim().length >= 3) {
                receipt.voidedAt = action.at;
                receipt.voidReason = action.reason.trim();
                const charge = data.charges.find(c => c.id === receipt.chargeId)!;
                charge.history.unshift(add(`Se anuló un pago. Motivo: ${receipt.voidReason}`, 'cobros', charge.id));
            }
            break;
        }
        case 'development.update':
            data.developments = upsert(data.developments, { ...action.item, updatedAt: data.referenceDate });
            add('Se actualizó el seguimiento del servicio.', 'clientes', action.item.clientId);
            break;
        case 'reminder.open':
        case 'reminder.confirm': {
            const charge = data.charges.find(c => c.id === action.chargeId);
            if (!charge || balance(data, charge) === 0)
                break;
            if (action.type === 'reminder.open') {
                data.reminders.unshift({ id: nextId('rem', data.reminders), chargeId: charge.id, message: action.message, openedAt: action.at });
                charge.history.unshift(add('Se abrió WhatsApp con un borrador. No se confirmó envío.', 'cobros', charge.id));
            }
            else {
                const pending = data.reminders.find(r => r.chargeId === charge.id && r.openedAt && !r.confirmedAt);
                if (!pending)
                    break;
                pending.confirmedAt = action.at;
                charge.history.unshift(add('Se confirmó manualmente el envío del recordatorio.', 'cobros', charge.id));
            }
            break;
        }
        case 'templates.save':
            if (Object.values(action.templates).every(t => t.trim().includes('[nombre]')))
                data.templates = action.templates;
            break;
        case 'profile.save':
            data.profile = action.profile;
            break;
        case 'contact.prepare': {
            const old = data.messages.find(m => m.module === action.module && m.recordId === action.recordId);
            if (old)
                old.text = action.text;
            else
                data.messages.unshift({ id: nextId('msg', data.messages), module: action.module, recordId: action.recordId, text: action.text, date: data.referenceDate });
            add('Se abrió un borrador de contacto sin confirmar envío.', action.module, action.recordId);
            break;
        }
    }
    return data;
}
export function relationProblems(data: PrototypeData) { const errors: string[] = []; for (const r of data.requests)
    if (r.status === 'hired' && !data.clients.some(c => c.id === r.clientId))
        errors.push(r.id); for (const d of data.developments)
    if (!data.clients.some(c => c.id === d.clientId))
        errors.push(d.id); for (const c of data.charges)
    if (!data.clients.some(x => x.id === c.clientId) || !Number.isFinite(c.amount) || c.amount < 0 || c.currency !== 'ARS' || !validPeriod(c.period))
        errors.push(c.id); for (const r of data.receipts)
    if (!data.charges.some(c => c.id === r.chargeId) || !Number.isFinite(r.amount) || r.amount <= 0)
        errors.push(r.id); for (const q of data.quotes)
    if ((q.clientId && !data.clients.some(c => c.id === q.clientId)) || (q.requestId && !data.requests.some(r => r.id === q.requestId)) || q.currency !== 'ARS')
        errors.push(q.id); const keys = data.charges.filter(c => c.kind === 'subscription').map(c => `${c.clientId}/${c.period}`); if (new Set(keys).size !== keys.length)
    errors.push('abono duplicado'); return errors; }
export function validSnapshot(value:unknown):value is PrototypeData {
 try {
  if(!value||typeof value!=='object')return false;
  const d=value as PrototypeData;
  const text=(row:object,keys:string[])=>keys.every(k=>typeof (row as Record<string,unknown>)[k]==='string');
  const strings=(v:unknown)=>Array.isArray(v)&&v.every(s=>typeof s==='string');
  const history=(v:unknown)=>Array.isArray(v)&&v.every(a=>a&&text(a,['id','date','text','module']));
  if(d.version!==3||!validDate(d.referenceDate))return false;
  for(const key of ['clients','requests','quotes','developments','charges','receipts','resources','activity','notices','reminders','messages'] as const) {
   if(!Array.isArray(d[key])||!d[key].every(row=>row&&typeof row.id==='string'))return false;
   if(new Set(d[key].map(row=>row.id)).size!==d[key].length)return false;
  }
  if(!d.profile||!text(d.profile,['name','role','email','profession','city','description']))return false;
  if(!d.templates||!['early','due','late'].every(k=>typeof d.templates[k as keyof typeof d.templates]==='string'&&d.templates[k as keyof typeof d.templates].includes('[nombre]')))return false;
  if(!d.clients.every(c=>text(c,['business','person','industry','service','email','phone','conditions','notes'])&&c.currency==='ARS'&&Number.isFinite(c.monthly)&&c.monthly>=0&&['Activo','Pausado'].includes(c.status)&&validDate(c.joinedAt)&&Array.isArray(c.terms)&&c.terms.every(t=>validPeriod(t.effectiveFrom)&&Number.isFinite(t.monthly)&&t.monthly>=0&&Number.isInteger(t.dueDay)&&t.dueDay>=1&&t.dueDay<=28)&&history(c.history)))return false;
  if(!d.requests.every(r=>text(r,['business','person','industry','service','email','phone','needs','notes'])&&validDate(r.receivedAt)&&typeof r.read==='boolean'&&['new','sent','hired','archived'].includes(r.status)&&strings(r.features)&&history(r.history)))return false;
  if(!d.quotes.every(q=>text(q,['business','person','industry','description','modality','conditions','notes'])&&validDate(q.createdAt)&&validDate(q.updatedAt)&&Number.isFinite(q.amount)&&q.amount>=0&&Number.isFinite(q.monthly)&&q.monthly>=0&&['Borrador','Enviado','Aceptado'].includes(q.status)&&strings(q.features)&&strings(q.services)&&Array.isArray(q.versions)&&Array.isArray(q.plans)&&history(q.history)))return false;
  if(!d.developments.every(v=>text(v,['name','clientId','type','status','description','scope','site','repository','notes'])&&strings(v.features)&&Array.isArray(v.milestones)&&v.milestones.every(m=>text(m,['id','title','dueAt'])&&typeof m.done==='boolean')&&history(v.history)))return false;
  if(!d.charges.every(c=>text(c,['clientId','concept','period'])&&validDate(c.dueAt)&&['subscription','extra'].includes(c.kind)&&history(c.history)))return false;
  if(!d.receipts.every(r=>text(r,['chargeId','method','notes'])&&validDate(r.paidAt)))return false;
  if(!d.resources.every(r=>text(r,['name','provider','type','notes'])&&['ARS','USD'].includes(r.currency)&&['Propio','Cliente'].includes(r.payer)&&Number.isFinite(r.cost)&&r.cost>=0&&Array.isArray(r.renewals)&&r.renewals.every(n=>validDate(n.date)&&['ARS','USD'].includes(n.currency)&&Number.isFinite(n.cost)&&n.cost>=0)))return false;
  if(!d.notices.every(n=>text(n,['category','title','description','date','module']))||!history(d.activity)||!d.messages.every(m=>text(m,['module','recordId','text','date']))||!d.reminders.every(r=>text(r,['chargeId','message'])))return false;
  return relationProblems(d).length===0;
 }catch{return false;}
}
