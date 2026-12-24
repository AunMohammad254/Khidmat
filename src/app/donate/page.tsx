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
  Input,
  Select,
} from "@/components/ui";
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
    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.getTime() <= Date.now()
    ) {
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
      setFormSuccess("Donation posted.");
      await loadData(true);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not post donation."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) return <PageLoader message="Loading donor page..." />;
  if (authError || !profile) {
    return (
      <div className="mx-auto max-w-[390px] p-4">
        <AlertBox variant="error">
          {authError ?? "Unable to load donor page."}
        </AlertBox>
      </div>
    );
  }

  return (
    <AppShell
      profile={profile}
      title="Donate food"
      subtitle="Post extra food with a pickup time."
    >
      <Card>
        <CardTitle>Post extra food</CardTitle>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <FormField id="title" label="Food title">
            <Input
              id="title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Chicken biryani trays"
            />
          </FormField>

          <FormField id="servings" label="Servings">
            <Input
              id="servings"
              type="number"
              min={1}
              required
              value={servings}
              onChange={(e) => setServings(e.target.value)}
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

          <FormField id="pickupBy" label="Pickup by">
            <Input
              id="pickupBy"
              type="datetime-local"
              required
              value={pickupBy}
              onChange={(e) => setPickupBy(e.target.value)}
            />
          </FormField>

          <FormField id="pickupAddress" label="Pickup address">
            <Input
              id="pickupAddress"
              type="text"
              required
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              placeholder="House or flat, street, landmark"
            />
          </FormField>

          <FormField id="contactPhone" label="Contact phone">
            <Input
              id="contactPhone"
              type="tel"
              required
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="0300-1234567"
            />
          </FormField>

          {formError && <AlertBox variant="error">{formError}</AlertBox>}
          {formSuccess && <AlertBox variant="success">{formSuccess}</AlertBox>}

          <Button type="submit" loading={submitting} loadingText="Posting...">
            Post food
          </Button>
        </form>
      </Card>

      <div className="flex items-center justify-between pt-2">
        <CardTitle>My donations</CardTitle>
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
        <InfoBox>Loading donations...</InfoBox>
      ) : donations.length === 0 ? (
        <InfoBox>No donations yet</InfoBox>
      ) : (
        <div className="space-y-3">
          {donations.map((d) => (
            <Card key={d.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <CardTitle>{d.title}</CardTitle>
                <StatusBadge value={d.status} />
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400">
                {d.servings} servings · {d.area} · Pickup by{" "}
                {formatDateTime(d.pickup_by)}
              </p>

              <DeliverySteps status={d.status} />
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
