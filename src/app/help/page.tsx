"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  HeartPulse,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { AppShell, PageLoader, useRequireRole } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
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

  const [areas, setAreas] = useState<Area[]>([]);
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [kind, setKind] = useState<RequestKind>("food");
  const [householdSize, setHouseholdSize] = useState("5");
  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");
  const [urgency, setUrgency] = useState<RequestUrgency>("normal");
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
      setUrgency("normal");
      setFormSuccess("Your request has been saved privately.");
      await loadData(true);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not submit request."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) return <PageLoader message="Checking family access..." />;
  if (authError || !profile) {
    return (
      <div className="p-6 text-center text-sm text-rose-700">
        {authError ?? "Unable to load family page."}
      </div>
    );
  }

  return (
    <AppShell
      profile={profile}
      title="Ask for help"
      subtitle="Submit a private request for food or medical assistance."
    >
      <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
        <p>
          <strong>Privacy protected:</strong> Your address and phone are shown
          only to the coordinator and your assigned volunteer.
        </p>
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-stone-900">New request</h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-stone-800">
              Type of help
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setKind("food")}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition ${
                  kind === "food"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                }`}
              >
                <UtensilsCrossed className="h-4 w-4" />
                <span>Food</span>
              </button>
              <button
                type="button"
                onClick={() => setKind("medical")}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition ${
                  kind === "medical"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                }`}
              >
                <HeartPulse className="h-4 w-4" />
                <span>Medical</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="householdSize"
                className="mb-1.5 block text-sm font-medium text-stone-800"
              >
                Household size
              </label>
              <input
                id="householdSize"
                type="number"
                min={1}
                required
                value={householdSize}
                onChange={(e) => setHouseholdSize(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-stone-300 px-3.5 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label
                htmlFor="area"
                className="mb-1.5 block text-sm font-medium text-stone-800"
              >
                Area
              </label>
              <select
                id="area"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-stone-300 bg-white px-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              >
                {areas.map((a) => (
                  <option key={a.name} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="address"
              className="mb-1.5 block text-sm font-medium text-stone-800"
            >
              Address
            </label>
            <input
              id="address"
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House / flat, street, nearby landmark"
              className="min-h-[46px] w-full rounded-xl border border-stone-300 px-3.5 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-stone-800">
              Urgency
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setUrgency("normal")}
                className={`min-h-[46px] rounded-xl border text-sm font-semibold transition ${
                  urgency === "normal"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                }`}
              >
                Normal
              </button>
              <button
                type="button"
                onClick={() => setUrgency("urgent")}
                className={`min-h-[46px] rounded-xl border text-sm font-semibold transition ${
                  urgency === "urgent"
                    ? "border-rose-500 bg-rose-50 text-rose-900"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                }`}
              >
                Urgent
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="note"
              className="mb-1.5 block text-sm font-medium text-stone-800"
            >
              Note <span className="font-normal text-stone-500">(optional)</span>
            </label>
            <textarea
              id="note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                kind === "medical"
                  ? "Describe the medical need or medicine required"
                  : "Any dietary or delivery note"
              }
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {formSuccess && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formSuccess}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-base font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
            <span>{submitting ? "Submitting..." : "Submit private request"}</span>
          </button>
        </form>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-stone-900">My requests</h2>
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>

        {loadingList ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center text-sm text-stone-500">
            Loading requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
            No requests yet
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((r) => (
              <div
                key={r.id}
                className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold capitalize text-stone-900">
                      {r.kind} help
                    </span>
                    {r.urgency === "urgent" && <StatusBadge value="urgent" />}
                  </div>
                  <StatusBadge value={r.status} />
                </div>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-stone-400" />
                    Household of {r.household_size}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-stone-400" />
                    {r.area}
                  </span>
                  <span>{formatDateTime(r.created_at)}</span>
                </div>

                {r.note && (
                  <p className="mt-2 rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-700">
                    {r.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
