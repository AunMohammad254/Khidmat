"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  ChevronRight,
  Download,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertBox,
  BloodGroupTile,
  Button,
  FormField,
  Input,
  KeyValueRow,
  PageLoader,
  PageShell,
  PageTitle,
  SafetyBox,
  Select,
  StatusDot,
} from "@/components/ui";
import {
  getInventoryStatus,
  MEDICAL_REVIEW_CHECKLIST_ITEMS,
} from "@/lib/security";
import { getSupabaseBrowser } from "@/lib/supabase";
import {
  formatBloodGroup,
  type AuditLogEntry,
  type BloodInventoryItem,
  type BloodRequest,
  type ClinicalUrgency,
  type DonorOffer,
  type Hospital,
  type HospitalVerificationStatus,
  type Profile,
} from "@/lib/types";

type StaffTab =
  | "requests"
  | "offers"
  | "confirmed"
  | "published"
  | "inventory"
  | "partners"
  | "audit";

export default function BloodBankPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [tab, setTab] = useState<StaffTab>("requests");
  const [pendingRequests, setPendingRequests] = useState<BloodRequest[]>([]);
  const [publishedRequests, setPublishedRequests] = useState<BloodRequest[]>(
    []
  );
  const [completedCount, setCompletedCount] = useState(0);
  const [pendingOffers, setPendingOffers] = useState<DonorOffer[]>([]);
  const [confirmedOffers, setConfirmedOffers] = useState<DonorOffer[]>([]);
  const [inventory, setInventory] = useState<BloodInventoryItem[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [activeRequest, setActiveRequest] = useState<BloodRequest | null>(null);
  const [activeOffer, setActiveOffer] = useState<DonorOffer | null>(null);
  const [activeRecord, setActiveRecord] = useState<DonorOffer | null>(null);
  const [editingHospital, setEditingHospital] = useState<Hospital | null>(null);

  // Medical review form state
  const [clinicalUrgency, setClinicalUrgency] =
    useState<ClinicalUrgency>("urgent");
  const [medicalNotes, setMedicalNotes] = useState("");
  const [reviewChecks, setReviewChecks] = useState<Record<string, boolean>>({
    indication_verified: true,
    component_appropriate: true,
    crossmatch_confirmed: true,
  });

  // Partner edit state
  const [partnerStatus, setPartnerStatus] =
    useState<HospitalVerificationStatus>("verified_partner");
  const [partnerLicense, setPartnerLicense] = useState("");
  const [partnerHours, setPartnerHours] = useState("");
  const [partnerPhone, setPartnerPhone] = useState("");

  // Inventory filter
  const [invHospitalFilter, setInvHospitalFilter] = useState<string>("ALL");

  // SMS quick test state
  const [smsPhone, setSmsPhone] = useState("0300-1234567");
  const [smsBody, setSmsBody] = useState(
    "Khidmat Blood Bank Alert: Your blood donation visit slot is confirmed. Please bring your CNIC."
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const supabase = getSupabaseBrowser();
    const [reqRes, offerRes, compRes, invRes, hospRes, auditRes] =
      await Promise.all([
        supabase
          .from("blood_requests")
          .select(
            "id, code, requester_id, hospital_id, blood_group, component, units, needed_by, status, clinical_urgency, crossmatch_required, medical_review_notes, reviewed_at, created_at, hospitals(id, name, area, check_in_desk, verification_status, accreditation_body, license_number, operating_hours)"
          )
          .in("status", ["awaiting_review", "published"])
          .order("created_at", { ascending: true }),
        supabase
          .from("donor_offers")
          .select(
            "id, request_id, donor_id, visit_time, status, screening_passed, created_at, blood_requests(id, code, hospital_id, blood_group, component, units, needed_by, status, hospitals(id, name, area, check_in_desk))"
          )
          .in("status", ["pending_confirmation", "confirmed"])
          .order("created_at", { ascending: true }),
        supabase
          .from("donor_offers")
          .select("id", { count: "exact", head: true })
          .eq("status", "completed"),
        supabase
          .from("blood_inventory")
          .select(
            "id, hospital_id, blood_group, component, units_available, min_threshold, source, updated_at, hospitals(id, name, area, verification_status)"
          )
          .order("hospital_id")
          .order("blood_group"),
        supabase
          .from("hospitals")
          .select(
            "id, name, area, lat, lng, check_in_desk, verification_status, accreditation_body, license_number, blood_bank_phone, operating_hours, verified_at"
          )
          .order("name"),
        supabase
          .from("audit_logs")
          .select(
            "id, actor_id, actor_role, action, target_table, target_id, metadata, created_at"
          )
          .order("created_at", { ascending: false })
          .limit(30),
      ]);

    if (reqRes.data) {
      const allReqs = reqRes.data as unknown as BloodRequest[];
      setPendingRequests(allReqs.filter((r) => r.status === "awaiting_review"));
      setPublishedRequests(allReqs.filter((r) => r.status === "published"));
    }
    if (offerRes.data) {
      const offers = offerRes.data as unknown as DonorOffer[];
      setPendingOffers(
        offers.filter((o) => o.status === "pending_confirmation")
      );
      setConfirmedOffers(offers.filter((o) => o.status === "confirmed"));
    }
    setCompletedCount(compRes.count ?? 0);
    if (invRes.data) {
      setInventory(invRes.data as unknown as BloodInventoryItem[]);
    }
    if (hospRes.data) {
      setHospitals(hospRes.data as unknown as Hospital[]);
    }
    if (auditRes.data) {
      setAuditLogs(auditRes.data as unknown as AuditLogEntry[]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let isStaff = false;

    async function init() {
      try {
        const supabase = getSupabaseBrowser();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
          if (active) setAuthLoading(false);
          return;
        }
        const { data } = await supabase
          .from("profiles")
          .select("id, role, full_name, phone, verification_level")
          .eq("id", session.user.id)
          .single();
        if (!active) return;
        const p = (data as Profile) ?? null;
        setProfile(p);
        if (p?.role === "blood_bank") {
          isStaff = true;
          await loadData();
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    init();

    const supabase = getSupabaseBrowser();
    const channel = supabase
      .channel("blood-bank-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "blood_requests" },
        () => {
          if (isStaff) loadData();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "donor_offers" },
        () => {
          if (isStaff) loadData();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "blood_inventory" },
        () => {
          if (isStaff) loadData();
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [loadData]);

  function openRequestReview(req: BloodRequest) {
    setActiveRequest(req);
    setClinicalUrgency(
      req.clinical_urgency ?? (req.needed_by === "Today" ? "critical" : "urgent")
    );
    setMedicalNotes(req.medical_review_notes ?? "");
    setReviewChecks({
      indication_verified: true,
      component_appropriate: true,
      crossmatch_confirmed: true,
    });
    setError(null);
  }

  function openPartnerEditor(hosp: Hospital) {
    setEditingHospital(hosp);
    setPartnerStatus(hosp.verification_status ?? "verified_partner");
    setPartnerLicense(hosp.license_number ?? "");
    setPartnerHours(hosp.operating_hours ?? "24/7 Blood Bank");
    setPartnerPhone(hosp.blood_bank_phone ?? "");
    setError(null);
  }

  async function handleReviewRequest(
    requestId: string,
    action: "publish" | "return" | "close"
  ) {
    setError(null);
    if (action === "publish") {
      const allChecked = MEDICAL_REVIEW_CHECKLIST_ITEMS.every(
        (item) => reviewChecks[item.key]
      );
      if (!allChecked) {
        setError(
          "Please complete all 3 clinical medical review checks before publishing."
        );
        return;
      }
    }

    setBusy(true);
    try {
      const supabase = getSupabaseBrowser();
      const { error: rpcErr } = await supabase.rpc("review_blood_request", {
        p_request_id: requestId,
        p_action: action,
        p_clinical_urgency: action === "publish" ? clinicalUrgency : null,
        p_medical_notes: medicalNotes.trim() || null,
        p_crossmatch_required: Boolean(reviewChecks.crossmatch_confirmed),
        p_review_checklist: action === "publish" ? reviewChecks : null,
      });
      if (rpcErr) throw rpcErr;
      toast.success(
        action === "publish"
          ? "Medical review passed · Request published"
          : action === "close"
            ? "Request closed"
            : "Returned to requester with notes"
      );
      setActiveRequest(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReviewOffer(
    offerId: string,
    action: "confirm" | "reschedule" | "complete"
  ) {
    setError(null);
    setBusy(true);
    try {
      const supabase = getSupabaseBrowser();
      const { error: rpcErr } = await supabase.rpc("review_donor_offer", {
        p_offer_id: offerId,
        p_action: action,
      });
      if (rpcErr) throw rpcErr;
      toast.success(
        action === "confirm"
          ? "Visit confirmed · Donor notified"
          : action === "complete"
            ? "Donation recorded · Inventory +1 unit"
            : "Asked donor to choose another time"
      );
      setActiveOffer(null);
      setActiveRecord(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAdjustInventory(
    item: BloodInventoryItem,
    delta: number
  ) {
    const nextUnits = Math.max(0, Math.min(500, item.units_available + delta));
    if (nextUnits === item.units_available) return;
    setBusy(true);
    try {
      const supabase = getSupabaseBrowser();
      const { error: rpcErr } = await supabase.rpc("update_blood_inventory", {
        p_hospital_id: item.hospital_id,
        p_blood_group: item.blood_group,
        p_component: item.component,
        p_units_available: nextUnits,
        p_min_threshold: item.min_threshold,
        p_source: "manual",
      });
      if (rpcErr) throw rpcErr;
      toast.success(
        `${item.hospitals?.name ?? item.hospital_id} ${formatBloodGroup(item.blood_group)} → ${nextUnits} units`
      );
      await loadData();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update inventory."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSavePartner(e: React.FormEvent) {
    e.preventDefault();
    if (!editingHospital) return;
    setBusy(true);
    setError(null);
    try {
      const supabase = getSupabaseBrowser();
      const { error: rpcErr } = await supabase.rpc(
        "update_hospital_partnership",
        {
          p_hospital_id: editingHospital.id,
          p_verification_status: partnerStatus,
          p_license_number: partnerLicense.trim(),
          p_operating_hours: partnerHours.trim(),
          p_blood_bank_phone: partnerPhone.trim(),
        }
      );
      if (rpcErr) throw rpcErr;
      toast.success(`Updated partnership for ${editingHospital.name}`);
      setEditingHospital(null);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update hospital."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleExportBackup() {
    setBusy(true);
    try {
      const supabase = getSupabaseBrowser();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) throw new Error("Session expired.");

      const res = await fetch("/api/admin/backup", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "Backup export failed.");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `khidmat-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Zero-PII operational backup downloaded");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleTestSms(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const supabase = getSupabaseBrowser();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) throw new Error("Session expired.");

      const res = await fetch("/api/notifications/sms", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          to: smsPhone,
          message: smsBody,
          event_type: "staff_dispatch_test",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "SMS failed.");
      toast.success(
        data.delivery_status === "delivered"
          ? "Live SMS dispatched via Twilio"
          : "SMS logged in sandbox mode (set TWILIO_* env vars for live carrier SMS)"
      );
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "SMS dispatch failed.");
    } finally {
      setBusy(false);
    }
  }

  if (authLoading) return <PageLoader message="Checking staff access..." />;

  if (!profile || profile.role !== "blood_bank") {
    return (
      <PageShell>
        <div className="space-y-4">
          <PageTitle>Blood bank staff</PageTitle>
          <SafetyBox>
            This section is restricted to blood bank staff. Log in with the{" "}
            <strong>Blood bank staff</strong> demo account to review requests,
            manage live inventory, verify hospital partners, and export backups.
          </SafetyBox>
          <Link
            href="/login?next=/blood-bank"
            className="flex h-[48px] w-full items-center justify-center rounded-[10px] bg-[#A81632] px-4 text-[14px] font-semibold text-white transition hover:bg-[#8B1229]"
          >
            Log in as blood bank staff
          </Link>
        </div>
      </PageShell>
    );
  }

  // Edit hospital partnership modal screen
  if (editingHospital) {
    return (
      <PageShell>
        <form onSubmit={handleSavePartner} className="space-y-5">
          <PageTitle>Hospital partnership</PageTitle>
          <p className="text-sm text-[#64748B]">
            {editingHospital.name} · {editingHospital.area}, Karachi
          </p>

          <FormField id="partnerStatus" label="Partnership status">
            <Select
              id="partnerStatus"
              value={partnerStatus}
              onChange={(e) =>
                setPartnerStatus(e.target.value as HospitalVerificationStatus)
              }
            >
              <option value="verified_partner">
                Verified partner (SBTA accredited)
              </option>
              <option value="pilot">Pilot hospital</option>
              <option value="pending">Pending verification</option>
            </Select>
          </FormField>

          <FormField id="partnerLicense" label="SBTA License / Registration">
            <Input
              id="partnerLicense"
              value={partnerLicense}
              onChange={(e) => setPartnerLicense(e.target.value)}
              placeholder="SBTA-KHI-2026-014"
            />
          </FormField>

          <FormField id="partnerHours" label="Operating hours">
            <Input
              id="partnerHours"
              value={partnerHours}
              onChange={(e) => setPartnerHours(e.target.value)}
              placeholder="24/7 Blood Bank"
            />
          </FormField>

          <FormField id="partnerPhone" label="Blood bank desk phone">
            <Input
              id="partnerPhone"
              value={partnerPhone}
              onChange={(e) => setPartnerPhone(e.target.value)}
              placeholder="021-3580-0100"
            />
          </FormField>

          {error && <AlertBox variant="error">{error}</AlertBox>}

          <div className="space-y-2.5">
            <Button type="submit" loading={busy} loadingText="Saving...">
              Save partnership verification
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEditingHospital(null)}
            >
              Back to partners
            </Button>
          </div>
        </form>
      </PageShell>
    );
  }

  // SCREEN 03: Professional Medical Review of Request
  if (activeRequest) {
    const isPublished = activeRequest.status === "published";
    return (
      <PageShell>
        <div className="space-y-5">
          <PageTitle>
            {isPublished ? "Manage published request" : "Clinical medical review"}
          </PageTitle>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">
              {activeRequest.code}
            </span>
            <StatusDot
              tone={isPublished ? "green" : "amber"}
              label={isPublished ? "Published" : "Awaiting medical review"}
            />
          </div>

          <div className="flex items-center gap-3.5 border-b border-[#E2E8F0] pb-4">
            <BloodGroupTile group={activeRequest.blood_group} />
            <div>
              <p className="text-[16px] font-bold text-[#132238]">
                {activeRequest.hospitals?.name ?? activeRequest.hospital_id}
              </p>
              <p className="text-[13px] text-[#64748B]">
                {activeRequest.hospitals?.area ?? "Karachi"}, Karachi
              </p>
            </div>
          </div>

          <div>
            <KeyValueRow label="Component" value={activeRequest.component} />
            <KeyValueRow
              label="Units requested"
              value={activeRequest.units}
            />
            <KeyValueRow label="Needed" value={activeRequest.needed_by} />
          </div>

          {!isPublished && (
            <div className="space-y-4 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#132238]">
                <Stethoscope className="h-4 w-4 text-[#A81632]" />
                <span>Medical Officer Verification Checklist</span>
              </div>

              <div className="space-y-2">
                {MEDICAL_REVIEW_CHECKLIST_ITEMS.map((item) => (
                  <label
                    key={item.key}
                    className="flex items-start gap-2.5 cursor-pointer text-[12px] text-[#334155]"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(reviewChecks[item.key])}
                      onChange={(e) =>
                        setReviewChecks((prev) => ({
                          ...prev,
                          [item.key]: e.target.checked,
                        }))
                      }
                      className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#A81632]"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>

              <FormField id="clinicalUrgency" label="Clinical urgency triage">
                <Select
                  id="clinicalUrgency"
                  value={clinicalUrgency}
                  onChange={(e) =>
                    setClinicalUrgency(e.target.value as ClinicalUrgency)
                  }
                >
                  <option value="routine">Routine (scheduled transfusion)</option>
                  <option value="urgent">Urgent (within 24 hours)</option>
                  <option value="critical">
                    Critical (immediate priority alert)
                  </option>
                </Select>
              </FormField>

              <FormField
                id="medicalNotes"
                label="Clinical review note (optional, no patient PII)"
              >
                <Input
                  id="medicalNotes"
                  value={medicalNotes}
                  onChange={(e) => setMedicalNotes(e.target.value)}
                  placeholder="e.g. Verified with blood bank ward requisition"
                />
              </FormField>
            </div>
          )}

          <SafetyBox>
            {isPublished
              ? "Close this request once the hospital confirms blood needs have been met or the request is no longer active."
              : "Check the hospital record before publishing. Only the blood group, component, units, hospital, urgency, and timing will be shown."}
          </SafetyBox>

          {error && <AlertBox variant="error">{error}</AlertBox>}

          <div className="space-y-2.5">
            {isPublished ? (
              <>
                <Button
                  type="button"
                  loading={busy}
                  loadingText="Closing..."
                  onClick={() =>
                    handleReviewRequest(activeRequest.id, "close")
                  }
                >
                  Close request
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => setActiveRequest(null)}
                >
                  Back to queue
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  loading={busy}
                  loadingText="Publishing..."
                  onClick={() =>
                    handleReviewRequest(activeRequest.id, "publish")
                  }
                >
                  Approve medical review &amp; publish
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={() =>
                    handleReviewRequest(activeRequest.id, "return")
                  }
                >
                  Return to form
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => setActiveRequest(null)}
                >
                  Back to queue
                </Button>
              </>
            )}
          </div>
        </div>
      </PageShell>
    );
  }

  // SCREEN 06: Review donor offer
  if (activeOffer) {
    const req = activeOffer.blood_requests;
    return (
      <PageShell>
        <div className="space-y-5">
          <PageTitle>Review donor offer</PageTitle>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">
              {req?.code ?? "KH"}
            </span>
            <StatusDot tone="amber" label="Pending confirmation" />
          </div>

          <div className="flex items-center gap-3.5 border-b border-[#E2E8F0] pb-4">
            <BloodGroupTile group={req?.blood_group ?? "O-"} />
            <div>
              <p className="text-[16px] font-bold text-[#132238]">
                {req?.hospitals?.name ?? "Hospital"}
              </p>
              <p className="text-[13px] text-[#64748B]">
                {req?.hospitals?.area ?? "Karachi"}, Karachi
              </p>
            </div>
          </div>

          <div>
            <KeyValueRow label="Visit" value={activeOffer.visit_time} />
            <KeyValueRow
              label="Pre-donation self-screening"
              value={
                activeOffer.screening_passed ? (
                  <span className="text-[#15803D]">Completed (5/5)</span>
                ) : (
                  <span className="text-[#B45309]">Pending in-person</span>
                )
              }
            />
            <KeyValueRow
              label="Check in at"
              value={req?.hospitals?.check_in_desk ?? "Blood bank reception"}
            />
          </div>

          <SafetyBox>
            Confirm that a screening appointment is available. Medical staff
            will verify donor CNIC and perform in-person medical screening.
          </SafetyBox>

          {error && <AlertBox variant="error">{error}</AlertBox>}

          <div className="space-y-2.5">
            <Button
              type="button"
              loading={busy}
              loadingText="Confirming..."
              onClick={() => handleReviewOffer(activeOffer.id, "confirm")}
            >
              Confirm visit &amp; notify donor
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => handleReviewOffer(activeOffer.id, "reschedule")}
            >
              Choose another time
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setActiveOffer(null)}
            >
              Back to offers
            </Button>
          </div>
        </div>
      </PageShell>
    );
  }

  // SCREEN 08: Donation record
  if (activeRecord) {
    const req = activeRecord.blood_requests;
    return (
      <PageShell>
        <div className="space-y-5">
          <PageTitle>Donation record</PageTitle>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">
              {req?.code ?? "KH"}
            </span>
            <StatusDot tone="green" label="Staff view" />
          </div>

          <div className="flex items-center gap-3.5 border-b border-[#E2E8F0] pb-4">
            <BloodGroupTile group={req?.blood_group ?? "O-"} />
            <div>
              <p className="text-[16px] font-bold text-[#132238]">
                {req?.hospitals?.name ?? "Hospital"}
              </p>
              <p className="text-[13px] text-[#64748B]">
                {req?.hospitals?.area ?? "Karachi"}, Karachi
              </p>
            </div>
          </div>

          <div>
            <KeyValueRow label="Visit" value={activeRecord.visit_time} />
            <KeyValueRow
              label="Check in at"
              value={req?.hospitals?.check_in_desk ?? "Blood bank reception"}
            />
          </div>

          <SafetyBox>
            Recording this donation automatically adds <strong>+1 unit</strong> to{" "}
            {req?.hospitals?.name ?? "the hospital"}&apos;s live{" "}
            {req?.blood_group} {req?.component} inventory and writes an immutable
            audit entry. It does not automatically close the request.
          </SafetyBox>

          {error && <AlertBox variant="error">{error}</AlertBox>}

          <div className="space-y-2.5">
            <Button
              type="button"
              loading={busy}
              loadingText="Recording..."
              onClick={() => handleReviewOffer(activeRecord.id, "complete")}
            >
              Record completed donation (+1 inventory)
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setActiveRecord(null)}
            >
              Back to appointment
            </Button>
          </div>
        </div>
      </PageShell>
    );
  }

  const filteredInventory =
    invHospitalFilter === "ALL"
      ? inventory
      : inventory.filter((i) => i.hospital_id === invHospitalFilter);

  const criticalCount = inventory.filter(
    (i) => getInventoryStatus(i.units_available, i.min_threshold) === "critical"
  ).length;

  const STAFF_TABS: { id: StaffTab; label: string }[] = [
    { id: "requests", label: `Review (${pendingRequests.length})` },
    { id: "offers", label: `Offers (${pendingOffers.length})` },
    { id: "confirmed", label: `Visits (${confirmedOffers.length})` },
    { id: "published", label: `Open (${publishedRequests.length})` },
    { id: "inventory", label: `Inventory (${criticalCount}!)` },
    { id: "partners", label: `Partners (${hospitals.length})` },
    { id: "audit", label: "Audit & Backup" },
  ];

  // Blood bank staff queue & operations view
  return (
    <PageShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <PageTitle>Blood bank</PageTitle>
          <StatusDot tone="green" label="Staff view" />
        </div>

        <div className="grid grid-cols-4 gap-2">
          <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-center">
            <p className="text-lg font-bold text-[#132238]">
              {publishedRequests.length}
            </p>
            <p className="text-[11px] font-medium text-[#64748B]">Published</p>
          </div>
          <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-center">
            <p className="text-lg font-bold text-[#A81632]">
              {pendingRequests.length + pendingOffers.length}
            </p>
            <p className="text-[11px] font-medium text-[#64748B]">To review</p>
          </div>
          <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-center">
            <p className="text-lg font-bold text-[#15803D]">{completedCount}</p>
            <p className="text-[11px] font-medium text-[#64748B]">Recorded</p>
          </div>
          <div className="rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-2.5 text-center">
            <p className="text-lg font-bold text-[#991B1B]">{criticalCount}</p>
            <p className="text-[11px] font-medium text-[#991B1B]">
              Low stock
            </p>
          </div>
        </div>

        {/* Scrollable Staff Tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {STAFF_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                tab === t.id
                  ? "bg-[#132238] text-white shadow-xs"
                  : "bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "requests" && (
          <div className="divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0]">
            {pendingRequests.length === 0 ? (
              <p className="py-5 text-sm text-[#64748B]">
                No requests awaiting medical review.
              </p>
            ) : (
              pendingRequests.map((req) => (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => openRequestReview(req)}
                  className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition hover:bg-[#F8FAFC]"
                >
                  <div className="flex items-center gap-3">
                    <BloodGroupTile group={req.blood_group} size="sm" />
                    <div>
                      <p className="text-sm font-semibold text-[#132238]">
                        {req.code} · {req.hospitals?.name ?? req.hospital_id}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {req.component} · {req.units} units · {req.needed_by}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                </button>
              ))
            )}
          </div>
        )}

        {tab === "offers" && (
          <div className="divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0]">
            {pendingOffers.length === 0 ? (
              <p className="py-5 text-sm text-[#64748B]">
                No donor offers pending confirmation.
              </p>
            ) : (
              pendingOffers.map((offer) => {
                const req = offer.blood_requests;
                return (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => setActiveOffer(offer)}
                    className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition hover:bg-[#F8FAFC]"
                  >
                    <div className="flex items-center gap-3">
                      <BloodGroupTile
                        group={req?.blood_group ?? "O-"}
                        size="sm"
                      />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-[#132238]">
                            {req?.code ?? "KH"} ·{" "}
                            {req?.hospitals?.name ?? "Hospital"}
                          </p>
                          {offer.screening_passed && (
                            <span className="rounded-full bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-semibold text-[#166534]">
                              Pre-screened
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#64748B]">
                          Visit: {offer.visit_time}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                  </button>
                );
              })
            )}
          </div>
        )}

        {tab === "confirmed" && (
          <div className="divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0]">
            {confirmedOffers.length === 0 ? (
              <p className="py-5 text-sm text-[#64748B]">
                No confirmed visits ready to record.
              </p>
            ) : (
              confirmedOffers.map((offer) => {
                const req = offer.blood_requests;
                return (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => setActiveRecord(offer)}
                    className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition hover:bg-[#F8FAFC]"
                  >
                    <div className="flex items-center gap-3">
                      <BloodGroupTile
                        group={req?.blood_group ?? "O-"}
                        size="sm"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#132238]">
                          {req?.code ?? "KH"} ·{" "}
                          {req?.hospitals?.name ?? "Hospital"}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          Booked: {offer.visit_time}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                  </button>
                );
              })
            )}
          </div>
        )}

        {tab === "published" && (
          <div className="divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0]">
            {publishedRequests.length === 0 ? (
              <p className="py-5 text-sm text-[#64748B]">
                No open published requests.
              </p>
            ) : (
              publishedRequests.map((req) => (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => openRequestReview(req)}
                  className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition hover:bg-[#F8FAFC]"
                >
                  <div className="flex items-center gap-3">
                    <BloodGroupTile group={req.blood_group} size="sm" />
                    <div>
                      <p className="text-sm font-semibold text-[#132238]">
                        {req.code} · {req.hospitals?.name ?? req.hospital_id}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {req.component} · {req.units} units · {req.needed_by}
                        {req.clinical_urgency ? ` · ${req.clinical_urgency}` : ""}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                </button>
              ))
            )}
          </div>
        )}

        {/* LIVE BLOOD BANK INVENTORY TAB */}
        {tab === "inventory" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Select
                value={invHospitalFilter}
                onChange={(e) => setInvHospitalFilter(e.target.value)}
                aria-label="Filter inventory by hospital"
              >
                <option value="ALL">All partner hospitals</option>
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0]">
              {filteredInventory.map((item) => {
                const st = getInventoryStatus(
                  item.units_available,
                  item.min_threshold
                );
                const badgeStyle =
                  st === "critical"
                    ? "bg-[#FEE2E2] text-[#991B1B]"
                    : st === "low"
                      ? "bg-[#FEF3C7] text-[#92400E]"
                      : "bg-[#DCFCE7] text-[#166534]";
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BloodGroupTile group={item.blood_group} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#132238]">
                          {item.hospitals?.name ?? item.hospital_id}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                          <span>{item.component}</span>
                          <span>·</span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold capitalize ${badgeStyle}`}
                          >
                            {st}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busy || item.units_available <= 0}
                        onClick={() => handleAdjustInventory(item, -1)}
                        aria-label="Decrease stock by 1"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBD5E1] text-[#132238] hover:bg-[#F8FAFC] disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-bold text-[#132238]">
                        {item.units_available}
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAdjustInventory(item, 1)}
                        aria-label="Increase stock by 1"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBD5E1] text-[#132238] hover:bg-[#F8FAFC] disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <SafetyBox>
              Hospital LIMS/HIS systems can push automated stock updates via{" "}
              <code className="font-mono text-xs">POST /api/inventory/sync</code>{" "}
              using a staff Bearer token. Completed donations also increment
              inventory automatically.
            </SafetyBox>
          </div>
        )}

        {/* VERIFIED HOSPITAL PARTNERSHIPS TAB */}
        {tab === "partners" && (
          <div className="divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0]">
            {hospitals.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => openPartnerEditor(h)}
                className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition hover:bg-[#F8FAFC]"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-[#132238]">
                      {h.name}
                    </p>
                    {h.verification_status === "verified_partner" && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-semibold text-[#166534]">
                        <BadgeCheck className="h-3 w-3" />
                        <span>{h.accreditation_body ?? "SBTA"}</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B]">
                    {h.area} · {h.license_number || "Pending license"} ·{" "}
                    {h.operating_hours || "24/7"}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
              </button>
            ))}
          </div>
        )}

        {/* PRIVACY AUDIT LOG, BACKUP & SMS DISPATCH TAB */}
        {tab === "audit" && (
          <div className="space-y-5">
            <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#132238]">
                  <ShieldCheck className="h-4 w-4 text-[#15803D]" />
                  <span>Operational Backup Snapshot</span>
                </div>
                <Link
                  href="/status"
                  className="text-xs font-semibold text-[#A81632] hover:underline"
                >
                  System health
                </Link>
              </div>
              <p className="text-xs text-[#64748B]">
                Exports hospitals, live blood inventory, blood requests, and
                audit logs as JSON with <strong>zero patient or donor PII</strong>.
              </p>
              <Button
                type="button"
                variant="secondary"
                loading={busy}
                loadingText="Exporting..."
                onClick={handleExportBackup}
              >
                <Download className="h-4 w-4" />
                <span>Download Zero-PII Backup JSON</span>
              </Button>
            </div>

            <form
              onSubmit={handleTestSms}
              className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3"
            >
              <p className="text-sm font-bold text-[#132238]">
                SMS Gateway Dispatch (Twilio / Sandbox)
              </p>
              <FormField id="smsPhone" label="Recipient mobile (Pakistan)">
                <Input
                  id="smsPhone"
                  value={smsPhone}
                  onChange={(e) => setSmsPhone(e.target.value)}
                  placeholder="0300-1234567"
                />
              </FormField>
              <FormField id="smsBody" label="Alert message">
                <Input
                  id="smsBody"
                  value={smsBody}
                  onChange={(e) => setSmsBody(e.target.value)}
                />
              </FormField>
              <Button type="submit" loading={busy} loadingText="Dispatching...">
                <Send className="h-4 w-4" />
                <span>Send SMS alert</span>
              </Button>
            </form>

            <div className="space-y-2">
              <p className="text-sm font-bold text-[#132238]">
                Immutable Security &amp; Audit Trail ({auditLogs.length})
              </p>
              {auditLogs.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  No audit events recorded yet. Actions like publishing requests,
                  updating stock, or exporting backups are automatically logged
                  here.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0]">
                  {auditLogs.map((entry) => (
                    <div key={entry.id} className="py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#132238]">
                          {entry.action}
                        </span>
                        <span className="text-[11px] text-[#64748B]">
                          {new Date(entry.created_at).toLocaleString("en-PK", {
                            timeZone: "Asia/Karachi",
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="text-[#64748B]">
                        {entry.actor_role} → {entry.target_table} (
                        {entry.target_id})
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
