begin;

alter table public.edi_partner_teams
  add column public_listed boolean not null default false,
  add column availability text not null default 'available'
    check (availability in ('available', 'busy', 'on_leave'));

alter table public.edi_partner_accounts
  add column setup_passcode_hash text unique,
  add column setup_passcode_expires_at timestamptz,
  add column setup_failed_attempts integer not null default 0
    check (setup_failed_attempts between 0 and 5),
  add constraint edi_partner_setup_expiry_paired
    check ((setup_passcode_hash is null) = (setup_passcode_expires_at is null));

create function public.edi_issue_editor_setup(p_application uuid, p_hash text)
returns text language plpgsql security invoker set search_path = '' as $$
declare login_name text;
begin
  if p_hash is null or p_hash !~ '^[a-f0-9]{64}$' then raise exception 'Invalid setup code'; end if;
  update public.edi_partner_accounts a set setup_passcode_hash = p_hash,
    setup_passcode_expires_at = now() + interval '24 hours', setup_failed_attempts = 0
  from public.edi_partner_applications r
  where r.id = p_application and r.status = 'approved' and a.partner_team_id = r.partner_team_id
    and lower(a.email) = lower(r.email) and a.username is not null and a.auth_user_id is null
  returning a.username into login_name;
  return login_name;
exception when unique_violation then
  raise exception 'Setup passcode collision' using errcode = 'P0002';
end;
$$;

create function public.edi_staff_approve_and_publish_editor(
  p_id uuid, p_team uuid, p_slug text, p_note text, p_actor uuid, p_role text, p_hash text
) returns table(team_id uuid, username text)
language plpgsql security invoker set search_path = '' as $$
declare approved_team uuid;
declare login_name text;
begin
  select review.team_id, review.username into approved_team, login_name
  from public.edi_staff_review_application(p_id, true, p_team, p_slug, p_note, p_actor, p_role) review;
  if approved_team is null or public.edi_issue_editor_setup(p_id, p_hash) is null then
    raise exception 'Could not create editor setup';
  end if;
  update public.edi_partner_teams set public_listed = true where id = approved_team;
  return query select approved_team, login_name;
end;
$$;

create function public.edi_consume_editor_setup(p_email text, p_user uuid, p_hash text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare candidate public.edi_partner_accounts;
begin
  select * into candidate from public.edi_partner_accounts
  where lower(email) = lower(p_email) and auth_user_id is null for update;
  if not found or candidate.setup_passcode_hash is null or candidate.setup_passcode_expires_at <= now()
    or candidate.setup_failed_attempts >= 5 then return false; end if;
  if candidate.setup_passcode_hash is distinct from p_hash then
    update public.edi_partner_accounts set setup_failed_attempts = setup_failed_attempts + 1 where id = candidate.id;
    return false;
  end if;
  update public.edi_partner_accounts set auth_user_id = p_user, setup_passcode_hash = null,
    setup_passcode_expires_at = null, setup_failed_attempts = 0 where id = candidate.id;
  return true;
end;
$$;

create function public.edi_staff_set_studio_availability(p_team uuid, p_value text, p_actor uuid, p_role text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  update public.edi_partner_teams set availability = p_value where id = p_team and status = 'active';
  if not found then return false; end if;
  insert into public.edi_admin_audit(actor_id, actor_role, action, subject_id)
    values (p_actor, p_role, 'studio_' || p_value, p_team);
  return true;
end;
$$;

create function public.edi_quick_assign_sample(p_sample uuid, p_actor uuid)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare sample public.edi_sample_requests;
declare team uuid;
begin
  select * into sample from public.edi_sample_requests where id = p_sample for update;
  if not found or sample.status <> 'requested' or sample.assigned_team_id is not null then return null; end if;
  select t.id into team from public.edi_partner_teams t
    where t.status = 'active' and t.availability = 'available'
      and exists (select 1 from public.edi_partner_accounts a where a.partner_team_id = t.id and a.auth_user_id is not null)
    order by (t.id = sample.requested_team_id) desc nulls last,
      (select count(*) from public.edi_sample_requests r where r.assigned_team_id = t.id
         and r.status in ('assigned', 'changes_requested', 'team_delivered')), t.id
    limit 1 for update of t;
  if team is null then return null; end if;
  update public.edi_sample_requests
    set assigned_team_id = team, status = 'assigned', assigned_at = now() where id = p_sample;
  insert into public.edi_admin_audit(actor_id, actor_role, action, subject_id)
    values (p_actor, 'admin', 'sample_quick_assigned', p_sample);
  return team;
end;
$$;

revoke all on function public.edi_issue_editor_setup(uuid,text),
  public.edi_staff_approve_and_publish_editor(uuid,uuid,text,text,uuid,text,text),
  public.edi_consume_editor_setup(text,uuid,text),
  public.edi_staff_set_studio_availability(uuid,text,uuid,text),
  public.edi_quick_assign_sample(uuid,uuid) from public, anon, authenticated;
grant execute on function public.edi_issue_editor_setup(uuid,text),
  public.edi_staff_approve_and_publish_editor(uuid,uuid,text,text,uuid,text,text),
  public.edi_consume_editor_setup(text,uuid,text),
  public.edi_staff_set_studio_availability(uuid,text,uuid,text),
  public.edi_quick_assign_sample(uuid,uuid) to service_role;

commit;
