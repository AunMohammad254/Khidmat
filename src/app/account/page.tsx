"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bell,
  CheckCircle2,
  IdCard,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertBox,
  Button,
  FormField,
  Input,
  KeyValueRow,
  PageLoader,
  PageShell,
  PageTitle,
  SafetyBox,
  StatusDot,
} from "@/components/ui";
import { formatCnicMasked } from "@/lib/security";
import { getSupabaseBrowser } from "@/lib/supabase";
import {
  ROLE_LABELS,
  VERIFICATION_LABELS,
  type Profile,
  type VerificationLevel,
} from "@/lib/types";

export default function AccountPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Phone OTP state
  const [phoneInput, setPhoneInput] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [challengeExp, setChallengeExp] = useState(0);
  const [sandboxCode, setSandboxCode] = useState<string | null>(null);

  // CNIC verification state
  const [cnicInput, setCnicInput] = useState("");

  // Push notification browser state
  const [pushSupported, setPushSupported] = useState(false);
  const [pushPermission, setPushPermission] = useState<string>("default");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    const supabase = getSupabaseBrowser();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      setProfile(null);
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select(
        "id, role, full_name, phone, verification_level, phone_verified_at, cnic_last4, verified_at, sms_opt_in, push_opt_in"
      )
      .eq("id", session.user.id)
      .single();

    if (data) {
      const p = data as Profile;
      setProfile(p);
      setPhoneInput((prev) => prev || p.phone || "");
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        await loadProfile();
        if (typeof window !== "undefined" && "Notification" in window) {
          setPushSupported(true);
          setPushPermission(Notification.permission);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [loadProfile]);

  async function getAccessToken(): Promise<string> {
    const supabase = getSupabaseBrowser();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) throw new Error("Please log in again.");
    return session.access_token;
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/verify/identity", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: "send_otp", phone: phoneInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send code.");
      setChallengeToken(data.challenge_token);
      setChallengeExp(data.expires_at);
      setSandboxCode(data.sandbox_code ?? null);
      setOtpSent(true);
      toast.success(
        data.sandbox_code
          ? "Sandbox OTP generated below"
          : "6-digit verification code sent via SMS"
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/verify/identity", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "verify_otp",
          phone: phoneInput,
          code: otpCode,
          challenge_token: challengeToken,
          expires_at: challengeExp,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed.");
      toast.success("Phone number verified");
      setOtpSent(false);
      setOtpCode("");
      setSandboxCode(null);
      await loadProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP verification failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyCnic(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/verify/identity", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: "verify_cnic", cnic: cnicInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "CNIC verification failed.");
      toast.success(
        `CNIC hashed & verified (ending in ${data.cnic_last4})`
      );
      setCnicInput("");
      await loadProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : "CNIC verification failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleEnablePush() {
    setError(null);
    if (!pushSupported) {
      toast.error("Browser push notifications are not supported on this device.");
      return;
    }
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      setPushPermission(permission);
      if (permission !== "granted") {
        toast.error("Notification permission was not granted.");
        return;
      }
      if ("serviceWorker" in navigator) {
        await navigator.serviceWorker.register("/sw.js").catch(() => {});
      }
      const supabase = getSupabaseBrowser();
      await supabase.rpc("update_my_verification", { p_push_opt_in: true });
      await loadProfile();
      new Notification("Khidmat Push Alerts Active", {
        body: "You will now receive instant alerts for blood visit confirmations and urgent Karachi requests.",
      });
      toast.success("Push notifications enabled");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not enable push alerts."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleSms(nextVal: boolean) {
    setBusy(true);
    try {
      const supabase = getSupabaseBrowser();
      const { error: rpcErr } = await supabase.rpc("update_my_verification", {
        p_sms_opt_in: nextVal,
      });
      if (rpcErr) throw rpcErr;
      toast.success(nextVal ? "SMS alerts enabled" : "SMS alerts paused");
      await loadProfile();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <PageLoader message="Loading account..." />;

  if (!profile) {
    return (
      <PageShell>
        <div className="space-y-4">
          <PageTitle>Identity &amp; alerts</PageTitle>
          <SafetyBox>
            Log in to verify your phone number and CNIC, and configure instant
            SMS and push notifications for blood requests and visit slots.
          </SafetyBox>
          <Link
            href="/login?next=/account"
            className="flex h-[48px] w-full items-center justify-center rounded-[10px] bg-[#A81632] px-4 text-[14px] font-semibold text-white transition hover:bg-[#8B1229]"
          >
            Log in
          </Link>
        </div>
      </PageShell>
    );
  }

  const level: VerificationLevel = profile.verification_level ?? "unverified";
  const isPhoneDone = Boolean(profile.phone_verified_at) || level !== "unverified";
  const isCnicDone = Boolean(profile.cnic_last4);

  return (
    <PageShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <PageTitle>Identity &amp; alerts</PageTitle>
          <StatusDot
            tone={level === "unverified" ? "amber" : "green"}
            label={VERIFICATION_LABELS[level]}
          />
        </div>

        <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-1">
          <KeyValueRow label="Name" value={profile.full_name || "—"} />
          <KeyValueRow label="Role" value={ROLE_LABELS[profile.role]} />
          <KeyValueRow
            label="Verification tier"
            value={
              <span className="inline-flex items-center gap-1 text-[#15803D]">
                {level !== "unverified" && <BadgeCheck className="h-4 w-4" />}
                <span>{VERIFICATION_LABELS[level]}</span>
              </span>
            }
          />
          <KeyValueRow
            label="CNIC (masked)"
            value={formatCnicMasked(profile.cnic_last4 ?? "")}
          />
        </div>

        {error && <AlertBox variant="error">{error}</AlertBox>}

        {/* STEP 1: PHONE OTP VERIFICATION */}
        <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[#132238]">
              <Smartphone className="h-4 w-4 text-[#A81632]" />
              <span>1. Mobile OTP Verification</span>
            </div>
            {isPhoneDone && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Verified</span>
              </span>
            )}
          </div>

          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-3">
              <FormField id="verifyPhone" label="Pakistani mobile number">
                <Input
                  id="verifyPhone"
                  type="tel"
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="0300-1234567"
                />
              </FormField>
              <Button
                type="submit"
                variant={isPhoneDone ? "secondary" : "primary"}
                loading={busy}
                loadingText="Sending code..."
              >
                {isPhoneDone ? "Re-verify mobile via SMS" : "Send 6-digit SMS OTP"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3">
              {sandboxCode && (
                <AlertBox variant="success">
                  Sandbox SMS mode active (no Twilio key set). Your 6-digit
                  verification code is <strong>{sandboxCode}</strong>.
                </AlertBox>
              )}
              <FormField id="otpCode" label="Enter 6-digit SMS code">
                <Input
                  id="otpCode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                />
              </FormField>
              <div className="grid grid-cols-2 gap-2">
                <Button type="submit" loading={busy} loadingText="Checking...">
                  Confirm OTP
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setOtpSent(false);
                    setSandboxCode(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </section>

        {/* STEP 2: PRIVACY-PRESERVING CNIC VERIFICATION */}
        <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[#132238]">
              <IdCard className="h-4 w-4 text-[#A81632]" />
              <span>2. CNIC Identity Verification</span>
            </div>
            {isCnicDone && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Ending {profile.cnic_last4}</span>
              </span>
            )}
          </div>
          <p className="text-xs text-[#64748B]">
            Your full CNIC is <strong>never stored in plaintext</strong>. It is
            hashed with SHA-256 on the server and only the last 4 digits are
            retained for blood bank reception matching.
          </p>
          <form onSubmit={handleVerifyCnic} className="space-y-3">
            <FormField id="cnicInput" label="13-digit Pakistani CNIC">
              <Input
                id="cnicInput"
                type="text"
                required
                value={cnicInput}
                onChange={(e) => setCnicInput(e.target.value)}
                placeholder="42101-1234567-1"
              />
            </FormField>
            <Button
              type="submit"
              variant={isCnicDone ? "secondary" : "primary"}
              loading={busy}
              loadingText="Hashing & verifying..."
            >
              {isCnicDone ? "Update CNIC verification" : "Verify CNIC securely"}
            </Button>
          </form>
        </section>

        {/* STEP 3: SMS & PUSH NOTIFICATIONS */}
        <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#132238]">
            <Bell className="h-4 w-4 text-[#A81632]" />
            <span>3. SMS &amp; Push Notifications</span>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2.5">
            <div>
              <p className="text-xs font-semibold text-[#132238]">
                SMS visit &amp; urgency alerts
              </p>
              <p className="text-[11px] text-[#64748B]">
                Receive SMS when visits are confirmed or rescheduled
              </p>
            </div>
            <input
              type="checkbox"
              checked={profile.sms_opt_in ?? true}
              disabled={busy}
              onChange={(e) => handleToggleSms(e.target.checked)}
              className="h-4 w-4 accent-[#A81632]"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2.5">
            <div>
              <p className="text-xs font-semibold text-[#132238]">
                Browser Push notifications
              </p>
              <p className="text-[11px] text-[#64748B]">
                Status:{" "}
                {!pushSupported
                  ? "Not supported"
                  : pushPermission === "granted" && profile.push_opt_in
                    ? "Active"
                    : pushPermission}
              </p>
            </div>
            <button
              type="button"
              disabled={busy || !pushSupported}
              onClick={handleEnablePush}
              className="rounded-lg bg-[#132238] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3352] disabled:opacity-50"
            >
              {pushPermission === "granted" && profile.push_opt_in
                ? "Test push"
                : "Enable push"}
            </button>
          </div>
        </section>

        <SafetyBox>
          <span className="inline-flex items-center gap-1 font-semibold text-[#132238]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" />
            Zero-PII Donor Protection:
          </span>{" "}
          Your verified phone number and CNIC last-4 are never shared with
          requesters.
        </SafetyBox>
      </div>
    </PageShell>
  );
}
