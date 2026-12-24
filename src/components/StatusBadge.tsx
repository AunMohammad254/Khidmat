import type { DonationStatus, RequestStatus, RequestUrgency } from "@/lib/types";

const STATUS_STYLES: Record<string, string> = {
  available:
    "border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300",
  open: "border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300",
  claimed:
    "border-sky-200 dark:border-sky-900/50 bg-sky-50 dark:bg-sky-950/30 text-sky-800 dark:text-sky-300",
  matched:
    "border-sky-200 dark:border-sky-900/50 bg-sky-50 dark:bg-sky-950/30 text-sky-800 dark:text-sky-300",
  picked_up:
    "border-indigo-200 dark:border-indigo-900/50 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-800 dark:text-indigo-300",
  delivered:
    "border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300",
  fulfilled:
    "border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300",
  closed:
    "border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400",
  urgent:
    "border-rose-300 dark:border-rose-800 bg-rose-600 text-white",
  normal:
    "border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",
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
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${
        STATUS_STYLES[value] ??
        "border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
      }`}
    >
      {LABELS[value] ?? value}
    </span>
  );
}
