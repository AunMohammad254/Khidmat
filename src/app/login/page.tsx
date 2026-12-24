"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  HeartHandshake,
  Loader2,
  Package,
  Truck,
  Users,
} from "lucide-react";
import { getSupabaseBrowser } from "@/lib/supabase";
import { ROLE_ROUTES, type AppRole } from "@/lib/types";

type SignupRole = "donor" | "volunteer" | "family";

const ROLE_OPTIONS: {
  value: SignupRole;
  label: string;
  desc: string;
  icon: typeof Package;
}[] = [
  {
    value: "donor",
    label: "Donor",
    desc: "Post extra food for pickup",
    icon: Package,
  },
  {
    value: "volunteer",
    label: "Volunteer",
    desc: "Claim pickups and deliver",
    icon: Truck,
  },
  {
    value: "family",
    label: "Family",
    desc: "Ask for food or medical help privately",
    icon: Users,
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
      throw new Error(
        profileErr?.message ??
          "Profile not found. Make sure the database SQL trigger has been run."
      );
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
          email: email.trim(),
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
            "Email confirmation is enabled in Supabase Auth. Please disable Confirm Email in Auth settings or confirm your email, then log in."
          );
        }

        await redirectToRole(data.user.id);
      } else {
        const { data, error: signInErr } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (signInErr) throw signInErr;
        if (!data.user) {
          throw new Error("Could not log in. Please try again.");
        }

        await redirectToRole(data.user.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 px-4 py-8">
      <div className="mx-auto max-w-md">
        <Link href="/" className="mb-6 inline-flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <HeartHandshake className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold text-stone-900">Khidmat</span>
        </Link>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`min-h-[42px] rounded-lg text-sm font-semibold transition ${
                mode === "login"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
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
              className={`min-h-[42px] rounded-lg text-sm font-semibold transition ${
                mode === "signup"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              Sign up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "signup" && (
              <>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-stone-800">
                    I am signing up as
                  </label>
                  <div className="space-y-2">
                    {ROLE_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const selected = role === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setRole(opt.value)}
                          className={`flex min-h-[54px] w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                            selected
                              ? "border-emerald-600 bg-emerald-50 text-emerald-950"
                              : "border-stone-200 bg-white text-stone-800 hover:bg-stone-50"
                          }`}
                        >
                          <Icon
                            className={`h-5 w-5 shrink-0 ${
                              selected ? "text-emerald-700" : "text-stone-400"
                            }`}
                          />
                          <div>
                            <p className="text-sm font-semibold">{opt.label}</p>
                            <p className="text-xs text-stone-600">{opt.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="fullName"
                    className="mb-1.5 block text-sm font-medium text-stone-800"
                  >
                    Full name
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ayesha Khan"
                    className="min-h-[46px] w-full rounded-xl border border-stone-300 bg-white px-3.5 text-base text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="mb-1.5 block text-sm font-medium text-stone-800"
                  >
                    Phone number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 0300-1234567"
                    className="min-h-[46px] w-full rounded-xl border border-stone-300 bg-white px-3.5 text-base text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-stone-800"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-h-[46px] w-full rounded-xl border border-stone-300 bg-white px-3.5 text-base text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-medium text-stone-800"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                autoComplete={
                  mode === "signup" ? "new-password" : "current-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="min-h-[46px] w-full rounded-xl border border-stone-300 bg-white px-3.5 text-base text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-base font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-5 w-5 animate-spin" />}
              <span>
                {loading
                  ? mode === "signup"
                    ? "Creating account..."
                    : "Logging in..."
                  : mode === "signup"
                    ? "Create account"
                    : "Log in"}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-stone-50">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
