import type { DonationStatus, RequestStatus, RequestUrgency } from "@/lib/types";

const STATUS_STYLES: Record<string, string> = {
  available:
    "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA] md:border-amber-200 md:dark:border-amber-900/50 md:bg-amber-50 md:dark:bg-amber-950/30 md:text-amber-800 md:dark:text-amber-300",
  open: "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA] md:border-amber-200 md:dark:border-amber-900/50 md:bg-amber-50 md:dark:bg-amber-950/30 md:text-amber-800 md:dark:text-amber-300",
  claimed:
    "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA] md:border-sky-200 md:dark:border-sky-900/50 md:bg-sky-50 md:dark:bg-sky-950/30 md:text-sky-800 md:dark:text-sky-300",
  matched:
    "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA] md:border-sky-200 md:dark:border-sky-900/50 md:bg-sky-50 md:dark:bg-sky-950/30 md:text-sky-800 md:dark:text-sky-300",
  picked_up:
    "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA] md:border-indigo-200 md:dark:border-indigo-900/50 md:bg-indigo-50 md:dark:bg-indigo-950/30 md:text-indigo-800 md:dark:text-indigo-300",
  delivered:
    "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA] md:border-emerald-200 md:dark:border-emerald-900/50 md:bg-emerald-50 md:dark:bg-emerald-950/30 md:text-emerald-800 md:dark:text-emerald-300",
  fulfilled:
    "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA] md:border-emerald-200 md:dark:border-emerald-900/50 md:bg-emerald-50 md:dark:bg-emerald-950/30 md:text-emerald-800 md:dark:text-emerald-300",
  closed:
    "bg-[#F1F3F2] text-[#576661] border-[#DDE2DF] md:border-slate-200 md:dark:border-slate-700 md:bg-slate-100 md:dark:bg-slate-800 md:text-slate-600 md:dark:text-slate-400",
  urgent:
    "bg-[#FDECE8] text-[#B93823] border-[#F6CFC6] md:border-rose-300 md:dark:border-rose-800 md:bg-rose-600 md:text-white",
  normal:
    "bg-[#F1F3F2] text-[#576661] border-[#DDE2DF] md:border-slate-200 md:dark:border-slate-700 md:bg-slate-100 md:dark:bg-slate-800 md:text-slate-600 md:dark:text-slate-300",
};

const DOT_STYLES: Record<string, string> = {
  urgent: "bg-[#C8432B]",
  closed: "bg-[#8A9691]",
  normal: "bg-[#8A9691]",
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
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
        STATUS_STYLES[value] ??
        "bg-[#F1F3F2] text-[#576661] border-[#DDE2DF]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full md:hidden ${
          DOT_STYLES[value] ?? "bg-[#0B5D4B]"
        }`}
      />
      <span>{LABELS[value] ?? value}</span>
    </span>
  );
}
