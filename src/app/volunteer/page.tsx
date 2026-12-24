"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock, Home, MapPin, PackageCheck } from "lucide-react";
import { AppShell, PageLoader, useRequireRole } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import {
  AlertBox,
  Button,
  Card,
  CardTitle,
  DeliverySteps,
  InfoBox,
  SegmentedTabs,
} from "@/components/ui";
import { toast } from "sonner";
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

  const [mobileTab, setMobileTab] = useState<"open" | "mine">("open");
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
        toast.success("Pickup claimed");
        setMobileTab("mine");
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

      const msg =
        donation.status === "claimed"
          ? "Marked as picked up."
          : "Meal delivered!";
      setSuccessBanner(msg);
      toast.success(msg);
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
      <div className="mx-auto max-w-md p-4">
        <AlertBox variant="error">
          {authError ?? "Unable to load volunteer page."}
        </AlertBox>
      </div>
    );
  }

  return (
    <AppShell
      profile={profile}
      title={mobileTab === "open" ? "Open pickups" : "My deliveries"}
      subtitle="Claim open pickups and update each delivery step."
    >
      <SegmentedTabs
        tabs={[
          { value: "open", label: "Open pickups", count: openPickups.length },
          { value: "mine", label: "My deliveries", count: myDeliveries.length },
        ]}
        active={mobileTab}
        onChange={setMobileTab}
      />

      {errorBanner && <AlertBox variant="error">{errorBanner}</AlertBox>}
      {successBanner && <AlertBox variant="success">{successBanner}</AlertBox>}

      {/* Open Pickups */}
      <div className={mobileTab === "open" ? "block space-y-3 pb-12 md:pb-0" : "hidden"}>
        <div className="flex items-center justify-between pt-1">
          <CardTitle className="hidden md:block">
            Open pickups ({openPickups.length})
          </CardTitle>
          <span className="md:hidden text-xs font-semibold text-[#576661]">
            {openPickups.length} available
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
          <InfoBox>Loading open pickups...</InfoBox>
        ) : openPickups.length === 0 ? (
          <InfoBox>No open pickups right now.</InfoBox>
        ) : (
          <div className="space-y-3">
            {openPickups.map((d) => {
              const isBusy = busyId === d.id;
              return (
                <Card key={d.id} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#576661] md:text-slate-400">
                      Pickup #{d.id.slice(0, 4).toUpperCase()}
                    </span>
                    <StatusBadge value={d.status} />
                  </div>

                  <div>
                    <CardTitle>{d.title}</CardTitle>
                    <p className="mt-0.5 text-sm text-[#576661] md:text-slate-600 md:dark:text-slate-400">
                      {d.servings} servings · {d.area}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#576661] md:text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Pick up by {formatDateTime(d.pickup_by)}</span>
                    </p>
                  </div>

                  <InfoBox withLock>
                    Claim this pickup to see the collection address. The
                    drop-off address is shown only to the coordinator and the
                    assigned volunteer.
                  </InfoBox>

                  <Button
                    type="button"
                    loading={isBusy}
                    loadingText="Claiming..."
                    onClick={() => handleClaim(d.id)}
                  >
                    Claim pickup →
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* My Deliveries */}
      <div className={mobileTab === "mine" ? "block space-y-3 pb-12 md:pb-0" : "hidden"}>
        <div className="flex items-center justify-between pt-2">
          <CardTitle className="hidden md:block">
            My deliveries ({myDeliveries.length})
          </CardTitle>
          <span className="md:hidden text-xs font-semibold text-[#576661]">
            {myDeliveries.length} delivery{myDeliveries.length === 1 ? "" : " items"}
          </span>
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="md:hidden text-xs font-bold text-[#0B5D4B] underline underline-offset-2 disabled:opacity-50"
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

              if (d.status === "delivered") {
                return (
                  <Card key={d.id} className="space-y-4 text-center py-6">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E6EFEA] text-[#0B5D4B] md:bg-emerald-100 md:dark:bg-emerald-950/50 md:text-emerald-600">
                      <PackageCheck className="h-7 w-7" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-center">
                        <StatusBadge value="delivered" />
                      </div>
                      <h3 className="font-editorial md:font-sans text-2xl font-bold text-[#0B3D32] md:text-slate-900 md:dark:text-white pt-1">
                        Meal delivered!
                      </h3>
                      <p className="text-sm text-[#576661] md:text-slate-600 md:dark:text-slate-400">
                        {d.title} ({d.servings} servings) reached a family in{" "}
                        {d.area}. Thank you for helping.
                      </p>
                    </div>
                    <DeliverySteps status="delivered" />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setMobileTab("open")}
                    >
                      View open pickups
                    </Button>
                  </Card>
                );
              }

              return (
                <Card key={d.id} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#576661] md:text-slate-400">
                      Delivery #{d.id.slice(0, 4).toUpperCase()}
                    </span>
                    <StatusBadge value={d.status} />
                  </div>

                  <div>
                    <CardTitle>{d.title}</CardTitle>
                    <p className="mt-0.5 text-sm text-[#576661] md:text-slate-600 md:dark:text-slate-400">
                      {d.servings} servings · {d.area} · By{" "}
                      {formatDateTime(d.pickup_by)}
                    </p>
                  </div>

                  <DeliverySteps status={d.status} />

                  {priv && (
                    <div className="space-y-1 border-t border-[#EAE5DC] md:border-slate-200 md:dark:border-slate-800 pt-3 text-sm">
                      <p className="flex items-center gap-1.5 font-bold text-[#0B3D32] md:text-slate-900 md:dark:text-white">
                        <MapPin className="h-4 w-4 text-[#0B5D4B] md:text-emerald-600" />
                        <span>Pickup</span>
                      </p>
                      <p className="pl-5.5 text-[#576661] md:text-slate-600 md:dark:text-slate-300">
                        {priv.pickup_address}
                      </p>
                      <p className="pl-5.5">
                        <a
                          href={`tel:${priv.contact_phone}`}
                          className="font-semibold text-[#0B5D4B] md:text-emerald-700 md:dark:text-emerald-400 underline"
                        >
                          {priv.contact_phone}
                        </a>
                      </p>
                    </div>
                  )}

                  {dropoff ? (
                    <div className="space-y-1 border-t border-[#EAE5DC] md:border-slate-200 md:dark:border-slate-800 pt-3 text-sm">
                      <p className="flex items-center gap-1.5 font-bold text-[#0B3D32] md:text-slate-900 md:dark:text-white">
                        <Home className="h-4 w-4 text-[#0B5D4B] md:text-emerald-600" />
                        <span>Drop-off</span>
                      </p>
                      <p className="pl-5.5 text-[#576661] md:text-slate-600 md:dark:text-slate-300">
                        {dropoff.address}
                      </p>
                      <p className="pl-5.5 text-xs text-[#576661] md:text-slate-500">
                        Household of {dropoff.household_size} ·{" "}
                        <a
                          href={`tel:${dropoff.phone}`}
                          className="font-semibold text-[#0B5D4B] md:text-emerald-700 md:dark:text-emerald-400 underline"
                        >
                          {dropoff.phone}
                        </a>
                      </p>
                    </div>
                  ) : (
                    <InfoBox>
                      Waiting for coordinator to match a family before pickup.
                    </InfoBox>
                  )}

                  <InfoBox withLock>
                    Keep both addresses and phone numbers private. Drop-off
                    details are shown only to the coordinator and the assigned
                    volunteer.
                  </InfoBox>

                  <Button
                    type="button"
                    disabled={!d.request_id}
                    loading={isBusy}
                    loadingText="Updating..."
                    onClick={() => handleAdvance(d)}
                  >
                    {d.status === "claimed"
                      ? "Mark as picked up ✓"
                      : "Mark as delivered ✓"}
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
