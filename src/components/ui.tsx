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
      className={`rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-xs md:border-slate-200/80 md:dark:border-slate-800 md:bg-white/95 md:dark:bg-slate-900/95 md:backdrop-blur-xl md:p-5 md:shadow-sm transition-all ${className}`}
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
      className={`text-[17px] md:text-lg font-bold md:font-extrabold tracking-tight text-[#0B3D32] md:text-slate-900 md:dark:text-white ${className}`}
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
      className={`rounded-xl bg-[#E6EFEA] border border-[#D4E3DA] p-3 text-[13px] text-[#284D42] md:border-slate-200/80 md:dark:border-slate-700/80 md:bg-slate-100/80 md:dark:bg-slate-800/70 md:p-3.5 md:text-sm md:text-slate-700 md:dark:text-slate-300 ${className}`}
    >
      {withLock ? (
        <div className="flex items-start gap-2.5">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#0B5D4B] md:text-emerald-600 md:dark:text-emerald-400" />
          <div className="flex-1">{children}</div>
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
      ? "border-rose-200 bg-rose-50 text-rose-800 md:dark:border-rose-900/50 md:dark:bg-rose-950/30 md:dark:text-rose-300"
      : "border-[#C7DDD2] bg-[#E6EFEA] text-[#0B5D4B] md:border-emerald-200 md:dark:border-emerald-900/50 md:bg-emerald-50 md:dark:bg-emerald-950/30 md:text-emerald-900 md:dark:text-emerald-300";

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-xl border p-3.5 text-sm font-semibold ${styles} ${className}`}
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
    "inline-flex h-[48px] md:h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";
  const styles =
    variant === "primary"
      ? "bg-[#0B5D4B] hover:bg-[#08493B] text-white md:bg-emerald-600 md:hover:bg-emerald-700 md:shadow-lg md:shadow-emerald-600/25"
      : "border border-[#D4DCD7] bg-white text-[#0B3D32] hover:bg-[#F3F6F4] md:border-slate-300 md:dark:border-slate-700 md:bg-white md:dark:bg-slate-800 md:text-slate-800 md:dark:text-slate-100 md:hover:bg-slate-50 md:dark:hover:bg-slate-700";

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
        className="mb-1.5 block text-[13px] font-semibold text-[#0B3D32] md:text-xs md:font-extrabold md:uppercase md:tracking-wider md:text-slate-600 md:dark:text-slate-400"
      >
        {label}
        {hint && (
          <span className="ml-1 font-normal normal-case tracking-normal text-[#576661] md:text-slate-400">
            {hint}
          </span>
        )}
      </label>
      {children}
    </div>
  );
}

const inputBase =
  "h-[46px] w-full rounded-xl border border-[#D7DDD9] bg-white px-3.5 text-sm font-medium text-[#0B3D32] placeholder:text-[#8A9691] outline-none focus:border-[#0B5D4B] focus:ring-2 focus:ring-[#0B5D4B]/20 md:border-slate-200 md:dark:border-slate-700 md:bg-slate-50/90 md:dark:bg-slate-800/90 md:font-semibold md:text-slate-900 md:dark:text-white md:placeholder:text-slate-400 md:dark:placeholder:text-slate-500 md:focus:border-emerald-500 md:focus:ring-emerald-500/30 transition-all";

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
      className={`w-full rounded-xl border border-[#D7DDD9] bg-white px-3.5 py-2.5 text-sm font-medium text-[#0B3D32] placeholder:text-[#8A9691] outline-none focus:border-[#0B5D4B] focus:ring-2 focus:ring-[#0B5D4B]/20 md:border-slate-200 md:dark:border-slate-700 md:bg-slate-50/90 md:dark:bg-slate-800/90 md:font-semibold md:text-slate-900 md:dark:text-white md:placeholder:text-slate-400 md:dark:placeholder:text-slate-500 transition-all ${className}`}
      {...props}
    />
  );
}

export function MobileTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { value: T; label: string }[];
  active: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="md:hidden grid grid-cols-2 gap-1 rounded-xl bg-[#E6EFEA] p-1">
      {tabs.map((tab) => {
        const isActive = tab.value === active;
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={`h-10 rounded-lg text-[13px] font-bold transition ${
              isActive
                ? "bg-white text-[#0B5D4B] shadow-xs"
                : "text-[#4D635B] hover:text-[#0B3D32]"
            }`}
          >
            {tab.label}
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
        <div className="absolute left-4 right-4 top-3 h-[2px] bg-[#D7E2DC] md:dark:bg-slate-700" />
        <div
          className="absolute left-4 top-3 h-[2px] bg-[#0B5D4B] md:bg-emerald-600 transition-all"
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
                    ? "border-[#0B5D4B] bg-[#0B5D4B] text-white md:border-emerald-600 md:bg-emerald-600"
                    : "border-[#D4DCD7] bg-white text-[#8A9691] md:dark:border-slate-700 md:dark:bg-slate-900"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : idx + 1}
              </span>
              <span
                className={`text-[11px] font-semibold ${
                  done
                    ? "text-[#0B3D32] md:text-slate-900 md:dark:text-white"
                    : "text-[#8A9691] md:text-slate-400"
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
        <div className="absolute left-6 right-6 top-3 h-[2px] bg-[#D7E2DC] md:dark:bg-slate-700" />
        <div
          className="absolute left-6 top-3 h-[2px] bg-[#0B5D4B] md:bg-emerald-600 transition-all"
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
                    ? "border-[#0B5D4B] bg-[#0B5D4B] text-white md:border-emerald-600 md:bg-emerald-600"
                    : "border-[#D4DCD7] bg-white text-[#8A9691] md:dark:border-slate-700 md:dark:bg-slate-900"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : idx + 1}
              </span>
              <span
                className={`text-[11px] font-semibold ${
                  done
                    ? "text-[#0B3D32] md:text-slate-900 md:dark:text-white"
                    : "text-[#8A9691] md:text-slate-400"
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
