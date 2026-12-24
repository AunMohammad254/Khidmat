"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HeartPulse,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Sparkles,
  Users,
  Utensils,
} from "lucide-react";
import { AppShell, PageLoader, useRequireRole } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { getSupabaseBrowser } from "@/lib/supabase";
import {
  formatDateTime,
  type Donation,
  type HelpRequest,
  type MatchSuggestion,
} from "@/lib/types";

export default function CoordinatorPage() {
  const { profile, loading: authLoading, error: authError } =
    useRequireRole("coordinator");

  const [donations, setDonations] = useState<Donation[]>([]);
  const [foodRequests, setFoodRequests] = useState<HelpRequest[]>([]);
  const [medicalRequests, setMedicalRequests] = useState<HelpRequest[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [suggestions, setSuggestions] = useState<
    Record<string, MatchSuggestion | null>
  >({});
  const [noMatchMessage, setNoMatchMessage] = useState<Record<string, string>>(
    {}
  );
  const [manualSelection, setManualSelection] = useState<
    Record<string, string>
  >({});

  const [suggestingId, setSuggestingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [closingId, setClosingId] = useState<string | null>(null);

  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const supabase = getSupabaseBrowser();
      const [donRes, reqRes] = await Promise.all([
        supabase
          .from("donations")
          .select(
            "id, donor_id, title, servings, area, pickup_by, status, volunteer_id, request_id, created_at"
          )
          .order("created_at", { ascending: false }),
        supabase
          .from("requests")
          .select(
            "id, family_id, kind, household_size, area, address, note, urgency, status, created_at, profiles(full_name, phone)"
          )
          .eq("status", "open")
          .order("urgency", { ascending: false })
          .order("created_at", { ascending: true }),
      ]);

      if (donRes.error) throw donRes.error;
      if (reqRes.error) throw reqRes.error;

      setDonations((donRes.data ?? []) as Donation[]);

      const openReqs = (reqRes.data ?? []) as unknown as HelpRequest[];
      setFoodRequests(openReqs.filter((r) => r.kind === "food"));
      setMedicalRequests(openReqs.filter((r) => r.kind === "medical"));
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Could not load coordinator data."
      );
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

  async function handleSuggestMatch(donationId: string) {
    setErrorBanner(null);
    setSuccessBanner(null);
    setSuggestingId(donationId);
    setNoMatchMessage((prev) => {
      const next = { ...prev };
      delete next[donationId];
      return next;
    });

    try {
      const supabase = getSupabaseBrowser();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) throw new Error("Session expired. Please log in again.");

      const res = await fetch("/api/match", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ donationId }),
      });

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error ?? "Match request failed.");
      }

      if (!body.suggestion) {
        setSuggestions((prev) => ({ ...prev, [donationId]: null }));
        setNoMatchMessage((prev) => ({
          ...prev,
          [donationId]: body.message ?? "No suitable request",
        }));
      } else {
        setSuggestions((prev) => ({
          ...prev,
          [donationId]: body.suggestion as MatchSuggestion,
        }));
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Could not get match suggestion."
      );
    } finally {
      setSuggestingId(null);
    }
  }

  async function handleConfirmMatch(donationId: string, requestId: string) {
    if (!requestId) return;
    setErrorBanner(null);
    setSuccessBanner(null);
    setConfirmingId(donationId);

    try {
      const supabase = getSupabaseBrowser();
      const { error } = await supabase.rpc("assign_request", {
        p_donation: donationId,
        p_request: requestId,
      });

      if (error) throw error;

      setSuggestions((prev) => {
        const next = { ...prev };
        delete next[donationId];
        return next;
      });
      setSuccessBanner("Match confirmed! Assigned volunteer can now deliver.");
      await loadData(true);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Could not confirm match."
      );
    } finally {
      setConfirmingId(null);
    }
  }

  async function handleCloseMedical(requestId: string) {
    setErrorBanner(null);
    setSuccessBanner(null);
    setClosingId(requestId);

    try {
      const supabase = getSupabaseBrowser();
      const { error } = await supabase
        .from("requests")
        .update({ status: "closed" })
        .eq("id", requestId);

      if (error) throw error;

      setSuccessBanner("Medical request marked as closed.");
      await loadData(true);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Could not close medical request."
      );
    } finally {
      setClosingId(null);
    }
  }

  if (authLoading) {
    return <PageLoader message="Checking coordinator access..." />;
  }
  if (authError || !profile) {
    return (
      <div className="p-6 text-center text-sm text-rose-700">
        {authError ?? "Unable to load coordinator dashboard."}
      </div>
    );
  }

  const unmatchedDonations = donations.filter(
    (d) =>
      !d.request_id && (d.status === "available" || d.status === "claimed")
  );
  const matchedDonations = donations.filter((d) => Boolean(d.request_id));

  return (
    <AppShell
      profile={profile}
      title="Coordinator desk"
      subtitle="Match surplus food privately to families and close medical requests."
    >
      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs font-medium text-stone-600">
          {foodRequests.length} open food · {medicalRequests.length} open
          medical
        </p>
        <button
          type="button"
          onClick={() => loadData(true)}
          disabled={refreshing}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </button>
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {successBanner && (
        <div className="mb-4 flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Unmatched Donations */}
      <section>
        <h2 className="mb-3 text-base font-bold text-stone-900">
          Unmatched food donations ({unmatchedDonations.length})
        </h2>

        {loadingList ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center text-sm text-stone-500">
            Loading donations...
          </div>
        ) : unmatchedDonations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">
            No unmatched donations right now.
          </div>
        ) : (
          <div className="space-y-4">
            {unmatchedDonations.map((d) => {
              const suggestion = suggestions[d.id];
              const noMatch = noMatchMessage[d.id];
              const isSuggesting = suggestingId === d.id;
              const isConfirming = confirmingId === d.id;
              const selectedManual =
                manualSelection[d.id] ?? foodRequests[0]?.id ?? "";

              return (
                <div
                  key={d.id}
                  className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-stone-900">
                      {d.title}
                    </h3>
                    <StatusBadge value={d.status} />
                  </div>

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
                    <span className="inline-flex items-center gap-1">
                      <Utensils className="h-3.5 w-3.5 text-stone-400" />
                      {d.servings} servings
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-stone-400" />
                      {d.area}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-stone-400" />
                      By {formatDateTime(d.pickup_by)}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={isSuggesting}
                    onClick={() => handleSuggestMatch(d.id)}
                    className="mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                  >
                    {isSuggesting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    <span>
                      {isSuggesting ? "Finding best match..." : "Suggest match"}
                    </span>
                  </button>

                  {noMatch && (
                    <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-xs font-medium text-amber-900">
                      {noMatch}
                    </p>
                  )}

                  {suggestion && (
                    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                          {suggestion.isFallback
                            ? "Nearest match"
                            : "Gemini suggestion"}
                        </span>
                        <StatusBadge value={suggestion.urgency} />
                      </div>

                      <p className="mt-1.5 text-sm font-semibold text-stone-900">
                        {suggestion.area} · {suggestion.distanceKm} km away ·
                        Household of {suggestion.householdSize}
                      </p>
                      <p className="mt-1 text-xs text-stone-700">
                        {suggestion.reason}
                      </p>

                      <button
                        type="button"
                        disabled={isConfirming}
                        onClick={() =>
                          handleConfirmMatch(d.id, suggestion.requestId)
                        }
                        className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60"
                      >
                        {isConfirming && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>
                          {isConfirming ? "Confirming..." : "Confirm match"}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Manual fallback selector */}
                  {foodRequests.length > 0 ? (
                    <div className="mt-3 border-t border-stone-100 pt-3">
                      <label className="mb-1.5 block text-xs font-medium text-stone-600">
                        Or match manually
                      </label>
                      <div className="flex gap-2">
                        <select
                          value={selectedManual}
                          onChange={(e) =>
                            setManualSelection((prev) => ({
                              ...prev,
                              [d.id]: e.target.value,
                            }))
                          }
                          className="min-h-[42px] flex-1 rounded-xl border border-stone-300 bg-white px-2.5 text-xs text-stone-900 outline-none focus:border-emerald-600"
                        >
                          {foodRequests.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.area} · {r.household_size} ppl (
                              {r.urgency})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={isConfirming || !selectedManual}
                          onClick={() =>
                            handleConfirmMatch(d.id, selectedManual)
                          }
                          className="min-h-[42px] shrink-0 rounded-xl border border-stone-300 bg-white px-3.5 text-xs font-semibold text-stone-800 hover:bg-stone-100 disabled:opacity-60"
                        >
                          Confirm
                        </button>
                      </div>
                    </div>
                  ) : (
                    !noMatch && (
                      <p className="mt-3 text-center text-xs text-stone-500">
                        No suitable request
                      </p>
                    )
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Medical Help Requests */}
      <section className="mt-8">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-stone-900">
          <HeartPulse className="h-4 w-4 text-rose-600" />
          <span>Medical help requests ({medicalRequests.length})</span>
        </h2>

        {loadingList ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center text-sm text-stone-500">
            Loading medical requests...
          </div>
        ) : medicalRequests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">
            No open medical requests.
          </div>
        ) : (
          <div className="space-y-3">
            {medicalRequests.map((r) => {
              const isClosing = closingId === r.id;
              return (
                <div
                  key={r.id}
                  className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-stone-900">
                        {r.profiles?.full_name || "Family"} · {r.area}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-600">
                        Household of {r.household_size} ·{" "}
                        {formatDateTime(r.created_at)}
                      </p>
                    </div>
                    <StatusBadge value={r.urgency} />
                  </div>

                  <div className="mt-2.5 space-y-1 rounded-xl bg-stone-50 p-3 text-xs text-stone-800">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-500" />
                      <span>{r.address}</span>
                    </p>
                    {r.profiles?.phone && (
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-stone-500" />
                        <a
                          href={`tel:${r.profiles.phone}`}
                          className="font-semibold text-emerald-800 underline"
                        >
                          {r.profiles.phone}
                        </a>
                      </p>
                    )}
                    {r.note && (
                      <p className="pt-1 text-stone-700">Note: {r.note}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isClosing}
                    onClick={() => handleCloseMedical(r.id)}
                    className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 transition hover:bg-stone-100 disabled:opacity-60"
                  >
                    {isClosing && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>
                      {isClosing ? "Closing..." : "Mark medical request closed"}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Matched / Completed Overview */}
      {matchedDonations.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-stone-900">
            <Users className="h-4 w-4 text-emerald-700" />
            <span>Matched &amp; delivered ({matchedDonations.length})</span>
          </h2>
          <div className="space-y-2.5">
            {matchedDonations.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-stone-900">{d.title}</p>
                  <p className="text-xs text-stone-500">
                    {d.servings} servings · {d.area}
                  </p>
                </div>
                <StatusBadge value={d.status} />
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}
