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
  InfoBox,
} from "@/components/ui";
import { getSupabaseBrowser } from "@/lib/supabase";
import {
  formatDateTime,
  type Donation,
  type DonationPrivate,
  type DropoffDetails,
} from "@/lib/types";

function getPrivateDetails(d: Donation): DonationPrivate | null {
  if (!d.donation_private) return null;
  if (Array.isArray(d.donation_private)) return d.donation_private[0] ?? null;
  return d.donation_private;
}

export default function VolunteerPage() {
  const { profile, loading: authLoading, error: authError } =
    useRequireRole("volunteer");

  const [openPickups, setOpenPickups] = useState<Donation[]>([]);
  const [myDeliveries, setMyDeliveries] = useState<Donation[]>([]);
  const [dropoffs, setDropoffs] = useState<Record<string, DropoffDetails>>({});
  const [loadingList, setLoadingList] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!profile) return;
      if (isRefresh) setRefreshing(true);

      try {
        const supabase = getSupabaseBrowser();
        const { data, error } = await supabase
          .from("donations")
          .select(
            "id, donor_id, title, servings, area, pickup_by, status, volunteer_id, request_id, created_at, donation_private(donation_id, pickup_address, contact_phone)"
          )
          .order("pickup_by", { ascending: true });

        if (error) throw error;

        const all = (data ?? []) as Donation[];
        const now = Date.now();

        const mine = all.filter((d) => d.volunteer_id === profile.id);
        const open = all.filter(
          (d) =>
            d.status === "available" &&
            new Date(d.pickup_by).getTime() > now
        );

        setMyDeliveries(mine);
        setOpenPickups(open);

        const activeMatched = mine.filter(
          (d) =>
            d.request_id &&
            (d.status === "claimed" || d.status === "picked_up")
        );

        const entries = await Promise.all(
          activeMatched.map(async (d) => {
            const { data: dropData } = await supabase.rpc("get_dropoff", {
              p_donation: d.id,
            });
            const first = Array.isArray(dropData) ? dropData[0] : dropData;
            return first ? ([d.id, first as DropoffDetails] as const) : null;
          })
        );

        const nextDropoffs: Record<string, DropoffDetails> = {};
        for (const entry of entries) {
          if (entry) nextDropoffs[entry[0]] = entry[1];
        }
        setDropoffs(nextDropoffs);
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : "Could not load pickups."
        );
      } finally {
        setLoadingList(false);
        setRefreshing(false);
      }
    },
    [profile]
  );

  useEffect(() => {
    if (profile) {
      loadData();
    }
  }, [profile, loadData]);

  async function handleClaim(donationId: string) {
    setErrorBanner(null);
    setSuccessBanner(null);
    setBusyId(donationId);
    try {
      const supabase = getSupabaseBrowser();
      const { error } = await supabase.rpc("claim_donation", {
        p_id: donationId,
      });

      if (error) {
        const msg = error.message.toLowerCase().includes("already claimed")
          ? "Already claimed"
          : error.message;
        setErrorBanner(msg);
      } else {
        setSuccessBanner("Pickup claimed.");
      }
      await loadData(true);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Could not claim pickup."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleAdvance(donation: Donation) {
    setErrorBanner(null);
    setSuccessBanner(null);
    setBusyId(donation.id);
    try {
      const supabase = getSupabaseBrowser();
      const { error } = await supabase.rpc("advance_delivery", {
        p_id: donation.id,
      });
      if (error) throw error;

      setSuccessBanner(
        donation.status === "claimed"
          ? "Marked as picked up."
          : "Marked as delivered."
      );
      await loadData(true);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Could not update delivery."
      );
    } finally {
      setBusyId(null);
    }
  }

  if (authLoading) return <PageLoader message="Loading volunteer page..." />;
  if (authError || !profile) {
    return (
      <div className="mx-auto max-w-[390px] p-4">
        <AlertBox variant="error">
          {authError ?? "Unable to load volunteer page."}
        </AlertBox>
      </div>
    );
  }

  return (
    <AppShell
      profile={profile}
      title="Deliveries"
      subtitle="Claim open pickups and update each delivery step."
    >
      <InfoBox>
        The drop-off address is shown only to the coordinator and the assigned
        volunteer.
      </InfoBox>

      {errorBanner && <AlertBox variant="error">{errorBanner}</AlertBox>}
      {successBanner && <AlertBox variant="success">{successBanner}</AlertBox>}

      {/* My Deliveries */}
      <div className="flex items-center justify-between pt-1">
        <CardTitle>My deliveries ({myDeliveries.length})</CardTitle>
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
        <InfoBox>Loading deliveries...</InfoBox>
      ) : myDeliveries.length === 0 ? (
        <InfoBox>No claimed deliveries yet.</InfoBox>
      ) : (
        <div className="space-y-3">
          {myDeliveries.map((d) => {
            const priv = getPrivateDetails(d);
            const dropoff = dropoffs[d.id];
            const isBusy = busyId === d.id;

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

                <DeliverySteps status={d.status} />

                {priv && d.status !== "delivered" && (
                  <InfoBox className="space-y-1">
                    <p className="font-bold text-slate-900 dark:text-white">Pickup details</p>
                    <p>{priv.pickup_address}</p>
                    <p>
                      Phone:{" "}
                      <a
                        href={`tel:${priv.contact_phone}`}
                        className="font-bold text-emerald-700 dark:text-emerald-400 underline"
                      >
                        {priv.contact_phone}
                      </a>
                    </p>
                  </InfoBox>
                )}

                {d.status !== "delivered" && (
                  <>
                    {dropoff ? (
                      <InfoBox className="space-y-1">
                        <p className="font-bold text-slate-900 dark:text-white">
                          Drop-off details
                        </p>
                        <p>{dropoff.address}</p>
                        <p>
                          Phone:{" "}
                          <a
                            href={`tel:${dropoff.phone}`}
                            className="font-bold text-emerald-700 dark:text-emerald-400 underline"
                          >
                            {dropoff.phone}
                          </a>
                        </p>
                        <p>Household of {dropoff.household_size}</p>
                      </InfoBox>
                    ) : (
                      <InfoBox>
                        Waiting for coordinator to match a family before pickup.
                      </InfoBox>
                    )}

                    <Button
                      type="button"
                      disabled={!d.request_id}
                      loading={isBusy}
                      loadingText="Updating..."
                      onClick={() => handleAdvance(d)}
                    >
                      {d.status === "claimed"
                        ? "Mark picked up"
                        : "Mark delivered"}
                    </Button>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Open Pickups */}
      <div className="pt-2">
        <CardTitle>Open pickups ({openPickups.length})</CardTitle>
      </div>

      {loadingList ? (
        <InfoBox>Loading open pickups...</InfoBox>
      ) : openPickups.length === 0 ? (
        <InfoBox>No open pickups right now.</InfoBox>
      ) : (
        <div className="space-y-3">
          {openPickups.map((d) => {
            const isBusy = busyId === d.id;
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

                {d.request_id && (
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    Matched to a family and ready for pickup.
                  </p>
                )}

                <Button
                  type="button"
                  loading={isBusy}
                  loadingText="Claiming..."
                  onClick={() => handleClaim(d.id)}
                >
                  Claim pickup
                </Button>
              </Card>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
