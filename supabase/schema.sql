-- =====================================================================
-- AI Usage Tracker: database schema
-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> Run
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

create table if not exists public.departments (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text not null default '',
  department_id uuid references public.departments (id),
  -- 'manager' is only ever set by hand in the Supabase dashboard.
  role          text not null default 'employee' check (role in ('employee', 'manager')),
  created_at    timestamptz not null default now()
);

create table if not exists public.use_cases (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title                text not null check (length(trim(title)) > 0),
  problem              text not null check (length(trim(problem)) > 0),
  ai_tool              text not null check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
  department_id        uuid not null references public.departments (id),
  hours_saved_per_week numeric not null default 0 check (hours_saved_per_week >= 0),
  status               text not null default 'Idea' check (status in ('Idea', 'Testing', 'In use', 'Rejected')),
  manager_comment      text check (manager_comment is null or length(manager_comment) <= 500),
  -- Stretch goal: set by the categorize-use-case Edge Function. Null until it has run.
  category             text check (category is null or category in
                         ('Writing', 'Analysis', 'Customer support', 'Coding', 'Research', 'Automation', 'Other')),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists use_cases_user_id_idx on public.use_cases (user_id);
create index if not exists use_cases_created_at_idx on public.use_cases (created_at desc);

-- ---------------------------------------------------------------------
-- Helper: is the current user a manager?
-- security definer so it can read profiles without hitting RLS recursion.
-- ---------------------------------------------------------------------

create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'manager'
  );
$$;

-- ---------------------------------------------------------------------
-- Every new sign-up gets a profile with role 'employee'.
-- The role is hard-coded: anything the user sends at sign-up is ignored.
-- ---------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  picked_department uuid;
begin
  -- The department chosen at sign-up. Ignored if it is not a valid department.
  begin
    picked_department := (new.raw_user_meta_data ->> 'department_id')::uuid;
  exception when others then
    picked_department := null;
  end;
  if picked_department is not null
     and not exists (select 1 from public.departments where id = picked_department) then
    picked_department := null;
  end if;

  insert into public.profiles (id, full_name, department_id, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    picked_department,
    'employee'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts created before this trigger existed have no profile yet. Add one.
insert into public.profiles (id, full_name, role)
select
  id,
  coalesce(nullif(trim(raw_user_meta_data ->> 'full_name'), ''), split_part(email, '@', 1)),
  'employee'
from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Guard rules on use cases that RLS alone cannot express:
--  * new use cases always start as 'Idea' with no comment, owned by the caller
--  * only a manager can change status / manager_comment
--  * a manager can change only status / comment on other people's use cases
-- Rows written from the SQL editor (no logged-in user) are not restricted,
-- so seed.sql can insert sample data with any status.
-- ---------------------------------------------------------------------

create or replace function public.guard_use_case()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null then
    new.updated_at := now();
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.user_id         := auth.uid();
    new.status          := 'Idea';
    new.manager_comment := null;
    new.category        := null;
    new.created_at      := now();
    new.updated_at      := now();
    return new;
  end if;

  -- UPDATE
  new.user_id    := old.user_id;
  new.created_at := old.created_at;

  if not public.is_manager()
     and (new.status is distinct from old.status
          or new.manager_comment is distinct from old.manager_comment) then
    raise exception 'Only a manager can change the status or the manager comment';
  end if;

  -- Only the Edge Function (server side, no logged-in user) sets the category.
  if new.category is distinct from old.category then
    raise exception 'The category is set automatically and cannot be changed by hand';
  end if;

  if old.user_id <> auth.uid()
     and (new.title, new.problem, new.ai_tool, new.department_id, new.hours_saved_per_week)
         is distinct from
         (old.title, old.problem, old.ai_tool, old.department_id, old.hours_saved_per_week) then
    raise exception 'Managers can only change the status and comment of other people''s use cases';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists use_cases_guard on public.use_cases;
create trigger use_cases_guard
  before insert or update on public.use_cases
  for each row execute function public.guard_use_case();

-- ---------------------------------------------------------------------
-- Table permissions for logged-in users.
-- Newer Supabase projects do not grant these automatically. RLS below
-- still decides WHICH rows each user can see or change. Logged-out
-- visitors (anon) get no access at all. profiles is read-only on purpose.
-- ---------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
-- Department names are needed on the sign-up page, before anyone is logged in.
grant select on public.departments to anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.use_cases to authenticated;
grant execute on function public.is_manager() to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- Departments: anyone can read the names (sign-up form and dropdowns).
drop policy if exists "departments: read" on public.departments;
create policy "departments: read" on public.departments
  for select to anon, authenticated using (true);

-- Profiles: you see your own; managers see everyone (author names).
-- There are NO insert/update/delete policies, so nobody can change a role
-- from the app. Roles are changed only in the Supabase dashboard.
drop policy if exists "profiles: read own or manager" on public.profiles;
create policy "profiles: read own or manager" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()));

-- Use cases
drop policy if exists "use_cases: read own or manager" on public.use_cases;
create policy "use_cases: read own or manager" on public.use_cases
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

drop policy if exists "use_cases: insert own" on public.use_cases;
create policy "use_cases: insert own" on public.use_cases
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "use_cases: update own or manager" on public.use_cases;
create policy "use_cases: update own or manager" on public.use_cases
  for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()))
  with check (user_id = (select auth.uid()) or (select public.is_manager()));

drop policy if exists "use_cases: delete own" on public.use_cases;
create policy "use_cases: delete own" on public.use_cases
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- Departments (the dropdown is loaded from this table)
-- ---------------------------------------------------------------------

insert into public.departments (name) values
  ('Engineering'),
  ('Marketing'),
  ('Sales'),
  ('Customer Support'),
  ('Finance'),
  ('HR')
on conflict (name) do nothing;
