# Khidmat — Blood Donation in Karachi

**Khidmat** is a mobile-first, hospital-verified blood donation and visit-coordination web application built for **CodeStorm Karachi**.

**Live Demo:** https://khidmat-eosin.vercel.app/

## The Problem

Urgent blood requests on social media often expose patients' private names and phone numbers, circulate unverified or outdated needs, and send donors to hospitals without a confirmed screening slot. Khidmat replaces unverified forwarding with a calm, hospital-reviewed workflow that protects both patients and donors.

## Key Features

- **Home (`/`)**: Live list of blood-bank-verified open requests in Karachi (`Seaview Hospital`, `Northside Hospital`, `Crescent Medical Centre`, etc.) with emergency guidance.
- **Request Blood & Live Timeline (`/requests`)**:
  - Submit a blood request by hospital, blood group (`A+` through `AB−`), component (`Red cells`, `Platelets`, `Plasma`, `Whole blood`), units, and needed-by timing — **zero patient name or phone number collected**.
  - Track progress on an anonymized 4-step vertical timeline (`Request published → Donor responded → Visit confirmed → Awaiting hospital update`) without ever exposing donor identity.
- **Karachi Blood Radar & Donate (`/donate`, `/radar`)**:
  - Filter open hospital requests by blood group and your Karachi area (10 neighborhoods, sorted by estimated distance in km).
  - Toggle **Compatibility Mode** to show all recipient blood groups your blood type can donate red cells to, plus an expandable compatibility guide.
  - Offer a preferred visit time and view your confirmed check-in pass (`Blood bank reception`).
- **Blood Bank Staff Portal (`/blood-bank`)**:
  - Live summary metrics (`Published`, `To review`, `Recorded`).
  - Review incoming requests (`Publish request` / `Return to form`), confirm or reschedule donor visit offers (`Confirm visit` / `Choose another time`), and record completed collections (`Record completed donation` — intentionally separate from marking a request fulfilled).
- **Zero-PII Shareable Request Cards (`/share/[code]`)**:
  - One-tap **WhatsApp** and **Copy link** sharing for any published request (`KH-101`, etc.) with only hospital, blood group, component, units, and timing shown.
- **Gemini Eligibility & Compatibility Assistant (`/api/assistant`)**:
  - Floating **Ask Khidmat** helper powered by Google Gemini (`gemini-2.5-flash`) with quick-prompt chips and a built-in safety fallback.
- **Responsive Navigation**:
  - **Mobile (`< 768px`)**: Fixed 4-tab bottom navigation bar (`Home`, `Donate`, `Requests`, `Blood bank`).
  - **Desktop (`>= 768px`)**: Top-right hamburger menu dropdown.

## Privacy & Security Design

- **Row Level Security (RLS)** is enabled on every table (`hospitals`, `profiles`, `blood_requests`, `donor_offers`).
- **No service role key** is used anywhere in the application.
- **Patient privacy**: No patient name or phone number is collected in `blood_requests`.
- **Unpublished request isolation**: `awaiting_review` requests are visible only to the requester and blood bank staff; `anon` and donors can only read `published` requests.
- **Donor privacy**: Requesters receive 0 rows from `donor_offers` and read timeline progress strictly through the anonymized `get_request_progress(p_request_id)` RPC.
- **Role protection**: Signup trigger `handle_new_user()` coerces any forged `blood_bank` signup metadata to `donor`; staff accounts can only be assigned directly in Postgres.

## Tech Stack

- **Frontend & API**: Next.js 15 (App Router), TypeScript, Tailwind CSS v4, Lucide Icons, Sonner
- **Backend & Auth**: Supabase (Auth + Postgres + Row Level Security + `SECURITY DEFINER` RPCs)
- **AI Assistant**: Google Gemini API (`gemini-2.5-flash` via `/api/assistant`)
- **Hosting**: Vercel Hobby

## Demo Accounts (1-Click on `/login`)

All demo accounts use password `secret123` (fictional data only):
- **Donor**: `donor@khidmat.pk`
- **Requester**: `family@khidmat.pk`
- **Blood bank staff**: `coordinator@khidmat.pk`

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `GEMINI_API_KEY` (server-only secret)
   - `GEMINI_MODEL=gemini-2.5-flash`
3. **Apply the database schema**:
   Run [`supabase/schema.sql`](./supabase/schema.sql) in your Supabase SQL Editor and turn **off** Confirm Email in **Authentication → Providers → Email** for demo signups.
4. **Run locally**:
   ```bash
   npm run dev
   ```
5. **Run automated RLS & privacy verification**:
   ```bash
   node scripts/verify-rls.mjs
   ```

## AI Disclosure

- **Planning & Design**: AI tools were used to iterate on the PRD and UI design mockups.
- **Coding Assistant**: Antigravity (Google DeepMind) was used to implement, test, and verify the Next.js application, Supabase SQL schema/RLS policies, and end-to-end browser QA.
- **Runtime AI Feature**: Google Gemini (`gemini-2.5-flash`) powers the **Ask Khidmat** compatibility and eligibility assistant (`/api/assistant`) with zero PII sent and a deterministic fallback.

## Role

Built solo by **Aun Abbas** for CodeStorm Karachi.

## Known Limitations

- Fictional Karachi hospitals and demo seed data only.
- Approximate area-center coordinates for estimated distances.
- No SMS/WhatsApp push notifications or real-time hospital inventory integration.
- Blood bank staff always perform final medical screening and cross-matching in person.
