"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { HeartHandshake, Loader2, LogOut } from "lucide-react";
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
    <div className="min-h-screen bg-stone-50">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <HeartHandshake className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <p className="text-base font-bold text-stone-900">Khidmat</p>
              <p className="text-xs font-medium text-emerald-700">
                {ROLE_LABELS[profile.role]}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <span className="hidden text-xs font-medium text-stone-600 sm:inline">
              {profile.full_name}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-60"
            >
              {signingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              <span>Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-6 pb-16">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-stone-600">{subtitle}</p>
          )}
        </div>
        {children}
      </main>
    </div>
  );
}

export function PageLoader({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-stone-50 px-4 text-stone-600">
      <Loader2 className="h-7 w-7 animate-spin text-emerald-700" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}
