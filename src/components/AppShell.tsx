"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { getSupabaseBrowser } from "@/lib/supabase";
import {
  ROLE_LABELS,
  ROLE_ROUTES,
  type AppRole,
  type Profile,
} from "@/lib/types";

export function useRequireRole(allowedRole: AppRole) {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const supabase = getSupabaseBrowser();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          router.replace("/login");
          return;
        }

        const { data, error: profileErr } = await supabase
          .from("profiles")
          .select("id, role, full_name, phone")
          .eq("id", session.user.id)
          .single();

        if (!active) return;

        if (profileErr || !data) {
          setError(profileErr?.message ?? "Could not load your profile.");
          setLoading(false);
          return;
        }

        const p = data as Profile;
        if (p.role !== allowedRole) {
          router.replace(ROLE_ROUTES[p.role]);
          return;
        }

        setProfile(p);
        setLoading(false);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Unexpected error");
        setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [allowedRole, router]);

  return { profile, loading, error };
}

export function AppShell({
  profile,
  title,
  subtitle,
  children,
}: {
  profile: Profile;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = getSupabaseBrowser();
      await supabase.auth.signOut();
    } finally {
      router.replace("/login");
    }
  }

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#111827]">
      <header className="sticky top-0 z-20 border-b border-[#d5dde5] bg-[#ffffff]">
        <div className="mx-auto flex max-w-[390px] items-center justify-between px-4 py-3">
          <Link href="/" className="leading-tight">
            <p className="text-[16px] font-semibold text-[#111827]">Khidmat</p>
            <p className="text-[12px] text-[#4b5563]">
              {ROLE_LABELS[profile.role]}
            </p>
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex h-[36px] items-center gap-1.5 rounded-[10px] border border-[#d5dde5] bg-[#ffffff] px-3 text-[13px] font-medium text-[#111827] transition hover:bg-[#f3f4f6] disabled:opacity-50"
          >
            {signingOut && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{signingOut ? "Logging out..." : "Log out"}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[390px] px-4 py-6 pb-16">
        <div className="mb-5">
          <h1 className="text-[28px] font-semibold leading-[1.2] tracking-tight text-[#111827]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-[14px] text-[#4b5563]">{subtitle}</p>
          )}
        </div>
        <div className="space-y-4">{children}</div>
      </main>
    </div>
  );
}

export function PageLoader({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#ffffff] px-4 text-[#4b5563]">
      <Loader2 className="h-6 w-6 animate-spin text-[#1f2937]" />
      <p className="text-[14px]">{message}</p>
    </div>
  );
}
