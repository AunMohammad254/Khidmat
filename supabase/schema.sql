-- Khidmat: Database Schema, Row Level Security & Atomic RPCs
-- Run this in the Supabase SQL Editor for project dvnbbuykfowzkjbmczxl.
-- Also turn OFF "Confirm email" in Authentication -> Providers -> Email for the demo.

create type app_role as enum ('donor', 'volunteer', 'family', 'coordinator');

create table areas (
  name text primary key,
  lat float8 not null,
  lng float8 not null
);

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role app_role not null,
  full_name text not null,
  phone text not null
);

create table requests (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default auth.uid() references profiles,
  kind text not null check (kind in ('food', 'medical')),
  household_size int not null check (household_size > 0),
  area text not null references areas,
  address text not null,
  note text,
  urgency text not null default 'normal' check (urgency in ('normal', 'urgent')),
  status text not null default 'open' check (status in ('open', 'matched', 'fulfilled', 'closed')),
  created_at timestamptz not null default now()
);

create table donations (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references profiles,
  title text not null,
  servings int not null check (servings > 0),
  area text not null references areas,
  pickup_by timestamptz not null,
  status text not null default 'available' check (status in ('available', 'claimed', 'picked_up', 'delivered')),
  volunteer_id uuid references profiles,
  request_id uuid references requests,
  created_at timestamptz not null default now()
);

create table donation_private (
  donation_id uuid primary key references donations on delete cascade,
  pickup_address text not null,
  contact_phone text not null
);

-- Indexes for common access patterns
create index idx_requests_family_id on requests (family_id);
create index idx_requests_status_kind on requests (status, kind);
create index idx_donations_donor_id on donations (donor_id);
create index idx_donations_volunteer_id on donations (volunteer_id);
create index idx_donations_status_request on donations (status, request_id);

-- Trigger: create profile on signup; forged 'coordinator' role falls back to 'donor'
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, role, full_name, phone)
  values (
    new.id,
    case
      when new.raw_user_meta_data->>'role' in ('donor', 'volunteer', 'family')
        then (new.raw_user_meta_data->>'role')::app_role
      else 'donor'
    end,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', '')
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Helper: fetch current user's role without RLS recursion
create function my_role() returns app_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;

-- Enable Row Level Security on every exposed table
alter table areas enable row level security;
alter table profiles enable row level security;
alter table requests enable row level security;
alter table donations enable row level security;
alter table donation_private enable row level security;

-- RLS Policies
create policy a_read on areas
  for select to anon, authenticated
  using (true);

create policy p_read on profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select my_role()) = 'coordinator');

create policy r_add on requests
  for insert to authenticated
  with check (
    family_id = (select auth.uid())
    and (select my_role()) = 'family'
    and status = 'open'
  );

create policy r_read on requests
  for select to authenticated
  using (family_id = (select auth.uid()) or (select my_role()) = 'coordinator');

create policy r_update on requests
  for update to authenticated
  using ((select my_role()) = 'coordinator')
  with check ((select my_role()) = 'coordinator');

create policy d_read on donations
  for select to authenticated
  using (
    donor_id = (select auth.uid())
    or (select my_role()) in ('volunteer', 'coordinator')
  );

create policy dp_read on donation_private
  for select to authenticated
  using (
    (select my_role()) = 'coordinator'
    or exists (
      select 1 from donations d
      where d.id = donation_id
        and (d.donor_id = (select auth.uid()) or d.volunteer_id = (select auth.uid()))
    )
  );

