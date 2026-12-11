-- Run after applying migrations in a disposable development database.
begin;

insert into auth.users (id) values
  ('73000000-0000-4000-8000-000000000001'),
  ('73000000-0000-4000-8000-000000000002');

insert into public.edi_partner_applications (id, team_name, contact_name, email, portfolio_link, team_size, experience_years)
values ('73000000-0000-4000-8001-000000000001', 'Fixture Studio', 'Fixture Editor', 'editor@example.test',
  'https://example.test/portfolio', 'solo', 'lt1');

insert into public.edi_partner_teams (id, slug, display_name, availability)
values ('73000000-0000-4000-8002-000000000002', 'busy-fixture', 'Busy Studio', 'busy');
insert into public.edi_partner_accounts (partner_team_id, email, auth_user_id)
values ('73000000-0000-4000-8002-000000000002', 'busy@example.test', '73000000-0000-4000-8000-000000000002');

insert into public.edi_sample_requests
  (id, photographer_name, photographer_email, file_link, services, requested_team_id)
values ('73000000-0000-4000-8003-000000000001', 'Fixture Photographer', 'photographer@example.test',
  'https://example.test/reference', array['hdr_blend'], '73000000-0000-4000-8002-000000000002');

set local role authenticated;
do $$
begin
  if has_function_privilege('public.edi_consume_editor_setup(text,uuid,text)', 'execute') or
     has_function_privilege('public.edi_quick_assign_sample(uuid,uuid)', 'execute') or
     has_function_privilege('public.edi_staff_set_studio_availability(uuid,text,uuid,text)', 'execute') then
    raise exception 'Onboarding and assignment functions must be server-only';
  end if;
end;
$$;
reset role;

set local role service_role;
do $$
declare
  application constant uuid := '73000000-0000-4000-8001-000000000001';
  editor constant uuid := '73000000-0000-4000-8000-000000000001';
  sample constant uuid := '73000000-0000-4000-8003-000000000001';
  issued text := repeat('a', 64);
  replacement text := repeat('b', 64);
  team uuid;
begin
  select result.team_id into team from public.edi_staff_approve_and_publish_editor(
    application, null, 'fixture-studio-code', null, null, 'reviewer', issued
  ) result;
  if not exists (select from public.edi_partner_teams where id = team and public_listed) then
    raise exception 'Approved team was not published';
  end if;
  if public.edi_quick_assign_sample(sample, null) is not null then
    raise exception 'Quick assigned to a busy or unactivated team';
  end if;
  for attempt in 1..5 loop
    if public.edi_consume_editor_setup('editor@example.test', editor, replacement) then
      raise exception 'Accepted an incorrect passcode';
    end if;
  end loop;
  if public.edi_consume_editor_setup('editor@example.test', editor, issued) then
    raise exception 'Did not enforce the attempt limit';
  end if;
  if public.edi_issue_editor_setup(application, replacement) is null then
    raise exception 'Could not rotate a passcode';
  end if;
  if public.edi_consume_editor_setup('stranger@example.test', editor, replacement) or
     not public.edi_consume_editor_setup('editor@example.test', editor, replacement) or
     public.edi_consume_editor_setup('editor@example.test', editor, replacement) then
    raise exception 'Passcode must be tied to one studio email and used once';
  end if;
  if public.edi_quick_assign_sample(sample, null) is distinct from team or
     public.edi_quick_assign_sample(sample, null) is not null then
    raise exception 'Quick assignment must use an available team and assign just once';
  end if;
  if not public.edi_staff_set_studio_availability(team, 'on_leave', null, 'reviewer') then
    raise exception 'Could not change studio availability';
  end if;
end;
$$;

rollback;
