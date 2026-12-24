-- Khidmat Blood Donation: Database Schema, Row Level Security & Atomic RPCs
-- Run this in the Supabase SQL Editor for a fresh project.
-- Turn OFF "Confirm email" in Authentication -> Providers -> Email for demo signups.

create type public.app_role as enum ('donor', 'requester', 'blood_bank');

create sequence public.kh_request_seq start 104;

create table public.hospitals (
  id text primary key,
  name text not null,
  area text not null,
  lat float8 not null,
  lng float8 not null,
  check_in_desk text not null default 'Blood bank reception'
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role public.app_role not null default 'donor',
  full_name text not null default '',
  phone text not null default ''
);

create table public.blood_requests (
  id uuid primary key default gen_random_uuid(),
  code text not null default ('KH-' || nextval('public.kh_request_seq')),
  requester_id uuid default auth.uid() references public.profiles on delete set null,
  hospital_id text not null references public.hospitals,
  blood_group text not null check (blood_group in ('A+','A-','B+','B-','O+','O-','AB+','AB-')),
  component text not null check (component in ('Red cells','Platelets','Plasma','Whole blood')),
  units int not null check (units > 0 and units <= 10),
  needed_by text not null check (needed_by in ('Today','Tomorrow','Within 3 days')),
  status text not null default 'awaiting_review' check (status in ('awaiting_review','published','returned','closed')),
  created_at timestamptz not null default now()
);

create table public.donor_offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.blood_requests on delete cascade,
  donor_id uuid not null default auth.uid() references public.profiles on delete cascade,
  visit_time text not null,
  status text not null default 'pending_confirmation' check (status in ('pending_confirmation','confirmed','reschedule_requested','completed')),
  created_at timestamptz not null default now()
);

create index idx_blood_requests_status on public.blood_requests (status);
create index idx_blood_requests_requester on public.blood_requests (requester_id);
create index idx_donor_offers_request on public.donor_offers (request_id);
create index idx_donor_offers_donor on public.donor_offers (donor_id);

-- Signup trigger: forged 'blood_bank' role coerces to 'donor'
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, full_name, phone)
  values (
    new.id,
    case
      when new.raw_user_meta_data->>'role' in ('donor', 'requester')
        then (new.raw_user_meta_data->>'role')::public.app_role
      else 'donor'::public.app_role
    end,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', '')
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.my_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

-- Row Level Security
alter table public.hospitals enable row level security;
alter table public.profiles enable row level security;
alter table public.blood_requests enable row level security;
alter table public.donor_offers enable row level security;

create policy h_read on public.hospitals
  for select to anon, authenticated using (true);

create policy p_read on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.my_role()) = 'blood_bank');

-- Separate anon & authenticated policies so anon never evaluates my_role()
create policy br_read_public on public.blood_requests
  for select to anon
  using (status = 'published');

create policy br_read_auth on public.blood_requests
  for select to authenticated
  using (
    status = 'published'
    or requester_id = (select auth.uid())
    or (select public.my_role()) = 'blood_bank'
  );

create policy br_insert on public.blood_requests
  for insert to authenticated
  with check (
    requester_id = (select auth.uid())
    and status = 'awaiting_review'
  );

create policy do_read on public.donor_offers
  for select to authenticated
  using (
    donor_id = (select auth.uid())
    or (select public.my_role()) = 'blood_bank'
  );

create policy do_insert on public.donor_offers
  for insert to authenticated
  with check (
    donor_id = (select auth.uid())
    and status = 'pending_confirmation'
    and exists (
      select 1 from public.blood_requests br
      where br.id = request_id and br.status = 'published'
    )
  );

