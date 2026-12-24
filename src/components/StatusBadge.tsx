import type { DonationStatus, RequestStatus, RequestUrgency } from "@/lib/types";

const STATUS_STYLES: Record<string, string> = {
  available: "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA]",
  open: "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA]",
  claimed: "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA]",
  matched: "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA]",
  picked_up: "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA]",
  delivered: "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA]",
  fulfilled: "bg-[#E6EFEA] text-[#0B5D4B] border-[#D4E3DA]",
  closed: "bg-[#F1F3F2] text-[#576661] border-[#DDE2DF]",
  urgent: "bg-[#FDECE8] text-[#B93823] border-[#F6CFC6]",
  normal: "bg-[#F1F3F2] text-[#576661] border-[#DDE2DF]",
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
        STATUS_STYLES[value] ?? "bg-[#F1F3F2] text-[#576661] border-[#DDE2DF]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          DOT_STYLES[value] ?? "bg-[#0B5D4B]"
        }`}
      />
      <span>{LABELS[value] ?? value}</span>
    </span>
  );
}
