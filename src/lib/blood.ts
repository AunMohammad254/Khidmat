import type { BloodComponent, BloodGroup, NeededBy } from "@/lib/types";

/**
 * Red blood cell (RBC) compatibility ONLY.
 * Platelets, plasma, and whole blood have different compatibility rules
 * and therefore require exact blood group matching here.
 * Blood bank staff always perform final cross-matching.
 */
export const DONOR_CAN_DONATE_TO: Record<BloodGroup, BloodGroup[]> = {
  "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
  "O+": ["O+", "A+", "B+", "AB+"],
  "A-": ["A-", "A+", "AB-", "AB+"],
  "A+": ["A+", "AB+"],
  "B-": ["B-", "B+", "AB-", "AB+"],
  "B+": ["B+", "AB+"],
  "AB-": ["AB-", "AB+"],
  "AB+": ["AB+"],
};

export function canDonorHelp(
  donorGroup: BloodGroup,
  requestedGroup: BloodGroup,
  component: BloodComponent
): boolean {
  if (component !== "Red cells") {
    return donorGroup === requestedGroup;
  }
  return DONOR_CAN_DONATE_TO[donorGroup]?.includes(requestedGroup) ?? false;
}

export interface VisitSlot {
  label: string;
  iso: string;
}

/**
 * Generates real, future visit slots in Asia/Karachi (UTC+5) strictly within the request deadline.
 */
export function getVisitTimeSlots(neededBy: NeededBy): VisitSlot[] {
  const now = new Date();
  const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;
  const nowPkt = new Date(now.getTime() + PKT_OFFSET_MS);

  const year = nowPkt.getUTCFullYear();
  const month = nowPkt.getUTCMonth();
  const day = nowPkt.getUTCDate();

  const makeSlot = (dayOffset: number, hour24: number, minute = 0): VisitSlot => {
    const utcMs =
      Date.UTC(year, month, day + dayOffset, hour24, minute, 0) - PKT_OFFSET_MS;
    const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    const ampm = hour24 < 12 ? "AM" : "PM";
    const minStr = String(minute).padStart(2, "0");
    const dayLabel =
      dayOffset === 0
        ? "Today"
        : dayOffset === 1
          ? "Tomorrow"
          : new Date(utcMs).toLocaleDateString("en-PK", {
              timeZone: "Asia/Karachi",
              weekday: "short",
              day: "numeric",
              month: "short",
            });
    return {
      label: `${dayLabel}, ${h12}:${minStr} ${ampm}`,
      iso: new Date(utcMs).toISOString(),
    };
  };

  const maxDayOffset =
    neededBy === "Today" ? 0 : neededBy === "Tomorrow" ? 1 : 2;

  const standardHours = [10, 12, 14, 16, 18, 20];
  const slots: VisitSlot[] = [];

  for (let d = 0; d <= maxDayOffset; d++) {
    for (const h of standardHours) {
      const slot = makeSlot(d, h, 0);
      if (new Date(slot.iso).getTime() > now.getTime() + 15 * 60 * 1000) {
        slots.push(slot);
      }
    }
  }

  // If it's late at night in Karachi and neededBy === "Today", offer remaining slots before midnight PKT
  if (slots.length === 0 && neededBy === "Today") {
    const nextHour = nowPkt.getUTCHours() + 1;
    if (nextHour <= 23) {
      slots.push(makeSlot(0, nextHour, 0));
    }
    const endOfTodaySlot = makeSlot(0, 23, 30);
    if (
      new Date(endOfTodaySlot.iso).getTime() > now.getTime() + 5 * 60 * 1000 &&
      !slots.some((s) => s.iso === endOfTodaySlot.iso)
    ) {
      slots.push(endOfTodaySlot);
    }
  }

  return slots;
}

export interface KarachiArea {
  name: string;
  lat: number;
  lng: number;
}

export const KARACHI_AREAS: KarachiArea[] = [
  { name: "Clifton", lat: 24.81, lng: 67.03 },
  { name: "Saddar", lat: 24.86, lng: 67.02 },
  { name: "Gulshan-e-Iqbal", lat: 24.92, lng: 67.09 },
  { name: "Nazimabad", lat: 24.91, lng: 67.03 },
  { name: "North Nazimabad", lat: 24.94, lng: 67.04 },
  { name: "Naya Nazimabad", lat: 24.98, lng: 67.01 },
  { name: "Liaquatabad", lat: 24.9, lng: 67.04 },
  { name: "Orangi", lat: 24.95, lng: 66.99 },
  { name: "Korangi", lat: 24.83, lng: 67.13 },
  { name: "Malir", lat: 24.89, lng: 67.2 },
];

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function buildWhatsAppShareUrl(params: {
  code: string;
  bloodGroup: string;
  component: string;
  units: number;
  hospitalName: string;
  area: string;
  neededBy: string;
  shareUrl: string;
}): string {
  const text = [
    `[Demo] Blood Request (${params.code}) — ${params.bloodGroup} ${params.component}`,
    `Hospital: ${params.hospitalName} (${params.area}, Karachi)`,
    `Units needed: ${params.units} · Needed ${params.neededBy.toLowerCase()}`,
    `Offer a blood bank visit on Khidmat (no patient PII shared): ${params.shareUrl}`,
  ].join("\n");
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
