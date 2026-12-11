-- Isolated from the paid-first order tables. All access is via server routes.
begin;

create table public.edi_workset_billing (
  owner_id uuid primary key references auth.users(id),
  mode text not null check (mode = 'invoice'),
  terms_days integer not null check (terms_days between 1 and 90)
);

create table public.edi_workset_invoices (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity unique,
  owner_id uuid not null references auth.users(id),
  total_cents integer not null check (total_cents > 0),
  due_on date not null,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.edi_worksets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id),
  contact_email text not null,
  team_id uuid references public.edi_partner_teams(id),
  title text not null,
  file_link text not null,
  notes text not null default '',
  items jsonb not null,
  total_cents integer not null check (total_cents between 1 and 1000000),
  due_at timestamptz,
  status text not null default 'received'
    check (status in ('received','editing','quality_check','preview_ready','cancelled')),
  billing_mode text not null default 'preview' check (billing_mode in ('preview','invoice')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid','invoiced')),
  invoice_id uuid references public.edi_workset_invoices(id),
  checkout_key uuid,
  stripe_session_id text unique,
  stripe_payment_id text unique,
  paid_at timestamptz,
  assets jsonb not null default '[]',
  asset_versions jsonb not null default '[]',
  activity jsonb not null default '[]',
  revision integer not null default 0,
  customer_revisions integer not null default 0 check (customer_revisions between 0 and 1),
  version integer not null default 0,
  created_at timestamptz not null default now()
);

create unique index edi_worksets_one_open_preview
  on public.edi_worksets (owner_id)
  where billing_mode = 'preview' and payment_status = 'unpaid' and status <> 'cancelled';
create index edi_worksets_owner on public.edi_worksets (owner_id, created_at desc);
create index edi_worksets_team on public.edi_worksets (team_id, created_at desc);

alter table public.edi_worksets enable row level security;
alter table public.edi_workset_billing enable row level security;
alter table public.edi_workset_invoices enable row level security;
revoke all on public.edi_worksets, public.edi_workset_billing, public.edi_workset_invoices from anon, authenticated;
grant select, insert, update on public.edi_worksets, public.edi_workset_billing, public.edi_workset_invoices to service_role;
grant usage, select on sequence public.edi_workset_invoices_number_seq to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('edi-workset-originals','edi-workset-originals',false,26214400,array['image/jpeg','image/png','image/webp']),
  ('edi-workset-previews','edi-workset-previews',false,2097152,array['image/webp']);

-- Protect these buckets even if the shared project has permissive storage policies.
create policy edi_worksets_no_direct_storage
  on storage.objects as restrictive for all to anon, authenticated
  using (bucket_id not in ('edi-workset-originals','edi-workset-previews'))
  with check (bucket_id not in ('edi-workset-originals','edi-workset-previews'));

-- Consolidate ready, unbilled worksets for a single approved account atomically.
create function public.edi_issue_workset_invoice(p_owner uuid, p_ids uuid[])
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  v_days integer;
  v_total integer;
  v_count integer;
  v_invoice uuid;
begin
  if cardinality(p_ids) is null or cardinality(p_ids) not between 1 and 100 then
    raise exception 'Select 1 to 100 worksets';
  end if;
  select terms_days into v_days from public.edi_workset_billing where owner_id = p_owner;
  if not found then raise exception 'Invoicing is unavailable'; end if;

  select count(*), coalesce(sum(total_cents),0) into v_count,v_total
  from (
    select total_cents from public.edi_worksets
    where id = any(p_ids) and owner_id = p_owner and billing_mode = 'invoice'
      and status = 'preview_ready' and payment_status = 'unpaid' and invoice_id is null
    order by id for update
  ) locked;
  if v_count <> cardinality(p_ids) then raise exception 'Selection contains ineligible worksets'; end if;

  insert into public.edi_workset_invoices(owner_id,total_cents,due_on)
    values (p_owner,v_total,current_date + v_days) returning id into v_invoice;
  update public.edi_worksets
    set invoice_id = v_invoice, payment_status = 'invoiced', version = version + 1
    where id = any(p_ids);
  return v_invoice;
end;
$$;
revoke all on function public.edi_issue_workset_invoice(uuid,uuid[]) from public, anon, authenticated;
grant execute on function public.edi_issue_workset_invoice(uuid,uuid[]) to service_role;

create function public.edi_settle_workset_invoice(p_invoice uuid)
returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare v_paid timestamptz := now();
begin
  update public.edi_workset_invoices set paid_at = v_paid
    where id = p_invoice and paid_at is null;
  if not found then return false; end if;
  update public.edi_worksets set payment_status = 'paid', paid_at = v_paid, version = version + 1
    where invoice_id = p_invoice and payment_status = 'invoiced';
  return true;
end;
$$;
revoke all on function public.edi_settle_workset_invoice(uuid) from public, anon, authenticated;
grant execute on function public.edi_settle_workset_invoice(uuid) to service_role;

commit;
