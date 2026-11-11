create schema app_private;
revoke all on schema app_private from public;

create table app_private.shared_workspaces (
  token_hash bytea primary key,
  snapshot jsonb not null,
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table app_private.shared_workspaces enable row level security;
revoke all on app_private.shared_workspaces from anon, authenticated;

create function public.get_shared_workspace(access_token text)
returns table(snapshot jsonb, revision bigint)
language plpgsql security definer set search_path = ''
as $$
begin
  if access_token !~ '^[A-Za-z0-9_-]{43}$' then return; end if;
  return query
    select w.snapshot, w.revision
    from app_private.shared_workspaces w
    where w.token_hash = pg_catalog.sha256(pg_catalog.convert_to(access_token, 'UTF8'));
end;
$$;

create function public.save_shared_workspace(
  access_token text,
  expected_revision bigint,
  new_snapshot jsonb
) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare next_revision bigint;
begin
  if access_token !~ '^[A-Za-z0-9_-]{43}$' then
    raise exception 'Invalid workspace link' using errcode = '42501';
  end if;
  if jsonb_typeof(new_snapshot) <> 'object'
     or jsonb_typeof(new_snapshot -> 'ideas') <> 'array'
     or jsonb_typeof(new_snapshot -> 'contents') <> 'array'
     or new_snapshot ->> 'schemaVersion' <> '1'
     or pg_catalog.pg_column_size(new_snapshot) > 20 * 1024 * 1024 then
    raise exception 'Invalid or oversized workspace' using errcode = '22023';
  end if;
  update app_private.shared_workspaces
  set snapshot = new_snapshot, revision = revision + 1, updated_at = now()
  where token_hash = pg_catalog.sha256(pg_catalog.convert_to(access_token, 'UTF8'))
    and revision = expected_revision
  returning revision into next_revision;
  if next_revision is null then
    raise exception 'Workspace changed on another device. Export a backup and reload.'
      using errcode = 'P0001';
  end if;
  return next_revision;
end;
$$;

revoke all on function public.get_shared_workspace(text) from public, anon, authenticated;
revoke all on function public.save_shared_workspace(text, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.get_shared_workspace(text) to anon, authenticated;
grant execute on function public.save_shared_workspace(text, bigint, jsonb) to anon, authenticated;
