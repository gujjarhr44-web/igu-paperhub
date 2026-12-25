-- ============================================================
-- IGU Meerpur UG PaperHub — Supabase Postgres Schema + RLS
-- Security & Best Practices:
--   - RLS enabled on EVERY table in public schema
--   - Explicit GRANTs for anon/authenticated (2026 Data API rule)
--   - ZERO user_metadata, ZERO auth.role(), ZERO SECURITY DEFINER
--   - Hard database-level limit: MAX 3 ADMINS in public.admin_users
--   - UPDATE policies include both USING and WITH CHECK
-- ============================================================

-- 1. Authorized Admins table (STRICTLY MAX 3 ROWS)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  email text not null unique,
  created_at timestamptz not null default now()
);

-- Enforce max 3 admins at the database level
create or replace function public.enforce_max_three_admins()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  admin_count integer;
begin
  select count(*) into admin_count from public.admin_users;
  if admin_count >= 3 then
    raise exception 'Maximum of 3 authorized admins allowed for IGU PaperHub.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_max_three_admins on public.admin_users;
create trigger trg_max_three_admins
  before insert on public.admin_users
  for each row execute function public.enforce_max_three_admins();

alter table public.admin_users enable row level security;

-- Each authenticated user can ONLY read their own row (used by RLS checks)
create policy "admin_users_select_own"
  on public.admin_users for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 2. App Settings (e.g. require_approval toggle)
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;

create policy "app_settings_public_read"
  on public.app_settings for select
  to anon, authenticated
  using (true);

create policy "app_settings_admin_insert"
  on public.app_settings for insert
  to authenticated
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

create policy "app_settings_admin_update"
  on public.app_settings for update
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

-- 3. Courses
create table if not exists public.courses (
  id text primary key,
  name text not null,
  full_name text not null,
  icon text not null default '📘',
  accent text not null default 'blue' check (accent in ('blue', 'yellow', 'red')),
  semesters integer not null default 6 check (semesters between 1 and 12),
  description text not null default '',
  created_at timestamptz not null default now()
);

alter table public.courses enable row level security;

create policy "courses_public_read"
  on public.courses for select
  to anon, authenticated
  using (true);

create policy "courses_admin_insert"
  on public.courses for insert
  to authenticated
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

create policy "courses_admin_update"
  on public.courses for update
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

create policy "courses_admin_delete"
  on public.courses for delete
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

