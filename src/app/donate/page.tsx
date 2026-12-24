"use client";

import { useCallback, useEffect, useState } from "react";
import { Heart } from "lucide-react";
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
  SegmentedTabs,
  Select,
} from "@/components/ui";
import { toast } from "sonner";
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

  const [mobileTab, setMobileTab] = useState<"new" | "list">("new");
  const [areas, setAreas] = useState<Area[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [title, setTitle] = useState("");
  const [servings, setServings] = useState("4");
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
      setServings("4");
      setPickupAddress("");
      setPickupBy(defaultPickupValue());
      setFormSuccess("Donation posted.");
      toast.success("Donation posted");
      await loadData(true);
      setMobileTab("list");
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
      <div className="mx-auto max-w-md p-4">
        <AlertBox variant="error">
          {authError ?? "Unable to load donor page."}
        </AlertBox>
      </div>
    );
  }

  return (
    <AppShell
      profile={profile}
      title={mobileTab === "new" ? "Share food" : "My donations"}
      subtitle="Post extra food with a pickup time."
    >
      <SegmentedTabs
        tabs={[
          { value: "new", label: "New donation" },
          { value: "list", label: "My donations", count: donations.length },
        ]}
        active={mobileTab}
        onChange={setMobileTab}
      />

      {/* New Donation Form */}
      <div className={mobileTab === "new" ? "block pb-12 md:pb-0" : "hidden"}>
        <Card>
          <CardTitle className="hidden md:block">Post extra food</CardTitle>

          <form onSubmit={handleSubmit} className="md:mt-4 space-y-4">
            <FormField id="title" label="What are you sharing?">
              <Input
                id="title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Chicken biryani"
              />
            </FormField>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-1">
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

            <FormField id="pickupBy" label="Pick up by (Karachi time)">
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
                placeholder="Shop 7, Example Street"
              />
            </FormField>

            <FormField id="contactPhone" label="Contact number">
              <Input
                id="contactPhone"
                type="tel"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="0300-1234567"
              />
            </FormField>

            <InfoBox withLock>
              Only the coordinator and the volunteer who claims your pickup can
              see your contact details.
            </InfoBox>

            {formError && <AlertBox variant="error">{formError}</AlertBox>}
            {formSuccess && <AlertBox variant="success">{formSuccess}</AlertBox>}

            <Button type="submit" loading={submitting} loadingText="Posting...">
              Post donation →
            </Button>
          </form>
        </Card>
      </div>

      {/* My Donations List */}
      <div className={mobileTab === "list" ? "block space-y-3 pb-12 md:pb-0" : "hidden"}>
        <div className="flex items-center justify-between pt-2">
          <CardTitle className="hidden md:block">My donations</CardTitle>
          <span className="md:hidden text-xs font-semibold text-[#576661]">
            {donations.length} donation{donations.length === 1 ? "" : "s"}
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
          <InfoBox>Loading donations...</InfoBox>
        ) : donations.length === 0 ? (
          <InfoBox>No donations yet</InfoBox>
        ) : (
          <div className="space-y-3">
            {donations.map((d) => (
              <Card key={d.id} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#576661] md:text-slate-400">
                    Donation #{d.id.slice(0, 4).toUpperCase()}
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

                {d.status === "delivered" && (
                  <InfoBox>
                    <div className="flex items-start gap-2">
                      <Heart className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D4B] md:text-emerald-600" />
                      <span>
                        Your food has reached a family. Thank you for sharing!
                      </span>
                    </div>
                  </InfoBox>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
