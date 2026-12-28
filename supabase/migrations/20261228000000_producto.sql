-- Pausas Activas · Profe Veru — esquema completo del producto.
-- Ejecutar una vez en el SQL Editor de Supabase (o con `supabase db push`).
-- Todo el control de acceso vive acá (Row Level Security): aunque alguien
-- llame a la API directamente, un cliente vencido no puede leer ni reproducir nada.

create extension if not exists pgcrypto;

-- ───────────── Tablas ─────────────

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  audience text not null check (audience in ('empresa', 'particular')),
  name text not null,
  level text check (level in ('inicial', 'intermedio', 'avanzado')),
  price_ars numeric(12, 2) not null check (price_ars >= 0),
  description text not null default '',
  features text[] not null default '{}',
  active boolean not null default true,
  sort_order int not null default 0
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'empresa' check (kind in ('empresa', 'particular')),
  name text not null,
  contact_name text not null default '',
  phone text not null default '',
  plan_id uuid references public.plans (id) on delete set null,
  level text check (level in ('inicial', 'intermedio', 'avanzado')),
  logo_path text,
  access_start date,
  access_end date,
  created_at timestamptz not null default now(),
  check (access_end is null or access_start is null or access_end >= access_start)
);

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  company_id uuid references public.companies (id) on delete cascade,
  role text not null check (role in ('admin', 'company')),
  email text not null,
  check ((role = 'admin') = (company_id is null))
);
create index on public.profiles (company_id);

create table public.ai_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  brief text not null default '',
  scenes jsonb not null default '[]',
  voice_path text,
  voice_duration numeric not null default 0,
  subtitles jsonb not null default '[]',
  music_path text,
  music_prompt text not null default '',
  music_volume numeric not null default 0.12,
  simulated_voice boolean not null default false,
  status text not null default 'borrador' check (status in ('borrador', 'generando', 'listo', 'error')),
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.animation_clips (
  id text primary key,
  label text not null,
  prompt text not null default '',
  video_path text,
  status text not null default 'generando' check (status in ('generando', 'listo', 'error')),
  request_id text,
  error text,
  created_at timestamptz not null default now()
);

create table public.capsules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('cuello-hombros', 'espalda', 'piernas', 'manos')),
  level text check (level in ('inicial', 'intermedio', 'avanzado')),
  audience text not null default 'todos' check (audience in ('todos', 'empresas', 'particulares')),
  duration_minutes int not null check (duration_minutes between 1 and 60),
  description text not null default '',
  steps text[] not null default '{}',
  video_path text,
  ai_project_id uuid references public.ai_projects (id) on delete set null,
  thumbnail_path text,
  publish_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index on public.capsules (publish_at desc);

-- Cada pausa hecha queda registrada (para los reportes de uso).
create table public.capsule_views (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  capsule_id uuid not null references public.capsules (id) on delete cascade,
  viewed_at timestamptz not null default now()
);
create index on public.capsule_views (company_id, viewed_at desc);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  plan_id uuid references public.plans (id) on delete set null,
  amount_ars numeric(12, 2) not null,
  months int not null default 1 check (months between 1 and 24),
  status text not null default 'pendiente' check (status in ('pendiente', 'aprobado', 'rechazado')),
  provider text not null check (provider in ('nave', 'demo', 'manual')),
  provider_ref text,
  note text not null default '',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index on public.payments (company_id, created_at desc);
create unique index on public.payments (provider, provider_ref) where provider_ref is not null;

create table public.service_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies (id) on delete set null,
  service text not null check (service in ('mindfulness', 'pausas-presenciales')),
  name text not null,
  organization text not null default '',
  email text not null,
  phone text not null default '',
  days int not null default 1 check (days between 1 and 60),
  preferred_date date,
  message text not null default '',
  status text not null default 'nuevo' check (status in ('nuevo', 'contactado', 'cerrado')),
  created_at timestamptz not null default now()
);

-- Configuración pública (la lee la portada).
create table public.app_settings (
  id int primary key default 1 check (id = 1),
  whatsapp_number text not null default '',
  sales_open_from date not null default '2027-01-01',
  promo_enabled boolean not null default false,
  promo_title text not null default '',
  promo_text text not null default '',
  promo_video text not null default '',
  disclaimer text not null default 'Las pausas activas son orientativas. Si sentís dolor, detené el ejercicio y consultá a un profesional de la salud.'
);
insert into public.app_settings (id) values (1);

-- Configuración privada del Estudio IA (solo la profe).
create table public.studio_settings (
  id int primary key default 1 check (id = 1),
  voice_id text not null default '',
  character_image text not null default ''
);
insert into public.studio_settings (id) values (1);

-- ───────────── Funciones de acceso ─────────────

create or replace function public.today_ar() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Argentina/Buenos_Aires')::date
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where user_id = auth.uid() and role = 'admin')
$$;

