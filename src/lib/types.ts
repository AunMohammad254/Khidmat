export type AppRole = "donor" | "requester" | "blood_bank";

export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "O+",
  "O-",
  "AB+",
  "AB-",
] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const COMPONENTS = [
  "Red cells",
  "Platelets",
  "Plasma",
  "Whole blood",
] as const;
export type BloodComponent = (typeof COMPONENTS)[number];

export const NEEDED_BY_OPTIONS = [
  "Today",
  "Tomorrow",
  "Within 3 days",
] as const;
export type NeededBy = (typeof NEEDED_BY_OPTIONS)[number];

export const VISIT_TIME_OPTIONS = [
  "Today, 4:00 PM",
  "Today, 6:00 PM",
  "Tomorrow, 10:00 AM",
  "Tomorrow, 2:00 PM",
  "Tomorrow, 4:00 PM",
] as const;

export type BloodRequestStatus =
  | "awaiting_review"
  | "published"
  | "returned"
  | "closed";

export type DonorOfferStatus =
  | "pending_confirmation"
  | "confirmed"
  | "reschedule_requested"
  | "completed";

export interface Hospital {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  check_in_desk: string;
}

export interface Profile {
  id: string;
  role: AppRole;
  full_name: string;
  phone: string;
}

export interface BloodRequest {
  id: string;
  code: string;
  requester_id: string | null;
  hospital_id: string;
  blood_group: BloodGroup;
  component: BloodComponent;
  units: number;
  needed_by: NeededBy;
  status: BloodRequestStatus;
  created_at: string;
  hospitals?: Hospital | null;
}

export interface DonorOffer {
  id: string;
  request_id: string;
  donor_id: string;
  visit_time: string;
  status: DonorOfferStatus;
  created_at: string;
  blood_requests?: BloodRequest | null;
}

export interface RequestProgress {
  has_offer: boolean;
  has_confirmed_visit: boolean;
  has_completed_donation: boolean;
}

export const ROLE_ROUTES: Record<AppRole, string> = {
  donor: "/donate",
  requester: "/requests",
  blood_bank: "/blood-bank",
};

export const ROLE_LABELS: Record<AppRole, string> = {
  donor: "Donor",
  requester: "Requester",
  blood_bank: "Blood bank staff",
};

export function formatBloodGroup(bg: string): string {
  return bg.replace("-", "\u2212");
}
