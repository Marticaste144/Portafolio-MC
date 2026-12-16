export const ARGENTINA_ZONE = 'America/Argentina/Buenos_Aires';
export function argentinaDate(date: Date = new Date()): string { const parts = new Intl.DateTimeFormat('en-CA', { timeZone: ARGENTINA_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date); return ['year', 'month', 'day'].map(type => parts.find(p => p.type === type)!.value).join('-'); }
export const validPeriod = (period: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(period);
export const shiftPeriod = (period: string, delta: number) => { const [y, m] = period.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7); };
export const monthEnd = (period: string) => { const [y, m] = period.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };
export const DEFAULT_TEMPLATES = {
    early: 'Hola, [nombre]! Cómo estás? 😊 Te quería recordar que el abono mensual de la página se realiza del 1 al 5 de cada mes. Muchas gracias!!',
    due: 'Hola, [nombre]! Te quería recordar que está pendiente el pago mensual de la página. Te agradecería que puedas abonarlo durante el día de hoy. Gracias!',
    late: 'Hola, [nombre]! Todavía está pendiente el pago mensual de la página. Te pido por favor que puedas regularizarlo a la brevedad. Gracias!',
};
export function reminderKey(date: Date = new Date()): keyof typeof DEFAULT_TEMPLATES { const day = Number(argentinaDate(date).slice(-2)); return day <= 5 ? 'early' : day <= 10 ? 'due' : 'late'; }
export const reminderText = (templates: typeof DEFAULT_TEMPLATES, person: string, date: Date = new Date()) => templates[reminderKey(date)].replaceAll('[nombre]', person.trim().split(/\s+/)[0] || '');
/** No phone recipient in the prototype: WhatsApp opens a recipient-less draft. */
export const whatsappDraftUrl = (message: string) => `https://wa.me/?text=${encodeURIComponent(message)}`;
export function validDate(value: string) { if (!/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false; const date = new Date(value + 'T12:00:00Z'); return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value; }