-- Atomic RPCs
create function post_donation(
  p_title text,
  p_servings int,
  p_area text,
  p_pickup_by timestamptz,
  p_address text,
  p_phone text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if my_role() is distinct from 'donor' then
    raise exception 'Donors only';
  end if;
  if p_pickup_by <= now() then
    raise exception 'Pickup time is in the past';
  end if;
  if trim(coalesce(p_title, '')) = '' or trim(coalesce(p_address, '')) = '' or trim(coalesce(p_phone, '')) = '' then
    raise exception 'Title, pickup address and phone are required';
  end if;

  insert into donations (donor_id, title, servings, area, pickup_by)
  values (auth.uid(), trim(p_title), p_servings, p_area, p_pickup_by)
  returning id into new_id;

  insert into donation_private (donation_id, pickup_address, contact_phone)
  values (new_id, trim(p_address), trim(p_phone));

  return new_id;
end $$;

create function claim_donation(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if my_role() is distinct from 'volunteer' then
    raise exception 'Volunteers only';
  end if;
  update donations
  set status = 'claimed', volunteer_id = auth.uid()
  where id = p_id and status = 'available' and pickup_by > now();

  if not found then
    raise exception 'Already claimed or expired';
  end if;
end $$;

create function advance_delivery(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s text; r uuid;
begin
  if my_role() is distinct from 'volunteer' then
    raise exception 'Volunteers only';
  end if;

  update donations
  set status = case status when 'claimed' then 'picked_up' else 'delivered' end
  where id = p_id
    and volunteer_id = auth.uid()
    and status in ('claimed', 'picked_up')
    and request_id is not null
  returning status, request_id into s, r;

  if not found then
    raise exception 'Not allowed yet';
  end if;

  if s = 'delivered' then
    update requests set status = 'fulfilled' where id = r;
  end if;
end $$;

create function assign_request(p_donation uuid, p_request uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if my_role() is distinct from 'coordinator' then
    raise exception 'Coordinator only';
  end if;

  update requests
  set status = 'matched'
  where id = p_request and status = 'open' and kind = 'food';

  if not found then
    raise exception 'Request not available';
  end if;

  update donations
  set request_id = p_request
  where id = p_donation and request_id is null and status in ('available', 'claimed');

  if not found then
    raise exception 'Donation not available';
  end if;
end $$;

create function get_dropoff(p_donation uuid)
returns table (address text, phone text, household_size int)
language sql stable security definer set search_path = public as $$
  select r.address, p.phone, r.household_size
  from donations d
  join requests r on r.id = d.request_id
  join profiles p on p.id = r.family_id
  where d.id = p_donation
    and d.volunteer_id = auth.uid()
    and d.status in ('claimed', 'picked_up')
$$;

-- Explicitly grant Data API access (required when automatic exposure is off)
grant usage on schema public to anon, authenticated;
grant select on table public.areas to anon, authenticated;
grant select on table public.profiles to authenticated;
grant select, insert, update on table public.requests to authenticated;
grant select on table public.donations to authenticated;
grant select on table public.donation_private to authenticated;

-- Restrict RPC execution to authenticated users only (revoke anon explicitly)
revoke all on function handle_new_user() from public, anon, authenticated;

revoke all on function my_role() from public, anon;
grant execute on function my_role() to authenticated;

revoke all on function post_donation(text, int, text, timestamptz, text, text) from public, anon;
grant execute on function post_donation(text, int, text, timestamptz, text, text) to authenticated;

revoke all on function claim_donation(uuid) from public, anon;
grant execute on function claim_donation(uuid) to authenticated;

revoke all on function advance_delivery(uuid) from public, anon;
grant execute on function advance_delivery(uuid) to authenticated;

revoke all on function assign_request(uuid, uuid) from public, anon;
grant execute on function assign_request(uuid, uuid) to authenticated;

revoke all on function get_dropoff(uuid) from public, anon;
grant execute on function get_dropoff(uuid) to authenticated;

-- Seed Karachi areas (approximate coordinates for ranking)
insert into areas (name, lat, lng) values
  ('Naya Nazimabad', 24.98, 67.01),
  ('North Nazimabad', 24.94, 67.04),
  ('Nazimabad', 24.91, 67.03),
  ('Liaquatabad', 24.90, 67.04),
  ('Orangi', 24.95, 66.99),
  ('Gulshan-e-Iqbal', 24.92, 67.09),
  ('Saddar', 24.86, 67.02),
  ('Clifton', 24.81, 67.03),
  ('Korangi', 24.83, 67.13),
  ('Malir', 24.89, 67.20)
on conflict (name) do nothing;

-- Refresh PostgREST schema cache
notify pgrst, 'reload schema';

-- After signing up your coordinator account in the app, promote it by running:
-- update profiles set role = 'coordinator'
-- where id = (select id from auth.users where email = 'YOUR_COORDINATOR_EMAIL');
