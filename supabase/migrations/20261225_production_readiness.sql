-- Khidmat Production-Readiness Upgrade Migration
-- Adds: Verified Hospital Partnerships, Real Blood Bank Inventory, Professional Medical Review,
-- Stronger Identity Verification (OTP + SHA-256 CNIC), Immutable Audit Logs, and SMS/Push Notification Logs.

alter table public.hospitals
  add column if not exists verification_status text not null default 'verified_partner'
    check (verification_status in ('verified_partner', 'pilot', 'pending')),
  add column if not exists accreditation_body text not null default 'SBTA',
  add column if not exists license_number text not null default '',
  add column if not exists blood_bank_phone text not null default '',
  add column if not exists operating_hours text not null default '24/7 Blood Bank',
  add column if not exists verified_at timestamptz default now();

alter table public.profiles
  add column if not exists verification_level text not null default 'unverified'
    check (verification_level in ('unverified', 'phone_verified', 'cnic_verified', 'staff_verified')),
  add column if not exists phone_verified_at timestamptz,
  add column if not exists cnic_last4 text not null default '',
  add column if not exists cnic_hash text not null default '',
  add column if not exists verified_at timestamptz,
  add column if not exists sms_opt_in boolean not null default true,
  add column if not exists push_opt_in boolean not null default false;

alter table public.blood_requests
  add column if not exists clinical_urgency text not null default 'routine'
    check (clinical_urgency in ('routine', 'urgent', 'critical')),
  add column if not exists crossmatch_required boolean not null default true,
  add column if not exists medical_review_notes text not null default '',
  add column if not exists medical_reviewer_id uuid references public.profiles(id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists review_checklist jsonb not null default '{}'::jsonb;

alter table public.donor_offers
  add column if not exists screening_passed boolean not null default false,
  add column if not exists screening_completed_at timestamptz;

create table if not exists public.blood_inventory (
  id uuid primary key default gen_random_uuid(),
  hospital_id text not null references public.hospitals(id) on delete cascade,
  blood_group text not null check (blood_group in ('A+','A-','B+','B-','O+','O-','AB+','AB-')),
  component text not null default 'Red cells' check (component in ('Red cells','Platelets','Plasma','Whole blood')),
  units_available int not null default 0 check (units_available >= 0 and units_available <= 500),
  min_threshold int not null default 4 check (min_threshold >= 1 and min_threshold <= 50),
  source text not null default 'manual' check (source in ('manual','api_sync','donation_recorded')),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null,
  unique (hospital_id, blood_group, component)
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text not null default 'system',
  action text not null,
  target_table text not null,
  target_id text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  channel text not null check (channel in ('in_app', 'push', 'sms')),
  event_type text not null,
  title text not null,
  body text not null,
  delivery_status text not null default 'delivered'
    check (delivery_status in ('queued', 'delivered', 'simulated_sandbox', 'failed')),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_blood_requests_hospital on public.blood_requests (hospital_id);
create index if not exists idx_blood_requests_reviewer on public.blood_requests (medical_reviewer_id);
create index if not exists idx_blood_inventory_hospital on public.blood_inventory (hospital_id, blood_group);
create index if not exists idx_blood_inventory_updated_by on public.blood_inventory (updated_by);
create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_actor on public.audit_logs (actor_id);
create index if not exists idx_notification_logs_user_created on public.notification_logs (user_id, created_at desc);
create index if not exists idx_notification_logs_unread on public.notification_logs (user_id) where read_at is null;

alter table public.blood_inventory enable row level security;
alter table public.audit_logs enable row level security;
alter table public.notification_logs enable row level security;

drop policy if exists bi_read_all on public.blood_inventory;
create policy bi_read_all on public.blood_inventory
  for select to anon, authenticated using (true);

drop policy if exists al_read_staff on public.audit_logs;
create policy al_read_staff on public.audit_logs
  for select to authenticated
  using ((select public.my_role()) = 'blood_bank');

drop policy if exists nl_read_own on public.notification_logs;
create policy nl_read_own on public.notification_logs
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.my_role()) = 'blood_bank');

drop policy if exists nl_update_own on public.notification_logs;
create policy nl_update_own on public.notification_logs
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select on table public.blood_inventory to anon, authenticated;
grant select on table public.audit_logs to authenticated;
grant select, update on table public.notification_logs to authenticated;
