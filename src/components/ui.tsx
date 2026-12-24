import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { Loader2 } from "lucide-react";
import type { DonationStatus } from "@/lib/types";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[12px] border border-[#d5dde5] bg-[#ffffff] p-[16px] ${className}`}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h2
      className={`text-[18px] font-semibold leading-[1.3] text-[#111827] ${className}`}
    >
      {children}
    </h2>
  );
}

export function InfoBox({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[10px] bg-[#f3f4f6] p-3 text-[14px] text-[#4b5563] ${className}`}
    >
      {children}
    </div>
  );
}

export function AlertBox({
  variant,
  children,
  className = "",
}: {
  variant: "error" | "success";
  children: ReactNode;
  className?: string;
}) {
  const styles =
    variant === "error"
      ? "border-[#fca5a5] bg-[#fef2f2] text-[#991b1b]"
      : "border-[#d5dde5] bg-[#f3f4f6] text-[#111827]";

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-[10px] border p-3 text-[14px] ${styles} ${className}`}
    >
      {children}
    </div>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
  loading?: boolean;
  loadingText?: string;
}

export function Button({
  variant = "primary",
  loading = false,
  loadingText,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-[10px] px-4 text-[14px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50";
  const styles =
    variant === "primary"
      ? "bg-[#1f2937] text-[#ffffff] hover:bg-[#111827]"
      : "border border-[#d5dde5] bg-[#ffffff] text-[#111827] hover:bg-[#f3f4f6]";

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${styles} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      <span>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}

export function FormField({
  id,
  label,
  hint,
  children,
}: {
  id?: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-[14px] font-medium text-[#111827]"
      >
        {label}
        {hint && (
          <span className="ml-1 font-normal text-[#4b5563]">{hint}</span>
        )}
      </label>
      {children}
    </div>
  );
}

const inputBase =
  "h-[46px] w-full rounded-[10px] border border-[#d5dde5] bg-[#ffffff] px-3 text-[14px] text-[#111827] placeholder:text-[#4b5563]/60 outline-none focus:border-[#1f2937]";

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${inputBase} ${className}`} {...props} />;
}

export function Select({
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${inputBase} ${className}`} {...props} />;
}

export function Textarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full rounded-[10px] border border-[#d5dde5] bg-[#ffffff] px-3 py-2.5 text-[14px] text-[#111827] placeholder:text-[#4b5563]/60 outline-none focus:border-[#1f2937] ${className}`}
      {...props}
    />
  );
}

const STEPS: { key: DonationStatus; label: string }[] = [
  { key: "claimed", label: "Claimed" },
  { key: "picked_up", label: "Picked up" },
  { key: "delivered", label: "Delivered" },
];

const STEP_INDEX: Record<DonationStatus, number> = {
  available: -1,
  claimed: 0,
  picked_up: 1,
  delivered: 2,
};

export function DeliverySteps({ status }: { status: DonationStatus }) {
  const current = STEP_INDEX[status] ?? -1;

  return (
    <ol
      aria-label="Delivery progress"
      className="grid grid-cols-3 gap-2 pt-1"
    >
      {STEPS.map((step, idx) => {
        const done = idx <= current;
        return (
          <li
            key={step.key}
            className={`rounded-[8px] border px-2 py-1.5 text-center text-[12px] font-medium ${
              done
                ? "border-[#1f2937] bg-[#1f2937] text-[#ffffff]"
                : "border-[#d5dde5] bg-[#f3f4f6] text-[#4b5563]"
            }`}
          >
            {idx + 1}. {step.label}
          </li>
        );
      })}
    </ol>
  );
}
