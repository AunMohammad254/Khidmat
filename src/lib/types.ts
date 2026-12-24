export type AppRole = "donor" | "volunteer" | "family" | "coordinator";

export type RequestKind = "food" | "medical";
export type RequestUrgency = "normal" | "urgent";
export type RequestStatus = "open" | "matched" | "fulfilled" | "closed";
export type DonationStatus = "available" | "claimed" | "picked_up" | "delivered";

export interface Area {
  name: string;
  lat: number;
  lng: number;
}

export interface Profile {
  id: string;
  role: AppRole;
  full_name: string;
  phone: string;
}

export interface HelpRequest {
  id: string;
  family_id: string;
  kind: RequestKind;
  household_size: number;
  area: string;
  address: string;
  note: string | null;
  urgency: RequestUrgency;
  status: RequestStatus;
  created_at: string;
  profiles?: {
    full_name: string;
    phone: string;
  } | null;
}

export interface DonationPrivate {
  donation_id: string;
  pickup_address: string;
  contact_phone: string;
}

export interface Donation {
  id: string;
  donor_id: string;
  title: string;
  servings: number;
  area: string;
  pickup_by: string;
  status: DonationStatus;
  volunteer_id: string | null;
  request_id: string | null;
  created_at: string;
  donation_private?: DonationPrivate | DonationPrivate[] | null;
}

export interface DropoffDetails {
  address: string;
  phone: string;
  household_size: number;
}

export interface MatchSuggestion {
  requestId: string;
  area: string;
  distanceKm: number;
  householdSize: number;
  urgency: RequestUrgency;
  reason: string;
  isFallback: boolean;
}

export const ROLE_ROUTES: Record<AppRole, string> = {
  donor: "/donate",
  volunteer: "/volunteer",
  family: "/help",
  coordinator: "/coordinator",
};

export const ROLE_LABELS: Record<AppRole, string> = {
  donor: "Donor",
  volunteer: "Volunteer",
  family: "Family",
  coordinator: "Coordinator",
};

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}
