import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react";
import { Check, Loader2, ShieldCheck } from "lucide-react";
import { formatBloodGroup } from "@/lib/types";

export function PageShell({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <main className="flex-1 pb-36 md:py-8 md:pb-16">
      <div className="mx-auto max-w-md md:max-w-2xl md:rounded-2xl md:border md:border-[#E2E8F0] bg-white px-4 py-5 md:p-8 md:shadow-xs animate-fadeIn">
        {children}
      </div>
    </main>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-[24px] font-bold tracking-tight text-[#132238] leading-tight">
      {children}
    </h1>
  );
}

export function BloodGroupTile({
  group,
  size = "md",
}: {
  group: string;
  size?: "sm" | "md";
}) {
  const dims = size === "sm" ? "h-10 w-10 text-sm" : "h-12 w-12 text-base";
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-[10px] bg-[#FCEEF1] font-bold text-[#A81632] ${dims}`}
    >
      {formatBloodGroup(group)}
    </span>
  );
}

export function SafetyBox({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-[10px] bg-[#EFF4F9] px-3.5 py-3 text-[13px] leading-relaxed text-[#334155] ${className}`}
    >
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#475569]" />
      <div className="flex-1 break-words">{children}</div>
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
      ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
      : "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]";

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-[10px] border px-3.5 py-3 text-[13px] font-medium break-words ${styles} ${className}`}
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
    "inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-[10px] px-4 text-[14px] font-semibold transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50";
  const styles =
    variant === "primary"
      ? "bg-[#A81632] hover:bg-[#8B1229] text-white"
      : "border border-[#CBD5E1] bg-white text-[#132238] hover:bg-[#F8FAFC]";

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
  children,
}: {
  id?: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-[13px] font-medium text-[#334155]"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

const inputBase =
  "h-[46px] w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[14px] text-[#132238] placeholder:text-[#94A3B8] outline-none focus:border-[#A81632] focus:ring-2 focus:ring-[#A81632]/15 transition";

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

export function StatusDot({
  tone,
  label,
}: {
  tone: "amber" | "green" | "slate";
  label: string;
}) {
  const dot =
    tone === "green"
      ? "bg-[#15803D]"
      : tone === "amber"
        ? "bg-[#B45309]"
        : "bg-[#64748B]";
  const text =
    tone === "green"
      ? "text-[#15803D]"
      : tone === "amber"
        ? "text-[#B45309]"
        : "text-[#64748B]";

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${text}`}>
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      <span>{label}</span>
    </span>
  );
}

export function KeyValueRow({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-[#E2E8F0] py-3 text-[14px] last:border-b-0">
      <span className="text-[#64748B]">{label}</span>
      <span className="font-semibold text-[#132238] text-right">{value}</span>
    </div>
  );
}

export function RequestTimeline({
  steps,
}: {
  steps: { title: string; subtitle: string; done: boolean; number: number }[];
}) {
  return (
    <ol className="space-y-4 py-2">
      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1;
        return (
          <li key={step.number} className="relative flex items-start gap-3">
            {!isLast && (
              <span
                aria-hidden="true"
                className="absolute left-[11px] top-6 h-[calc(100%+12px)] w-[1.5px] bg-[#E2E8F0]"
              />
            )}
            <span
              className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                step.done
                  ? "bg-[#15803D] text-white"
                  : "border border-[#CBD5E1] bg-white text-[#64748B]"
              }`}
            >
              {step.done ? (
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              ) : (
                step.number
              )}
            </span>
            <div>
              <p className="text-[14px] font-semibold text-[#132238]">
                {step.title}
              </p>
              <p className="text-[13px] text-[#64748B]">{step.subtitle}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function PageLoader({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex flex-1 min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-[#64748B]">
      <Loader2 className="h-6 w-6 animate-spin text-[#A81632]" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}
