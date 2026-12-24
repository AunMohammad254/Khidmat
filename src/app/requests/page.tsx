"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { buildWhatsAppShareUrl } from "@/lib/blood";
import {
  AlertBox,
  BloodGroupTile,
  Button,
  FormField,
  PageLoader,
  PageShell,
  PageTitle,
  RequestTimeline,
  SafetyBox,
  Select,
  StatusDot,
} from "@/components/ui";
import { getSupabaseBrowser } from "@/lib/supabase";
import {
  BLOOD_GROUPS,
  COMPONENTS,
  formatBloodGroup,
  NEEDED_BY_OPTIONS,
  type BloodComponent,
  type BloodGroup,
  type BloodRequest,
  type Hospital,
  type NeededBy,
  type RequestProgress,
} from "@/lib/types";

export default function RequestsPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [view, setView] = useState<"form" | "status">("form");
  const [editingRequestId, setEditingRequestId] = useState<string | null>(null);
  const [editingCode, setEditingCode] = useState<string | null>(null);

  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [myRequests, setMyRequests] = useState<BloodRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<BloodRequest | null>(
    null
  );
  const [progress, setProgress] = useState<RequestProgress | null>(null);

  const [hospitalId, setHospitalId] = useState("");
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O-");
  const [component, setComponent] = useState<BloodComponent>("Red cells");
  const [units, setUnits] = useState("2");
  const [neededBy, setNeededBy] = useState<NeededBy>("Today");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProgress = useCallback(async (reqId: string) => {
    try {
      const supabase = getSupabaseBrowser();
      const { data } = await supabase.rpc("get_request_progress", {
        p_request_id: reqId,
      });
      const row = Array.isArray(data) ? data[0] : data;
      if (row) setProgress(row as RequestProgress);
    } catch {
      // Ignore
    }
  }, []);

  const loadData = useCallback(
    async (uid: string | null) => {
      const supabase = getSupabaseBrowser();
      const { data: hospData } = await supabase
        .from("hospitals")
        .select("id, name, area, lat, lng, check_in_desk")
        .order("name");

      if (hospData) {
        const list = hospData as Hospital[];
        setHospitals(list);
        setHospitalId((prev) => prev || list[0]?.id || "");
      }

      if (uid) {
        const { data: reqData } = await supabase
          .from("blood_requests")
          .select(
            "id, code, requester_id, hospital_id, blood_group, component, units, needed_by, status, created_at, hospitals(id, name, area, check_in_desk)"
          )
          .eq("requester_id", uid)
          .order("created_at", { ascending: false });

        if (reqData) {
          const list = reqData as unknown as BloodRequest[];
          setMyRequests(list);
          setSelectedRequest((prev) => {
            if (!prev) return null;
            const updated = list.find((r) => r.id === prev.id) ?? prev;
            loadProgress(updated.id);
            return updated;
          });
        }
      }
    },
    [loadProgress]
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
        if (active) setAuthChecked(true);
      }
    }
    init();

    // Realtime automatic status updates
    const supabase = getSupabaseBrowser();
    const channel = supabase
      .channel("requests-live")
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

  async function openStatus(req: BloodRequest) {
    setSelectedRequest(req);
    setView("status");
    setProgress(null);
    await loadProgress(req.id);
  }

  function startEditReturned(req: BloodRequest) {
    setEditingRequestId(req.id);
    setEditingCode(req.code);
    setHospitalId(req.hospital_id);
    setBloodGroup(req.blood_group);
    setComponent(req.component);
    setUnits(String(req.units));
    setNeededBy(req.needed_by);
    setError(null);
    setView("form");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!userId) {
      router.push("/login?next=/requests");
      return;
    }

    const unitsNum = Number(units);
    if (!Number.isInteger(unitsNum) || unitsNum < 1 || unitsNum > 10) {
      setError("Units must be between 1 and 10.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowser();

      if (editingRequestId) {
        const { error: rpcErr } = await supabase.rpc("resubmit_blood_request", {
          p_request_id: editingRequestId,
          p_hospital_id: hospitalId,
          p_blood_group: bloodGroup,
          p_component: component,
          p_units: unitsNum,
          p_needed_by: neededBy,
        });
        if (rpcErr) throw rpcErr;

        toast.success(`Resubmitted ${editingCode ?? "request"} for review`);
        const { data: updated } = await supabase
          .from("blood_requests")
          .select(
            "id, code, requester_id, hospital_id, blood_group, component, units, needed_by, status, created_at, hospitals(id, name, area, check_in_desk)"
          )
          .eq("id", editingRequestId)
          .single();

        setEditingRequestId(null);
        setEditingCode(null);
        await loadData(userId);
        if (updated) await openStatus(updated as unknown as BloodRequest);
      } else {
        const { data, error: insertErr } = await supabase
          .from("blood_requests")
          .insert({
            hospital_id: hospitalId,
            blood_group: bloodGroup,
            component,
            units: unitsNum,
            needed_by: neededBy,
          })
          .select(
            "id, code, requester_id, hospital_id, blood_group, component, units, needed_by, status, created_at, hospitals(id, name, area, check_in_desk)"
          )
          .single();

        if (insertErr) throw insertErr;

        toast.success("Request sent for blood bank review");
        await loadData(userId);
        if (data) {
          await openStatus(data as unknown as BloodRequest);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not submit request."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!authChecked) return <PageLoader message="Loading..." />;

  // SCREEN 09: Request status (4-step vertical timeline)
  if (view === "status" && selectedRequest) {
    const isPublished =
      selectedRequest.status === "published" ||
      selectedRequest.status === "closed";
    const isClosed = selectedRequest.status === "closed";
    const isReturned = selectedRequest.status === "returned";
    const hasOffer = Boolean(progress?.has_offer);
    const hasConfirmed = Boolean(progress?.has_confirmed_visit);

    const statusLabel = isClosed
      ? "Closed by blood bank"
      : selectedRequest.status === "awaiting_review"
        ? "Awaiting review"
        : isReturned
          ? "Returned to form"
          : "Hospital review";

    return (
      <PageShell>
        <div className="space-y-5">
          <PageTitle>Request status</PageTitle>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">
              {selectedRequest.code}
            </span>
            <StatusDot
              tone={isClosed ? "green" : "amber"}
              label={statusLabel}
            />
          </div>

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

          {isReturned ? (
            <div className="space-y-4">
              <SafetyBox>
                The blood bank returned this request for edits before
                publishing. Update the details below and send it back for
                review.
              </SafetyBox>
              <Button
                type="button"
                onClick={() => startEditReturned(selectedRequest)}
              >
                Edit and resubmit {selectedRequest.code}
              </Button>
            </div>
          ) : (
            <RequestTimeline
              steps={[
                {
                  number: 1,
                  title: "Request published",
                  subtitle: isPublished
                    ? "The hospital shared the blood request."
                    : "Waiting for blood bank staff to publish.",
                  done: isPublished,
                },
                {
                  number: 2,
                  title: "Donor responded",
                  subtitle: hasOffer
                    ? "Someone offered a visit."
                    : "Waiting for a donor to offer a visit.",
                  done: hasOffer,
                },
                {
                  number: 3,
                  title: "Visit confirmed",
                  subtitle: hasConfirmed
                    ? "The blood bank scheduled a visit."
                    : "Blood bank will confirm the donor visit.",
                  done: hasConfirmed,
                },
                {
                  number: 4,
                  title: isClosed
                    ? "Request closed"
                    : "Awaiting hospital update",
                  subtitle: isClosed
                    ? "The blood bank closed this request."
                    : "Contact the hospital to confirm availability.",
                  done: isClosed,
                },
              ]}
            />
          )}

          <SafetyBox>
            Donor details stay private. A confirmed visit does not mean blood is
            available.
          </SafetyBox>

          {selectedRequest.status === "published" && (
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const shareUrl = `${window.location.origin}/share/${encodeURIComponent(
                    selectedRequest.code
                  )}`;
                  const waUrl = buildWhatsAppShareUrl({
                    code: selectedRequest.code,
                    bloodGroup: formatBloodGroup(selectedRequest.blood_group),
                    component: selectedRequest.component,
                    units: selectedRequest.units,
                    hospitalName:
                      selectedRequest.hospitals?.name ??
                      selectedRequest.hospital_id,
                    area: selectedRequest.hospitals?.area ?? "Karachi",
                    neededBy: selectedRequest.needed_by,
                    shareUrl,
                  });
                  window.open(waUrl, "_blank", "noopener,noreferrer");
                }}
              >
                <Share2 className="h-4 w-4" />
                <span>Share WhatsApp</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={async () => {
                  const url = `${window.location.origin}/share/${encodeURIComponent(
                    selectedRequest.code
                  )}`;
                  try {
                    await navigator.clipboard.writeText(url);
                    toast.success(`Copied link for ${selectedRequest.code}`);
                  } catch {
                    toast.info(url);
                  }
                }}
              >
                <Copy className="h-4 w-4" />
                <span>Copy link</span>
              </Button>
            </div>
          )}

          <div className="space-y-2.5">
            <Link
              href="/"
              className="flex h-[48px] w-full items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-white px-4 text-[14px] font-semibold text-[#132238] transition hover:bg-[#F8FAFC]"
            >
              Return home
            </Link>
            <button
              type="button"
              onClick={() => setView("form")}
              className="w-full py-2 text-center text-xs font-semibold text-[#64748B] underline underline-offset-2"
            >
              Back to my requests
            </button>
          </div>
        </div>
      </PageShell>
    );
  }

  // SCREEN 02: Request blood form (+ Edit returned request + list of user's requests)
  return (
    <PageShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <PageTitle>
            {editingCode ? `Edit ${editingCode}` : "Request blood"}
          </PageTitle>
          {editingCode && (
            <button
              type="button"
              onClick={() => {
                setEditingRequestId(null);
                setEditingCode(null);
              }}
              className="text-xs font-semibold text-[#64748B] underline"
            >
              Cancel edit
            </button>
          )}
        </div>

        {!userId && (
          <SafetyBox>
            <Link
              href="/login?next=/requests"
              className="font-semibold text-[#A81632] underline"
            >
              Log in
            </Link>{" "}
            to send a blood request for blood bank review and track its status.
          </SafetyBox>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField id="hospital" label="Hospital">
            <Select
              id="hospital"
              required
              value={hospitalId}
              onChange={(e) => setHospitalId(e.target.value)}
            >
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Requested blood group">
            <div className="grid grid-cols-4 gap-2">
              {BLOOD_GROUPS.map((bg) => {
                const selected = bloodGroup === bg;
                return (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setBloodGroup(bg)}
                    className={`h-[42px] rounded-[8px] border text-[13px] font-semibold transition ${
                      selected
                        ? "border-[#A81632] bg-[#A81632] text-white"
                        : "border-[#CBD5E1] bg-white text-[#132238] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    {formatBloodGroup(bg)}
                  </button>
                );
              })}
            </div>
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField id="component" label="Component">
              <Select
                id="component"
                value={component}
                onChange={(e) => setComponent(e.target.value as BloodComponent)}
              >
                {COMPONENTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField id="units" label="Units">
              <Select
                id="units"
                value={units}
                onChange={(e) => setUnits(e.target.value)}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={String(n)}>
                    {n}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <FormField id="neededBy" label="Needed by">
            <Select
              id="neededBy"
              value={neededBy}
              onChange={(e) => setNeededBy(e.target.value as NeededBy)}
            >
              {NEEDED_BY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </FormField>

          <SafetyBox>
            Donors see the hospital and request details. No patient name or
            phone number is collected.
          </SafetyBox>

          {error && <AlertBox variant="error">{error}</AlertBox>}

          <Button
            type="submit"
            loading={submitting}
            loadingText={
              editingCode ? "Resubmitting..." : "Sending for review..."
            }
          >
            {editingCode ? "Resubmit for review" : "Send for review"}
          </Button>

          <p className="text-center text-xs text-[#64748B]">
            For urgent care, contact the hospital directly.
          </p>
        </form>

        {myRequests.length > 0 && (
          <section className="pt-3 border-t border-[#E2E8F0]">
            <h2 className="mb-2 text-[15px] font-bold text-[#132238]">
              Your submitted requests
            </h2>
            <div className="divide-y divide-[#E2E8F0]">
              {myRequests.map((req) => (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => openStatus(req)}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-[#F8FAFC]"
                >
                  <div className="flex items-center gap-3">
                    <BloodGroupTile group={req.blood_group} size="sm" />
                    <div>
                      <p className="text-sm font-semibold text-[#132238]">
                        {req.code} · {req.hospitals?.name ?? req.hospital_id}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {req.component} · {req.units} unit
                        {req.units > 1 ? "s" : ""} ·{" "}
                        {req.status.replace("_", " ")}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </PageShell>
  );
}
