"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
  return (
    <div className="relative flex-1 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-emerald-500/10 via-teal-500/5 to-transparent" />
      <main className="relative mx-auto max-w-xl px-4 py-8 pb-16 animate-fadeIn">
        <div className="mb-6">
          <span className="inline-flex items-center rounded-full bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-emerald-700 dark:text-emerald-300">
            {ROLE_LABELS[profile.role]} Workspace
          </span>
          <h1 className="mt-2.5 text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
        <div className="space-y-4">{children}</div>
      </main>
    </div>
  );
}

export function PageLoader({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex flex-1 min-h-[60vh] flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950 px-4 text-slate-600 dark:text-slate-400">
      <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
      <p className="text-sm font-semibold">{message}</p>
    </div>
  );
}
