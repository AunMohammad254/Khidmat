/**
 * Automated Privacy, RLS, and End-to-End Verification for Khidmat (PRD Section 11)
 * Uses ONLY NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY from .env.local.
 *
 * Run: node scripts/verify-rls.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local not found");
  }
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  const env = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return env;
}

const env = loadEnvLocal();
const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY || SUPABASE_KEY.startsWith("PASTE_")) {
  console.error(
    "ERROR: Please paste your real NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY into .env.local first."
  );
  process.exit(1);
}

function makeClient() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const runId = Date.now();
const password = "TestPassword123!";
let passed = 0;
let failed = 0;

function assert(cond, label) {
  if (cond) {
    console.log(`  [PASS] ${label}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${label}`);
    failed++;
  }
}

async function signUp(role, tag) {
  const client = makeClient();
  const email = `khidmat_${tag}_${runId}@example.com`;
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      data: {
        role,
        full_name: `Test ${tag}`,
        phone: "0300-0000000",
      },
    },
  });
  if (error) throw new Error(`Signup (${tag}) failed: ${error.message}`);
  if (!data.session) {
    throw new Error(
      "No session returned on signup. Turn OFF 'Confirm email' in Supabase Auth settings!"
    );
  }
  return { client, user: data.user, email };
}

async function main() {
  console.log("Running Khidmat Section 11 privacy & RLS verification...\n");

  // 1. Forged coordinator signup must become donor
  const forged = await signUp("coordinator", "forged");
  const { data: forgedProfile } = await forged.client
    .from("profiles")
    .select("role")
    .eq("id", forged.user.id)
    .single();
  assert(
    forgedProfile?.role === "donor",
    "Forged coordinator signup creates a donor"
  );

  // 2. Family 1 creates a request; Family 2 sees 0 rows
  const fam1 = await signUp("family", "fam1");
  const fam2 = await signUp("family", "fam2");

  const { error: reqErr } = await fam1.client.from("requests").insert({
    kind: "food",
    household_size: 4,
    area: "Nazimabad",
    address: "Secret Family 1 Address",
    urgency: "urgent",
    note: "Private note",
  });
  assert(!reqErr, "Family 1 can insert a food request");

  const { data: fam2Reqs } = await fam2.client.from("requests").select("*");
  assert(
    Array.isArray(fam2Reqs) && fam2Reqs.length === 0,
    "Second family sees none of first family's requests"
  );

  // 3. Donor and Volunteer see 0 rows from requests
  const donor = await signUp("donor", "donor1");
  const vol1 = await signUp("volunteer", "vol1");
  const vol2 = await signUp("volunteer", "vol2");

  const { data: donorReqs } = await donor.client.from("requests").select("*");
  const { data: volReqs } = await vol1.client.from("requests").select("*");
  assert(
    Array.isArray(donorReqs) && donorReqs.length === 0,
    "Donor gets 0 rows from requests"
  );
  assert(
    Array.isArray(volReqs) && volReqs.length === 0,
    "Volunteer gets 0 rows from requests"
  );

  // 4. Past pickup time is rejected
  const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { error: pastErr } = await donor.client.rpc("post_donation", {
    p_title: "Expired Meal",
    p_servings: 5,
    p_area: "Nazimabad",
    p_pickup_by: pastIso,
    p_address: "Donor Address",
    p_phone: "0300-1111111",
  });
  assert(
    Boolean(pastErr && pastErr.message.toLowerCase().includes("past")),
    "Past pickup time is rejected"
  );

  // 5. Donor posts a valid donation
  const futureIso = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
  const { data: donationId, error: postErr } = await donor.client.rpc(
    "post_donation",
    {
      p_title: "Biryani Trays",
      p_servings: 12,
      p_area: "Nazimabad",
      p_pickup_by: futureIso,
      p_address: "Donor Private Address",
      p_phone: "0300-2222222",
    }
  );
  assert(!postErr && Boolean(donationId), "Donor posts valid food donation");

  // 6. Volunteer sees no drop-off or private pickup address before claiming
  const { data: preDrop } = await vol1.client.rpc("get_dropoff", {
    p_donation: donationId,
  });
  const { data: prePriv } = await vol1.client
    .from("donation_private")
    .select("*")
    .eq("donation_id", donationId);
  assert(
    Array.isArray(preDrop) && preDrop.length === 0,
    "Volunteer sees no drop-off address before claiming"
  );
  assert(
    Array.isArray(prePriv) && prePriv.length === 0,
    "Volunteer sees no pickup address before claiming"
  );

  // 7. Two volunteers click Claim concurrently: only one succeeds
  const [c1, c2] = await Promise.all([
    vol1.client.rpc("claim_donation", { p_id: donationId }),
    vol2.client.rpc("claim_donation", { p_id: donationId }),
  ]);
  const successes = [c1, c2].filter((r) => !r.error).length;
  const failures = [c1, c2].filter((r) => Boolean(r.error)).length;
  assert(
    successes === 1 && failures === 1,
    "Two volunteers click Claim concurrently: exactly one succeeds"
  );

  // 8. Losing volunteer cannot see winner's private pickup or drop-off details
  const loser = c1.error ? vol1 : vol2;
  const { data: loserPriv } = await loser.client
    .from("donation_private")
    .select("*")
    .eq("donation_id", donationId);
  const { data: loserDrop } = await loser.client.rpc("get_dropoff", {
    p_donation: donationId,
  });
  assert(
    Array.isArray(loserPriv) && loserPriv.length === 0,
    "Other volunteer cannot see another volunteer's pickup address"
  );
  assert(
    Array.isArray(loserDrop) && loserDrop.length === 0,
    "Other volunteer cannot see another volunteer's drop-off address"
  );

  console.log(`\nDone: ${passed} passed, ${failed} failed.`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("\nVerification error:", err.message);
  process.exit(1);
});
