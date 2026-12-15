-- =============================================================================
-- MC. · Migración 2: contenido público del portafolio
-- Proyectos, capturas, servicios, tecnologías e información profesional.
-- Refleja el modelo tipado de src/lab/data (portfolio.ts, about.ts) para que
-- el administrador pueda ordenar, destacar y publicar sin tocar código.
--
-- Regla central: nada se publica solo. Un proyecto es visible para el
-- público solo con visibility = 'publico' y published_at cargado; una captura,
-- solo con review = 'aprobada' y su proyecto publicado.
-- =============================================================================

create type public.solution_kind as enum ('pagina', 'sistema', 'plataforma');
create type public.project_status as enum ('produccion', 'desarrollo', 'prototipo', 'demo', 'pausado');
create type public.content_visibility as enum ('publico', 'borrador', 'privado');
create type public.access_kind as enum ('publico', 'privado', 'pendiente');
create type public.image_review as enum ('aprobada', 'revision', 'excluida');
create type public.image_kind as enum ('escritorio', 'movil', 'detalle');

create table public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name text not null check (char_length(name) between 1 and 120),
  rubro text not null default '' check (char_length(rubro) <= 120),
  kind public.solution_kind not null,
  type_label text not null check (char_length(type_label) between 1 and 80),
  short_description text not null default '' check (char_length(short_description) <= 280),
  long_description text not null default '' check (char_length(long_description) <= 4000),
  role text not null default '' check (char_length(role) <= 600),
  need text not null default '' check (char_length(need) <= 1200),
  solution text not null default '' check (char_length(solution) <= 1200),
  features text[] not null default '{}',
  technologies text[] not null default '{}',
  year text not null default '' check (year = '' or year ~ '^[0-9]{4}$'),
  status public.project_status not null,
  access_kind public.access_kind not null default 'pendiente',
  access_url text,
  access_note text not null default '' check (char_length(access_note) <= 400),
  sort_order integer not null default 0,
  featured boolean not null default false,
  visibility public.content_visibility not null default 'borrador',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Un enlace público tiene que ser https; sin acceso público, no hay enlace
  constraint portfolio_access_url check (
    (access_kind = 'publico' and access_url ~ '^https://[^\s]+$')
    or (access_kind <> 'publico' and access_url is null)
  ),
  -- Publicado = decisión explícita con fecha
  constraint portfolio_published check (visibility <> 'publico' or published_at is not null)
);
create index portfolio_projects_public_idx on public.portfolio_projects (featured desc, sort_order) where visibility = 'publico';
create trigger portfolio_projects_updated_at before update on public.portfolio_projects
  for each row execute function private.set_updated_at();
create trigger portfolio_projects_audit after insert or update or delete on public.portfolio_projects
  for each row execute function private.audit_row();

create table public.portfolio_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.portfolio_projects (id) on delete cascade,
  storage_path text not null check (storage_path ~ '^[a-z0-9][a-z0-9/_.-]*$' and storage_path !~ '\.\.'),
  alt text not null check (char_length(alt) between 1 and 300),
  width integer not null check (width between 1 and 10000),
  height integer not null check (height between 1 and 10000),
  kind public.image_kind not null default 'escritorio',
  review public.image_review not null default 'revision',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, storage_path)
);
create index portfolio_images_project_idx on public.portfolio_images (project_id, sort_order);
create trigger portfolio_images_updated_at before update on public.portfolio_images
  for each row execute function private.set_updated_at();
create trigger portfolio_images_audit after insert or update or delete on public.portfolio_images
  for each row execute function private.audit_row();

-- Servicios que se ofrecen en la landing
create table public.services_offered (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 600),
  sort_order integer not null default 0,
  visibility public.content_visibility not null default 'borrador',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger services_offered_updated_at before update on public.services_offered
  for each row execute function private.set_updated_at();

-- Tecnologías verificadas, agrupadas como en el desplegable de la landing
create table public.tech_groups (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  title text not null check (char_length(title) between 1 and 80),
  sort_order integer not null default 0
);

create table public.technologies (
  id uuid primary key default gen_random_uuid(),
  group_id text not null references public.tech_groups (id) on delete restrict,
  name text not null check (char_length(name) between 1 and 80),
  -- Solo las verificadas en proyectos reales se muestran
  verified boolean not null default false,
  evidence text not null default '' check (char_length(evidence) <= 400),
  sort_order integer not null default 0,
  unique (group_id, name)
);
create index technologies_group_idx on public.technologies (group_id, sort_order);

-- Información profesional y de contacto (una sola fila)
create table public.professional_profile (
  id boolean primary key default true check (id),
  display_name text not null default 'Martina Castellani',
  headline text not null default '',
  bio text not null default '' check (char_length(bio) <= 4000),
  linkedin_url text check (linkedin_url is null or linkedin_url ~ '^https://(www\.)?linkedin\.com/'),
  whatsapp_number text check (whatsapp_number is null or whatsapp_number ~ '^[0-9]{10,15}$'),
  contact_email extensions.citext,
  cv_storage_path text,
  updated_at timestamptz not null default now()
);
create trigger professional_profile_updated_at before update on public.professional_profile
  for each row execute function private.set_updated_at();
insert into public.professional_profile (id) values (true);
