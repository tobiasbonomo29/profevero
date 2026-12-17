-- Pausas Activas · Profe Veru
-- Esquema, Row Level Security y Storage.
-- Regla central: una empresa sin acceso vigente (vencida o que todavía no empieza)
-- no puede leer cápsulas, asignaciones ni firmar links de video. Lo controla la base.

-- ───────────────────────── Tablas ─────────────────────────

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  access_start date not null,
  access_end date not null,
  created_at timestamptz not null default now(),
  constraint access_range check (access_end >= access_start)
);

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  company_id uuid references public.companies (id) on delete cascade,
  role text not null default 'company' check (role in ('company', 'admin')),
  email text,
  created_at timestamptz not null default now(),
  constraint company_users_need_company check (role = 'admin' or company_id is not null)
);
create index profiles_company_idx on public.profiles (company_id);

create table public.capsules (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  category text not null check (category in ('cuello-hombros', 'espalda', 'piernas', 'manos', 'mindfulness')),
  duration_minutes int not null default 3 check (duration_minutes between 1 and 120),
  description text not null default '',
  steps text[] not null default '{}',
  video_path text,      -- ruta en el bucket privado "videos" o URL externa
  thumbnail_path text,  -- ruta en el bucket público "thumbnails" o URL externa
  created_at timestamptz not null default now()
);

create table public.company_capsules (
  company_id uuid not null references public.companies (id) on delete cascade,
  capsule_id uuid not null references public.capsules (id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (company_id, capsule_id)
);
create index company_capsules_capsule_idx on public.company_capsules (capsule_id);

create table public.capsule_views (
  user_id uuid not null references auth.users (id) on delete cascade,
  capsule_id uuid not null references public.capsules (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (user_id, capsule_id)
);
create index capsule_views_capsule_idx on public.capsule_views (capsule_id);

create table public.app_settings (
  id int primary key default 1 check (id = 1),
  whatsapp_number text not null default ''
);
insert into public.app_settings (id) values (1) on conflict do nothing;

-- ───────────────────────── Funciones auxiliares ─────────────────────────
-- security definer: leen profiles/companies sin pasar por RLS (evita recursión).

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

-- ¿La empresa del usuario actual tiene acceso vigente HOY?
create or replace function public.has_active_access() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.profiles p
    join public.companies c on c.id = p.company_id
    where p.user_id = auth.uid()
      and public.today_ar() between c.access_start and c.access_end
  )
$$;

-- ¿El usuario actual puede ver esta cápsula? (asignada a su empresa + acceso vigente)
create or replace function public.can_view_capsule(cap uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() or (
    public.has_active_access() and exists (
      select 1 from public.company_capsules cc
      where cc.capsule_id = cap and cc.company_id = public.my_company_id()
    )
  )
$$;


-- ───────────────────────── RLS ─────────────────────────

alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.capsules enable row level security;
alter table public.company_capsules enable row level security;
alter table public.capsule_views enable row level security;
alter table public.app_settings enable row level security;

-- companies: la empresa ve su propia fila (aunque esté vencida, para mostrar la fecha).
create policy "companies: ver la propia" on public.companies
  for select to authenticated using (id = public.my_company_id() or public.is_admin());
create policy "companies: admin gestiona" on public.companies
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- profiles: cada uno ve el suyo; nadie (salvo admin) puede modificarlos → no hay escalada de rol.
create policy "profiles: ver el propio" on public.profiles
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "profiles: admin gestiona" on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- capsules: solo las asignadas y con acceso vigente.
create policy "capsules: ver asignadas con acceso vigente" on public.capsules
  for select to authenticated using (public.can_view_capsule(id));
create policy "capsules: admin gestiona" on public.capsules
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- company_capsules: solo las de su empresa y con acceso vigente.
create policy "asignaciones: ver propias con acceso vigente" on public.company_capsules
  for select to authenticated
  using (public.is_admin() or (company_id = public.my_company_id() and public.has_active_access()));
create policy "asignaciones: admin gestiona" on public.company_capsules
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- capsule_views: cada uno ve y marca las suyas, solo sobre cápsulas que puede ver.
create policy "vistas: ver propias" on public.capsule_views
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "vistas: marcar propias" on public.capsule_views
  for insert to authenticated
  with check (user_id = auth.uid() and public.can_view_capsule(capsule_id));

-- app_settings: lectura para usuarios logueados (incluye vencidos: necesitan el WhatsApp).
create policy "ajustes: leer" on public.app_settings
  for select to authenticated using (true);
create policy "ajustes: admin gestiona" on public.app_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ───────────────────────── Storage ─────────────────────────

insert into storage.buckets (id, name, public)
values ('videos', 'videos', false), ('thumbnails', 'thumbnails', true)
on conflict (id) do nothing;

-- Videos (privado). Para firmar un link hace falta permiso de lectura sobre el objeto:
-- solo si el archivo pertenece a una cápsula que el usuario puede ver HOY.
create policy "videos: leer si la cápsula es visible" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'videos' and (
      public.is_admin() or exists (
        select 1 from public.capsules c
        where c.video_path = storage.objects.name and public.can_view_capsule(c.id)
      )
    )
  );
create policy "videos: admin sube" on storage.objects
  for insert to authenticated with check (bucket_id = 'videos' and public.is_admin());
create policy "videos: admin actualiza" on storage.objects
  for update to authenticated using (bucket_id = 'videos' and public.is_admin());
create policy "videos: admin borra" on storage.objects
  for delete to authenticated using (bucket_id = 'videos' and public.is_admin());

-- Miniaturas (bucket público: solo son imágenes de portada).
create policy "thumbnails: admin sube" on storage.objects
  for insert to authenticated with check (bucket_id = 'thumbnails' and public.is_admin());
create policy "thumbnails: admin actualiza" on storage.objects
  for update to authenticated using (bucket_id = 'thumbnails' and public.is_admin());
create policy "thumbnails: admin borra" on storage.objects
  for delete to authenticated using (bucket_id = 'thumbnails' and public.is_admin());
