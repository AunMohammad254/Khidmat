"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  HeartHandshake,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { PageLoader } from "@/components/AppShell";
import { AlertBox, Button, Card, FormField, Input } from "@/components/ui";
import { getSupabaseBrowser } from "@/lib/supabase";
import { ROLE_ROUTES, type AppRole } from "@/lib/types";

type SignupRole = "donor" | "volunteer" | "family";

const ROLE_OPTIONS: { value: SignupRole; label: string; desc: string }[] = [
  { value: "donor", label: "Donor", desc: "Post extra food for pickup" },
  { value: "volunteer", label: "Volunteer", desc: "Claim pickups and deliver" },
  {
    value: "family",
    label: "Family",
    desc: "Ask for food or medical help in private",
  },
];

const DEMO_ACCOUNTS = [
  { label: "Donor", email: "donor@khidmat.pk", password: "secret123" },
  { label: "Volunteer", email: "volunteer@khidmat.pk", password: "secret123" },
  { label: "Family", email: "family@khidmat.pk", password: "secret123" },
  {
    label: "Coordinator",
    email: "coordinator@khidmat.pk",
    password: "secret123",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "login";

  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [role, setRole] = useState<SignupRole>("donor");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function redirectToRole(userId: string) {
    const supabase = getSupabaseBrowser();
    const { data, error: profileErr } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

    if (profileErr || !data?.role) {
      throw new Error(profileErr?.message ?? "Could not load your profile.");
    }

    router.replace(ROLE_ROUTES[data.role as AppRole]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = getSupabaseBrowser();

      if (mode === "signup") {
        if (!fullName.trim() || !phone.trim()) {
          throw new Error("Please enter your full name and phone number.");
        }

        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
              role,
            },
          },
        });

        if (signUpErr) throw signUpErr;
        if (!data.user) {
          throw new Error("Could not create account. Please try again.");
        }
        if (!data.session) {
          throw new Error(
            "Email confirmation is enabled. Turn off Confirm email in Supabase Auth settings, then log in."
          );
        }

        toast.success("Account created!");
        await redirectToRole(data.user.id);
      } else {
        const { data, error: signInErr } =
          await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
          });

        if (signInErr) throw signInErr;
        if (!data.user) {
          throw new Error("Could not log in. Please try again.");
        }

        toast.success("Logged in!");
        await redirectToRole(data.user.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string, demoPassword: string, label: string) {
    setMode("login");
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    toast.info(`Filled ${label} demo credentials — tap Log in.`);
  }

  return (
    <div className="relative flex flex-1 items-start md:items-center justify-center bg-[#FBF9F4] md:bg-gradient-to-br md:from-slate-50 md:via-white md:to-emerald-50/30 md:dark:from-slate-950 md:dark:via-slate-900 md:dark:to-emerald-950/15 px-4 py-6 md:py-12 overflow-hidden animate-fadeIn">
      <div className="hidden md:block pointer-events-none absolute top-10 right-10 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl" />
      <div className="hidden md:block pointer-events-none absolute bottom-10 left-10 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl" />

      <div className="relative z-10 w-full max-w-md">
        <Card className="p-5 md:p-8 md:shadow-xl">
          <Link
            href="/"
            className="hidden md:inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white text-xs font-bold transition mb-5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return Home</span>
          </Link>

          <div className="md:text-center">
            <div className="hidden md:flex w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white items-center justify-center shadow-lg shadow-emerald-600/25 mx-auto mb-3.5">
              <HeartHandshake className="w-7 h-7" />
            </div>
            <h1 className="font-editorial md:font-sans text-[26px] md:text-2xl font-bold md:font-black text-[#0B3D32] md:text-slate-900 md:dark:text-white tracking-tight">
              {mode === "signup" ? "Join Khidmat" : "Welcome back"}
            </h1>
            <p className="text-xs text-[#576661] md:text-slate-500 md:dark:text-slate-400 font-semibold md:font-bold mt-1 md:uppercase md:tracking-wider">
              {mode === "signup"
                ? "Create your account to get started"
                : "Sign in to your role workspace"}
            </p>
          </div>

          {/* 1-Click Live Test Accounts */}
          <div className="mt-5 rounded-xl border border-[#D4E3DA] bg-[#E6EFEA] md:border-emerald-200/80 md:dark:border-emerald-900/50 md:bg-emerald-50/70 md:dark:bg-emerald-950/25 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B5D4B] md:text-emerald-900 md:dark:text-emerald-300 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>1-Click Demo Accounts</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email, acc.password, acc.label)}
                  className="bg-white md:dark:bg-slate-800 hover:bg-[#0B5D4B] md:hover:bg-emerald-600 text-[#0B3D32] md:text-emerald-800 md:dark:text-emerald-300 hover:text-white border border-[#D4DCD7] md:border-emerald-200 md:dark:border-slate-700 hover:border-transparent py-2 px-3 rounded-xl font-bold text-xs transition active:scale-95"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          {/* Segmented Mode Toggle */}
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-[#E6EFEA] md:bg-slate-100 md:dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`h-10 rounded-lg text-sm font-bold transition ${
                mode === "login"
                  ? "bg-white md:dark:bg-slate-900 text-[#0B5D4B] md:text-slate-900 md:dark:text-white shadow-xs"
                  : "text-[#4D635B] md:text-slate-500 md:dark:text-slate-400"
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={`h-10 rounded-lg text-sm font-bold transition ${
                mode === "signup"
                  ? "bg-white md:dark:bg-slate-900 text-[#0B5D4B] md:text-slate-900 md:dark:text-white shadow-xs"
                  : "text-[#4D635B] md:text-slate-500 md:dark:text-slate-400"
              }`}
            >
              Sign up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "signup" && (
              <>
                <FormField label="Role">
                  <div className="space-y-2">
                    {ROLE_OPTIONS.map((opt) => {
                      const selected = role === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setRole(opt.value)}
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition ${
                            selected
                              ? "border-[#0B5D4B] bg-[#E6EFEA] text-[#0B3D32] md:border-emerald-600 md:bg-emerald-50 md:dark:bg-emerald-950/40 md:text-emerald-950 md:dark:text-emerald-100"
                              : "border-[#D7DDD9] bg-white text-[#0B3D32] md:border-slate-200 md:dark:border-slate-700 md:bg-white md:dark:bg-slate-800/60 md:text-slate-800 md:dark:text-slate-200"
                          }`}
                        >
                          <p className="text-sm font-bold">{opt.label}</p>
                          <p className="text-xs text-[#576661] md:text-slate-500 md:dark:text-slate-400">
                            {opt.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </FormField>

                <FormField id="fullName" label="Full name">
                  <Input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ayesha Khan"
                  />
                </FormField>

                <FormField id="phone" label="Phone number">
                  <Input
                    id="phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300-1234567"
                  />
                </FormField>
              </>
            )}

            <FormField id="email" label="Email address">
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </FormField>

            <FormField id="password" label="Password">
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={
                    mode === "signup" ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#576661] md:text-slate-400 hover:text-[#0B5D4B] p-1"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </FormField>

            {error && <AlertBox variant="error">{error}</AlertBox>}

            <Button
              type="submit"
              loading={loading}
              loadingText={
                mode === "signup" ? "Creating account..." : "Logging in..."
              }
            >
              {mode === "signup" ? "Create account" : "Log in"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <LoginForm />
    </Suspense>
  );
}