create or replace function public.my_company_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select company_id from public.profiles where user_id = auth.uid()
$$;

create or replace function public.has_active_access() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.companies c
    where c.id = public.my_company_id()
      and c.access_start is not null and c.access_end is not null
      and public.today_ar() between c.access_start and c.access_end
  )
$$;

-- Misma regla que src/lib/access.ts: acceso vigente + publicada + público + nivel.
create or replace function public.can_view_capsule(cap uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_active_access() and exists (
    select 1
    from public.capsules k, public.companies c
    where k.id = cap
      and c.id = public.my_company_id()
      and k.publish_at <= now()
      and (k.audience = 'todos'
        or (k.audience = 'empresas' and c.kind = 'empresa')
        or (k.audience = 'particulares' and c.kind = 'particular'))
      and (c.kind = 'empresa' or k.level is null
        or array_position(array['inicial','intermedio','avanzado'], k.level)
           <= array_position(array['inicial','intermedio','avanzado'], coalesce(c.level, 'inicial')))
  )
$$;

-- ───────────── Row Level Security ─────────────

alter table public.plans enable row level security;
alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.capsules enable row level security;
alter table public.capsule_views enable row level security;
alter table public.payments enable row level security;
alter table public.service_requests enable row level security;
alter table public.app_settings enable row level security;
alter table public.studio_settings enable row level security;
alter table public.ai_projects enable row level security;
alter table public.animation_clips enable row level security;

-- Planes: los activos son públicos (portada); la profe los administra.
create policy plans_read on public.plans for select using (active or public.is_admin());
create policy plans_admin on public.plans for all using (public.is_admin()) with check (public.is_admin());

-- Clientes: cada uno lee el suyo; solo la profe escribe (el logo lo cambia el servidor).
create policy companies_read on public.companies for select using (id = public.my_company_id() or public.is_admin());
create policy companies_admin on public.companies for all using (public.is_admin()) with check (public.is_admin());

create policy profiles_read on public.profiles for select using (user_id = auth.uid() or public.is_admin());

-- Cápsulas: el cliente solo ve lo que le corresponde y mientras tenga acceso.
create policy capsules_read on public.capsules for select using (public.is_admin() or public.can_view_capsule(id));
create policy capsules_admin on public.capsules for all using (public.is_admin()) with check (public.is_admin());

create policy views_read on public.capsule_views for select using (company_id = public.my_company_id() or public.is_admin());
create policy views_insert on public.capsule_views for insert
  with check (user_id = auth.uid() and company_id = public.my_company_id() and public.can_view_capsule(capsule_id));

-- Pagos: el cliente ve los suyos. Los crea y aprueba el SERVIDOR (clave de servicio)
-- después de verificar con la pasarela. La profe registra pagos manuales.
create policy payments_read on public.payments for select using (company_id = public.my_company_id() or public.is_admin());
create policy payments_admin on public.payments for all using (public.is_admin()) with check (public.is_admin());

-- Pedidos presenciales: los guarda el servidor; solo la profe los ve.
create policy requests_admin on public.service_requests for all using (public.is_admin()) with check (public.is_admin());

create policy settings_read on public.app_settings for select using (true);
create policy settings_admin on public.app_settings for update using (public.is_admin());
create policy studio_admin on public.studio_settings for all using (public.is_admin()) with check (public.is_admin());

-- Estudio IA: el cliente solo lee el proyecto de una cápsula que puede ver.
create policy ai_projects_read on public.ai_projects for select using (
  public.is_admin()
  or exists (select 1 from public.capsules k where k.ai_project_id = ai_projects.id and public.can_view_capsule(k.id))
);
create policy ai_projects_admin on public.ai_projects for all using (public.is_admin()) with check (public.is_admin());
create policy clips_read on public.animation_clips for select using (public.is_admin() or public.has_active_access());
create policy clips_admin on public.animation_clips for all using (public.is_admin()) with check (public.is_admin());

-- ───────────── Storage ─────────────

insert into storage.buckets (id, name, public) values
  ('videos', 'videos', false),
  ('thumbnails', 'thumbnails', true),
  ('logos', 'logos', true)
on conflict (id) do nothing;

-- Videos privados: se firman solo si el usuario puede ver la cápsula (o su proyecto IA / clips).
create policy videos_read on storage.objects for select using (
  bucket_id = 'videos' and (
    public.is_admin()
    or exists (select 1 from public.capsules k where k.video_path = name and public.can_view_capsule(k.id))
    or (name like 'ai/projects/%' and exists (
          select 1 from public.capsules k
          where k.ai_project_id::text = split_part(name, '/', 3) and public.can_view_capsule(k.id)))
    or (name like 'ai/clips/%' and public.has_active_access())
  )
);
create policy media_admin on storage.objects for all
  using (bucket_id in ('videos', 'thumbnails', 'logos') and public.is_admin())
  with check (bucket_id in ('videos', 'thumbnails', 'logos') and public.is_admin());
