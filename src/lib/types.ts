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

export type HospitalVerificationStatus =
  | "verified_partner"
  | "pilot"
  | "pending";

export type ClinicalUrgency = "routine" | "urgent" | "critical";

export type VerificationLevel =
  | "unverified"
  | "phone_verified"
  | "cnic_verified"
  | "staff_verified";

export interface Hospital {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  check_in_desk: string;
  verification_status?: HospitalVerificationStatus;
  accreditation_body?: string;
  license_number?: string;
  blood_bank_phone?: string;
  operating_hours?: string;
  verified_at?: string | null;
}

export interface Profile {
  id: string;
  role: AppRole;
  full_name: string;
  phone: string;
  verification_level?: VerificationLevel;
  phone_verified_at?: string | null;
  cnic_last4?: string;
  verified_at?: string | null;
  sms_opt_in?: boolean;
  push_opt_in?: boolean;
}

export interface MedicalReviewChecklist {
  indication_verified?: boolean;
  component_appropriate?: boolean;
  crossmatch_confirmed?: boolean;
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
  clinical_urgency?: ClinicalUrgency;
  crossmatch_required?: boolean;
  medical_review_notes?: string;
  medical_reviewer_id?: string | null;
  reviewed_at?: string | null;
  review_checklist?: MedicalReviewChecklist | null;
  created_at: string;
  hospitals?: Hospital | null;
}

export interface DonorOffer {
  id: string;
  request_id: string;
  donor_id: string;
  visit_time: string;
  visit_at?: string | null;
  status: DonorOfferStatus;
  screening_passed?: boolean;
  screening_completed_at?: string | null;
  created_at: string;
  blood_requests?: BloodRequest | null;
}

export interface BloodInventoryItem {
  id: string;
  hospital_id: string;
  blood_group: BloodGroup;
  component: BloodComponent;
  units_available: number;
  min_threshold: number;
  source: "manual" | "api_sync" | "donation_recorded";
  updated_at: string;
  hospitals?: Pick<Hospital, "id" | "name" | "area" | "verification_status"> | null;
}

export interface AuditLogEntry {
  id: string;
  actor_id: string | null;
  actor_role: string;
  action: string;
  target_table: string;
  target_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface NotificationLog {
  id: string;
  user_id: string;
  channel: "in_app" | "push" | "sms";
  event_type: string;
  title: string;
  body: string;
  delivery_status: "queued" | "delivered" | "simulated_sandbox" | "failed";
  read_at: string | null;
  created_at: string;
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

export const VERIFICATION_LABELS: Record<VerificationLevel, string> = {
  unverified: "Unverified",
  phone_verified: "Phone verified",
  cnic_verified: "CNIC verified",
  staff_verified: "Hospital verified",
};

export function formatBloodGroup(bg: string): string {
  return bg.replace("-", "\u2212");
}
