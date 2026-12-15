export type Currency = 'ARS' | 'USD';
export type ModuleId = 'inicio' | 'solicitudes' | 'presupuestos' | 'clientes' | 'proyectos' | 'cobros' | 'infraestructura' | 'estadisticas' | 'configuracion';
export type Scenario = 'demo' | 'worst' | 'empty' | 'one' | 'many' | 'loading' | 'error';
export type RequestStatus = 'new' | 'sent' | 'hired' | 'archived';
export type QuoteStatus = 'Borrador' | 'Enviado' | 'Aceptado';
export type ProjectStatus = 'Pendiente de inicio' | 'En desarrollo' | 'En revisión' | 'Publicado' | 'Finalizado' | 'En mantenimiento';
export interface Activity { id: string; date: string; text: string; module: ModuleId; recordId?: string }
export interface RequestItem {
  id: string; business: string; person: string; industry: string; service: string; email: string; phone: string;
  receivedAt: string; status: RequestStatus; read: boolean; clientId?: string; previousStatus?: Exclude<RequestStatus, 'archived'>;
  features: string[]; needs: string; notes: string; history: Activity[];
}
export interface Client {
  id: string; business: string; person: string; industry: string; service: string; email: string; phone: string;
  status: 'Activo' | 'Pausado'; monthly: number; currency: Currency; joinedAt: string; notes: string; history: Activity[];
}
export interface Quote {
  id: string; requestId?: string; clientId?: string; business: string; person: string; industry: string;
  createdAt: string; updatedAt: string; sentAt?: string; status: QuoteStatus; currency: Currency;
  amount: number; monthly: number; description: string; services: string[]; features: string[];
  modality: string; conditions: string; notes: string; logo?: string;
  plans: { name: string; amount: number; monthly: number }[];
  versions: { number: number; date: string; description: string }[]; history: Activity[];
}
export interface Milestone { id: string; title: string; dueAt: string; done: boolean }
export interface Project {
  id: string; clientId: string; quoteId?: string; name: string; type: string; status: ProjectStatus;
  startAt: string; updatedAt: string; description: string; scope: string; features: string[]; milestones: Milestone[];
  site: string; repository: string; notes: string; history: Activity[];
}
export interface Payment {
  id: string; clientId: string; projectId?: string; concept: string; period: string; amount: number; currency: Currency;
  dueAt: string; paidAt?: string; method?: string; notes: string; history: Activity[];
}
export interface Resource {
  id: string; name: string; provider: string; type: 'Dominio' | 'Hosting' | 'Base de datos' | 'Correo' | 'Software' | 'Otro';
  clientId?: string; projectId?: string; cost: number; currency: Currency; frequency: 'Mensual' | 'Anual';
  renewalAt: string; status: 'Activo' | 'Pausado'; payer: 'Propio' | 'Cliente'; notes: string;
  renewals: { id: string; date: string; cost: number; currency: Currency }[];
}
export interface Notice { id: string; category: string; title: string; description: string; date: string; module: ModuleId; recordId?: string }
export interface PrototypeData {
  messages?: { id: string; module: ModuleId; recordId: string; text: string; date: string }[];
  version: 2; referenceDate: string; requests: RequestItem[]; clients: Client[]; quotes: Quote[];
  projects: Project[]; payments: Payment[]; resources: Resource[]; activity: Activity[]; notices: Notice[];
  profile: { name: string; role: string; email: string; profession: string; city: string; description: string };
}
export interface Route { module: ModuleId; id?: string; mode?: 'new' | 'edit' | 'preview'; tab?: string; scenario: Scenario }
