"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, MapPin } from "lucide-react";
import { AppShell, PageLoader, useRequireRole } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import {
  AlertBox,
  Button,
  Card,
  CardTitle,
  FormField,
  InfoBox,
  Input,
  RequestSteps,
  SegmentedTabs,
  Select,
  Textarea,
} from "@/components/ui";
import { toast } from "sonner";
import { getSupabaseBrowser } from "@/lib/supabase";
import {
  formatDateTime,
  type Area,
  type HelpRequest,
  type RequestKind,
  type RequestUrgency,
} from "@/lib/types";

export default function HelpPage() {
  const { profile, loading: authLoading, error: authError } =
    useRequireRole("family");

  const [mobileTab, setMobileTab] = useState<"new" | "list">("new");
  const [areas, setAreas] = useState<Area[]>([]);
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [kind, setKind] = useState<RequestKind>("food");
  const [householdSize, setHouseholdSize] = useState("4");
  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");
  const [urgency, setUrgency] = useState<RequestUrgency>("urgent");
  const [note, setNote] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const supabase = getSupabaseBrowser();
      const [areasRes, reqRes] = await Promise.all([
        supabase.from("areas").select("name, lat, lng").order("name"),
        supabase
          .from("requests")
          .select(
            "id, family_id, kind, household_size, area, address, note, urgency, status, created_at"
          )
          .order("created_at", { ascending: false }),
      ]);

      if (areasRes.data) {
        const list = areasRes.data as Area[];
        setAreas(list);
        setArea((prev) => prev || list[0]?.name || "");
      }
      if (reqRes.data) {
        setRequests(reqRes.data as HelpRequest[]);
      }
    } finally {
      setLoadingList(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (profile) {
      loadData();
    }
  }, [profile, loadData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const sizeNum = Number(householdSize);
    if (!Number.isInteger(sizeNum) || sizeNum <= 0) {
      setFormError("Household size must be at least 1.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowser();
      const { error } = await supabase.from("requests").insert({
        kind,
        household_size: sizeNum,
        area,
        address: address.trim(),
        urgency,
        note: note.trim() ? note.trim() : null,
      });

      if (error) throw error;

      setAddress("");
      setNote("");
      setFormSuccess("Your private request has been sent.");
      toast.success("Private request sent");
      await loadData(true);
      setMobileTab("list");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not submit request."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) return <PageLoader message="Loading family page..." />;
  if (authError || !profile) {
    return (
      <div className="mx-auto max-w-md p-4">
        <AlertBox variant="error">
          {authError ?? "Unable to load family page."}
        </AlertBox>
      </div>
    );
  }

  return (
    <AppShell
      profile={profile}
      title={mobileTab === "new" ? "Request help" : "My requests"}
      subtitle="Request food or medical help in private."
    >
      <SegmentedTabs
        tabs={[
          { value: "new", label: "New request" },
          { value: "list", label: "My requests", count: requests.length },
        ]}
        active={mobileTab}
        onChange={setMobileTab}
      />

      {/* New Request Section */}
      <div className={mobileTab === "new" ? "block space-y-4 pb-12 md:pb-0" : "hidden"}>
        <InfoBox withLock>
          Your address and phone are shown only to the coordinator and your
          assigned volunteer.
        </InfoBox>

        <Card>
          <CardTitle className="hidden md:block">New request</CardTitle>

          <form onSubmit={handleSubmit} className="md:mt-4 space-y-4">
            <FormField label="What do you need?">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setKind("food")}
                  className={`flex h-[46px] items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition ${
                    kind === "food"
                      ? "border-[#0B5D4B] bg-[#E6EFEA] text-[#0B5D4B] md:border-emerald-600 md:bg-emerald-600 md:text-white"
                      : "border-[#D7DDD9] bg-white text-[#576661] md:border-slate-200 md:dark:border-slate-700 md:dark:bg-slate-800 md:text-slate-800 md:dark:text-slate-200"
                  }`}
                >
                  <span>Food</span>
                  {kind === "food" && <Check className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setKind("medical")}
                  className={`flex h-[46px] items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition ${
                    kind === "medical"
                      ? "border-[#0B5D4B] bg-[#E6EFEA] text-[#0B5D4B] md:border-emerald-600 md:bg-emerald-600 md:text-white"
                      : "border-[#D7DDD9] bg-white text-[#576661] md:border-slate-200 md:dark:border-slate-700 md:dark:bg-slate-800 md:text-slate-800 md:dark:text-slate-200"
                  }`}
                >
                  <span>Medical</span>
                  {kind === "medical" && <Check className="h-4 w-4" />}
                </button>
              </div>
            </FormField>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-1">
                <FormField id="householdSize" label="People">
                  <Input
                    id="householdSize"
                    type="number"
                    min={1}
                    required
                    value={householdSize}
                    onChange={(e) => setHouseholdSize(e.target.value)}
                  />
                </FormField>
              </div>
              <div className="col-span-2">
                <FormField id="area" label="Area">
                  <Select
                    id="area"
                    required
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                  >
                    {areas.map((a) => (
                      <option key={a.name} value={a.name}>
                        {a.name}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>
            </div>

            <FormField id="address" label="Home address">
              <Input
                id="address"
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House 4, Sample Lane"
              />
            </FormField>

            <FormField label="How soon do you need help?">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setUrgency("normal")}
                  className={`flex h-[46px] items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition ${
                    urgency === "normal"
                      ? "border-[#0B5D4B] bg-[#E6EFEA] text-[#0B5D4B] md:border-emerald-600 md:bg-emerald-600 md:text-white"
                      : "border-[#D7DDD9] bg-white text-[#576661] md:border-slate-200 md:dark:border-slate-700 md:dark:bg-slate-800 md:text-slate-800 md:dark:text-slate-200"
                  }`}
                >
                  <span>Normal</span>
                  {urgency === "normal" && <Check className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setUrgency("urgent")}
                  className={`flex h-[46px] items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition ${
                    urgency === "urgent"
                      ? "border-[#0B5D4B] bg-[#E6EFEA] text-[#0B5D4B] md:border-rose-600 md:bg-rose-600 md:text-white"
                      : "border-[#D7DDD9] bg-white text-[#576661] md:border-slate-200 md:dark:border-slate-700 md:dark:bg-slate-800 md:text-slate-800 md:dark:text-slate-200"
                  }`}
                >
                  <span>Urgent</span>
                  {urgency === "urgent" && <Check className="h-4 w-4" />}
                </button>
              </div>
            </FormField>

            <FormField id="note" label="Note" hint="(optional)">
              <Textarea
                id="note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Anything the coordinator should know?"
              />
            </FormField>

            {formError && <AlertBox variant="error">{formError}</AlertBox>}
            {formSuccess && <AlertBox variant="success">{formSuccess}</AlertBox>}

            <Button
              type="submit"
              loading={submitting}
              loadingText="Sending..."
            >
              Send private request →
            </Button>
          </form>
        </Card>
      </div>

      {/* My Requests Section */}
      <div className={mobileTab === "list" ? "block space-y-3 pb-12 md:pb-0" : "hidden"}>
        <div className="flex items-center justify-between pt-2">
          <CardTitle className="hidden md:block">My requests</CardTitle>
          <span className="md:hidden text-xs font-semibold text-[#576661]">
            {requests.length} request{requests.length === 1 ? "" : "s"}
          </span>
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="text-xs font-bold text-[#0B5D4B] md:text-slate-500 md:dark:text-slate-400 underline underline-offset-2 disabled:opacity-50"
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loadingList ? (
          <InfoBox>Loading requests...</InfoBox>
        ) : requests.length === 0 ? (
          <InfoBox>No requests yet</InfoBox>
        ) : (
          <div className="space-y-3">
            {requests.map((r) => (
              <Card key={r.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="capitalize">
                    {r.kind} request
                  </CardTitle>
                  <div className="flex items-center gap-1.5">
                    {r.urgency === "urgent" && <StatusBadge value="urgent" />}
                    <StatusBadge value={r.status} />
                  </div>
                </div>

                <p className="flex items-center gap-1.5 text-sm text-[#576661] md:text-slate-600 md:dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0B5D4B] md:text-emerald-600" />
                  <span>
                    {r.area} · {r.household_size} people ·{" "}
                    {formatDateTime(r.created_at)}
                  </span>
                </p>

                {r.kind === "food" && <RequestSteps status={r.status} />}

                {r.status === "fulfilled" && (
                  <p className="text-sm text-[#576661] md:text-slate-600 md:dark:text-slate-300">
                    Your meal has been delivered.
                  </p>
                )}

                {r.note && <InfoBox>{r.note}</InfoBox>}
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
