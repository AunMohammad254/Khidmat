"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell, PageLoader, useRequireRole } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import {
  AlertBox,
  Button,
  Card,
  CardTitle,
  DeliverySteps,
  FormField,
  InfoBox,
  Select,
} from "@/components/ui";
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
      setSuccessBanner("Match confirmed.");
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

      setSuccessBanner("Medical request closed.");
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
    return <PageLoader message="Loading coordinator page..." />;
  }
  if (authError || !profile) {
    return (
      <div className="mx-auto max-w-[390px] p-4">
        <AlertBox variant="error">
          {authError ?? "Unable to load coordinator page."}
        </AlertBox>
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
      title="Coordinator"
      subtitle="Match donations to food requests and close medical requests."
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
          {foodRequests.length} open food · {medicalRequests.length} open
          medical
        </p>
        <button
          type="button"
          onClick={() => loadData(true)}
          disabled={refreshing}
          className="text-xs font-bold text-slate-500 dark:text-slate-400 underline underline-offset-2 hover:text-emerald-600 dark:hover:text-emerald-400 disabled:opacity-50"
        >
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {errorBanner && <AlertBox variant="error">{errorBanner}</AlertBox>}
      {successBanner && <AlertBox variant="success">{successBanner}</AlertBox>}

      {/* Unmatched Food Donations */}
      <CardTitle>Unmatched donations ({unmatchedDonations.length})</CardTitle>

      {loadingList ? (
        <InfoBox>Loading donations...</InfoBox>
      ) : unmatchedDonations.length === 0 ? (
        <InfoBox>No unmatched donations right now.</InfoBox>
      ) : (
        <div className="space-y-3">
          {unmatchedDonations.map((d) => {
            const suggestion = suggestions[d.id];
            const noMatch = noMatchMessage[d.id];
            const isSuggesting = suggestingId === d.id;
            const isConfirming = confirmingId === d.id;
            const selectedManual =
              manualSelection[d.id] ?? foodRequests[0]?.id ?? "";

            return (
              <Card key={d.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle>{d.title}</CardTitle>
                  <StatusBadge value={d.status} />
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {d.servings} servings · {d.area} · By{" "}
                  {formatDateTime(d.pickup_by)}
                </p>

                <Button
                  type="button"
                  loading={isSuggesting}
                  loadingText="Finding match..."
                  onClick={() => handleSuggestMatch(d.id)}
                >
                  Suggest match
                </Button>

                {noMatch && <InfoBox>{noMatch}</InfoBox>}

                {suggestion && (
                  <InfoBox className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        {suggestion.isFallback
                          ? "Nearest match"
                          : "Suggested match"}
                      </span>
                      <StatusBadge value={suggestion.urgency} />
                    </div>

                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {suggestion.area} · {suggestion.distanceKm} km away ·
                      Household of {suggestion.householdSize}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {suggestion.reason}
                    </p>

                    <Button
                      type="button"
                      loading={isConfirming}
                      loadingText="Confirming..."
                      onClick={() =>
                        handleConfirmMatch(d.id, suggestion.requestId)
                      }
                    >
                      Confirm match
                    </Button>
                  </InfoBox>
                )}

                {foodRequests.length > 0 ? (
                  <div className="space-y-2 border-t border-slate-200 dark:border-slate-700 pt-3">
                    <FormField
                      id={`manual-${d.id}`}
                      label="Or pick a request manually"
                    >
                      <Select
                        id={`manual-${d.id}`}
                        value={selectedManual}
                        onChange={(e) =>
                          setManualSelection((prev) => ({
                            ...prev,
                            [d.id]: e.target.value,
                          }))
                        }
                      >
                        {foodRequests.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.area} · Household of {r.household_size} (
                            {r.urgency})
                          </option>
                        ))}
                      </Select>
                    </FormField>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={!selectedManual}
                      loading={isConfirming}
                      loadingText="Confirming..."
                      onClick={() => handleConfirmMatch(d.id, selectedManual)}
                    >
                      Confirm manual match
                    </Button>
                  </div>
                ) : (
                  !noMatch && <InfoBox>No suitable request</InfoBox>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Medical Help Requests */}
      <div className="pt-2">
        <CardTitle>Medical requests ({medicalRequests.length})</CardTitle>
      </div>

      {loadingList ? (
        <InfoBox>Loading medical requests...</InfoBox>
      ) : medicalRequests.length === 0 ? (
        <InfoBox>No open medical requests.</InfoBox>
      ) : (
        <div className="space-y-3">
          {medicalRequests.map((r) => {
            const isClosing = closingId === r.id;
            return (
              <Card key={r.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle>
                    {r.profiles?.full_name || "Family"} · {r.area}
                  </CardTitle>
                  <StatusBadge value={r.urgency} />
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Household of {r.household_size} ·{" "}
                  {formatDateTime(r.created_at)}
                </p>

                <InfoBox className="space-y-1">
                  <p>{r.address}</p>
                  {r.profiles?.phone && (
                    <p>
                      Phone:{" "}
                      <a
                        href={`tel:${r.profiles.phone}`}
                        className="font-bold text-emerald-700 dark:text-emerald-400 underline"
                      >
                        {r.profiles.phone}
                      </a>
                    </p>
                  )}
                  {r.note && <p>Note: {r.note}</p>}
                </InfoBox>

                <Button
                  type="button"
                  variant="secondary"
                  loading={isClosing}
                  loadingText="Closing..."
                  onClick={() => handleCloseMedical(r.id)}
                >
                  Mark closed
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      {/* Matched & Delivered */}
      {matchedDonations.length > 0 && (
        <>
          <div className="pt-2">
            <CardTitle>
              Matched and delivered ({matchedDonations.length})
            </CardTitle>
          </div>
          <div className="space-y-3">
            {matchedDonations.map((d) => (
              <Card key={d.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle>{d.title}</CardTitle>
                  <StatusBadge value={d.status} />
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {d.servings} servings · {d.area}
                </p>
                <DeliverySteps status={d.status} />
              </Card>
            ))}
          </div>
        </>
      )}
    </AppShell>
  );
}