-- 4. Streams / Classes (e.g. Physical Science, Life Science)
create table if not exists public.streams (
  id text primary key,
  course_id text not null references public.courses(id) on delete cascade,
  name text not null,
  icon text not null default '📂',
  accent text not null default 'blue' check (accent in ('blue', 'yellow', 'red')),
  semesters integer not null default 6 check (semesters between 1 and 12),
  description text not null default '',
  highlights text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_streams_course_id on public.streams(course_id);

alter table public.streams enable row level security;

create policy "streams_public_read"
  on public.streams for select
  to anon, authenticated
  using (true);

create policy "streams_admin_insert"
  on public.streams for insert
  to authenticated
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

create policy "streams_admin_update"
  on public.streams for update
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

create policy "streams_admin_delete"
  on public.streams for delete
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

-- 5. Subjects (Major / Minor / MDC-SEC-AEC-VAC)
create table if not exists public.subjects (
  id text primary key,
  course_id text not null references public.courses(id) on delete cascade,
  stream_id text not null references public.streams(id) on delete cascade,
  category text not null check (category in ('Major', 'Minor', 'MDC/SEC/AEC/VAC')),
  semester integer not null check (semester between 1 and 12),
  name text not null,
  code text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_subjects_course_id on public.subjects(course_id);
create index if not exists idx_subjects_stream_sem_cat on public.subjects(stream_id, semester, category);

alter table public.subjects enable row level security;

create policy "subjects_public_read"
  on public.subjects for select
  to anon, authenticated
  using (true);

create policy "subjects_admin_insert"
  on public.subjects for insert
  to authenticated
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

create policy "subjects_admin_update"
  on public.subjects for update
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

create policy "subjects_admin_delete"
  on public.subjects for delete
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

-- 6. Approved Question Papers (pages stores [{ name, path, url }])
create table if not exists public.papers (
  id text primary key,
  course_id text not null references public.courses(id) on delete cascade,
  stream_id text not null references public.streams(id) on delete cascade,
  subject_id text not null references public.subjects(id) on delete cascade,
  semester integer not null check (semester between 1 and 12),
  year integer not null check (year between 2000 and 2100),
  type text not null check (type in ('Main', 'Mid-Sem', 'Re-appear')),
  uploader text not null default 'Student',
  status text not null default 'approved' check (status in ('approved', 'pending')),
  pages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_papers_subject_year on public.papers(subject_id, year desc);
create index if not exists idx_papers_stream_id on public.papers(stream_id);
create index if not exists idx_papers_course_id on public.papers(course_id);
create index if not exists idx_papers_status_created on public.papers(status, created_at desc);

alter table public.papers enable row level security;

create policy "papers_public_read_approved"
  on public.papers for select
  to anon, authenticated
  using (
    status = 'approved'
    or exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
  );

-- Approval Mode is ALWAYS ON: only authorized admins can insert directly into public.papers
create policy "papers_admin_insert_only"
  on public.papers for insert
  to authenticated
  with check (
    exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
  );

create policy "papers_admin_update"
  on public.papers for update
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

create policy "papers_admin_delete"
  on public.papers for delete
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

-- 7. Unified Admin Approval Queue (Add/Delete Requests from students)
create table if not exists public.requests (
  id text primary key,
  type text not null check (type in (
    'add_course', 'delete_course',
    'add_stream', 'delete_stream',
    'add_subject', 'delete_subject',
    'add_paper', 'delete_paper'
  )),
  title text not null,
  subtitle text not null default '',
  requested_by text not null default 'Student',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_requests_created_at on public.requests(created_at desc);

alter table public.requests enable row level security;

-- Anyone can submit an approval request; ONLY the 3 admins can read/delete requests
create policy "requests_public_insert"
  on public.requests for insert
  to anon, authenticated
  with check (true);

create policy "requests_admin_select"
  on public.requests for select
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

create policy "requests_admin_delete"
  on public.requests for delete
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

-- 8. Contact Us Messages
create table if not exists public.contact_messages (
  id text primary key,
  name text not null,
  contact_info text not null,
  text text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_created on public.contact_messages(created_at desc);

alter table public.contact_messages enable row level security;

-- Anyone can submit a Contact Us message; ONLY admins can view/mark-read/delete
create policy "contact_messages_public_insert"
  on public.contact_messages for insert
  to anon, authenticated
  with check (true);

create policy "contact_messages_admin_select"
  on public.contact_messages for select
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

create policy "contact_messages_admin_update"
  on public.contact_messages for update
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

create policy "contact_messages_admin_delete"
  on public.contact_messages for delete
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

-- 9. Explicit Grants for Data API (required when automatic exposure is off)
grant usage on schema public to anon, authenticated;

grant select on public.courses, public.streams, public.subjects, public.papers, public.app_settings to anon, authenticated;
grant insert on public.requests, public.contact_messages to anon, authenticated;

grant select on public.admin_users to authenticated;
grant insert, update, delete on public.courses, public.streams, public.subjects, public.papers to authenticated;
grant select, delete on public.requests to authenticated;
grant select, update, delete on public.contact_messages to authenticated;
grant insert, update on public.app_settings to authenticated;

-- 10. Public Storage Bucket for Question Paper Images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'question-papers',
  'question-papers',
  true,
  10485760, -- 10 MB per image
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS Policies (scoped strictly to question-papers bucket)
create policy "qp_storage_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'question-papers');

create policy "qp_storage_public_upload"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'question-papers');

create policy "qp_storage_admin_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'question-papers'
    and exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
  );
