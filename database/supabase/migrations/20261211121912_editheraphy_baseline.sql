-- Baseline for the standalone website. Runs before the preview-first worksets migration.
begin;

create schema edi_private;
revoke all on schema edi_private from public;
grant usage on schema edi_private to authenticated;

create table public.edi_partner_teams (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  display_name text not null,
  logo_url text,
  instagram_url text,
  facebook_url text,
  bio text,
  specialties text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'paused')),
  created_at timestamptz not null default now()
);

create table public.edi_partner_accounts (
  id uuid primary key default gen_random_uuid(),
  partner_team_id uuid not null references public.edi_partner_teams(id),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  role text not null default 'editor' check (role = 'editor'),
  email text not null,
  display_name text,
  created_at timestamptz not null default now()
);
create unique index edi_partner_accounts_email on public.edi_partner_accounts (lower(email));

-- A single sequence supplies both pre-match sample codes and new client codes.
create sequence edi_private.client_codes;
create function public.edi_generate_client_code()
returns text language sql volatile security invoker set search_path = ''
as $$ select 'EDI-' || nextval('edi_private.client_codes'::regclass)::text $$;
revoke all on function public.edi_generate_client_code() from public, anon, authenticated;
grant execute on function public.edi_generate_client_code() to service_role;
grant usage on schema edi_private to service_role;
grant usage on sequence edi_private.client_codes to service_role;

create table public.edi_partner_clients (
  id uuid primary key default gen_random_uuid(),
  partner_team_id uuid references public.edi_partner_teams(id),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  client_type text not null default 'photographer' check (client_type = 'photographer'),
  code_name text not null unique default public.edi_generate_client_code(),
  business_name text not null,
  contact_email text,
  default_style_preset text,
  notes text,
  created_at timestamptz not null default now()
);
create index edi_partner_clients_team on public.edi_partner_clients (partner_team_id);
create index edi_partner_clients_email on public.edi_partner_clients (lower(contact_email));

