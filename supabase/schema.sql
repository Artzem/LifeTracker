-- =====================================================
-- LifeTracker Supabase Schema
-- Run this in the Supabase SQL Editor:
-- https://supabase.com/dashboard/project/_/sql
-- =====================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- =====================================================
-- PROFILES
-- =====================================================
create table if not exists profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  full_name   text,
  avatar_url  text,
  created_at  timestamptz not null default now()
);

alter table profiles enable row level security;

drop policy if exists "Users can view own profile" on profiles;
drop policy if exists "Users can update own profile" on profiles;
drop policy if exists "Users can insert own profile" on profiles;

create policy "Users can view own profile"
  on profiles for select using (auth.uid() = id);

create policy "Users can update own profile"
  on profiles for update using (auth.uid() = id);

create policy "Users can insert own profile"
  on profiles for insert with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name'
  )
  on conflict (id) do nothing;
  return new;
exception when others then
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- =====================================================
-- TASKS
-- =====================================================
create table if not exists tasks (
  id                  uuid primary key default uuid_generate_v4(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  title               text not null,
  description         text,
  status              text not null default 'todo' check (status in ('todo','in_progress','done')),
  priority            text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  due_date            date,
  is_recurring        boolean not null default false,
  recurrence_pattern  text,
  is_academic         boolean not null default false,
  position            integer not null default 0,
  completed_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

alter table tasks add column if not exists is_academic boolean not null default false;

create index if not exists tasks_user_id_idx on tasks(user_id);
create index if not exists tasks_due_date_idx on tasks(due_date);
create index if not exists tasks_status_idx on tasks(status);

alter table tasks enable row level security;

drop policy if exists "Users can CRUD own tasks" on tasks;
create policy "Users can CRUD own tasks"
  on tasks for all using (auth.uid() = user_id);

-- =====================================================
-- HABITS
-- =====================================================
create table if not exists habits (
  id              uuid primary key default uuid_generate_v4(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  name            text not null,
  description     text,
  frequency       text not null default 'daily' check (frequency in ('daily','weekly')),
  target_days     integer[] not null default '{0,1,2,3,4,5,6}',
  color           text not null default '#8b5cf6',
  icon            text not null default '🎯',
  streak          integer not null default 0,
  longest_streak  integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists habits_user_id_idx on habits(user_id);

alter table habits enable row level security;

drop policy if exists "Users can CRUD own habits" on habits;
create policy "Users can CRUD own habits"
  on habits for all using (auth.uid() = user_id);

-- =====================================================
-- HABIT LOGS
-- =====================================================
create table if not exists habit_logs (
  id              uuid primary key default uuid_generate_v4(),
  habit_id        uuid not null references habits(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  completed_date  date not null,
  created_at      timestamptz not null default now(),
  unique (habit_id, completed_date)
);

create index if not exists habit_logs_habit_id_idx on habit_logs(habit_id);
create index if not exists habit_logs_user_date_idx on habit_logs(user_id, completed_date);

alter table habit_logs enable row level security;

drop policy if exists "Users can CRUD own habit logs" on habit_logs;
create policy "Users can CRUD own habit logs"
  on habit_logs for all using (auth.uid() = user_id);

-- =====================================================
-- GOALS
-- =====================================================
create table if not exists goals (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  title        text not null,
  description  text,
  status       text not null default 'active' check (status in ('active','completed','paused')),
  progress     integer not null default 0 check (progress >= 0 and progress <= 100),
  target_date  date,
  color        text not null default '#8b5cf6',
  position     integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists goals_user_id_idx on goals(user_id);
create index if not exists goals_status_idx on goals(status);

alter table goals enable row level security;

drop policy if exists "Users can CRUD own goals" on goals;
create policy "Users can CRUD own goals"
  on goals for all using (auth.uid() = user_id);

-- =====================================================
-- MILESTONES
-- =====================================================
create table if not exists milestones (
  id            uuid primary key default uuid_generate_v4(),
  goal_id       uuid not null references goals(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  title         text not null,
  is_completed  boolean not null default false,
  due_date      date,
  position      integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists milestones_goal_id_idx on milestones(goal_id);

alter table milestones enable row level security;

drop policy if exists "Users can CRUD own milestones" on milestones;
create policy "Users can CRUD own milestones"
  on milestones for all using (auth.uid() = user_id);

-- =====================================================
-- UPDATED_AT TRIGGER (apply to all tables)
-- =====================================================
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_tasks_updated_at on tasks;
create trigger update_tasks_updated_at before update on tasks
  for each row execute function update_updated_at_column();

drop trigger if exists update_habits_updated_at on habits;
create trigger update_habits_updated_at before update on habits
  for each row execute function update_updated_at_column();

drop trigger if exists update_goals_updated_at on goals;
create trigger update_goals_updated_at before update on goals
  for each row execute function update_updated_at_column();

drop trigger if exists update_milestones_updated_at on milestones;
create trigger update_milestones_updated_at before update on milestones
  for each row execute function update_updated_at_column();
-- Safe to rerun. Preserves existing rows and all tasks/finance records.
create table if not exists public.user_kv (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.user_kv enable row level security;
drop policy if exists "Users can CRUD own kv" on public.user_kv;
create policy "Users can CRUD own kv" on public.user_kv
  for all to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
grant select, insert, update, delete on public.user_kv to authenticated;

-- For Realtime subscriptions on existing installations, also run
-- supabase/migrations/20261012_user_kv.sql.
