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

-- Enable cross-tab/device subscriptions when Supabase Realtime is available.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'user_kv') then
      alter publication supabase_realtime add table public.user_kv;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks') then
      alter publication supabase_realtime add table public.tasks;
    end if;
  end if;
end $$;