-- Atomic RPCs for blood bank staff & anonymized requester timeline
create function public.review_blood_request(p_request_id uuid, p_action text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.my_role() is distinct from 'blood_bank' then
    raise exception 'Blood bank staff only';
  end if;
  if p_action = 'publish' then
    update public.blood_requests set status = 'published'
    where id = p_request_id and status in ('awaiting_review', 'returned');
  elsif p_action = 'return' then
    update public.blood_requests set status = 'returned'
    where id = p_request_id and status = 'awaiting_review';
  else
    raise exception 'Invalid action';
  end if;
  if not found then
    raise exception 'Request not found or already processed';
  end if;
end $$;

create function public.review_donor_offer(p_offer_id uuid, p_action text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.my_role() is distinct from 'blood_bank' then
    raise exception 'Blood bank staff only';
  end if;
  if p_action = 'confirm' then
    update public.donor_offers set status = 'confirmed'
    where id = p_offer_id and status in ('pending_confirmation', 'reschedule_requested');
  elsif p_action = 'reschedule' then
    update public.donor_offers set status = 'reschedule_requested'
    where id = p_offer_id and status = 'pending_confirmation';
  elsif p_action = 'complete' then
    update public.donor_offers set status = 'completed'
    where id = p_offer_id and status = 'confirmed';
  else
    raise exception 'Invalid action';
  end if;
  if not found then
    raise exception 'Offer not found or invalid state';
  end if;
end $$;

create function public.get_request_progress(p_request_id uuid)
returns table (
  has_offer boolean,
  has_confirmed_visit boolean,
  has_completed_donation boolean
)
language sql stable security definer set search_path = public as $$
  select
    exists(select 1 from public.donor_offers o where o.request_id = br.id),
    exists(select 1 from public.donor_offers o where o.request_id = br.id and o.status in ('confirmed', 'completed')),
    exists(select 1 from public.donor_offers o where o.request_id = br.id and o.status = 'completed')
  from public.blood_requests br
  where br.id = p_request_id
    and (
      br.requester_id = auth.uid()
      or public.my_role() = 'blood_bank'
    )
$$;

-- Explicit grants & revokes
grant usage on schema public to anon, authenticated;
grant usage, select on sequence public.kh_request_seq to authenticated;
grant select on table public.hospitals to anon, authenticated;
grant select on table public.profiles to authenticated;
grant select on table public.blood_requests to anon;
grant select, insert on table public.blood_requests to authenticated;
grant select, insert on table public.donor_offers to authenticated;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.my_role() from public, anon;
grant execute on function public.my_role() to authenticated;
revoke all on function public.review_blood_request(uuid, text) from public, anon;
grant execute on function public.review_blood_request(uuid, text) to authenticated;
revoke all on function public.review_donor_offer(uuid, text) from public, anon;
grant execute on function public.review_donor_offer(uuid, text) to authenticated;
revoke all on function public.get_request_progress(uuid) from public, anon;
grant execute on function public.get_request_progress(uuid) to authenticated;

-- Seed fictional Karachi hospitals
insert into public.hospitals (id, name, area, lat, lng, check_in_desk) values
  ('seaview', 'Seaview Hospital', 'Clifton', 24.81, 67.03, 'Blood bank reception'),
  ('northside', 'Northside Hospital', 'North Nazimabad', 24.94, 67.04, 'Blood bank reception'),
  ('crescent', 'Crescent Medical Centre', 'Gulshan-e-Iqbal', 24.92, 67.09, 'Blood bank reception'),
  ('nazimabad-gen', 'Nazimabad General Hospital', 'Nazimabad', 24.91, 67.03, 'Blood bank reception'),
  ('saddar-care', 'Saddar Care Hospital', 'Saddar', 24.86, 67.02, 'Blood bank reception'),
  ('korangi-med', 'Korangi Welfare Medical', 'Korangi', 24.83, 67.13, 'Blood bank reception')
on conflict (id) do nothing;

-- Seed initial fictional published requests
insert into public.blood_requests (code, hospital_id, blood_group, component, units, needed_by, status) values
  ('KH-101', 'seaview', 'O-', 'Red cells', 2, 'Today', 'published'),
  ('KH-102', 'northside', 'B+', 'Platelets', 1, 'Tomorrow', 'published'),
  ('KH-103', 'crescent', 'A+', 'Red cells', 2, 'Tomorrow', 'published');

notify pgrst, 'reload schema';

-- Promote a blood bank staff account after signup:
-- update public.profiles set role = 'blood_bank'
-- where id = (select id from auth.users where email = 'YOUR_STAFF_EMAIL');
