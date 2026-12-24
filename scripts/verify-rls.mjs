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

  // 4. Donor offers a visit on a published request; requester cannot read donor_offers
  const { data: pubReqs } = await donor1.client
    .from("blood_requests")
    .select("id")
    .eq("status", "published")
    .limit(1);
  const pubId = pubReqs?.[0]?.id;
  assert(Boolean(pubId), "Published requests are visible to donors");

  const { data: offer, error: offerErr } = await donor1.client
    .from("donor_offers")
    .insert({ request_id: pubId, visit_time: "Today, 4:00 PM" })
    .select("id, status")
    .single();
  assert(
    !offerErr && offer?.status === "pending_confirmation",
    "Donor can offer a visit on a published request"
  );

  const { data: reqSeesOffers } = await req1.client
    .from("donor_offers")
    .select("*");
  assert(
    Array.isArray(reqSeesOffers) && reqSeesOffers.length === 0,
    "Requester gets 0 rows from donor_offers (donor identity stays private)"
  );

  console.log(`\nDone: ${passed} passed, ${failed} failed.`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Verification error:", err.message);
  process.exit(1);
});
