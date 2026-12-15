export type Currency = 'ARS' | 'USD';
export type Scenario = 'demo' | 'worst' | 'empty' | 'one' | 'many' | 'loading' | 'error';
export type ModuleId = 'inicio' | 'solicitudes' | 'clientes' | 'proyectos' | 'presupuestos' | 'cobros' | 'gastos' | 'infraestructura' | 'estadisticas' | 'portafolio' | 'configuracion' | 'componentes';
export interface RequestItem { id: string; business: string; industry: string; solution: string; receivedAt: string; status: 'new' | 'contacted' | 'sent' }
export interface Movement { id: string; date: string; currency: Currency; kind: 'income' | 'expense'; amount: number }
export interface Receivable { id: string; currency: Currency; amount: number; dueAt: string }
export interface Project { id: string; name: string; client: string; state: string; next?: string }
export interface Deadline { id: string; title: string; detail: string; kind: 'Abono' | 'Dominio' | 'Infraestructura' | 'Herramienta'; dueAt: string; amount: number; currency: Currency }
export interface Proposal { id: string; business: string; sentAt: string }
export interface Notice { id: string; category: string; title: string; description: string; date: string; module: ModuleId }
export interface DashboardData {
  /** All preview records are fictional. This is a UI contract, not a database schema. */
  referenceDate: string;
  activeClients: number;
  requests: RequestItem[];
  movements: Movement[];
  receivables: Receivable[];
  projects: Project[];
  deadlines: Deadline[];
  proposals: Proposal[];
  notifications: Notice[];
}
export interface DashboardSource { load(scenario: Scenario, signal?: AbortSignal): Promise<DashboardData> }
export interface AdminSessionBridge { displayName: string; email: string; signOut: () => Promise<void> }
