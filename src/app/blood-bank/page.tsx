"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import {
  AlertBox,
  BloodGroupTile,
  Button,
  KeyValueRow,
  PageLoader,
  PageShell,
  PageTitle,
  SafetyBox,
  StatusDot,
} from "@/components/ui";
import { getSupabaseBrowser } from "@/lib/supabase";
import type { BloodRequest, DonorOffer, Profile } from "@/lib/types";

export default function BloodBankPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [tab, setTab] = useState<
    "requests" | "offers" | "confirmed" | "published"
  >("requests");
  const [pendingRequests, setPendingRequests] = useState<BloodRequest[]>([]);
  const [publishedRequests, setPublishedRequests] = useState<BloodRequest[]>(
    []
  );
  const [completedCount, setCompletedCount] = useState(0);
  const [pendingOffers, setPendingOffers] = useState<DonorOffer[]>([]);
  const [confirmedOffers, setConfirmedOffers] = useState<DonorOffer[]>([]);

  const [activeRequest, setActiveRequest] = useState<BloodRequest | null>(null);
  const [activeOffer, setActiveOffer] = useState<DonorOffer | null>(null);
  const [activeRecord, setActiveRecord] = useState<DonorOffer | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const supabase = getSupabaseBrowser();
    const [reqRes, offerRes, compRes] = await Promise.all([
      supabase
        .from("blood_requests")
        .select(
          "id, code, requester_id, hospital_id, blood_group, component, units, needed_by, status, created_at, hospitals(id, name, area, check_in_desk)"
        )
        .in("status", ["awaiting_review", "published"])
        .order("created_at", { ascending: true }),
      supabase
        .from("donor_offers")
        .select(
          "id, request_id, donor_id, visit_time, status, created_at, blood_requests(id, code, hospital_id, blood_group, component, units, needed_by, status, hospitals(id, name, area, check_in_desk))"
        )
        .in("status", ["pending_confirmation", "confirmed"])
        .order("created_at", { ascending: true }),
      supabase
        .from("donor_offers")
        .select("id", { count: "exact", head: true })
        .eq("status", "completed"),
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
          .select("id, role, full_name, phone")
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

    // Realtime automatic updates for staff queue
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
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [loadData]);

  async function handleReviewRequest(
    requestId: string,
    action: "publish" | "return" | "close"
  ) {
    setError(null);
    setBusy(true);
    try {
      const supabase = getSupabaseBrowser();
      const { error: rpcErr } = await supabase.rpc("review_blood_request", {
        p_request_id: requestId,
        p_action: action,
      });
      if (rpcErr) throw rpcErr;
      toast.success(
        action === "publish"
          ? "Request published"
          : action === "close"
            ? "Request closed"
            : "Returned to form"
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
          ? "Visit confirmed"
          : action === "complete"
            ? "Completed donation recorded"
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

  if (authLoading) return <PageLoader message="Checking staff access..." />;

  if (!profile || profile.role !== "blood_bank") {
    return (
      <PageShell>
        <div className="space-y-4">
          <PageTitle>Blood bank staff</PageTitle>
          <SafetyBox>
            This section is restricted to blood bank staff. Log in with the{" "}
            <strong>Blood bank staff</strong> demo account to review requests,
            confirm visits, and record completed donations.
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

  // SCREEN 03: Review request (or close published request)
  if (activeRequest) {
    const isPublished = activeRequest.status === "published";
    return (
      <PageShell>
        <div className="space-y-5">
          <PageTitle>
            {isPublished ? "Manage published request" : "Review request"}
          </PageTitle>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">
              {activeRequest.code}
            </span>
            <StatusDot
              tone={isPublished ? "green" : "amber"}
              label={isPublished ? "Published" : "Awaiting review"}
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

          <SafetyBox>
            {isPublished
              ? "Close this request once the hospital confirms blood needs have been met or the request is no longer active."
              : "Check the hospital record before publishing. Only the blood group, component, units, hospital and timing will be shown."}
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
                  Publish request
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
              label="Check in at"
              value={req?.hospitals?.check_in_desk ?? "Blood bank reception"}
            />
          </div>

          <SafetyBox>
            Confirm that a screening appointment is available. Medical staff
            will assess the donor at the blood bank.
          </SafetyBox>

          {error && <AlertBox variant="error">{error}</AlertBox>}

          <div className="space-y-2.5">
            <Button
              type="button"
              loading={busy}
              loadingText="Confirming..."
              onClick={() => handleReviewOffer(activeOffer.id, "confirm")}
            >
              Confirm visit
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => handleReviewOffer(activeOffer.id, "reschedule")}
            >
              Choose another time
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
            Record the donation only after staff confirm collection. This does
            not mark the request as fulfilled.
          </SafetyBox>

          {error && <AlertBox variant="error">{error}</AlertBox>}

          <div className="space-y-2.5">
            <Button
              type="button"
              loading={busy}
              loadingText="Recording..."
              onClick={() => handleReviewOffer(activeRecord.id, "complete")}
            >
              Record completed donation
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

  // Blood bank staff queue view
  return (
    <PageShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <PageTitle>Blood bank</PageTitle>
          <StatusDot tone="green" label="Staff view" />
        </div>

        <div className="grid grid-cols-3 gap-2">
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
        </div>

        <div className="grid grid-cols-4 gap-1 rounded-[10px] bg-[#F1F5F9] p-1">
          <button
            type="button"
            onClick={() => setTab("requests")}
            className={`h-9 rounded-lg text-[11px] sm:text-xs font-semibold transition ${
              tab === "requests"
                ? "bg-white text-[#132238] shadow-xs"
                : "text-[#64748B]"
            }`}
          >
            Review ({pendingRequests.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("offers")}
            className={`h-9 rounded-lg text-[11px] sm:text-xs font-semibold transition ${
              tab === "offers"
                ? "bg-white text-[#132238] shadow-xs"
                : "text-[#64748B]"
            }`}
          >
            Offers ({pendingOffers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("confirmed")}
            className={`h-9 rounded-lg text-[11px] sm:text-xs font-semibold transition ${
              tab === "confirmed"
                ? "bg-white text-[#132238] shadow-xs"
                : "text-[#64748B]"
            }`}
          >
            Visits ({confirmedOffers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("published")}
            className={`h-9 rounded-lg text-[11px] sm:text-xs font-semibold transition ${
              tab === "published"
                ? "bg-white text-[#132238] shadow-xs"
                : "text-[#64748B]"
            }`}
          >
            Open ({publishedRequests.length})
          </button>
        </div>

        {tab === "requests" && (
          <div className="divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0]">
            {pendingRequests.length === 0 ? (
              <p className="py-5 text-sm text-[#64748B]">
                No requests awaiting review.
              </p>
            ) : (
              pendingRequests.map((req) => (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => setActiveRequest(req)}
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
                        <p className="text-sm font-semibold text-[#132238]">
                          {req?.code ?? "KH"} ·{" "}
                          {req?.hospitals?.name ?? "Hospital"}
                        </p>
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
                  onClick={() => setActiveRequest(req)}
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
      </div>
    </PageShell>
  );
}