create table public.edi_clients (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.edi_partner_applications (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid references auth.users(id) on delete set null,
  partner_team_id uuid references public.edi_partner_teams(id),
  team_name text not null,
  contact_name text not null,
  email text not null,
  phone text,
  portfolio_link text not null,
  team_size text not null,
  experience_years text not null,
  message text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index edi_partner_applications_open_email
  on public.edi_partner_applications (lower(email)) where status = 'pending';

create table public.edi_sample_requests (
  id uuid primary key default gen_random_uuid(),
  public_token uuid not null unique default gen_random_uuid(),
  client_code text not null unique default public.edi_generate_client_code(),
  auth_user_id uuid references auth.users(id) on delete set null,
  requested_team_id uuid references public.edi_partner_teams(id),
  assigned_team_id uuid references public.edi_partner_teams(id),
  partner_client_id uuid references public.edi_partner_clients(id),
  photographer_name text not null,
  photographer_email text not null,
  business_name text,
  phone text,
  weekly_volume text,
  file_link text not null,
  services text[] not null,
  style_notes text,
  status text not null default 'requested'
    check (status in ('requested','assigned','team_delivered','sent_to_client','approved','changes_requested','declined','cancelled')),
  team_delivery_link text,
  team_notes text,
  client_feedback text,
  delivered_link text,
  admin_notes text,
  attribution jsonb not null default '{}',
  source_path text,
  client_ip_hash text,
  assigned_at timestamptz,
  team_delivered_at timestamptz,
  sent_to_client_at timestamptz,
  login_link_sent_at timestamptz,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index edi_sample_requests_team on public.edi_sample_requests (assigned_team_id, created_at desc);
create index edi_sample_requests_ip on public.edi_sample_requests (client_ip_hash, created_at desc);

create table public.edi_team_messages (
  id uuid primary key default gen_random_uuid(),
  partner_team_id uuid not null references public.edi_partner_teams(id),
  partner_client_id uuid not null references public.edi_partner_clients(id),
  sender_user_id uuid references auth.users(id) on delete set null,
  sender text not null check (sender in ('team', 'client')),
  body text not null,
  redacted boolean not null default false,
  read_by_team_at timestamptz,
  read_by_client_at timestamptz,
  created_at timestamptz not null default now()
);
create index edi_team_messages_thread on public.edi_team_messages (partner_team_id, partner_client_id, created_at desc);

create table public.edi_orders (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.edi_clients(id) on delete set null,
  assigned_team_id uuid references public.edi_partner_teams(id),
  partner_client_id uuid references public.edi_partner_clients(id),
  client_email text not null,
  client_name text not null,
  file_link text not null,
  special_notes text,
  status text not null default 'pending_payment'
    check (status in ('pending_payment','paid','in_progress','quality_check','delivered','cancelled')),
  rush_delivery boolean not null default false,
  evening_window boolean not null default false,
  subtotal_cents integer not null check (subtotal_cents >= 0),
  rush_surcharge_cents integer not null default 0 check (rush_surcharge_cents >= 0),
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'usd',
  stripe_session_id text unique,
  stripe_payment_intent text unique,
  paypal_order_id text unique,
  paypal_capture_id text unique,
  delivery_assets text[],
  delivery_link text,
  delivery_notes text,
  team_delivery_link text,
  team_notes text,
  paid_at timestamptz,
  delivered_at timestamptz,
  team_delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index edi_orders_team on public.edi_orders (assigned_team_id, created_at desc);

create table public.edi_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.edi_orders(id) on delete cascade,
  service_type text not null,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  subtotal_cents integer generated always as (quantity * unit_price_cents) stored
);
create index edi_order_items_order on public.edi_order_items (order_id);

create table public.edi_order_processing_batches (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.edi_orders(id) on delete cascade,
  status text not null default 'queued',
  total_items integer not null check (total_items > 0),
  completed_items integer not null default 0 check (completed_items >= 0),
  created_at timestamptz not null default now()
);
create index edi_order_processing_batches_order on public.edi_order_processing_batches (order_id, created_at desc);

create table public.edi_order_batch_items (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.edi_order_processing_batches(id) on delete cascade,
  edit_type text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
create index edi_order_batch_items_batch on public.edi_order_batch_items (batch_id);

create table public.edi_partner_ai_requests (
  id uuid primary key default gen_random_uuid(),
  partner_team_id uuid not null references public.edi_partner_teams(id),
  partner_client_id uuid references public.edi_partner_clients(id),
  drive_link text,
  requested_edit_types text[] not null,
  custom_instructions text,
  ai_review_notes jsonb,
  status text not null default 'awaiting_ai_implementation'
    check (status in ('awaiting_ai_implementation','analyzing','ready_for_review','completed','cancelled')),
  submitted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index edi_partner_ai_requests_team on public.edi_partner_ai_requests (partner_team_id, created_at desc);
create index edi_partner_ai_requests_client on public.edi_partner_ai_requests (partner_client_id, created_at desc);

create table public.edi_client_ai_allowance (
  id uuid primary key default gen_random_uuid(),
  partner_team_id uuid not null references public.edi_partner_teams(id),
  partner_client_id uuid not null references public.edi_partner_clients(id),
  free_images_used integer not null default 0 check (free_images_used >= 0),
  free_image_cap integer not null default 0 check (free_image_cap >= 0),
  cycle_started_at timestamptz not null default now()
);
create index edi_client_ai_allowance_client on public.edi_client_ai_allowance (partner_client_id);

create table public.edi_partner_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  partner_team_id uuid not null references public.edi_partner_teams(id),
  partner_client_id uuid references public.edi_partner_clients(id),
  delta_cents integer not null,
  reason text not null check (reason in ('referral_grant','client_free_tier','ai_usage_debit','admin_adjustment')),
  balance_after_cents integer not null,
  notes text,
  created_at timestamptz not null default now()
);
create index edi_partner_credit_ledger_team on public.edi_partner_credit_ledger (partner_team_id, created_at desc);

create table public.edi_invoice_requests (
  id uuid primary key default gen_random_uuid(),
  partner_team_id uuid not null references public.edi_partner_teams(id),
  requested_by uuid references auth.users(id) on delete set null,
  services_summary text not null,
  amount_estimate_cents integer check (amount_estimate_cents >= 0),
  status text not null default 'requested' check (status in ('requested','in_progress','sent','paid')),
  notes text,
  created_at timestamptz not null default now()
);
create index edi_invoice_requests_team on public.edi_invoice_requests (partner_team_id, created_at desc);

create table public.edi_ai_review_cycles (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.edi_orders(id) on delete cascade,
  partner_team_id uuid not null references public.edi_partner_teams(id),
  ai_request_id uuid references public.edi_partner_ai_requests(id) on delete cascade,
  round_number integer not null default 1 check (round_number > 0),
  ai_suggestions jsonb not null default '[]',
  editor_response text check (editor_response in ('accepted','fixed_resubmitted','ai_autofix_requested')),
  status text not null default 'awaiting_ai_implementation'
    check (status in ('awaiting_ai_implementation','open','in_review','complete')),
  created_at timestamptz not null default now(),
  check (num_nonnulls(order_id, ai_request_id) = 1)
);
create index edi_ai_review_cycles_team on public.edi_ai_review_cycles (partner_team_id, created_at desc);
create unique index edi_ai_review_cycles_order_round on public.edi_ai_review_cycles (order_id, round_number) where order_id is not null;
create unique index edi_ai_review_cycles_request_round on public.edi_ai_review_cycles (ai_request_id, round_number) where ai_request_id is not null;

create table public.edi_ai_workflow_runs (
  id uuid primary key default gen_random_uuid(),
  ai_request_id uuid not null references public.edi_partner_ai_requests(id),
  partner_team_id uuid not null references public.edi_partner_teams(id),
  service_type text not null,
  source_kind text not null,
  source_location text,
  removal_instructions text not null,
  client_style_profile jsonb not null default '{}',
  delivery_format jsonb not null,
  template_version text not null,
  provider text not null,
  model text not null,
  generation_parameters jsonb not null default '{}',
  compiled_prompt text not null,
  status text not null,
  approving_editor uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);
create index edi_ai_workflow_runs_team on public.edi_ai_workflow_runs (partner_team_id, created_at desc);

create table public.edi_ai_workflow_inputs (
  id uuid primary key default gen_random_uuid(),
  workflow_run_id uuid not null references public.edi_ai_workflow_runs(id) on delete cascade,
  source_file_id text not null,
  source_file_name text not null,
  checksum_sha256 text not null,
  mime_type text not null,
  width integer,
  height integer,
  byte_size bigint not null check (byte_size > 0),
  storage_path text not null,
  created_at timestamptz not null default now(),
  unique (workflow_run_id, source_file_id)
);

create table public.edi_ai_edit_jobs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.edi_orders(id) on delete set null,
  workflow_run_id uuid references public.edi_ai_workflow_runs(id) on delete cascade,
  workflow_input_id uuid references public.edi_ai_workflow_inputs(id) on delete cascade,
  edit_type text not null,
  status text not null default 'pending',
  prompt text not null,
  input_storage_path text,
  output_storage_path text,
  delivery_storage_path text,
  bfl_request_id text,
  nvidia_request_id text,
  cost_cents integer,
  error text,
  provider text not null default 'bfl',
  triggered_by text not null default 'admin_manual',
  idempotency_key text,
  template_version text,
  model text,
  generation_parameters jsonb,
  attempt_count integer not null default 0,
  next_attempt_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  review_notes text,
  editor_verdict text,
  failure_tags text[] not null default '{}',
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workflow_run_id, workflow_input_id)
);
create index edi_ai_edit_jobs_order on public.edi_ai_edit_jobs (order_id, created_at desc);
create index edi_ai_edit_jobs_idempotency on public.edi_ai_edit_jobs (workflow_run_id, idempotency_key);

create table public.edi_demo_edit_jobs (
  id uuid primary key default gen_random_uuid(),
  edit_type text not null,
  status text not null default 'pending',
  prompt text not null,
  input_storage_path text,
  output_storage_path text,
  bfl_request_id text,
  client_ip_hash text not null,
  cost_cents integer,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index edi_demo_edit_jobs_ip on public.edi_demo_edit_jobs (client_ip_hash, created_at desc);

create table public.edi_portfolio_items (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  before_image_url text not null,
  after_image_url text not null,
  caption text,
  sort_order integer not null default 0,
  is_published boolean not null default false
);

create table public.edi_property_listings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  address_line text,
  city text not null,
  state text,
  country text not null,
  price_display text,
  beds numeric,
  baths numeric,
  sqft numeric,
  description text,
  hero_image_url text,
  contact_email text not null,
  contact_phone text,
  status text not null default 'draft' check (status in ('draft','published','sold','archived')),
  published_at timestamptz
);
create table public.edi_property_listing_media (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.edi_property_listings(id) on delete cascade,
  media_type text not null,
  url text not null,
  caption text,
  sort_order integer not null default 0,
  is_before_after_pair boolean not null default false
);
create index edi_property_listing_media_listing on public.edi_property_listing_media (listing_id);

create function edi_private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
revoke all on function edi_private.touch_updated_at() from public;
create trigger edi_orders_updated_at before update on public.edi_orders for each row execute function edi_private.touch_updated_at();
create trigger edi_sample_requests_updated_at before update on public.edi_sample_requests for each row execute function edi_private.touch_updated_at();
create trigger edi_ai_edit_jobs_updated_at before update on public.edi_ai_edit_jobs for each row execute function edi_private.touch_updated_at();
create trigger edi_demo_edit_jobs_updated_at before update on public.edi_demo_edit_jobs for each row execute function edi_private.touch_updated_at();

-- Browser access is limited to the panels that query Supabase directly.
-- All remaining reads and writes go through the website's server handlers.
do $$
declare
  relation text;
begin
  foreach relation in array array[
    'edi_partner_teams', 'edi_partner_accounts', 'edi_partner_clients',
    'edi_clients', 'edi_partner_applications', 'edi_sample_requests',
    'edi_team_messages', 'edi_orders', 'edi_order_items',
    'edi_order_processing_batches', 'edi_order_batch_items', 'edi_partner_ai_requests',
    'edi_client_ai_allowance', 'edi_partner_credit_ledger', 'edi_invoice_requests',
    'edi_ai_review_cycles', 'edi_ai_workflow_runs', 'edi_ai_workflow_inputs',
    'edi_ai_edit_jobs', 'edi_demo_edit_jobs', 'edi_portfolio_items',
    'edi_property_listings', 'edi_property_listing_media'
  ]
  loop
    execute format('alter table public.%I enable row level security', relation);
    execute format('revoke all on public.%I from public, anon, authenticated', relation);
    execute format('grant select, insert, update, delete on public.%I to service_role', relation);
  end loop;
end;
$$;

-- Use database memberships so a role or team change takes effect immediately.
create function edi_private.editor_team()
returns uuid language sql stable security definer set search_path = ''
as $$
  select account.partner_team_id
  from public.edi_partner_accounts account
  where account.auth_user_id = (select auth.uid());
$$;

create function edi_private.client_team(p_client uuid)
returns uuid language sql stable security definer set search_path = ''
as $$
  select client.partner_team_id from public.edi_partner_clients client
  where client.id = p_client and client.auth_user_id = (select auth.uid());
$$;

create function edi_private.belongs_to_team(p_client uuid, p_team uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select p_team = (select edi_private.editor_team()) and exists (
    select 1 from public.edi_partner_clients client
    where client.id = p_client and client.partner_team_id = p_team
  );
$$;

create function edi_private.owns_review_subject(p_team uuid, p_order uuid, p_request uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select p_team = (select edi_private.editor_team()) and (
    exists (select 1 from public.edi_orders where id = p_order and assigned_team_id = p_team)
    or exists (select 1 from public.edi_partner_ai_requests where id = p_request and partner_team_id = p_team)
  );
$$;

create function edi_private.my_client_profile()
returns table(id uuid, business_name text, code_name text, default_style_preset text)
language sql stable security definer set search_path = ''
as $$
  select client.id, client.business_name, client.code_name, client.default_style_preset
  from public.edi_partner_clients client
  where client.auth_user_id = (select auth.uid());
$$;

create function public.edi_my_client_profile()
returns table(id uuid, business_name text, code_name text, default_style_preset text)
language sql stable security invoker set search_path = ''
as $$ select * from edi_private.my_client_profile() $$;

revoke all on function edi_private.editor_team(), edi_private.client_team(uuid),
  edi_private.belongs_to_team(uuid, uuid), edi_private.owns_review_subject(uuid, uuid, uuid),
  edi_private.my_client_profile(), public.edi_my_client_profile() from public, anon, authenticated;
grant execute on function edi_private.editor_team(), edi_private.client_team(uuid),
  edi_private.belongs_to_team(uuid, uuid), edi_private.owns_review_subject(uuid, uuid, uuid),
  edi_private.my_client_profile(), public.edi_my_client_profile() to authenticated;

grant select (id, display_name) on public.edi_partner_teams to authenticated;
grant select (id, partner_team_id, code_name, default_style_preset, created_at)
  on public.edi_partner_clients to authenticated;
grant select (id, partner_team_id, partner_client_id, free_images_used, free_image_cap)
  on public.edi_client_ai_allowance to authenticated;
grant select on public.edi_partner_credit_ledger, public.edi_partner_ai_requests,
  public.edi_invoice_requests, public.edi_ai_review_cycles to authenticated;
grant insert (partner_team_id, partner_client_id, drive_link, requested_edit_types, custom_instructions, submitted_by)
  on public.edi_partner_ai_requests to authenticated;
grant insert (partner_team_id, requested_by, services_summary, amount_estimate_cents, notes)
  on public.edi_invoice_requests to authenticated;
grant insert (partner_team_id, order_id, ai_request_id, round_number, editor_response, status),
  update (editor_response, status) on public.edi_ai_review_cycles to authenticated;

create function edi_private.my_matched_team()
returns uuid language sql stable security definer set search_path = ''
as $$
  select partner_team_id from public.edi_partner_clients
  where auth_user_id = (select auth.uid());
$$;
revoke all on function edi_private.my_matched_team() from public, anon, authenticated;
grant execute on function edi_private.my_matched_team() to authenticated;

create policy edi_teams_member on public.edi_partner_teams for select to authenticated
  using (id = (select edi_private.editor_team()) or id = (select edi_private.my_matched_team()));
create policy edi_clients_studio_roster on public.edi_partner_clients for select to authenticated
  using (partner_team_id = (select edi_private.editor_team()));
create policy edi_allowance_studio on public.edi_client_ai_allowance for select to authenticated
  using (partner_team_id = (select edi_private.editor_team()));
create policy edi_credit_studio on public.edi_partner_credit_ledger for select to authenticated
  using (partner_team_id = (select edi_private.editor_team()));

create policy edi_ai_requests_member on public.edi_partner_ai_requests for select to authenticated
  using (partner_team_id = (select edi_private.editor_team())
    or partner_team_id = edi_private.client_team(partner_client_id));
create policy edi_ai_requests_submit on public.edi_partner_ai_requests for insert to authenticated
  with check (submitted_by = (select auth.uid()) and (
    edi_private.belongs_to_team(partner_client_id, partner_team_id)
    or partner_team_id = edi_private.client_team(partner_client_id)
  ));
create policy edi_invoice_requests_studio on public.edi_invoice_requests for select to authenticated
  using (partner_team_id = (select edi_private.editor_team()));
create policy edi_invoice_requests_submit on public.edi_invoice_requests for insert to authenticated
  with check (partner_team_id = (select edi_private.editor_team()) and requested_by = (select auth.uid()));
create policy edi_reviews_studio on public.edi_ai_review_cycles for select to authenticated
  using (partner_team_id = (select edi_private.editor_team()));
create policy edi_reviews_insert on public.edi_ai_review_cycles for insert to authenticated
  with check (status = 'awaiting_ai_implementation' and editor_response = 'fixed_resubmitted'
    and edi_private.owns_review_subject(partner_team_id, order_id, ai_request_id));
create policy edi_reviews_update on public.edi_ai_review_cycles for update to authenticated
  using (partner_team_id = (select edi_private.editor_team()))
  with check (partner_team_id = (select edi_private.editor_team()));

insert into storage.buckets (id, name, public) values
  ('order-uploads', 'order-uploads', false),
  ('ai-edits', 'ai-edits', false),
  ('demo-edits', 'demo-edits', false),
  ('ai-edits-delivered', 'ai-edits-delivered', true);

-- Uploads and reads use server credentials and signed URLs. Only the existing
-- final-delivery links use public object GETs.
create policy edi_service_storage_only
  on storage.objects as restrictive for all to anon, authenticated
  using (bucket_id not in ('order-uploads', 'ai-edits', 'demo-edits', 'ai-edits-delivered'))
  with check (bucket_id not in ('order-uploads', 'ai-edits', 'demo-edits', 'ai-edits-delivered'));

commit;
