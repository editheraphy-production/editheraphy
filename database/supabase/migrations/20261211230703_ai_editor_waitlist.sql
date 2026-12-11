begin;

create table public.edi_ai_editor_waitlist (
  email text primary key check (email = lower(btrim(email)) and char_length(email) between 3 and 254),
  created_at timestamptz not null default now()
);

alter table public.edi_ai_editor_waitlist enable row level security;
revoke all on public.edi_ai_editor_waitlist from public, anon, authenticated, service_role;
grant select, insert on public.edi_ai_editor_waitlist to service_role;

commit;
