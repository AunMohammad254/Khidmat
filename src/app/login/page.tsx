"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageLoader } from "@/components/AppShell";
import {
  AlertBox,
  Button,
  Card,
  FormField,
  InfoBox,
  Input,
  SegmentedTabs,
} from "@/components/ui";
import { getSupabaseBrowser } from "@/lib/supabase";
import { ROLE_LABELS, ROLE_ROUTES, type AppRole, type Profile } from "@/lib/types";

type SignupRole = "donor" | "volunteer" | "family";

const ROLE_OPTIONS: { value: SignupRole; label: string; desc: string }[] = [
  { value: "donor", label: "Donor", desc: "Share surplus food for pickup" },
  { value: "volunteer", label: "Volunteer", desc: "Claim pickups and deliver" },
  {
    value: "family",
    label: "Family",
    desc: "Request food or medical help in private",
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

  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [role, setRole] = useState<SignupRole>("donor");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function checkCurrent() {
      try {
        const supabase = getSupabaseBrowser();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session || !active) return;
        const { data } = await supabase
          .from("profiles")
          .select("id, role, full_name, phone")
          .eq("id", session.user.id)
          .single();
        if (active && data) setCurrentProfile(data as Profile);
      } catch {
        // Ignore
      }
    }
    checkCurrent();
    return () => {
      active = false;
    };
  }, []);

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

        toast.success("Account created");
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

        toast.success("Signed in");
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
    toast.info(`Filled ${label} demo account — tap Log in.`);
  }

  return (
    <div className="flex flex-1 items-start md:items-center justify-center bg-[#FBF9F4] px-4 py-6 pb-24 md:py-12 animate-fadeIn">
      <div className="w-full max-w-md space-y-4">
        {currentProfile && (
          <InfoBox className="flex items-center justify-between gap-3">
            <span>
              Signed in as{" "}
              <strong className="text-[#0B3D32]">
                {currentProfile.full_name}
              </strong>{" "}
              ({ROLE_LABELS[currentProfile.role]})
            </span>
            <Link
              href={ROLE_ROUTES[currentProfile.role]}
              className="shrink-0 font-bold text-[#0B5D4B] underline underline-offset-2"
            >
              Open
            </Link>
          </InfoBox>
        )}

        <Card className="p-5 sm:p-7">
          <div>
            <h1 className="font-editorial text-[26px] font-bold text-[#0B3D32] tracking-tight">
              {mode === "signup" ? "Join Khidmat" : "Welcome back"}
            </h1>
            <p className="mt-1 text-xs font-medium text-[#576661]">
              {mode === "signup"
                ? "Create your account to get started."
                : "Sign in to continue to your role workspace."}
            </p>
          </div>

          <div className="mt-5 rounded-xl border border-[#D4E3DA] bg-[#E6EFEA] p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B5D4B]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>1-Click Demo Accounts</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email, acc.password, acc.label)}
                  className="rounded-xl border border-[#D4DCD7] bg-white px-3 py-2 text-xs font-bold text-[#0B3D32] transition hover:border-[#0B5D4B] hover:bg-[#0B5D4B] hover:text-white active:scale-95"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <SegmentedTabs
              tabs={[
                { value: "login", label: "Log in" },
                { value: "signup", label: "Sign up" },
              ]}
              active={mode}
              onChange={(next) => {
                setMode(next);
                setError(null);
              }}
            />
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
                              ? "border-[#0B5D4B] bg-[#E6EFEA] text-[#0B3D32]"
                              : "border-[#D7DDD9] bg-white text-[#0B3D32] hover:bg-[#F5F1E8]"
                          }`}
                        >
                          <p className="text-sm font-bold">{opt.label}</p>
                          <p className="text-xs text-[#576661]">{opt.desc}</p>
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#576661] hover:text-[#0B5D4B]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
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
