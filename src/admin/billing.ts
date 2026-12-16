import type { BillingTerm, Charge, Client, PrototypeData, Receipt } from './types.ts';
import { monthEnd, validDate, validPeriod } from './dates.ts';
export const cents = (n: number) => Math.round((n + Number.EPSILON) * 100);
export const roundMoney = (n: number) => cents(n) / 100;
export function termsAt(client: Client, period: string): BillingTerm | undefined { return client.terms.filter(t => t.effectiveFrom <= period).toSorted((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0]; }
export const activeAt = (client: Client, period: string) => client.joinedAt <= monthEnd(period) && (!client.pausedFrom || period < client.pausedFrom);
export const received = (data: PrototypeData, id: string) => roundMoney(data.receipts.filter(r => r.chargeId === id && !r.voidedAt).reduce((s, r) => s + r.amount, 0));
export const balance = (data: PrototypeData, charge: Charge) => roundMoney(Math.max(0, charge.amount - received(data, charge.id)));
export const chargeStatus = (data: PrototypeData, charge: Charge) => balance(data, charge) === 0 ? 'Pagado' : received(data, charge.id) > 0 ? 'Pago parcial' : charge.dueAt < data.referenceDate ? 'Vencido' : 'Pendiente';
export function ensureCharges(data: PrototypeData, period: string): void {
    if (!validPeriod(period))
        return;
    for (const client of data.clients) {
        const term = termsAt(client, period);
        if (!term || term.monthly <= 0 || !activeAt(client, period))
            continue;
        const id = `sub-${client.id}-${period}`;
        if (data.charges.some(c => c.kind === 'subscription' && c.clientId === client.id && c.period === period))
            continue;
        data.charges.push({ id, clientId: client.id, kind: 'subscription', concept: 'Abono mensual', period, amount: term.monthly, currency: 'ARS', dueAt: `${period}-${String(term.dueDay).padStart(2, '0')}`, history: [{ id: `created-${id}`, date: data.referenceDate, text: 'Abono generado a partir de las condiciones del cliente.', module: 'cobros', recordId: id }] });
    }
}
export function collectionSummary(data: PrototypeData, period: string) { const rows = data.charges.filter(c => c.period === period); const monthly = rows.filter(c => c.kind === 'subscription'); return { expected: roundMoney(rows.reduce((s, c) => s + c.amount, 0)), collected: roundMoney(rows.reduce((s, c) => s + received(data, c.id), 0)), pending: roundMoney(rows.reduce((s, c) => s + balance(data, c), 0)), settled: monthly.filter(c => balance(data, c) === 0).length, clients: monthly.length, late: monthly.filter(c => balance(data, c) > 0 && c.dueAt < data.referenceDate).length }; }
export function incomeFor(data: PrototypeData, period: string, cutoffDay?: number) { return roundMoney(data.receipts.filter(r => !r.voidedAt && r.paidAt.startsWith(period) && (!cutoffDay || Number(r.paidAt.slice(-2)) <= cutoffDay)).reduce((s, r) => s + r.amount, 0)); }
export function validateReceipt(data: PrototypeData, charge: Charge | undefined, amount: number, date: string): string | undefined {
    if (!charge)
        return 'Seleccioná un abono pendiente.';
    if (!Number.isFinite(amount) || cents(amount) <= 0)
        return 'Ingresá un importe mayor a cero.';
    if (cents(amount) > cents(balance(data, charge)))
        return 'El importe supera el saldo pendiente.';
    if (!validDate(date))
        return 'Ingresá una fecha válida.';
    return undefined;
}
export const receiptTotal = (rows: Receipt[]) => roundMoney(rows.filter(r => !r.voidedAt).reduce((s, r) => s + r.amount, 0));
