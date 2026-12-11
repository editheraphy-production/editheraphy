begin;

alter table public.edi_partner_accounts add column username text unique;

create function public.edi_approve_editor_application(
  p_application_id uuid, p_team_id uuid, p_slug text, p_note text
)
returns table(team_id uuid, username text)
language plpgsql security invoker set search_path = ''
as $$
declare
  application public.edi_partner_applications%rowtype;
  approved_team uuid := p_team_id;
begin
  select * into application from public.edi_partner_applications
    where id = p_application_id for update;
  if not found or application.status <> 'pending' then
    raise exception 'Application is no longer pending' using errcode = 'P0001';
  end if;

  if approved_team is null then
    insert into public.edi_partner_teams (slug, display_name)
    values (p_slug, application.team_name) returning id into approved_team;
  end if;

  insert into public.edi_partner_accounts (partner_team_id, email, display_name, username)
  values (approved_team, lower(application.email), application.contact_name, p_slug);

  update public.edi_partner_applications
  set status = 'approved', reviewed_at = now(), review_note = p_note, partner_team_id = approved_team
  where id = p_application_id;

  return query select approved_team, p_slug;
end;
$$;
revoke all on function public.edi_approve_editor_application(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.edi_approve_editor_application(uuid, uuid, text, text) to service_role;

commit;
