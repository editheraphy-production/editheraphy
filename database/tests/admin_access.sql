-- Run on a disposable database after applying the migrations.
begin;

insert into auth.users (id) values
  ('f9000000-0000-4000-8000-000000000001'),
  ('f9000000-0000-4000-8000-000000000002'),
  ('f9000000-0000-4000-8000-000000000003');

insert into public.edi_partner_teams (id, slug, display_name)
values ('f9000000-0000-4000-8001-000000000001', 'test-review-workspace', 'Test Review Studio');

insert into public.edi_worksets (id, owner_id, team_id, contact_email, title, file_link, items, total_cents, status, assets)
values (
  'f9000000-0000-4000-8002-000000000001', 'f9000000-0000-4000-8000-000000000003',
  'f9000000-0000-4000-8001-000000000001', 'photographer@example.test', 'Test workset',
  'https://example.test', '[]', 500, 'quality_check', '[{"id":"fixture","preview":"preview.jpg"}]'
);

set local role service_role;
select public.edi_staff_access('f9000000-0000-4000-8000-000000000001', 'reviewer', null);
select public.edi_staff_access('f9000000-0000-4000-8000-000000000002', 'admin', null);
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'f9000000-0000-4000-8000-000000000001', true);
do $$
begin
  if (select array_agg(role) from public.edi_staff_accounts) is distinct from array['reviewer'] then
    raise exception 'Reviewer should see only their own staff membership';
  end if;
  if has_table_privilege('public.edi_admin_audit', 'select') or
     has_table_privilege('public.edi_workset_invoices', 'select') or
     has_function_privilege('public.edi_staff_access(uuid,text,uuid)', 'execute') or
     has_function_privilege('public.edi_staff_review_workset(uuid,integer,boolean,text,uuid,text)', 'execute') or
     has_function_privilege('public.edi_staff_billing(text,uuid,uuid,integer,uuid[],uuid)', 'execute') then
    raise exception 'Authenticated staff must use authorized server routes for admin actions';
  end if;
end;
$$;
select set_config('request.jwt.claim.sub', 'f9000000-0000-4000-8000-000000000003', true);
do $$
begin
  if exists (select from public.edi_staff_accounts) then
    raise exception 'Photographer can see staff membership';
  end if;
end;
$$;
reset role;

set local role service_role;
do $$
declare
  workset_id constant uuid := 'f9000000-0000-4000-8002-000000000001';
  reviewer_id constant uuid := 'f9000000-0000-4000-8000-000000000001';
  reviewed public.edi_worksets;
begin
  select * into reviewed from public.edi_staff_review_workset(
    workset_id, 0, true, 'Correct perspective', reviewer_id, 'reviewer'
  );
  if not found or reviewed.status <> 'editing' or reviewed.revision <> 1 or
     reviewed.assets <> '[]'::jsonb or jsonb_array_length(reviewed.asset_versions) <> 1 then
    raise exception 'Returning work did not archive the submitted assets and start a new revision';
  end if;
  if exists (select from public.edi_staff_review_workset(workset_id, 0, false, null, reviewer_id, 'reviewer')) then
    raise exception 'Stale review decision succeeded';
  end if;
  if (select count(*) from public.edi_admin_audit
      where actor_id = reviewer_id and subject_id = workset_id and action = 'workset_returned') <> 1 then
    raise exception 'Audit row is missing or duplicated';
  end if;
  if has_table_privilege('public.edi_admin_audit', 'update, delete, truncate') then
    raise exception 'Audit history must be append-only for the service role';
  end if;
end;
$$;

rollback;
