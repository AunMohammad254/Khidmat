import type { BloodInventoryItem } from "@/lib/types";

export const DONOR_SCREENING_QUESTIONS = [
  {
    id: "age_weight",
    label: "I am between 18 and 65 years old and weigh at least 50 kg.",
  },
  {
    id: "interval",
    label: "It has been at least 90 days (3 months) since my last whole-blood donation.",
  },
  {
    id: "health",
    label: "I have not had fever, flu, or antibiotics in the past 14 days.",
  },
  {
    id: "procedures",
    label: "I have not had major surgery, a tattoo, or a piercing in the past 6 months.",
  },
  {
    id: "in_person",
    label: "I understand blood bank medical staff will perform final hemoglobin & serology screening in person.",
  },
] as const;

export const MEDICAL_REVIEW_CHECKLIST_ITEMS = [
  {
    key: "indication_verified",
    label: "Clinical indication & hospital ward request confirmed",
  },
  {
    key: "component_appropriate",
    label: "Requested blood component & unit count clinically reviewed",
  },
  {
    key: "crossmatch_confirmed",
    label: "In-person cross-matching & serology protocol required before transfusion",
  },
] as const;

/**
 * Validates Pakistani CNIC format (XXXXX-XXXXXXX-X or 13 digits).
 * Returns normalized 13-digit string or null if invalid.
 */
export function normalizeCnic(input: string): string | null {
  const digits = input.replace(/[^0-9]/g, "");
  if (digits.length !== 13) return null;
  // Reject trivial repeating sequences like 0000000000000
  if (/^(\d)\1{12}$/.test(digits)) return null;
  return digits;
}

export function formatCnicMasked(last4: string): string {
  if (!/^[0-9]{4}$/.test(last4)) return "Not provided";
  return `•••••-••••${last4.slice(0, 3)}-${last4.slice(3)}`;
}

/**
 * Validates Pakistani mobile numbers (03XX-XXXXXXX or +923XXXXXXXXX).
 */
export function normalizePakistaniPhone(input: string): string | null {
  const cleaned = input.replace(/[\s\-()]/g, "");
  if (/^03[0-9]{9}$/.test(cleaned)) {
    return `+92${cleaned.slice(1)}`;
  }
  if (/^\+923[0-9]{9}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^923[0-9]{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  return null;
}

export type StockStatus = "critical" | "low" | "adequate";

export function getInventoryStatus(
  unitsAvailable: number,
  minThreshold: number
): StockStatus {
  if (unitsAvailable <= Math.max(1, Math.floor(minThreshold / 2))) {
    return "critical";
  }
  if (unitsAvailable < minThreshold) {
    return "low";
  }
  return "adequate";
}

export function summarizeInventory(items: BloodInventoryItem[]) {
  let critical = 0;
  let low = 0;
  let adequate = 0;
  let totalUnits = 0;
  for (const item of items) {
    totalUnits += item.units_available;
    const st = getInventoryStatus(item.units_available, item.min_threshold);
    if (st === "critical") critical++;
    else if (st === "low") low++;
    else adequate++;
  }
  return { critical, low, adequate, totalUnits };
}
