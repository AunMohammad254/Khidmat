"use client";

import { useCallback, useEffect, useState } from "react";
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
  Select,
  Textarea,
} from "@/components/ui";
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
      setFormSuccess("Your request has been saved.");
      await loadData(true);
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
      <div className="mx-auto max-w-[390px] p-4">
        <AlertBox variant="error">
          {authError ?? "Unable to load family page."}
        </AlertBox>
      </div>
    );
  }

  return (
    <AppShell
      profile={profile}
      title="Ask for help"
      subtitle="Request food or medical help in private."
    >
      <InfoBox>
        Your address and phone are shown only to the coordinator and your
        assigned volunteer.
      </InfoBox>

      <Card>
        <CardTitle>New request</CardTitle>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <FormField label="Type of help">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setKind("food")}
                className={`h-[46px] rounded-xl border text-sm font-bold transition ${
                  kind === "food"
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                }`}
              >
                Food
              </button>
              <button
                type="button"
                onClick={() => setKind("medical")}
                className={`h-[46px] rounded-xl border text-sm font-bold transition ${
                  kind === "medical"
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                }`}
              >
                Medical
              </button>
            </div>
          </FormField>

          <FormField id="householdSize" label="Household size">
            <Input
              id="householdSize"
              type="number"
              min={1}
              required
              value={householdSize}
              onChange={(e) => setHouseholdSize(e.target.value)}
            />
          </FormField>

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

          <FormField id="address" label="Address">
            <Input
              id="address"
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House or flat, street, landmark"
            />
          </FormField>

          <FormField label="Urgency">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setUrgency("normal")}
                className={`h-[46px] rounded-xl border text-sm font-bold transition ${
                  urgency === "normal"
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                }`}
              >
                Normal
              </button>
              <button
                type="button"
                onClick={() => setUrgency("urgent")}
                className={`h-[46px] rounded-xl border text-sm font-bold transition ${
                  urgency === "urgent"
                    ? "border-rose-600 bg-rose-600 text-white"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                }`}
              >
                Urgent
              </button>
            </div>
          </FormField>

          <FormField id="note" label="Note" hint="(optional)">
            <Textarea
              id="note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                kind === "medical"
                  ? "Describe the medical need"
                  : "Any delivery note"
              }
            />
          </FormField>

          {formError && <AlertBox variant="error">{formError}</AlertBox>}
          {formSuccess && <AlertBox variant="success">{formSuccess}</AlertBox>}

          <Button
            type="submit"
            loading={submitting}
            loadingText="Submitting..."
          >
            Submit request
          </Button>
        </form>
      </Card>

      <div className="flex items-center justify-between pt-2">
        <CardTitle>My requests</CardTitle>
        <button
          type="button"
          onClick={() => loadData(true)}
          disabled={refreshing}
          className="text-xs font-bold text-slate-500 dark:text-slate-400 underline underline-offset-2 hover:text-emerald-600 dark:hover:text-emerald-400 disabled:opacity-50"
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
            <Card key={r.id} className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="capitalize">{r.kind} help</CardTitle>
                <div className="flex items-center gap-1.5">
                  {r.urgency === "urgent" && <StatusBadge value="urgent" />}
                  <StatusBadge value={r.status} />
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400">
                Household of {r.household_size} · {r.area} ·{" "}
                {formatDateTime(r.created_at)}
              </p>

              {r.note && <InfoBox>{r.note}</InfoBox>}
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
