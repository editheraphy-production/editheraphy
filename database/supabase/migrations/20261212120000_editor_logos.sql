alter table public.edi_partner_applications add column logo_url text;

create or replace function public.edi_staff_approve_and_publish_editor(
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
  update public.edi_partner_teams t
  set public_listed = true, logo_url = coalesce(t.logo_url, a.logo_url)
  from public.edi_partner_applications a
  where t.id = approved_team and a.id = p_id;
  return query select approved_team, login_name;
end;
$$;

update public.edi_partner_teams t set public_listed = true
where exists (select 1 from public.edi_partner_applications a
  where a.partner_team_id = t.id and a.status = 'approved');
