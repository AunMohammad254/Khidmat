import type { DonationStatus, RequestStatus, RequestUrgency } from "@/lib/types";

const STATUS_STYLES: Record<string, string> = {
  available: "bg-amber-100 text-amber-900 border-amber-200",
  open: "bg-amber-100 text-amber-900 border-amber-200",
  claimed: "bg-sky-100 text-sky-900 border-sky-200",
  matched: "bg-sky-100 text-sky-900 border-sky-200",
  picked_up: "bg-indigo-100 text-indigo-900 border-indigo-200",
  delivered: "bg-emerald-100 text-emerald-900 border-emerald-200",
  fulfilled: "bg-emerald-100 text-emerald-900 border-emerald-200",
  closed: "bg-stone-200 text-stone-700 border-stone-300",
  urgent: "bg-rose-100 text-rose-800 border-rose-200",
  normal: "bg-stone-100 text-stone-700 border-stone-200",
};

const LABELS: Record<string, string> = {
  available: "Available",
  open: "Open",
  claimed: "Claimed",
  matched: "Matched",
  picked_up: "Picked up",
  delivered: "Delivered",
  fulfilled: "Fulfilled",
  closed: "Closed",
  urgent: "Urgent",
  normal: "Normal",
};

export function StatusBadge({
  value,
}: {
  value: DonationStatus | RequestStatus | RequestUrgency;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        STATUS_STYLES[value] ?? "bg-stone-100 text-stone-700 border-stone-200"
      }`}
    >
      {LABELS[value] ?? value}
    </span>
  );
}
