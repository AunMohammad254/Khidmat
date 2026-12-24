"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  RefreshCw,
  Utensils,
} from "lucide-react";
import { AppShell, PageLoader, useRequireRole } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { getSupabaseBrowser } from "@/lib/supabase";
import { formatDateTime, type Area, type Donation } from "@/lib/types";

function defaultPickupValue(): string {
  const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function DonatePage() {
  const { profile, loading: authLoading, error: authError } =
    useRequireRole("donor");

  const [areas, setAreas] = useState<Area[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [title, setTitle] = useState("");
  const [servings, setServings] = useState("10");
  const [area, setArea] = useState("");
  const [pickupBy, setPickupBy] = useState(defaultPickupValue);
  const [pickupAddress, setPickupAddress] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const supabase = getSupabaseBrowser();
      const [areasRes, donationsRes] = await Promise.all([
        supabase.from("areas").select("name, lat, lng").order("name"),
        supabase
          .from("donations")
          .select(
            "id, donor_id, title, servings, area, pickup_by, status, volunteer_id, request_id, created_at"
          )
          .order("created_at", { ascending: false }),
      ]);

      if (areasRes.data) {
        const list = areasRes.data as Area[];
        setAreas(list);
        setArea((prev) => prev || list[0]?.name || "");
      }
      if (donationsRes.data) {
        setDonations(donationsRes.data as Donation[]);
      }
    } finally {
      setLoadingList(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (profile) {
      setContactPhone((prev) => prev || profile.phone || "");
      loadData();
    }
  }, [profile, loadData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const parsedDate = new Date(pickupBy);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() <= Date.now()) {
      setFormError("Pickup time must be in the future.");
      return;
    }

    const servingsNum = Number(servings);
    if (!Number.isInteger(servingsNum) || servingsNum <= 0) {
      setFormError("Servings must be a positive whole number.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowser();
      const { error } = await supabase.rpc("post_donation", {
        p_title: title.trim(),
        p_servings: servingsNum,
        p_area: area,
        p_pickup_by: parsedDate.toISOString(),
        p_address: pickupAddress.trim(),
        p_phone: contactPhone.trim(),
      });

      if (error) throw error;

      setTitle("");
      setServings("10");
      setPickupAddress("");
      setPickupBy(defaultPickupValue());
      setFormSuccess("Food donation posted! We will match it shortly.");
      await loadData(true);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not post donation."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) return <PageLoader message="Checking donor access..." />;
  if (authError || !profile) {
    return (
      <div className="p-6 text-center text-sm text-rose-700">
        {authError ?? "Unable to load donor dashboard."}
      </div>
    );
  }

  return (
    <AppShell
      profile={profile}
      title="Donate extra food"
      subtitle="Post surplus meals so a volunteer can deliver them to a nearby family."
    >
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-stone-900">Post a donation</h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="title"
              className="mb-1.5 block text-sm font-medium text-stone-800"
            >
              What food are you sharing?
            </label>
            <input
              id="title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Chicken Biryani trays"
              className="min-h-[46px] w-full rounded-xl border border-stone-300 px-3.5 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="servings"
                className="mb-1.5 block text-sm font-medium text-stone-800"
              >
                Servings
              </label>
              <input
                id="servings"
                type="number"
                min={1}
                required
                value={servings}
                onChange={(e) => setServings(e.target.value)}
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
              htmlFor="pickupBy"
              className="mb-1.5 block text-sm font-medium text-stone-800"
            >
              Pickup by
            </label>
            <input
              id="pickupBy"
              type="datetime-local"
              required
              value={pickupBy}
              onChange={(e) => setPickupBy(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-stone-300 px-3.5 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div>
            <label
              htmlFor="pickupAddress"
              className="mb-1.5 block text-sm font-medium text-stone-800"
            >
              Pickup address
            </label>
            <input
              id="pickupAddress"
              type="text"
              required
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              placeholder="House / flat, street, landmark"
              className="min-h-[46px] w-full rounded-xl border border-stone-300 px-3.5 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div>
            <label
              htmlFor="contactPhone"
              className="mb-1.5 block text-sm font-medium text-stone-800"
            >
              Contact phone
            </label>
            <input
              id="contactPhone"
              type="tel"
              required
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="0300-1234567"
              className="min-h-[46px] w-full rounded-xl border border-stone-300 px-3.5 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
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
            <span>{submitting ? "Posting..." : "Post food donation"}</span>
          </button>
        </form>
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-stone-900">My donations</h2>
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
            Loading donations...
          </div>
        ) : donations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
            No donations yet
          </div>
        ) : (
          <div className="space-y-3">
            {donations.map((d) => (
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

                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-stone-600">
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
                    Pickup by {formatDateTime(d.pickup_by)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
