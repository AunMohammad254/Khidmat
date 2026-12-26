"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  Crosshair,
  ExternalLink,
  MapPin,
  Radar,
  RotateCcw,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertBox,
  BloodGroupTile,
  Button,
  FormField,
  KeyValueRow,
  PageLoader,
  PageShell,
  PageTitle,
  SafetyBox,
  Select,
  StatusDot,
} from "@/components/ui";
import {
  buildWhatsAppShareUrl,
  canDonorHelp,
  DONOR_CAN_DONATE_TO,
  getVisitTimeSlots,
  haversineKm,
  KARACHI_AREAS,
} from "@/lib/blood";
import { DONOR_SCREENING_QUESTIONS } from "@/lib/security";
import { getSupabaseBrowser } from "@/lib/supabase";
import {
  BLOOD_GROUPS,
  COMPONENTS,
  formatBloodGroup,
  type BloodComponent,
  type BloodGroup,
  type BloodRequest,
  type DonorOffer,
} from "@/lib/types";

function DonateContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedId = searchParams.get("request");

  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"radar" | "visits">("radar");

  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [myOffers, setMyOffers] = useState<DonorOffer[]>([]);

  // Interactive Radar filters
  const [filterGroup, setFilterGroup] = useState<string>("ALL");
  const [filterComponent, setFilterComponent] = useState<string>("ALL");
  const [filterTiming, setFilterTiming] = useState<string>("ALL");
  const [compatibleMode, setCompatibleMode] = useState(false);
  const [myArea, setMyArea] = useState<string>("ALL");
  const [gpsCoords, setGpsCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [locating, setLocating] = useState(false);
  const [showMatrix, setShowMatrix] = useState(false);

  // Detail views
  const [selectedRequest, setSelectedRequest] = useState<BloodRequest | null>(
    null
  );
  const [selectedOffer, setSelectedOffer] = useState<DonorOffer | null>(null);
  const [selectedSlotIso, setSelectedSlotIso] = useState<string>("");
  const [rescheduleSlotIso, setRescheduleSlotIso] = useState<string>("");
  const [screeningChecks, setScreeningChecks] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (uid: string | null) => {
      const supabase = getSupabaseBrowser();
      const { data: reqData } = await supabase
        .from("blood_requests")
        .select(
          "id, code, requester_id, hospital_id, blood_group, component, units, needed_by, status, clinical_urgency, crossmatch_required, reviewed_at, created_at, hospitals(id, name, area, lat, lng, check_in_desk, verification_status, accreditation_body, license_number, operating_hours)"
        )
        .eq("status", "published")
        .order("created_at", { ascending: false });

      const list = (reqData ?? []) as unknown as BloodRequest[];
      setRequests(list);

      if (preselectedId) {
        const match = list.find((r) => r.id === preselectedId);
        if (match) setSelectedRequest((prev) => prev ?? match);
      }

      if (uid) {
        const { data: offerData } = await supabase
          .from("donor_offers")
          .select(
            "id, request_id, donor_id, visit_time, status, screening_passed, created_at, blood_requests(id, code, hospital_id, blood_group, component, units, needed_by, status, hospitals(id, name, area, lat, lng, check_in_desk, verification_status, operating_hours))"
          )
          .eq("donor_id", uid)
          .order("created_at", { ascending: false });

        if (offerData) {
          const offers = offerData as unknown as DonorOffer[];
          setMyOffers(offers);
          setSelectedOffer((prev) =>
            prev ? offers.find((o) => o.id === prev.id) ?? prev : null
          );
        }
      }
    },
    [preselectedId]
  );

  useEffect(() => {
    let active = true;
    let currentUid: string | null = null;

    async function init() {
      try {
        const supabase = getSupabaseBrowser();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        currentUid = session?.user.id ?? null;
        if (!active) return;
        setUserId(currentUid);
        await loadData(currentUid);
      } finally {
        if (active) setLoading(false);
      }
    }
    init();

    const supabase = getSupabaseBrowser();
    const channel = supabase
      .channel("donate-radar-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "blood_requests" },
        () => loadData(currentUid)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "donor_offers" },
        () => loadData(currentUid)
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [loadData]);

  const offerSlots = useMemo(
    () => (selectedRequest ? getVisitTimeSlots(selectedRequest.needed_by) : []),
    [selectedRequest]
  );

  useEffect(() => {
    setSelectedSlotIso(offerSlots[0]?.iso ?? "");
  }, [offerSlots]);

  const rescheduleSlots = useMemo(
    () =>
      selectedOffer?.blood_requests
        ? getVisitTimeSlots(selectedOffer.blood_requests.needed_by)
        : [],
    [selectedOffer]
  );

  useEffect(() => {
    setRescheduleSlotIso(rescheduleSlots[0]?.iso ?? "");
  }, [rescheduleSlots]);

  function handleLocateMe() {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported in this browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setMyArea("GPS");
        setLocating(false);
        toast.success("Sorted hospitals by your current location");
      },
      () => {
        setLocating(false);
        toast.error(
          "Could not access GPS. Choose a Karachi area from the dropdown."
        );
      },
      { timeout: 8000 }
    );
  }

  function resetFilters() {
    setFilterGroup("ALL");
    setFilterComponent("ALL");
    setFilterTiming("ALL");
    setCompatibleMode(false);
    setMyArea("ALL");
    setGpsCoords(null);
  }

  async function handleCopyShare(req: BloodRequest) {
    const url = `${window.location.origin}/share/${encodeURIComponent(req.code)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`Copied share link for ${req.code}`);
    } catch {
      toast.info(url);
    }
  }

  function handleWhatsAppShare(req: BloodRequest) {
    const shareUrl = `${window.location.origin}/share/${encodeURIComponent(
      req.code
    )}`;
    const waUrl = buildWhatsAppShareUrl({
      code: req.code,
      bloodGroup: formatBloodGroup(req.blood_group),
      component: req.component,
      units: req.units,
      hospitalName: req.hospitals?.name ?? req.hospital_id,
      area: req.hospitals?.area ?? "Karachi",
      neededBy: req.needed_by,
      shareUrl,
    });
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }

  function getMapsUrl(name: string, area: string) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${name}, ${area}, Karachi`
    )}`;
  }

  async function handleSendOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRequest) return;
    setError(null);

    if (!userId) {
      router.push(`/login?next=/donate?request=${selectedRequest.id}`);
      return;
    }

    const chosenSlot = offerSlots.find((s) => s.iso === selectedSlotIso);
    if (!chosenSlot) {
      setError("No valid future time slots remain before this deadline.");
      return;
    }

    const allScreened = DONOR_SCREENING_QUESTIONS.every(
      (q) => screeningChecks[q.id] === true
    );
    if (!allScreened) {
      setError(
        "Please confirm all 5 pre-donation medical self-screening items before booking."
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowser();
      const { data: newOfferId, error: rpcErr } = await supabase.rpc(
        "submit_donor_offer",
        {
          p_request_id: selectedRequest.id,
          p_visit_time: chosenSlot.label,
          p_visit_at: chosenSlot.iso,
          p_screening_passed: allScreened,
        }
      );

      if (rpcErr) throw rpcErr;

      toast.success("Visit offer sent to blood bank");
      setScreeningChecks({});
      await loadData(userId);
      setSelectedRequest(null);
      setActiveTab("visits");

      if (newOfferId) {
        const { data: offerRow } = await supabase
          .from("donor_offers")
          .select(
            "id, request_id, donor_id, visit_time, status, created_at, blood_requests(id, code, hospital_id, blood_group, component, units, needed_by, status, hospitals(id, name, area, lat, lng, check_in_desk))"
          )
          .eq("id", newOfferId)
          .single();
        if (offerRow) setSelectedOffer(offerRow as unknown as DonorOffer);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send offer.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOffer) return;
    setError(null);

    const chosenSlot = rescheduleSlots.find((s) => s.iso === rescheduleSlotIso);
    if (!chosenSlot) {
      setError("Please select a valid future visit time.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowser();
      const { error: rpcErr } = await supabase.rpc("reschedule_donor_offer", {
        p_offer_id: selectedOffer.id,
        p_visit_time: chosenSlot.label,
        p_visit_at: chosenSlot.iso,
      });

      if (rpcErr) throw rpcErr;

      toast.success("Updated visit time sent for confirmation");
      await loadData(userId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not reschedule offer."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <PageLoader message="Scanning Karachi blood requests..." />;

  // SCREEN 07: Visit confirmed / Reschedule / Recorded
  if (selectedOffer) {
    const req = selectedOffer.blood_requests;
    const isConfirmed =
      selectedOffer.status === "confirmed" ||
      selectedOffer.status === "completed";
    const needsReschedule = selectedOffer.status === "reschedule_requested";

    return (
      <PageShell>
        <div className="space-y-5">
          <PageTitle>
            {selectedOffer.status === "completed"
              ? "Donation recorded"
              : isConfirmed
                ? "Visit confirmed"
                : needsReschedule
                  ? "Choose another time"
                  : "Offer sent"}
          </PageTitle>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">
              {req?.code ?? "KH"}
            </span>
            <StatusDot
              tone={isConfirmed ? "green" : "amber"}
              label={
                selectedOffer.status === "completed"
                  ? "Donation recorded"
                  : isConfirmed
                    ? "Appointment booked"
                    : needsReschedule
                      ? "Reschedule requested"
                      : "Pending confirmation"
              }
            />
          </div>

          <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div className="flex items-center gap-3.5">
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
            {req?.hospitals && (
              <a
                href={getMapsUrl(req.hospitals.name, req.hospitals.area)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-semibold text-[#132238] hover:bg-[#F8FAFC]"
              >
                <MapPin className="h-3.5 w-3.5 text-[#A81632]" />
                <span>Maps</span>
              </a>
            )}
          </div>

          <div>
            <KeyValueRow label="Visit" value={selectedOffer.visit_time} />
            <KeyValueRow
              label="Check in at"
              value={req?.hospitals?.check_in_desk ?? "Blood bank reception"}
            />
          </div>

          {needsReschedule ? (
            <form onSubmit={handleReschedule} className="space-y-4">
              <SafetyBox>
                The blood bank asked for another visit time. Choose an updated
                slot below to send it back for confirmation.
              </SafetyBox>

              <FormField id="rescheduleSlot" label="New preferred visit time">
                <Select
                  id="rescheduleSlot"
                  value={rescheduleSlotIso}
                  onChange={(e) => setRescheduleSlotIso(e.target.value)}
                >
                  {rescheduleSlots.map((s) => (
                    <option key={s.iso} value={s.iso}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </FormField>

              {error && <AlertBox variant="error">{error}</AlertBox>}

              <Button
                type="submit"
                loading={submitting}
                loadingText="Updating time..."
              >
                Send updated visit time
              </Button>
            </form>
          ) : (
            <SafetyBox>
              {selectedOffer.status === "completed"
                ? "Thank you. Blood bank staff have recorded your completed donation."
                : isConfirmed
                  ? "Check in at the blood bank. Staff will review your health and decide whether you can donate."
                  : "Wait for the blood bank to confirm your visit before travelling."}
            </SafetyBox>
          )}

          <p className="text-[13px] text-[#64748B]">
            Your personal details are hidden from the requester.
          </p>

          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setSelectedOffer(null);
              setError(null);
            }}
          >
            Back to my visits
          </Button>
        </div>
      </PageShell>
    );
  }

  // SCREEN 05: Offer a visit
  if (selectedRequest) {
    return (
      <PageShell>
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <PageTitle>Offer a visit</PageTitle>
            <span className="text-xs font-semibold text-[#64748B]">
              {selectedRequest.code}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div className="flex items-center gap-3.5">
              <BloodGroupTile group={selectedRequest.blood_group} />
              <div>
                <p className="text-[16px] font-bold text-[#132238]">
                  {selectedRequest.hospitals?.name ??
                    selectedRequest.hospital_id}
                </p>
                <p className="text-[13px] text-[#64748B]">
                  {selectedRequest.hospitals?.area ?? "Karachi"}, Karachi
                </p>
              </div>
            </div>
            {selectedRequest.hospitals && (
              <a
                href={getMapsUrl(
                  selectedRequest.hospitals.name,
                  selectedRequest.hospitals.area
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-semibold text-[#132238] hover:bg-[#F8FAFC]"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#A81632]" />
                <span>Directions</span>
              </a>
            )}
          </div>

          <div>
            <KeyValueRow
              label="Component"
              value={selectedRequest.component}
            />
            <KeyValueRow
              label="Units requested"
              value={selectedRequest.units}
            />
            <KeyValueRow label="Needed" value={selectedRequest.needed_by} />
            {selectedRequest.hospitals?.verification_status ===
              "verified_partner" && (
              <KeyValueRow
                label="Hospital partnership"
                value={
                  <span className="inline-flex items-center gap-1 text-[#15803D]">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    <span>
                      Verified ({selectedRequest.hospitals.accreditation_body ?? "SBTA"})
                    </span>
                  </span>
                }
              />
            )}
            {selectedRequest.hospitals?.license_number && (
              <KeyValueRow
                label="Registration"
                value={selectedRequest.hospitals.license_number}
              />
            )}
            {selectedRequest.hospitals?.operating_hours && (
              <KeyValueRow
                label="Blood bank hours"
                value={selectedRequest.hospitals.operating_hours}
              />
            )}
          </div>

          <form onSubmit={handleSendOffer} className="space-y-4">
            <FormField
              id="visitTime"
              label={`Preferred visit time (Karachi · within ${selectedRequest.needed_by.toLowerCase()})`}
            >
              <Select
                id="visitTime"
                value={selectedSlotIso}
                onChange={(e) => setSelectedSlotIso(e.target.value)}
                disabled={offerSlots.length === 0}
              >
                {offerSlots.length === 0 ? (
                  <option value="">No slots remaining today</option>
                ) : (
                  offerSlots.map((slot) => (
                    <option key={slot.iso} value={slot.iso}>
                      {slot.label}
                    </option>
                  ))
                )}
              </Select>
            </FormField>

            {/* Pre-Donation Medical Self-Screening */}
            <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#132238]">
                  Pre-donation medical self-screening
                </p>
                <span className="text-[11px] font-semibold text-[#64748B]">
                  {
                    DONOR_SCREENING_QUESTIONS.filter(
                      (q) => screeningChecks[q.id]
                    ).length
                  }
                  /{DONOR_SCREENING_QUESTIONS.length}
                </span>
              </div>
              <div className="space-y-2">
                {DONOR_SCREENING_QUESTIONS.map((q) => (
                  <label
                    key={q.id}
                    className="flex items-start gap-2.5 cursor-pointer text-[12px] leading-snug text-[#334155]"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(screeningChecks[q.id])}
                      onChange={(e) =>
                        setScreeningChecks((prev) => ({
                          ...prev,
                          [q.id]: e.target.checked,
                        }))
                      }
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CBD5E1] accent-[#A81632]"
                    />
                    <span>{q.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <SafetyBox>
              Wait for the blood bank to confirm your visit before travelling.
              Licensed medical staff always perform final hemoglobin and
              serology screening in person.
            </SafetyBox>

            {error && <AlertBox variant="error">{error}</AlertBox>}

            <div className="space-y-2.5">
              <Button
                type="submit"
                disabled={offerSlots.length === 0}
                loading={submitting}
                loadingText="Sending offer..."
              >
                Send offer
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleWhatsAppShare(selectedRequest)}
                >
                  <Share2 className="h-4 w-4" />
                  <span>WhatsApp</span>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleCopyShare(selectedRequest)}
                >
                  <Copy className="h-4 w-4" />
                  <span>Copy link</span>
                </Button>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setSelectedRequest(null);
                  setError(null);
                }}
              >
                Back to radar
              </Button>
            </div>
          </form>
        </div>
      </PageShell>
    );
  }

  // INTERACTIVE KARACHI BLOOD RADAR (Screen 04 Enhanced)
  const originCoords =
    myArea === "GPS" && gpsCoords
      ? gpsCoords
      : myArea !== "ALL"
        ? KARACHI_AREAS.find((a) => a.name === myArea) ?? null
        : null;

  const groupCounts = requests.reduce<Record<string, number>>((acc, r) => {
    acc[r.blood_group] = (acc[r.blood_group] ?? 0) + 1;
    return acc;
  }, {});

  const enriched = requests
    .map((req) => {
      const distanceKm =
        originCoords && req.hospitals
          ? haversineKm(
              originCoords.lat,
              originCoords.lng,
              req.hospitals.lat,
              req.hospitals.lng
            )
          : null;
      return { req, distanceKm };
    })
    .filter(({ req }) => {
      if (filterGroup !== "ALL") {
        if (compatibleMode) {
          if (
            !canDonorHelp(
              filterGroup as BloodGroup,
              req.blood_group,
              req.component
            )
          ) {
            return false;
          }
        } else if (req.blood_group !== filterGroup) {
          return false;
        }
      }
      if (filterComponent !== "ALL" && req.component !== filterComponent) {
        return false;
      }
      if (filterTiming !== "ALL" && req.needed_by !== filterTiming) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (a.req.needed_by === "Today" && b.req.needed_by !== "Today") return -1;
      if (b.req.needed_by === "Today" && a.req.needed_by !== "Today") return 1;
      return 0;
    });

  const totalUnitsOpen = enriched.reduce((sum, item) => sum + item.req.units, 0);
  const hasActiveFilters =
    filterGroup !== "ALL" ||
    filterComponent !== "ALL" ||
    filterTiming !== "ALL" ||
    myArea !== "ALL";

  return (
    <PageShell>
      <div className="space-y-4">
        {/* Header + Live Radar Status */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <PageTitle>Karachi Blood Radar</PageTitle>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <span className="h-2 w-2 rounded-full bg-[#15803D] animate-pulse" />
              <span>
                Live · {enriched.length} open request
                {enriched.length === 1 ? "" : "s"} · {totalUnitsOpen} unit
                {totalUnitsOpen === 1 ? "" : "s"}
              </span>
            </p>
          </div>
          <Radar className="h-6 w-6 text-[#A81632] shrink-0" />
        </div>

        {/* Radar / My Visits Tab Bar */}
        <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-[#F1F5F9] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("radar")}
            className={`h-9 rounded-lg text-xs font-semibold transition ${
              activeTab === "radar"
                ? "bg-white text-[#132238] shadow-xs"
                : "text-[#64748B]"
            }`}
          >
            Open radar ({requests.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("visits")}
            className={`h-9 rounded-lg text-xs font-semibold transition ${
              activeTab === "visits"
                ? "bg-white text-[#132238] shadow-xs"
                : "text-[#64748B]"
            }`}
          >
            My visits ({myOffers.length})
          </button>
        </div>

        {activeTab === "visits" ? (
          <div className="space-y-3">
            {myOffers.length === 0 ? (
              <SafetyBox>
                You have no scheduled blood bank visits yet. Browse the Open
                radar tab to offer a visit.
              </SafetyBox>
            ) : (
              <div className="divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0]">
                {myOffers.map((offer) => {
                  const req = offer.blood_requests;
                  return (
                    <button
                      key={offer.id}
                      type="button"
                      onClick={() => setSelectedOffer(offer)}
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
                            {offer.visit_time}
                          </p>
                          <div className="mt-0.5">
                            <StatusDot
                              tone={
                                offer.status === "confirmed" ||
                                offer.status === "completed"
                                  ? "green"
                                  : "amber"
                              }
                              label={
                                offer.status === "completed"
                                  ? "Donation recorded"
                                  : offer.status === "confirmed"
                                    ? "Appointment booked"
                                    : offer.status === "reschedule_requested"
                                      ? "Action needed: choose another time"
                                      : "Pending confirmation"
                              }
                            />
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Interactive 1-Tap Blood Group Pill Bar */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#334155]">
                  Your blood group
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A81632] hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset filters</span>
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setFilterGroup("ALL");
                    setCompatibleMode(false);
                  }}
                  className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition ${
                    filterGroup === "ALL"
                      ? "border-[#A81632] bg-[#A81632] text-white"
                      : "border-[#CBD5E1] bg-white text-[#132238] hover:bg-[#F8FAFC]"
                  }`}
                >
                  All ({requests.length})
                </button>
                {BLOOD_GROUPS.map((bg) => {
                  const selected = filterGroup === bg;
                  const count = groupCounts[bg] ?? 0;
                  return (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => setFilterGroup(bg)}
                      className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition ${
                        selected
                          ? "border-[#A81632] bg-[#A81632] text-white"
                          : "border-[#CBD5E1] bg-white text-[#132238] hover:border-[#A81632]/50"
                      }`}
                    >
                      {formatBloodGroup(bg)}
                      {count > 0 && (
                        <span
                          className={`ml-1 text-[10px] ${
                            selected ? "text-white/80" : "text-[#64748B]"
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RBC-Only Compatibility Toggle */}
            {filterGroup !== "ALL" && (
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[13px]">
                <div>
                  <p className="font-semibold text-[#132238]">
                    Include compatible Red cell requests for{" "}
                    {formatBloodGroup(filterGroup)}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Red cells:{" "}
                    {DONOR_CAN_DONATE_TO[filterGroup as BloodGroup]
                      .map(formatBloodGroup)
                      .join(", ")}{" "}
                    · Platelets &amp; Plasma require exact group match.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={compatibleMode}
                  onChange={(e) => setCompatibleMode(e.target.checked)}
                  className="h-4 w-4 accent-[#A81632]"
                />
              </label>
            )}

            {/* Area + GPS Locate + Component & Timing Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="myArea"
                  className="mb-1 block text-[12px] font-semibold text-[#334155]"
                >
                  Distance from
                </label>
                <div className="flex gap-1.5">
                  <Select
                    id="myArea"
                    value={myArea}
                    onChange={(e) => {
                      setMyArea(e.target.value);
                      if (e.target.value !== "GPS") setGpsCoords(null);
                    }}
                    className="h-10 text-xs"
                  >
                    <option value="ALL">All Karachi areas</option>
                    {gpsCoords && <option value="GPS">My GPS location</option>}
                    {KARACHI_AREAS.map((a) => (
                      <option key={a.name} value={a.name}>
                        {a.name}
                      </option>
                    ))}
                  </Select>
                  <button
                    type="button"
                    onClick={handleLocateMe}
                    disabled={locating}
                    title="Sort by my current GPS location"
                    aria-label="Use my current location"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-white text-[#132238] transition hover:border-[#A81632] hover:text-[#A81632] disabled:opacity-50"
                  >
                    <Crosshair
                      className={`h-4 w-4 ${locating ? "animate-spin" : ""}`}
                    />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label
                    htmlFor="filterComp"
                    className="mb-1 block text-[12px] font-semibold text-[#334155]"
                  >
                    Component
                  </label>
                  <Select
                    id="filterComp"
                    value={filterComponent}
                    onChange={(e) => setFilterComponent(e.target.value)}
                    className="h-10 text-xs"
                  >
                    <option value="ALL">All</option>
                    {COMPONENTS.map((c: BloodComponent) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label
                    htmlFor="filterTiming"
                    className="mb-1 block text-[12px] font-semibold text-[#334155]"
                  >
                    Needed
                  </label>
                  <Select
                    id="filterTiming"
                    value={filterTiming}
                    onChange={(e) => setFilterTiming(e.target.value)}
                    className="h-10 text-xs"
                  >
                    <option value="ALL">Any time</option>
                    <option value="Today">Today</option>
                    <option value="Tomorrow">Tomorrow</option>
                    <option value="Within 3 days">Within 3 days</option>
                  </Select>
                </div>
              </div>
            </div>

            {/* Live Request Cards */}
            <section className="space-y-2.5 pt-1">
              {enriched.length === 0 ? (
                <div className="rounded-[10px] border border-dashed border-[#CBD5E1] p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#132238]">
                    No matching hospital requests right now.
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="text-xs font-semibold text-[#A81632] underline"
                    >
                      Clear all filters
                    </button>
                  )}
                </div>
              ) : (
                enriched.map(({ req, distanceKm }) => (
                  <div
                    key={req.id}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 transition hover:border-[#A81632]/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <BloodGroupTile group={req.blood_group} />
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-[15px] font-bold text-[#132238]">
                              {req.hospitals?.name ?? req.hospital_id}
                            </p>
                            <span className="text-[11px] font-semibold text-[#64748B]">
                              {req.code}
                            </span>
                          </div>
                          <p className="text-[13px] text-[#64748B]">
                            {req.hospitals?.area ?? "Karachi"} · {req.component}{" "}
                            · {req.units} unit{req.units > 1 ? "s" : ""}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                req.needed_by === "Today"
                                  ? "bg-[#FCEEF1] text-[#A81632]"
                                  : "bg-[#F1F5F9] text-[#475569]"
                              }`}
                            >
                              Needed {req.needed_by.toLowerCase()}
                            </span>
                            {distanceKm !== null && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#EFF4F9] px-2 py-0.5 text-[11px] font-semibold text-[#132238]">
                                <MapPin className="h-3 w-3 text-[#A81632]" />
                                ~{distanceKm} km
                              </span>
                            )}
                            {compatibleMode &&
                              filterGroup !== "ALL" &&
                              req.component === "Red cells" &&
                              req.blood_group !== filterGroup && (
                                <span className="rounded-full bg-[#F0FDF4] px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                                  Red-cell compatible
                                </span>
                              )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2 border-t border-[#F1F5F9] pt-2.5">
                      <button
                        type="button"
                        onClick={() => setSelectedRequest(req)}
                        className="flex h-9 flex-1 items-center justify-center rounded-lg bg-[#A81632] px-3 text-xs font-semibold text-white transition hover:bg-[#8B1229]"
                      >
                        Offer visit
                      </button>
                      {req.hospitals && (
                        <a
                          href={getMapsUrl(
                            req.hospitals.name,
                            req.hospitals.area
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs font-semibold text-[#132238] hover:bg-[#F8FAFC]"
                        >
                          <MapPin className="h-3.5 w-3.5 text-[#64748B]" />
                          <span>Map</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleWhatsAppShare(req)}
                        aria-label={`Share ${req.code} on WhatsApp`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#132238] hover:bg-[#F8FAFC]"
                      >
                        <Share2 className="h-3.5 w-3.5 text-[#64748B]" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>

            {/* Interactive Compatibility Explorer */}
            <div className="rounded-[10px] border border-[#E2E8F0] bg-white">
              <button
                type="button"
                onClick={() => setShowMatrix((v) => !v)}
                className="flex w-full items-center justify-between px-3.5 py-3 text-[13px] font-semibold text-[#132238]"
              >
                <span>Interactive red-cell compatibility guide</span>
                {showMatrix ? (
                  <ChevronUp className="h-4 w-4 text-[#64748B]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#64748B]" />
                )}
              </button>
              {showMatrix && (
                <div className="border-t border-[#E2E8F0] px-3.5 py-3 space-y-1.5 text-xs">
                  {BLOOD_GROUPS.map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => {
                        setFilterGroup(bg);
                        setCompatibleMode(true);
                        toast.info(
                          `Filtering Red cell requests compatible with ${formatBloodGroup(bg)}`
                        );
                      }}
                      className="flex w-full items-center justify-between rounded-md px-1.5 py-1 text-left transition hover:bg-[#F8FAFC]"
                    >
                      <span className="font-bold text-[#A81632]">
                        {formatBloodGroup(bg)} donor
                      </span>
                      <span className="text-[#475569]">
                        →{" "}
                        {DONOR_CAN_DONATE_TO[bg]
                          .map(formatBloodGroup)
                          .join(", ")}
                      </span>
                    </button>
                  ))}
                  <p className="pt-1.5 text-[11px] text-[#64748B]">
                    Tap any row to filter Red cell requests. Platelets and
                    plasma follow separate clinical rules verified by blood bank
                    staff.
                  </p>
                </div>
              )}
            </div>

            <SafetyBox>
              Blood bank staff check donor eligibility and compatibility. The
              filters show what hospitals have requested.
            </SafetyBox>
          </>
        )}
      </div>
    </PageShell>
  );
}

export default function DonatePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <DonateContent />
    </Suspense>
  );
}
