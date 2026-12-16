export type Currency = 'ARS' | 'USD';
export type ModuleId = 'inicio' | 'solicitudes' | 'presupuestos' | 'clientes' | 'cobros' | 'estadisticas' | 'configuracion';
export type Scenario = 'demo' | 'worst' | 'empty' | 'one' | 'many' | 'loading' | 'error';
export type RequestStatus = 'new' | 'sent' | 'hired' | 'archived';
export type QuoteStatus = 'Borrador' | 'Enviado' | 'Aceptado';
export interface Activity {
    id: string;
    date: string;
    text: string;
    module: ModuleId;
    recordId?: string;
}
export interface RequestItem {
    id: string;
    business: string;
    person: string;
    industry: string;
    service: string;
    email: string;
    phone: string;
    receivedAt: string;
    status: RequestStatus;
    read: boolean;
    clientId?: string;
    previousStatus?: Exclude<RequestStatus, 'archived'>;
    features: string[];
    needs: string;
    notes: string;
    history: Activity[];
}
export interface BillingTerm {
    effectiveFrom: string;
    monthly: number;
    dueDay: number;
}
export interface Client {
    city?:string;
    site?:string;
    id: string;
    business: string;
    person: string;
    industry: string;
    service: string;
    email: string;
    phone: string;
    status: 'Activo' | 'Pausado';
    monthly: number;
    currency: Currency;
    joinedAt: string;
    notes: string;
    conditions: string;
    logo?: string;
    pausedFrom?: string;
    terms: BillingTerm[];
    history: Activity[];
}
export interface Quote {
    id: string;
    requestId?: string;
    clientId?: string;
    business: string;
    person: string;
    industry: string;
    createdAt: string;
    updatedAt: string;
    sentAt?: string;
    archived?: boolean;
    status: QuoteStatus;
    currency: Currency;
    amount: number;
    monthly: number;
    description: string;
    services: string[];
    features: string[];
    modality: string;
    conditions: string;
    notes: string;
    logo?: string;
    plans: {
        name: string;
        amount: number;
        monthly: number;
    }[];
    versions: {
        number: number;
        date: string;
        description: string;
    }[];
    history: Activity[];
}
export interface Milestone {
    id: string;
    title: string;
    dueAt: string;
    done: boolean;
}
export interface Development {
    id: string;
    clientId: string;
    quoteId?: string;
    name: string;
    type: string;
    status: string;
    startAt: string;
    updatedAt: string;
    description: string;
    scope: string;
    features: string[];
    milestones: Milestone[];
    site: string;
    repository: string;
    notes: string;
    history: Activity[];
}
export interface Charge {
    id: string;
    clientId: string;
    kind: 'subscription' | 'extra';
    concept: string;
    period: string;
    amount: number;
    currency: 'ARS';
    dueAt: string;
    history: Activity[];
}
export interface Receipt {
    id: string;
    chargeId: string;
    amount: number;
    paidAt: string;
    method: string;
    notes: string;
    voidedAt?: string;
    voidReason?: string;
    voucher?: string;
}
/** Retained internally for statistics until a cost-entry design is approved. */
export interface Resource {
    id: string;
    name: string;
    provider: string;
    type: string;
    clientId?: string;
    cost: number;
    currency: Currency;
    frequency: 'Mensual' | 'Anual';
    renewalAt: string;
    status: 'Activo' | 'Pausado';
    payer: 'Propio' | 'Cliente';
    notes: string;
    renewals: {
        id: string;
        date: string;
        cost: number;
        currency: Currency;
    }[];
}
export interface Reminder {
    id: string;
    chargeId: string;
    message: string;
    openedAt?: string;
    confirmedAt?: string;
}
export interface Notice {
    id: string;
    category: string;
    title: string;
    description: string;
    date: string;
    module: ModuleId;
    recordId?: string;
}
export interface PrototypeData {
    version: 3;
    referenceDate: string;
    requests: RequestItem[];
    clients: Client[];
    quotes: Quote[];
    developments: Development[];
    charges: Charge[];
    receipts: Receipt[];
    resources: Resource[];
    activity: Activity[];
    notices: Notice[];
    reminders: Reminder[];
    templates: {
        early: string;
        due: string;
        late: string;
    };
    messages: {
        id: string;
        module: ModuleId;
        recordId: string;
        text: string;
        date: string;
    }[];
    profile: {
        name: string;
        role: string;
        email: string;
        profession: string;
        city: string;
        description: string;
    };
}
export interface Route {
    module: ModuleId;
    id?: string;
    mode?: 'new' | 'edit' | 'preview';
    tab?: string;
    scenario: Scenario;
}
