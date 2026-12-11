begin;

create table public.edi_staff_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'reviewer')),
  created_at timestamptz not null default now()
);
alter table public.edi_staff_accounts enable row level security;
revoke all on public.edi_staff_accounts from public, anon, authenticated;
grant select on public.edi_staff_accounts to authenticated;
grant select, insert, update, delete on public.edi_staff_accounts to service_role;
create policy edi_staff_own_membership on public.edi_staff_accounts for select to authenticated
  using (user_id = (select auth.uid()));

create table public.edi_admin_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_role text not null check (actor_role in ('admin', 'reviewer')),
  action text not null,
  subject_id uuid not null,
  created_at timestamptz not null default now()
);
create index edi_admin_audit_recent on public.edi_admin_audit (created_at desc, id desc);
alter table public.edi_admin_audit enable row level security;
revoke all on public.edi_admin_audit from public, anon, authenticated, service_role;
grant select, insert on public.edi_admin_audit to service_role;

create function public.edi_staff_review_workset(
  p_id uuid, p_version integer, p_return boolean, p_reason text, p_actor uuid, p_role text
) returns setof public.edi_worksets language plpgsql security invoker set search_path = '' as $$
declare
  revised public.edi_worksets;
begin
  if p_return and (p_reason is null or length(btrim(p_reason)) not between 1 and 1000) then
    raise exception 'A review reason is required';
  end if;
  update public.edi_worksets w set
    status = case when p_return then 'editing' else 'preview_ready' end,
    revision = w.revision + case when p_return then 1 else 0 end,
    asset_versions = case when p_return then w.asset_versions || jsonb_build_array(
      jsonb_build_object('revision', w.revision, 'published', false, 'assets', w.assets)
    ) else w.asset_versions end,
    assets = case when p_return then '[]'::jsonb else w.assets end,
    activity = w.activity || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'actor', 'admin', 'event', case when p_return then 'Returned from quality check'
        when w.billing_mode = 'invoice' then 'Ready to download' else 'Preview ready' end,
      'text', case when p_return then btrim(p_reason) else null end, 'at', now()
    ))),
    version = w.version + 1
  where w.id = p_id and w.version = p_version and w.status = 'quality_check'
    and (p_role = 'admin' or p_role = 'reviewer' and w.team_id is not null)
    and (p_return or jsonb_array_length(w.assets) > 0)
  returning w.* into revised;
  if not found then return; end if;
  insert into public.edi_admin_audit(actor_id, actor_role, action, subject_id)
    values (p_actor, p_role, case when p_return then 'workset_returned' else 'workset_approved' end, p_id);
  return next revised;
end;
$$;

create function public.edi_staff_review_application(
  p_id uuid, p_approve boolean, p_team uuid, p_slug text, p_note text, p_actor uuid, p_role text
) returns table(team_id uuid, username text) language plpgsql security invoker set search_path = '' as $$
declare
  assigned_team uuid;
  assigned_username text;
begin
  if p_approve then
    select approved.team_id, approved.username into assigned_team, assigned_username
    from public.edi_approve_editor_application(p_id, p_team, p_slug, p_note) approved;
  else
    update public.edi_partner_applications
      set status = 'rejected', reviewed_at = now(), review_note = p_note
      where id = p_id and status = 'pending';
    if not found then raise exception 'Application is no longer pending'; end if;
  end if;
  insert into public.edi_admin_audit(actor_id, actor_role, action, subject_id)
    values (p_actor, p_role, case when p_approve then 'application_approved' else 'application_rejected' end, p_id);
  return query select assigned_team, assigned_username;
end;
$$;

create function public.edi_staff_billing(
  p_action text, p_actor uuid, p_owner uuid default null, p_terms integer default null,
  p_worksets uuid[] default null, p_invoice uuid default null
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare subject uuid;
begin
  case p_action
    when 'enable_invoice' then
      insert into public.edi_workset_billing(owner_id, mode, terms_days)
      select p_owner, 'invoice', p_terms from public.edi_partner_clients
      where auth_user_id = p_owner and partner_team_id is not null
      on conflict (owner_id) do update set terms_days = excluded.terms_days;
      if not found then raise exception 'Only a matched photographer can be approved for invoices'; end if;
      subject := p_owner;
    when 'issue_invoice' then subject := public.edi_issue_workset_invoice(p_owner, p_worksets);
    when 'settle_invoice' then
      if not public.edi_settle_workset_invoice(p_invoice) then raise exception 'Invoice is missing or already settled'; end if;
      subject := p_invoice;
    else raise exception 'Invalid billing action';
  end case;
  insert into public.edi_admin_audit(actor_id, actor_role, action, subject_id)
    values (p_actor, 'admin', p_action, subject);
  return subject;
end;
$$;

create function public.edi_staff_access(p_user uuid, p_role text, p_actor uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_user = p_actor then raise exception 'A different administrator must change your access'; end if;
  if p_role is null then
    delete from public.edi_staff_accounts where user_id = p_user;
  else
    insert into public.edi_staff_accounts(user_id, role) values (p_user, p_role)
      on conflict (user_id) do update set role = excluded.role;
  end if;
  if not found then return; end if;
  insert into public.edi_admin_audit(actor_id, actor_role, action, subject_id)
    values (p_actor, 'admin', case when p_role is null then 'staff_revoked' else 'staff_' || p_role || '_assigned' end, p_user);
end;
$$;

revoke all on function public.edi_staff_review_workset(uuid,integer,boolean,text,uuid,text),
  public.edi_staff_review_application(uuid,boolean,uuid,text,text,uuid,text),
  public.edi_staff_billing(text,uuid,uuid,integer,uuid[],uuid),
  public.edi_staff_access(uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.edi_staff_review_workset(uuid,integer,boolean,text,uuid,text),
  public.edi_staff_review_application(uuid,boolean,uuid,text,text,uuid,text),
  public.edi_staff_billing(text,uuid,uuid,integer,uuid[],uuid),
  public.edi_staff_access(uuid,text,uuid) to service_role;

commit;
