grant select, insert, update on public.workspace_snapshots to authenticated;

create policy "owner can insert workspace"
on public.workspace_snapshots for insert to authenticated
with check ((select auth.uid()) = owner_id);

create policy "owner can update workspace"
on public.workspace_snapshots for update to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

alter function public.save_workspace_snapshot(bigint, jsonb) security invoker;
