-- The app now uses the private-link workspace in app_private.shared_workspaces.
-- Archive the legacy row outside this repository before applying this migration.
drop function public.save_workspace_snapshot(bigint, jsonb);
drop table public.workspace_snapshots;
