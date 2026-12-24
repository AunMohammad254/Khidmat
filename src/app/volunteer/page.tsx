"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Truck,
  Users,
  Utensils,
} from "lucide-react";
import { AppShell, PageLoader, useRequireRole } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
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

        // Fetch private drop-off details only for my active matched deliveries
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
          ? "Already claimed — another volunteer took this pickup."
          : error.message;
        setErrorBanner(msg);
      } else {
        setSuccessBanner("Pickup claimed! Check your active deliveries above.");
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
          ? "Marked as picked up!"
          : "Marked as delivered! Thank you for helping."
      );
      await loadData(true);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Could not update delivery status."
      );
    } finally {
      setBusyId(null);
    }
  }

  if (authLoading) return <PageLoader message="Checking volunteer access..." />;
  if (authError || !profile) {
    return (
      <div className="p-6 text-center text-sm text-rose-700">
        {authError ?? "Unable to load volunteer dashboard."}
      </div>
    );
  }

  return (
    <AppShell
      profile={profile}
      title="Volunteer deliveries"
      subtitle="Claim open food pickups and update delivery progress."
    >
      <div className="mb-4 flex justify-end">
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

      {/* My Deliveries */}
      <section>
        <h2 className="mb-3 text-base font-bold text-stone-900">
          My deliveries ({myDeliveries.length})
        </h2>

        {loadingList ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center text-sm text-stone-500">
            Loading deliveries...
          </div>
        ) : myDeliveries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">
            You have not claimed any pickups yet.
          </div>
        ) : (
          <div className="space-y-4">
            {myDeliveries.map((d) => {
              const priv = getPrivateDetails(d);
              const dropoff = dropoffs[d.id];
              const isBusy = busyId === d.id;

              return (
                <div
                  key={d.id}
                  className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-stone-900">
                        {d.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-stone-600">
                        {d.servings} servings · {d.area} · By{" "}
                        {formatDateTime(d.pickup_by)}
                      </p>
                    </div>
                    <StatusBadge value={d.status} />
                  </div>

                  {priv && d.status !== "delivered" && (
                    <div className="mt-3 rounded-xl bg-stone-50 p-3 text-xs text-stone-800">
                      <p className="font-semibold uppercase tracking-wide text-stone-500">
                        Pickup details
                      </p>
                      <p className="mt-1 flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                        <span>{priv.pickup_address}</span>
                      </p>
                      <p className="mt-1 flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                        <a
                          href={`tel:${priv.contact_phone}`}
                          className="font-semibold text-emerald-800 underline"
                        >
                          {priv.contact_phone}
                        </a>
                      </p>
                    </div>
                  )}

                  {d.status !== "delivered" && (
                    <>
                      {dropoff ? (
                        <div className="mt-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                          <p className="font-semibold uppercase tracking-wide text-emerald-800">
                            Drop-off details (private)
                          </p>
                          <p className="mt-1 flex items-start gap-1.5">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                            <span>{dropoff.address}</span>
                          </p>
                          <p className="mt-1 flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                            <a
                              href={`tel:${dropoff.phone}`}
                              className="font-semibold text-emerald-900 underline"
                            >
                              {dropoff.phone}
                            </a>
                          </p>
                          <p className="mt-1 flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                            <span>Household of {dropoff.household_size}</span>
                          </p>
                        </div>
                      ) : (
                        <div className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                          Waiting for coordinator to match a family before you
                          can mark picked up.
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={isBusy || !d.request_id}
                        onClick={() => handleAdvance(d)}
                        className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
                      >
                        {isBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Truck className="h-4 w-4" />
                        )}
                        <span>
                          {isBusy
                            ? "Updating..."
                            : d.status === "claimed"
                              ? "Mark picked up"
                              : "Mark delivered"}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Open Pickups */}
      <section className="mt-8">
        <h2 className="mb-3 text-base font-bold text-stone-900">
          Open pickups ({openPickups.length})
        </h2>

        {loadingList ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center text-sm text-stone-500">
            Loading open pickups...
          </div>
        ) : openPickups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
            No open pickups right now.
          </div>
        ) : (
          <div className="space-y-3">
            {openPickups.map((d) => {
              const isBusy = busyId === d.id;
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

                  {d.request_id && (
                    <p className="mt-2 text-xs font-medium text-emerald-700">
                      Matched with a family — ready for pickup once claimed.
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleClaim(d.id)}
                    className="mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-700 bg-emerald-50 px-4 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100 disabled:opacity-60"
                  >
                    {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>{isBusy ? "Claiming..." : "Claim pickup"}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </AppShell>
  );
}
