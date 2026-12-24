# Khidmat

**Khidmat** is a mobile-first food-rescue and welfare coordination web application built for **CodeStorm Karachi (Task 6: Food and welfare)**.

## The Problem

Good surplus food is thrown away every day across Karachi while families nearby go without a proper meal. Meanwhile, families asking for food or medical help need dignity and privacy—their names, phone numbers, and home addresses should never be exposed on a public board.

## Features

- **Role-based accounts:** Sign up as a **Donor**, **Volunteer**, or **Family** (coordinator privileges can only be granted directly in the database; forged coordinator signups are coerced to `donor`).
- **Donors (`/donate`):** Post surplus food with servings, Karachi area, pickup deadline (past times rejected), pickup address, and contact phone; track live status (`available` → `claimed` → `picked_up` → `delivered`).
- **Families (`/help`):** Privately submit food or medical help requests with household size, area, address, urgency, and optional notes; track status (`open` → `matched` → `fulfilled` / `closed`).
- **Coordinator (`/coordinator`):** Review unmatched food donations, get an AI-powered match suggestion via **Gemini** (with deterministic nearest-area fallback), confirm matches, and close medical help requests.
- **Volunteers (`/volunteer`):** Claim open pickups atomically (only one volunteer can claim a donation), view pickup details and private drop-off details only for their own claimed & matched deliveries, and advance deliveries from `picked_up` to `delivered`.

## Tech Stack

- **Frontend & API:** Next.js (App Router), TypeScript, Tailwind CSS
- **Backend & Auth:** Supabase (Auth + Postgres + Row Level Security + `SECURITY DEFINER` RPCs)
- **AI Matching:** Google Gemini API (`gemini-2.5-flash` via `/api/match`)
- **Hosting:** Vercel Hobby

## Privacy & Security Design

- **Row Level Security (RLS)** is enabled on every table (`areas`, `profiles`, `requests`, `donations`, `donation_private`).
- **No service role key** is used anywhere in the application. Browser pages call Supabase with the publishable key, and `/api/match` creates a per-request Supabase client scoped to the caller's JWT so RLS applies on the server too.
- **Request isolation:** Families can only read their own requests; donors and volunteers receive 0 rows from `requests`.
- **Drop-off isolation:** Volunteers only receive drop-off address, phone, and household size via `get_dropoff(p_donation)` after claiming a matched donation and while it is `claimed` or `picked_up`.
- **Zero PII sent to Gemini:** `/api/match` computes straight-line haversine distances server-side, keeps the nearest 5 open food requests, and sends Gemini only temporary candidate numbers (`1..5`), distance, household size, urgency, food title, servings, and pickup time. Names, phones, addresses, notes, and UUIDs are never sent.
- **Atomic claiming:** `claim_donation` uses a single guarded `UPDATE ... WHERE status = 'available' AND pickup_by > now()` so concurrent claims cannot double-assign a pickup.

## Setup Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (default: `gemini-2.5-flash`)
3. **Set up Supabase:**
   - Open the Supabase SQL Editor and run [`supabase/schema.sql`](./supabase/schema.sql).
   - In **Authentication → Providers → Email**, disable **Confirm email** for demo signups.
   - Sign up your coordinator account in the app, then promote it in the SQL Editor:
     ```sql
     update profiles set role = 'coordinator'
     where id = (select id from auth.users where email = 'YOUR_COORDINATOR_EMAIL');
     ```
4. **Run locally:**
   ```bash
   npm run dev
   ```
5. **Run privacy & RLS verification tests:**
   ```bash
   node scripts/verify-rls.mjs
   ```

## AI Disclosure

- **Planning:** Claude was used to help draft the initial PRD and build plan.
- **Coding Assistant:** Antigravity (Google DeepMind) was used to scaffold, implement, and verify the application code and SQL policies.
- **Runtime AI Feature:** Google Gemini API (`gemini-2.5-flash`) suggests the best food-to-family match on `/api/match` using anonymized distance, urgency, and household-size data, with human coordinator confirmation required.

## Role

Built solo by **Aun Abbas** for CodeStorm Karachi.

## Known Limitations

- Coordinator-run matching (manual confirmation required)
- Unverified user accounts (no KYC or phone OTP)
- Approximate area-center coordinates for haversine distances
- No push/SMS notifications or real-time subscriptions
- No food safety or temperature verification checks
