/**
 * Automated Privacy & RLS Verification for Khidmat Blood Donation
 * Run: node scripts/verify-rls.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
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
  const email = `khidmat_bd_${tag}_${runId}@example.com`;
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { role, full_name: `Test ${tag}`, phone: "0300-0000000" } },
  });
  if (error || !data.session) {
    throw new Error(`Signup (${tag}) failed: ${error?.message ?? "no session"}`);
  }
  return { client, user: data.user };
}

async function main() {
  console.log("Running Khidmat Blood Donation RLS & privacy verification...\n");

  // 1. Forged blood_bank signup must become donor
  const forged = await signUp("blood_bank", "forged");
  const { data: forgedProfile } = await forged.client
    .from("profiles")
    .select("role")
    .eq("id", forged.user.id)
    .single();
  assert(
    forgedProfile?.role === "donor",
    "Forged blood_bank signup creates a donor"
  );

  // 2. Requester submits a request (awaiting_review) — not visible to public or donors
  const req1 = await signUp("requester", "req1");
  const donor1 = await signUp("donor", "donor1");

  const { data: newReq, error: insertErr } = await req1.client
    .from("blood_requests")
    .insert({
      hospital_id: "seaview",
      blood_group: "O-",
      component: "Red cells",
      units: 2,
      needed_by: "Today",
    })
    .select("id, status")
    .single();
  assert(
    !insertErr && newReq?.status === "awaiting_review",
    "Requester submits request with awaiting_review status"
  );

  const { data: donorSeesUnpublished } = await donor1.client
    .from("blood_requests")
    .select("id")
    .eq("id", newReq.id);
  assert(
    Array.isArray(donorSeesUnpublished) && donorSeesUnpublished.length === 0,
    "Donor cannot see unpublished awaiting_review requests"
  );

  // 3. Non-staff cannot call review_blood_request
  const { error: staffErr } = await donor1.client.rpc("review_blood_request", {
    p_request_id: newReq.id,
    p_action: "publish",
  });
  assert(
    Boolean(staffErr),
    "Non-staff cannot publish blood requests via RPC"
  );

  // 4. Donor offers a visit via deadline-validated RPC; duplicate active offer is rejected; requester cannot read donor_offers
  const { data: pubReqs } = await donor1.client
    .from("blood_requests")
    .select("id, needed_by")
    .eq("status", "published")
    .limit(1);
  const pubId = pubReqs?.[0]?.id;
  assert(Boolean(pubId), "Published requests are visible to donors");

  // Past visit time must be rejected
  const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { error: pastVisitErr } = await donor1.client.rpc("submit_donor_offer", {
    p_request_id: pubId,
    p_visit_time: "Past time",
    p_visit_at: pastIso,
  });
  assert(
    Boolean(pastVisitErr),
    "Past visit time is rejected by submit_donor_offer"
  );

  // Valid future visit time succeeds
  const validFutureIso = new Date(Date.now() + 20 * 60 * 1000).toISOString();
  const { data: offerId, error: offerErr } = await donor1.client.rpc(
    "submit_donor_offer",
    {
      p_request_id: pubId,
      p_visit_time: "Today, soon",
      p_visit_at: validFutureIso,
    }
  );
  assert(
    !offerErr && Boolean(offerId),
    "Donor can offer a visit via submit_donor_offer"
  );

  // Duplicate active offer for same request by same donor must be rejected
  const { error: dupErr } = await donor1.client.rpc("submit_donor_offer", {
    p_request_id: pubId,
    p_visit_time: "Today, duplicate",
    p_visit_at: validFutureIso,
  });
  assert(
    Boolean(dupErr),
    "Duplicate active offer for same request is blocked by unique index"
  );

  const { data: reqSeesOffers } = await req1.client
    .from("donor_offers")
    .select("*");
  assert(
    Array.isArray(reqSeesOffers) && reqSeesOffers.length === 0,
    "Requester gets 0 rows from donor_offers (donor identity stays private)"
  );

  // 5. Blood inventory is publicly readable, but non-staff cannot mutate it
  const { data: invRows, error: invReadErr } = await donor1.client
    .from("blood_inventory")
    .select("id, hospital_id, blood_group, units_available")
    .limit(5);
  assert(
    !invReadErr && Array.isArray(invRows) && invRows.length > 0,
    "Blood inventory stock levels are readable by donors"
  );

  const { error: invMutErr } = await donor1.client.rpc("update_blood_inventory", {
    p_hospital_id: "seaview",
    p_blood_group: "O-",
    p_component: "Red cells",
    p_units_available: 99,
  });
  assert(
    Boolean(invMutErr),
    "Non-staff cannot modify blood_inventory via RPC"
  );

  // 6. Audit logs are strictly restricted to blood_bank staff
  const { data: donorAuditRows } = await donor1.client
    .from("audit_logs")
    .select("id");
  assert(
    Array.isArray(donorAuditRows) && donorAuditRows.length === 0,
    "Non-staff receives 0 rows from audit_logs"
  );

  // 7. Non-staff cannot update hospital partnership verification
  const { error: partnerErr } = await donor1.client.rpc(
    "update_hospital_partnership",
    {
      p_hospital_id: "seaview",
      p_verification_status: "pilot",
      p_license_number: "FAKE",
      p_operating_hours: "24/7",
      p_blood_bank_phone: "000",
    }
  );
  assert(
    Boolean(partnerErr),
    "Non-staff cannot modify verified hospital partnerships"
  );

  // 8. Identity verification RPC validates CNIC last4 and updates own profile
  const { error: badCnicErr } = await donor1.client.rpc("update_my_verification", {
    p_cnic_last4: "abc",
    p_cnic_hash: "0".repeat(64),
  });
  assert(
    Boolean(badCnicErr),
    "update_my_verification rejects non-numeric CNIC last4"
  );

  const { error: goodVerErr } = await donor1.client.rpc("update_my_verification", {
    p_phone_verified: true,
    p_cnic_last4: "5671",
    p_cnic_hash: "a".repeat(64),
  });
  assert(
    !goodVerErr,
    "Authenticated user can complete phone & hashed CNIC verification"
  );

  console.log(`\nDone: ${passed} passed, ${failed} failed.`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Verification error:", err.message);
  process.exit(1);
});
