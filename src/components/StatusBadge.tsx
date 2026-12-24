import type { DonationStatus, RequestStatus, RequestUrgency } from "@/lib/types";

const STATUS_STYLES: Record<string, string> = {
  available: "border-[#d5dde5] bg-[#f3f4f6] text-[#111827]",
  open: "border-[#d5dde5] bg-[#f3f4f6] text-[#111827]",
  claimed: "border-[#1f2937] bg-[#ffffff] text-[#111827]",
  matched: "border-[#1f2937] bg-[#ffffff] text-[#111827]",
  picked_up: "border-[#1f2937] bg-[#f3f4f6] text-[#111827]",
  delivered: "border-[#1f2937] bg-[#1f2937] text-[#ffffff]",
  fulfilled: "border-[#1f2937] bg-[#1f2937] text-[#ffffff]",
  closed: "border-[#d5dde5] bg-[#f3f4f6] text-[#4b5563]",
  urgent: "border-[#111827] bg-[#111827] text-[#ffffff]",
  normal: "border-[#d5dde5] bg-[#ffffff] text-[#4b5563]",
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
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${
        STATUS_STYLES[value] ?? "border-[#d5dde5] bg-[#f3f4f6] text-[#4b5563]"
      }`}
    >
      {LABELS[value] ?? value}
    </span>
  );
}
