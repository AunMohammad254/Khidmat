"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight } from "lucide-react";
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
import { getSupabaseBrowser } from "@/lib/supabase";
import {
  BLOOD_GROUPS,
  formatBloodGroup,
  VISIT_TIME_OPTIONS,
  type BloodRequest,
  type DonorOffer,
} from "@/lib/types";

function DonateContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedId = searchParams.get("request");

  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [myOffers, setMyOffers] = useState<DonorOffer[]>([]);

  const [filterGroup, setFilterGroup] = useState("ALL");
  const [filterArea, setFilterArea] = useState("ALL");

  const [selectedRequest, setSelectedRequest] = useState<BloodRequest | null>(
    null
  );
  const [selectedOffer, setSelectedOffer] = useState<DonorOffer | null>(null);
  const [visitTime, setVisitTime] = useState<string>(VISIT_TIME_OPTIONS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (uid: string | null) => {
    const supabase = getSupabaseBrowser();
    const { data: reqData } = await supabase
      .from("blood_requests")
      .select(
        "id, code, requester_id, hospital_id, blood_group, component, units, needed_by, status, created_at, hospitals(id, name, area, check_in_desk)"
      )
      .eq("status", "published")
      .order("created_at", { ascending: false });

    const list = (reqData ?? []) as unknown as BloodRequest[];
    setRequests(list);

    if (preselectedId) {
      const match = list.find((r) => r.id === preselectedId);
      if (match) setSelectedRequest(match);
    }

    if (uid) {
      const { data: offerData } = await supabase
        .from("donor_offers")
        .select(
          "id, request_id, donor_id, visit_time, status, created_at, blood_requests(id, code, hospital_id, blood_group, component, units, needed_by, status, hospitals(id, name, area, check_in_desk))"
        )
        .eq("donor_id", uid)
        .order("created_at", { ascending: false });

      if (offerData) {
        setMyOffers(offerData as unknown as DonorOffer[]);
      }
    }
  }, [preselectedId]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const supabase = getSupabaseBrowser();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const uid = session?.user.id ?? null;
        if (!active) return;
        setUserId(uid);
        await loadData(uid);
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [loadData]);

  async function handleSendOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRequest) return;
    setError(null);

    if (!userId) {
      router.push(`/login?next=/donate?request=${selectedRequest.id}`);
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowser();
      const { data, error: insertErr } = await supabase
        .from("donor_offers")
        .insert({
          request_id: selectedRequest.id,
          visit_time: visitTime,
        })
        .select(
          "id, request_id, donor_id, visit_time, status, created_at, blood_requests(id, code, hospital_id, blood_group, component, units, needed_by, status, hospitals(id, name, area, check_in_desk))"
        )
        .single();

      if (insertErr) throw insertErr;

      toast.success("Visit offer sent to blood bank");
      await loadData(userId);
      setSelectedRequest(null);
      if (data) {
        setSelectedOffer(data as unknown as DonorOffer);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send offer.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <PageLoader message="Loading open requests..." />;

  // SCREEN 07: Visit confirmed / Visit detail
  if (selectedOffer) {
    const req = selectedOffer.blood_requests;
    const isConfirmed =
      selectedOffer.status === "confirmed" ||
      selectedOffer.status === "completed";

    return (
      <PageShell>
        <div className="space-y-5">
          <PageTitle>
            {selectedOffer.status === "completed"
              ? "Donation recorded"
              : isConfirmed
                ? "Visit confirmed"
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
                    : selectedOffer.status === "reschedule_requested"
                      ? "Choose another time"
                      : "Pending confirmation"
              }
            />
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
            <KeyValueRow label="Visit" value={selectedOffer.visit_time} />
            <KeyValueRow
              label="Check in at"
              value={req?.hospitals?.check_in_desk ?? "Blood bank reception"}
            />
          </div>

          <SafetyBox>
            {selectedOffer.status === "completed"
              ? "Thank you. Blood bank staff have recorded your completed donation."
              : isConfirmed
                ? "Check in at the blood bank. Staff will review your health and decide whether you can donate."
                : "Wait for the blood bank to confirm your visit before travelling."}
          </SafetyBox>

          <p className="text-[13px] text-[#64748B]">
            Your personal details are hidden from the requester.
          </p>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setSelectedOffer(null)}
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
          <PageTitle>Offer a visit</PageTitle>

          <div className="flex items-center gap-3.5 border-b border-[#E2E8F0] pb-4">
            <BloodGroupTile group={selectedRequest.blood_group} />
            <div>
              <p className="text-[16px] font-bold text-[#132238]">
                {selectedRequest.hospitals?.name ?? selectedRequest.hospital_id}
              </p>
              <p className="text-[13px] text-[#64748B]">
                {selectedRequest.hospitals?.area ?? "Karachi"}, Karachi
              </p>
            </div>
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
          </div>

          <form onSubmit={handleSendOffer} className="space-y-4">
            <FormField id="visitTime" label="Preferred visit time">
              <Select
                id="visitTime"
                value={visitTime}
                onChange={(e) => setVisitTime(e.target.value)}
              >
                {VISIT_TIME_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </FormField>

            <SafetyBox>
              Wait for the blood bank to confirm your visit before travelling.
            </SafetyBox>

            {error && <AlertBox variant="error">{error}</AlertBox>}

            <div className="space-y-2.5">
              <Button
                type="submit"
                loading={submitting}
                loadingText="Sending offer..."
              >
                Send offer
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setSelectedRequest(null);
                  setError(null);
                }}
              >
                Back to requests
              </Button>
            </div>
          </form>
        </div>
      </PageShell>
    );
  }

  // SCREEN 04: Donate blood / Open requests + My visits
  const uniqueAreas = Array.from(
    new Set(requests.map((r) => r.hospitals?.area).filter(Boolean))
  ) as string[];

  const filtered = requests.filter((r) => {
    if (filterGroup !== "ALL" && r.blood_group !== filterGroup) return false;
    if (filterArea !== "ALL" && r.hospitals?.area !== filterArea) return false;
    return true;
  });

  return (
    <PageShell>
      <div className="space-y-5">
        <PageTitle>Donate blood</PageTitle>

        <div className="grid grid-cols-2 gap-3">
          <FormField id="filterGroup" label="Blood group">
            <Select
              id="filterGroup"
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
            >
              <option value="ALL">All groups</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {formatBloodGroup(bg)}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField id="filterArea" label="Area">
            <Select
              id="filterArea"
              value={filterArea}
              onChange={(e) => setFilterArea(e.target.value)}
            >
              <option value="ALL">All areas</option>
              {uniqueAreas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <section>
          <h2 className="mb-2 text-[15px] font-bold text-[#132238]">
            Open requests
          </h2>

          {filtered.length === 0 ? (
            <p className="py-4 text-sm text-[#64748B]">
              No matching open requests right now.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0]">
              {filtered.map((req) => (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => setSelectedRequest(req)}
                  className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition hover:bg-[#F8FAFC]"
                >
                  <div className="flex items-center gap-3.5">
                    <BloodGroupTile group={req.blood_group} />
                    <div>
                      <p className="text-[15px] font-semibold text-[#132238]">
                        {req.hospitals?.name ?? req.hospital_id}
                      </p>
                      <p className="text-[13px] text-[#64748B]">
                        {req.hospitals?.area ?? "Karachi"} · {req.component}
                      </p>
                      <p className="text-[13px] text-[#64748B]">
                        Needed {req.needed_by.toLowerCase()}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                </button>
              ))}
            </div>
          )}
        </section>

        <SafetyBox>
          Blood bank staff check donor eligibility and compatibility. The
          filters show what hospitals have requested.
        </SafetyBox>

        {myOffers.length > 0 && (
          <section className="pt-2 border-t border-[#E2E8F0]">
            <h2 className="mb-2 text-[15px] font-bold text-[#132238]">
              My visits ({myOffers.length})
            </h2>
            <div className="divide-y divide-[#E2E8F0]">
              {myOffers.map((offer) => {
                const req = offer.blood_requests;
                return (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => setSelectedOffer(offer)}
                    className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-[#F8FAFC]"
                  >
                    <div className="flex items-center gap-3">
                      <BloodGroupTile
                        group={req?.blood_group ?? "O-"}
                        size="sm"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#132238]">
                          {req?.hospitals?.name ?? "Hospital"} ·{" "}
                          {offer.visit_time}
                        </p>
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
                                  ? "Choose another time"
                                  : "Pending confirmation"
                          }
                        />
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                  </button>
                );
              })}
            </div>
          </section>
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
