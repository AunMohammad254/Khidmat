import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { Check, Loader2, Lock } from "lucide-react";
import type { DonationStatus, RequestStatus } from "@/lib/types";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-[#E5E2D9] bg-white p-4 sm:p-5 shadow-xs ${className}`}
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
      className={`text-[17px] sm:text-[18px] font-bold tracking-tight text-[#0B3D32] ${className}`}
    >
      {children}
    </h2>
  );
}

export function InfoBox({
  children,
  className = "",
  withLock = false,
}: {
  children: ReactNode;
  className?: string;
  withLock?: boolean;
}) {
  return (
    <div
      className={`rounded-xl bg-[#E6EFEA] border border-[#D4E3DA] p-3 text-[13px] leading-relaxed text-[#284D42] ${className}`}
    >
      {withLock ? (
        <div className="flex items-start gap-2.5">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D4B]" />
          <div className="flex-1 break-words">{children}</div>
        </div>
      ) : (
        children
      )}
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
      ? "border-[#F6CFC6] bg-[#FDECE8] text-[#9E2A1B]"
      : "border-[#C7DDD2] bg-[#E6EFEA] text-[#0B5D4B]";

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-xl border p-3.5 text-sm font-semibold break-words ${styles} ${className}`}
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
    "inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";
  const styles =
    variant === "primary"
      ? "bg-[#0B5D4B] hover:bg-[#08493B] text-white shadow-xs"
      : "border border-[#D4DCD7] bg-white text-[#0B3D32] hover:bg-[#F3F6F4]";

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
        className="mb-1.5 block text-[13px] font-semibold text-[#0B3D32]"
      >
        {label}
        {hint && (
          <span className="ml-1 font-normal text-[#576661]">{hint}</span>
        )}
      </label>
      {children}
    </div>
  );
}

const inputBase =
  "h-[46px] w-full rounded-xl border border-[#D7DDD9] bg-white px-3.5 text-sm font-medium text-[#0B3D32] placeholder:text-[#8A9691] outline-none focus:border-[#0B5D4B] focus:ring-2 focus:ring-[#0B5D4B]/20 transition-all";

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
      className={`w-full rounded-xl border border-[#D7DDD9] bg-white px-3.5 py-2.5 text-sm font-medium text-[#0B3D32] placeholder:text-[#8A9691] outline-none focus:border-[#0B5D4B] focus:ring-2 focus:ring-[#0B5D4B]/20 transition-all ${className}`}
      {...props}
    />
  );
}

export function SegmentedTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { value: T; label: string; count?: number }[];
  active: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#E6EFEA] p-1">
      {tabs.map((tab) => {
        const isActive = tab.value === active;
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-[13px] font-bold transition ${
              isActive
                ? "bg-white text-[#0B5D4B] shadow-xs"
                : "text-[#4D635B] hover:text-[#0B3D32]"
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${
                  isActive
                    ? "bg-[#E6EFEA] text-[#0B5D4B]"
                    : "bg-[#D4E3DA] text-[#284D42]"
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

const DONATION_STEPS: { key: DonationStatus; label: string }[] = [
  { key: "available", label: "Available" },
  { key: "claimed", label: "Claimed" },
  { key: "picked_up", label: "Picked up" },
  { key: "delivered", label: "Delivered" },
];

const DONATION_STEP_INDEX: Record<DonationStatus, number> = {
  available: 0,
  claimed: 1,
  picked_up: 2,
  delivered: 3,
};

export function DeliverySteps({ status }: { status: DonationStatus }) {
  const current = DONATION_STEP_INDEX[status] ?? 0;

  return (
    <div className="pt-2">
      <div className="relative flex items-start justify-between">
        <div className="absolute left-4 right-4 top-3 h-[2px] bg-[#D7E2DC]" />
        <div
          className="absolute left-4 top-3 h-[2px] bg-[#0B5D4B] transition-all"
          style={{
            width: `calc(${(current / (DONATION_STEPS.length - 1)) * 100}% - ${
              current === 0 ? 0 : 16
            }px)`,
          }}
        />
        {DONATION_STEPS.map((step, idx) => {
          const done = idx <= current;
          return (
            <div
              key={step.key}
              className="relative z-10 flex flex-col items-center gap-1.5"
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-[11px] font-bold transition-colors ${
                  done
                    ? "border-[#0B5D4B] bg-[#0B5D4B] text-white"
                    : "border-[#D4DCD7] bg-white text-[#8A9691]"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : idx + 1}
              </span>
              <span
                className={`text-[11px] font-semibold ${
                  done ? "text-[#0B3D32]" : "text-[#8A9691]"
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const REQUEST_STEPS: { key: RequestStatus; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "matched", label: "Matched" },
  { key: "fulfilled", label: "Fulfilled" },
];

const REQUEST_STEP_INDEX: Record<RequestStatus, number> = {
  open: 0,
  matched: 1,
  fulfilled: 2,
  closed: 2,
};

export function RequestSteps({ status }: { status: RequestStatus }) {
  const current = REQUEST_STEP_INDEX[status] ?? 0;

  return (
    <div className="pt-2">
      <div className="relative flex items-start justify-between px-2">
        <div className="absolute left-6 right-6 top-3 h-[2px] bg-[#D7E2DC]" />
        <div
          className="absolute left-6 top-3 h-[2px] bg-[#0B5D4B] transition-all"
          style={{
            width: `calc(${(current / (REQUEST_STEPS.length - 1)) * 100}% - ${
              current === 0 ? 0 : 24
            }px)`,
          }}
        />
        {REQUEST_STEPS.map((step, idx) => {
          const done = idx <= current;
          return (
            <div
              key={step.key}
              className="relative z-10 flex flex-col items-center gap-1.5"
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-[11px] font-bold transition-colors ${
                  done
                    ? "border-[#0B5D4B] bg-[#0B5D4B] text-white"
                    : "border-[#D4DCD7] bg-white text-[#8A9691]"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : idx + 1}
              </span>
              <span
                className={`text-[11px] font-semibold ${
                  done ? "text-[#0B3D32]" : "text-[#8A9691]"
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
