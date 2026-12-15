-- Vault cloud sync schema. Run once in the Supabase SQL editor.
-- Each row is one resource, stored as JSON. Row Level Security keeps every user's rows private.

create table if not exists public.resources (
  user_id     uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id          text        not null,
  data        jsonb       not null,
  updated_at  bigint      not null,              -- client time of the edit (ms), used for last-write-wins
  deleted     boolean     not null default false, -- soft delete so deletions reach other devices
  synced_at   timestamptz not null default clock_timestamp(), -- server time, used to pull changes
  primary key (user_id, id)
);

create index if not exists resources_user_synced_idx on public.resources (user_id, synced_at);

alter table public.resources enable row level security;

drop policy if exists "read own resources" on public.resources;
create policy "read own resources" on public.resources
  for select using (auth.uid() = user_id);

drop policy if exists "insert own resources" on public.resources;
create policy "insert own resources" on public.resources
  for insert with check (auth.uid() = user_id);

drop policy if exists "update own resources" on public.resources;
create policy "update own resources" on public.resources
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Stamp server time on every write, and ignore a stale write from a device that was offline
-- (last-write-wins by the client's updated_at).
create or replace function public.resources_before_write() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null;
  end if;
  new.synced_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists resources_before_write on public.resources;
create trigger resources_before_write
  before insert or update on public.resources
  for each row execute function public.resources_before_write();
