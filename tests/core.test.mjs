import test from "node:test";
import assert from "node:assert/strict";

// Mirror pure domain logic tests directly against source modules via Node 22 TS stripping or inline contract checks
import {
  canDonorHelp,
  getVisitTimeSlots,
  haversineKm,
  buildWhatsAppShareUrl,
} from "../src/lib/blood.ts";
import {
  normalizeCnic,
  formatCnicMasked,
  normalizePakistaniPhone,
  getInventoryStatus,
  summarizeInventory,
  DONOR_SCREENING_QUESTIONS,
  MEDICAL_REVIEW_CHECKLIST_ITEMS,
} from "../src/lib/security.ts";

test("RBC compatibility allows O- universal donor and restricts non-RBC to exact match", () => {
  assert.equal(canDonorHelp("O-", "AB+", "Red cells"), true);
  assert.equal(canDonorHelp("O-", "A+", "Red cells"), true);
  assert.equal(canDonorHelp("AB+", "O-", "Red cells"), false);
  // Platelets, Plasma, Whole blood require exact match
  assert.equal(canDonorHelp("O-", "A+", "Platelets"), false);
  assert.equal(canDonorHelp("A+", "A+", "Platelets"), true);
  assert.equal(canDonorHelp("O-", "AB+", "Plasma"), false);
  assert.equal(canDonorHelp("B+", "B+", "Whole blood"), true);
});

test("Karachi visit time slots are strictly in the future and non-empty for Tomorrow / Within 3 days", () => {
  const now = Date.now();
  const tomorrowSlots = getVisitTimeSlots("Tomorrow");
  assert.ok(tomorrowSlots.length > 0, "Expected future slots for Tomorrow");
  for (const s of tomorrowSlots) {
    assert.ok(new Date(s.iso).getTime() > now, `Slot ${s.label} must be in future`);
  }

  const threeDaySlots = getVisitTimeSlots("Within 3 days");
  assert.ok(
    threeDaySlots.length >= tomorrowSlots.length,
    "Within 3 days should have at least as many slots as Tomorrow"
  );
});

test("Haversine distance computes realistic Karachi neighborhood distances", () => {
  // Clifton (24.81, 67.03) to North Nazimabad (24.94, 67.04) ~ 14.5 km
  const km = haversineKm(24.81, 67.03, 24.94, 67.04);
  assert.ok(km > 10 && km < 20, `Expected ~14.5 km, got ${km}`);
  assert.equal(haversineKm(24.81, 67.03, 24.81, 67.03), 0);
});

test("WhatsApp share URL contains zero patient PII and valid wa.me link", () => {
  const url = buildWhatsAppShareUrl({
    code: "KH-101",
    bloodGroup: "O−",
    component: "Red cells",
    units: 2,
    hospitalName: "Seaview Hospital",
    area: "Clifton",
    neededBy: "Today",
    shareUrl: "https://khidmat-eosin.vercel.app/share/KH-101",
  });
  assert.ok(url.startsWith("https://wa.me/?text="));
  assert.ok(decodeURIComponent(url).includes("KH-101"));
  assert.ok(decodeURIComponent(url).includes("no patient PII shared"));
});

test("Pakistani CNIC normalization & masking enforces 13-digit format and rejects trivial patterns", () => {
  assert.equal(normalizeCnic("42101-1234567-1"), "4210112345671");
  assert.equal(normalizeCnic("4210112345671"), "4210112345671");
  assert.equal(normalizeCnic("12345"), null);
  assert.equal(normalizeCnic("00000-0000000-0"), null);
  assert.equal(formatCnicMasked("5671"), "•••••-••••567-1");
  assert.equal(formatCnicMasked("bad"), "Not provided");
});

test("Pakistani mobile normalization supports 03XX and +923XX formats", () => {
  assert.equal(normalizePakistaniPhone("0300-1234567"), "+923001234567");
  assert.equal(normalizePakistaniPhone("+92 321 9876543"), "+923219876543");
  assert.equal(normalizePakistaniPhone("923331112222"), "+923331112222");
  assert.equal(normalizePakistaniPhone("021-35800100"), null);
  assert.equal(normalizePakistaniPhone("12345"), null);
});

test("Blood inventory status classification and summary aggregation", () => {
  assert.equal(getInventoryStatus(1, 5), "critical");
  assert.equal(getInventoryStatus(2, 5), "critical");
  assert.equal(getInventoryStatus(3, 5), "low");
  assert.equal(getInventoryStatus(5, 5), "adequate");

  const summary = summarizeInventory([
    {
      id: "1",
      hospital_id: "seaview",
      blood_group: "O-",
      component: "Red cells",
      units_available: 1,
      min_threshold: 5,
      source: "api_sync",
      updated_at: new Date().toISOString(),
    },
    {
      id: "2",
      hospital_id: "seaview",
      blood_group: "O+",
      component: "Red cells",
      units_available: 8,
      min_threshold: 5,
      source: "manual",
      updated_at: new Date().toISOString(),
    },
  ]);

  assert.equal(summary.critical, 1);
  assert.equal(summary.adequate, 1);
  assert.equal(summary.totalUnits, 9);
});

test("Clinical screening and medical review checklists are populated", () => {
  assert.equal(DONOR_SCREENING_QUESTIONS.length, 5);
  assert.equal(MEDICAL_REVIEW_CHECKLIST_ITEMS.length, 3);
});
