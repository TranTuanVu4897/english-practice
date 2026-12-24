-- Parent-only backup pilot for the first local milestone.
-- NOT the final normalized learning schema or isolated learner authorization.
-- Review in a development project; create a migration with `supabase migration new`
-- after installing the CLI, rather than applying ad hoc to production.
begin;
create table if not exists public.parent_workspaces (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.parent_workspaces enable row level security;
revoke all on public.parent_workspaces from anon;
grant select, insert, update, delete on public.parent_workspaces to authenticated;
create policy "parent reads own backup" on public.parent_workspaces
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "parent creates own backup" on public.parent_workspaces
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "parent updates own backup" on public.parent_workspaces
  for update to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "parent deletes own backup" on public.parent_workspaces
  for delete to authenticated using ((select auth.uid()) = owner_id);
commit;
