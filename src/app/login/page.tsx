"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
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
            "Email confirmation is enabled. Turn off Confirm email in Supabase Auth settings, then log in."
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
    <div className="min-h-screen bg-[#ffffff] text-[#111827]">
      <main className="mx-auto max-w-[390px] px-4 py-8">
        <Link
          href="/"
          className="inline-block text-[14px] font-semibold text-[#111827]"
        >
          Khidmat
        </Link>

        <h1 className="mt-4 text-[28px] font-semibold leading-[1.2] tracking-tight text-[#111827]">
          {mode === "signup" ? "Create account" : "Log in"}
        </h1>
        <p className="mt-1.5 text-[14px] text-[#4b5563]">
          {mode === "signup"
            ? "Choose your role to get started."
            : "Sign in to continue to your page."}
        </p>

        <Card className="mt-5">
          <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-[#f3f4f6] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`h-[40px] rounded-[8px] text-[14px] font-medium transition ${
                mode === "login"
                  ? "bg-[#ffffff] text-[#111827] border border-[#d5dde5]"
                  : "text-[#4b5563] hover:text-[#111827]"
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
              className={`h-[40px] rounded-[8px] text-[14px] font-medium transition ${
                mode === "signup"
                  ? "bg-[#ffffff] text-[#111827] border border-[#d5dde5]"
                  : "text-[#4b5563] hover:text-[#111827]"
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
                          className={`w-full rounded-[10px] border px-3 py-2.5 text-left transition ${
                            selected
                              ? "border-[#1f2937] bg-[#f3f4f6] text-[#111827]"
                              : "border-[#d5dde5] bg-[#ffffff] text-[#111827] hover:bg-[#f3f4f6]"
                          }`}
                        >
                          <p className="text-[14px] font-medium text-[#111827]">
                            {opt.label}
                          </p>
                          <p className="text-[13px] text-[#4b5563]">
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

            <FormField id="email" label="Email">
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
              <Input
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
              />
            </FormField>

            {error && <AlertBox variant="error">{error}</AlertBox>}

            <Button
              type="submit"
              loading={loading}
              loadingText={
                mode === "signup" ? "Creating account..." : "Logging in..."
              }
            >
              {mode === "signup" ? "Sign up" : "Log in"}
            </Button>
          </form>
        </Card>
      </main>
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
