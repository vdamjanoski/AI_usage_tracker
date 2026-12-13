-- =====================================================================
-- ONE-TIME migration: bigint ids -> uuid ids, and profiles.department_id
--
-- Only for a database created with the OLD schema.sql (bigint ids).
-- A new project does not need this: just run schema.sql.
--
-- How to run (Supabase -> SQL Editor):
--   1. Run this whole file.
--   2. Then run the whole supabase/schema.sql again. It recreates the
--      triggers, security rules (RLS) and permissions that step 1 removed.
--
-- Your data is kept: departments, profiles (with their roles) and use
-- cases are copied back. Use cases get new uuid ids.
--
-- The whole migration is ONE statement (a DO block), so it either runs
-- completely or not at all. If the tables already use uuid ids it does
-- nothing, so running it twice is safe.
-- =====================================================================

do $$
begin
  if (select data_type from information_schema.columns
      where table_schema = 'public' and table_name = 'departments' and column_name = 'id') = 'uuid' then
    raise notice 'Already migrated: departments.id is uuid. Nothing to do.';
    return;
  end if;

  -- 1. Keep a copy of the current data.
  create table public._old_departments as select * from public.departments;
  create table public._old_profiles    as select * from public.profiles;
  create table public._old_use_cases   as select * from public.use_cases;

  -- 2. Remove the old tables (with their policies and triggers).
  drop table public.use_cases, public.profiles, public.departments cascade;

  -- 3. Create the tables with the new column types (same as schema.sql).
  create table public.departments (
    id   uuid primary key default gen_random_uuid(),
    name text not null unique
  );

  create table public.profiles (
    id            uuid primary key references auth.users (id) on delete cascade,
    full_name     text not null default '',
    department_id uuid references public.departments (id),
    role          text not null default 'employee' check (role in ('employee', 'manager')),
    created_at    timestamptz not null default now()
  );

  create table public.use_cases (
    id                   uuid primary key default gen_random_uuid(),
    user_id              uuid not null default auth.uid() references public.profiles (id) on delete cascade,
    title                text not null check (length(trim(title)) > 0),
    problem              text not null check (length(trim(problem)) > 0),
    ai_tool              text not null check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
    department_id        uuid not null references public.departments (id),
    hours_saved_per_week numeric not null default 0 check (hours_saved_per_week >= 0),
    status               text not null default 'Idea' check (status in ('Idea', 'Testing', 'In use', 'Rejected')),
    manager_comment      text check (manager_comment is null or length(manager_comment) <= 500),
    category             text check (category is null or category in
                           ('Writing', 'Analysis', 'Customer support', 'Coding', 'Research', 'Automation', 'Other')),
    created_at           timestamptz not null default now(),
    updated_at           timestamptz not null default now()
  );

  -- 4. Copy the data back.
  insert into public.departments (name)
  select name from public._old_departments order by id;

  insert into public.profiles (id, full_name, role, created_at)
  select id, full_name, role, created_at from public._old_profiles;

  insert into public.use_cases
    (user_id, title, problem, ai_tool, department_id, hours_saved_per_week,
     status, manager_comment, category, created_at, updated_at)
  select
    u.user_id, u.title, u.problem, u.ai_tool, d.id, u.hours_saved_per_week,
    u.status, u.manager_comment, u.category, u.created_at, u.updated_at
  from public._old_use_cases u
  join public._old_departments od on od.id = u.department_id
  join public.departments d on d.name = od.name;

  -- 5. Remove the copies.
  drop table public._old_use_cases, public._old_profiles, public._old_departments;
end $$;

-- Check: the row counts should match what you had before.
select
  (select count(*) from public.departments) as departments,
  (select count(*) from public.profiles)    as profiles,
  (select count(*) from public.use_cases)   as use_cases;
