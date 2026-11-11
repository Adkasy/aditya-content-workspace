create table public.workspace_snapshots (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  snapshot jsonb not null,
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.workspace_snapshots enable row level security;
revoke all on public.workspace_snapshots from anon, authenticated;
grant select, insert, update on public.workspace_snapshots to authenticated;

create policy "owner can read workspace"
on public.workspace_snapshots for select to authenticated
using ((select auth.uid()) = owner_id);

create policy "owner can insert workspace"
on public.workspace_snapshots for insert to authenticated
with check ((select auth.uid()) = owner_id);

create policy "owner can update workspace"
on public.workspace_snapshots for update to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create function public.save_workspace_snapshot(
  expected_revision bigint,
  new_snapshot jsonb
) returns bigint
language plpgsql security invoker set search_path = ''
as $$
declare
  next_revision bigint;
  current_owner uuid := (select auth.uid());
begin
  if current_owner is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if jsonb_typeof(new_snapshot) <> 'object'
     or jsonb_typeof(new_snapshot -> 'ideas') <> 'array'
     or jsonb_typeof(new_snapshot -> 'contents') <> 'array'
     or new_snapshot ->> 'schemaVersion' <> '1' then
    raise exception 'Invalid workspace snapshot' using errcode = '22023';
  end if;
  if pg_catalog.pg_column_size(new_snapshot) > 20 * 1024 * 1024 then
    raise exception 'Workspace snapshot exceeds 20 MB' using errcode = '22023';
  end if;

  if expected_revision = 0 then
    insert into public.workspace_snapshots (owner_id, snapshot)
    values (current_owner, new_snapshot)
    on conflict (owner_id) do nothing
    returning revision into next_revision;
    if next_revision is not null then return next_revision; end if;
  end if;

  update public.workspace_snapshots
  set snapshot = new_snapshot, revision = revision + 1, updated_at = now()
  where owner_id = current_owner and revision = expected_revision
  returning revision into next_revision;

  if next_revision is null then
    raise exception 'Workspace changed on another device. Export a backup and reload before editing.'
      using errcode = '40001';
  end if;
  return next_revision;
end;
$$;

revoke all on function public.save_workspace_snapshot(bigint, jsonb) from public, anon;
grant execute on function public.save_workspace_snapshot(bigint, jsonb) to authenticated;
