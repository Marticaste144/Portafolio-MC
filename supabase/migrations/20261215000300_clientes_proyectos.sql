-- =============================================================================
-- MC. · Migración 3: clientes, contactos, proyectos y documentación
-- Los estados son el mínimo técnico para operar; sus nombres y transiciones
-- definitivas son una decisión comercial pendiente.
-- =============================================================================

create type public.client_kind as enum ('persona', 'empresa');
create type public.client_project_status as enum ('propuesta', 'en_curso', 'pausado', 'entregado', 'mantenimiento', 'cerrado');
create type public.task_status as enum ('pendiente', 'en_curso', 'hecha');
create type public.service_kind as enum ('desarrollo', 'mantenimiento', 'hosting', 'dominio', 'soporte', 'otro');

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  kind public.client_kind not null default 'persona',
  name text not null check (char_length(name) between 1 and 160),
  legal_name text check (legal_name is null or char_length(legal_name) <= 200),
  -- CUIT/CUIL: 11 dígitos, sin guiones
  tax_id text check (tax_id is null or tax_id ~ '^[0-9]{11}$'),
  notes text not null default '' check (char_length(notes) <= 4000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index clients_active_name_idx on public.clients (name) where archived_at is null;
create trigger clients_updated_at before update on public.clients
  for each row execute function private.set_updated_at();
create trigger clients_audit after insert or update or delete on public.clients
  for each row execute function private.audit_row();

create table public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  role text not null default '' check (char_length(role) <= 120),
  email extensions.citext check (email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (phone is null or phone ~ '^\+?[0-9]{8,15}$'),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index client_contacts_client_idx on public.client_contacts (client_id);
-- Un solo contacto principal por cliente
create unique index client_contacts_one_primary on public.client_contacts (client_id) where is_primary;
create trigger client_contacts_updated_at before update on public.client_contacts
  for each row execute function private.set_updated_at();
create trigger client_contacts_audit after insert or update or delete on public.client_contacts
  for each row execute function private.audit_row();

create table public.client_projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete restrict,
  name text not null check (char_length(name) between 1 and 160),
  status public.client_project_status not null default 'propuesta',
  started_on date,
  delivered_on date,
  -- Si el proyecto se muestra en el portafolio
  portfolio_project_id uuid references public.portfolio_projects (id) on delete set null,
  notes text not null default '' check (char_length(notes) <= 4000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint client_projects_dates check (delivered_on is null or started_on is null or delivered_on >= started_on)
);
create index client_projects_client_idx on public.client_projects (client_id);
create index client_projects_portfolio_idx on public.client_projects (portfolio_project_id);
create trigger client_projects_updated_at before update on public.client_projects
  for each row execute function private.set_updated_at();
create trigger client_projects_audit after insert or update or delete on public.client_projects
  for each row execute function private.audit_row();

-- Servicios contratados dentro de un proyecto
create table public.contracted_services (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects (id) on delete cascade,
  kind public.service_kind not null,
  description text not null check (char_length(description) between 1 and 400),
  started_on date,
  ended_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint contracted_services_dates check (ended_on is null or started_on is null or ended_on >= started_on)
);
create index contracted_services_project_idx on public.contracted_services (project_id);
create trigger contracted_services_updated_at before update on public.contracted_services
  for each row execute function private.set_updated_at();

create table public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  status public.task_status not null default 'pendiente',
  due_on date,
  done_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_tasks_done check ((status = 'hecha') = (done_at is not null))
);
create index project_tasks_project_idx on public.project_tasks (project_id, status);
create trigger project_tasks_updated_at before update on public.project_tasks
  for each row execute function private.set_updated_at();

create table public.project_deliveries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.client_projects (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  delivered_on date not null,
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now()
);
create index project_deliveries_project_idx on public.project_deliveries (project_id, delivered_on desc);

-- Metadatos de archivos privados (PDF de presupuestos, comprobantes, documentación).
-- El archivo vive en Storage (bucket privado); acá solo la referencia verificable.
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  bucket text not null default 'privado' check (bucket in ('privado')),
  storage_path text not null unique check (storage_path ~ '^[a-z0-9][a-z0-9/_.-]*$' and storage_path !~ '\.\.'),
  file_name text not null check (char_length(file_name) between 1 and 200),
  mime_type text not null check (mime_type in ('application/pdf', 'image/png', 'image/jpeg', 'image/webp')),
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  client_id uuid references public.clients (id) on delete restrict,
  project_id uuid references public.client_projects (id) on delete restrict,
  uploaded_by uuid references public.admin_users (user_id) on delete set null,
  created_at timestamptz not null default now()
);
create index documents_client_idx on public.documents (client_id);
create index documents_project_idx on public.documents (project_id);
create index documents_uploaded_by_idx on public.documents (uploaded_by);
create trigger documents_audit after insert or update or delete on public.documents
  for each row execute function private.audit_row();
