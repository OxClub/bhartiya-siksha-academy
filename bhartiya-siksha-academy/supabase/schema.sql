-- Bhartiya Siksha Academy starter schema.
-- Run in Supabase SQL Editor after creating a project.
create extension if not exists pgcrypto;

create type public.app_role as enum ('student','teacher','admin');
create type public.course_status as enum ('draft','published','archived');
create type public.purchase_status as enum ('pending','paid','failed','refunded');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  avatar_url text,
  role public.app_role not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  grade text,
  subject text,
  track text,
  price_inr integer not null default 0 check (price_inr >= 0),
  status public.course_status not null default 'draft',
  thumbnail_url text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  sort_order integer not null default 0
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.sections(id) on delete cascade,
  title text not null,
  slug text not null,
  content_type text not null default 'text' check (content_type in ('text','video','pdf','quiz','live')),
  content_url text,
  body_md text,
  duration_seconds integer,
  is_preview boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique(section_id, slug)
);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  purchase_id uuid,
  enrolled_at timestamptz not null default now(),
  unique(student_id, course_id)
);

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id),
  course_id uuid not null references public.courses(id),
  amount_inr integer not null check (amount_inr >= 0),
  currency text not null default 'INR',
  status public.purchase_status not null default 'pending',
  provider text not null default 'cashfree',
  provider_order_id text unique,
  provider_payment_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
alter table public.enrollments add constraint enrollments_purchase_fk
  foreign key (purchase_id) references public.purchases(id) on delete set null;

create table public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completed boolean not null default false,
  last_position_seconds integer not null default 0,
  updated_at timestamptz not null default now(),
  unique(student_id, lesson_id)
);

create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(student_id, lesson_id)
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.profiles(id) on delete set null,
  subject text not null,
  message text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

-- Automatically create a basic profile for each newly registered user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.sections enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.purchases enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.bookmarks enable row level security;
alter table public.announcements enable row level security;
alter table public.support_tickets enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create policy "profile read self or admin" on public.profiles for select
using (id = auth.uid() or public.is_admin());
create policy "profile update self" on public.profiles for update
using (id = auth.uid()) with check (id = auth.uid() and role = (select p.role from public.profiles p where p.id = auth.uid()));
create policy "published courses visible" on public.courses for select
using (status = 'published' or public.is_admin());
create policy "admins manage courses" on public.courses for all
using (public.is_admin()) with check (public.is_admin());
create policy "published course sections visible" on public.sections for select
using (exists(select 1 from public.courses c where c.id=course_id and c.status='published') or public.is_admin());
create policy "admins manage sections" on public.sections for all
using (public.is_admin()) with check (public.is_admin());
create policy "published lessons or preview visible" on public.lessons for select
using (
  is_preview
  or public.is_admin()
  or exists(select 1 from public.sections s join public.courses c on c.id=s.course_id where s.id=section_id and c.status='published'
    and exists(select 1 from public.enrollments e where e.course_id=c.id and e.student_id=auth.uid()))
);
create policy "admins manage lessons" on public.lessons for all
using (public.is_admin()) with check (public.is_admin());
create policy "student reads own enrollments" on public.enrollments for select
using (student_id=auth.uid() or public.is_admin());
create policy "admin manages enrollments" on public.enrollments for all
using (public.is_admin()) with check (public.is_admin());
create policy "student reads own purchases" on public.purchases for select
using (student_id=auth.uid() or public.is_admin());
create policy "student reads own progress" on public.lesson_progress for select
using (student_id=auth.uid() or public.is_admin());
create policy "student manages own progress" on public.lesson_progress for insert
with check (student_id=auth.uid());
create policy "student updates own progress" on public.lesson_progress for update
using (student_id=auth.uid()) with check (student_id=auth.uid());
create policy "student manages own bookmarks" on public.bookmarks for all
using (student_id=auth.uid()) with check (student_id=auth.uid());
create policy "published announcements visible" on public.announcements for select
using (published=true or public.is_admin());
create policy "admins manage announcements" on public.announcements for all
using (public.is_admin()) with check (public.is_admin());
create policy "student creates own tickets" on public.support_tickets for insert
with check (student_id=auth.uid());
create policy "student reads own tickets" on public.support_tickets for select
using (student_id=auth.uid() or public.is_admin());
create policy "admins update tickets" on public.support_tickets for update
using (public.is_admin()) with check (public.is_admin());

-- IMPORTANT: Promote the first trusted administrator manually in Supabase SQL Editor:
-- update public.profiles set role='admin' where id='YOUR_AUTH_USER_UUID';
-- Never expose the service-role key in frontend code.
