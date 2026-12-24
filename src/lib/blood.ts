import type { BloodGroup } from "@/lib/types";

/**
 * Red blood cell (RBC) compatibility: which recipient blood groups
 * a donor of the given blood group can safely donate red cells to.
 * Note: Blood bank staff always perform final cross-matching.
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
  requestedGroup: BloodGroup
): boolean {
  return DONOR_CAN_DONATE_TO[donorGroup]?.includes(requestedGroup) ?? false;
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
    `Blood Request (${params.code}) — ${params.bloodGroup} ${params.component}`,
    `Hospital: ${params.hospitalName} (${params.area}, Karachi)`,
    `Units needed: ${params.units} · Needed ${params.neededBy.toLowerCase()}`,
    `Offer a blood bank visit on Khidmat (no patient PII shared): ${params.shareUrl}`,
  ].join("\n");
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
