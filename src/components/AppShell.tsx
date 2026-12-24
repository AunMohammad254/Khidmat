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
    <div className="relative flex-1 bg-[#FBF9F4] text-[#0B3D32] md:bg-slate-50 md:dark:bg-slate-950 md:text-slate-900 md:dark:text-slate-100">
      <div className="hidden md:block pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-emerald-500/10 via-teal-500/5 to-transparent" />
      <main className="relative mx-auto max-w-md md:max-w-xl px-4 py-5 md:py-8 pb-16 animate-fadeIn">
        <div className="mb-4 md:mb-6">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#576661] md:inline-flex md:items-center md:rounded-full md:bg-emerald-100 md:dark:bg-emerald-950/50 md:border md:border-emerald-200 md:dark:border-emerald-900/50 md:px-3 md:py-1 md:font-extrabold md:text-emerald-700 md:dark:text-emerald-300">
            {ROLE_LABELS[profile.role]}
          </span>
          <h1 className="font-editorial md:font-sans mt-1 md:mt-2.5 text-[28px] md:text-3xl font-bold md:font-black tracking-tight text-[#0B3D32] md:text-slate-900 md:dark:text-white leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="hidden md:block mt-1 text-sm font-medium text-slate-600 dark:text-slate-400">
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
    <div className="flex flex-1 min-h-[60vh] flex-col items-center justify-center gap-3 bg-[#FBF9F4] md:bg-slate-50 md:dark:bg-slate-950 px-4 text-[#576661] md:text-slate-600 md:dark:text-slate-400">
      <Loader2 className="h-7 w-7 animate-spin text-[#0B5D4B] md:text-emerald-600" />
      <p className="text-sm font-semibold">{message}</p>
    </div>
  );
}
