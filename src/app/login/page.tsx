"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import {
  AlertBox,
  Button,
  FormField,
  Input,
  PageLoader,
  PageShell,
  PageTitle,
  SafetyBox,
} from "@/components/ui";
import { getSupabaseBrowser } from "@/lib/supabase";
import { ROLE_ROUTES, type AppRole } from "@/lib/types";

type SignupRole = "donor" | "requester";

const DEMO_ACCOUNTS = [
  { label: "Donor", email: "donor@khidmat.pk", password: "secret123" },
  { label: "Requester", email: "family@khidmat.pk", password: "secret123" },
  {
    label: "Blood bank staff",
    email: "coordinator@khidmat.pk",
    password: "secret123",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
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

  async function redirectAfterAuth(userId: string) {
    if (nextPath && nextPath.startsWith("/")) {
      router.replace(nextPath);
      return;
    }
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
          throw new Error("Please enter your name and phone number.");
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
        if (!data.user || !data.session) {
          throw new Error("Could not complete sign up. Please try again.");
        }
        toast.success("Account created");
        await redirectAfterAuth(data.user.id);
      } else {
        const { data, error: signInErr } =
          await supabase.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
          });
        if (signInErr) throw signInErr;
        if (!data.user) throw new Error("Could not log in.");
        toast.dismiss();
        toast.success("Signed in");
        await redirectAfterAuth(data.user.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
      setLoading(false);
    }
  }

  async function handleOneClickDemo(
    demoEmail: string,
    demoPassword: string,
    label: string
  ) {
    setMode("login");
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    setLoading(true);

    try {
      const supabase = getSupabaseBrowser();
      const { data, error: signInErr } =
        await supabase.auth.signInWithPassword({
          email: demoEmail,
          password: demoPassword,
        });
      if (signInErr) throw signInErr;
      if (!data.user) throw new Error("Could not log in.");
      toast.dismiss();
      toast.success(`Signed in as ${label}`);
      await redirectAfterAuth(data.user.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed.");
      setLoading(false);
    }
  }

  return (
    <PageShell>
      <div className="space-y-5">
        <PageTitle>{mode === "signup" ? "Create account" : "Log in"}</PageTitle>

        {/* 1-Click Demo Accounts */}
        <div className="rounded-[10px] bg-[#EFF4F9] p-3.5">
          <p className="mb-2 text-xs font-semibold text-[#334155]">
            1-click demo accounts
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={loading}
                onClick={() =>
                  handleOneClickDemo(acc.email, acc.password, acc.label)
                }
                className="rounded-lg border border-[#CBD5E1] bg-white px-2 py-2 text-xs font-semibold text-[#132238] transition hover:border-[#A81632] hover:text-[#A81632] disabled:opacity-50"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode toggle */}
        <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-[#F1F5F9] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`h-10 rounded-lg text-sm font-semibold transition ${
              mode === "login"
                ? "bg-white text-[#132238] shadow-xs"
                : "text-[#64748B]"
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
            className={`h-10 rounded-lg text-sm font-semibold transition ${
              mode === "signup"
                ? "bg-white text-[#132238] shadow-xs"
                : "text-[#64748B]"
            }`}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <>
              <FormField label="Account type">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole("donor")}
                    className={`h-[44px] rounded-[10px] border text-sm font-semibold transition ${
                      role === "donor"
                        ? "border-[#A81632] bg-[#A81632] text-white"
                        : "border-[#CBD5E1] bg-white text-[#132238]"
                    }`}
                  >
                    Donor
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("requester")}
                    className={`h-[44px] rounded-[10px] border text-sm font-semibold transition ${
                      role === "requester"
                        ? "border-[#A81632] bg-[#A81632] text-white"
                        : "border-[#CBD5E1] bg-white text-[#132238]"
                    }`}
                  >
                    Requester
                  </button>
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
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#132238]"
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
            loadingText={mode === "signup" ? "Creating..." : "Logging in..."}
          >
            {mode === "signup" ? "Sign up" : "Log in"}
          </Button>
        </form>

        <SafetyBox>
          Blood bank staff accounts are assigned directly in the database. Donor
          personal details are never shared with requesters.
        </SafetyBox>
      </div>
    </PageShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <LoginForm />
    </Suspense>
  );
}
