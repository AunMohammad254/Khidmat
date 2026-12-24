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
    <div className="flex-1 bg-[#FBF9F4] text-[#0B3D32]">
      <main className="mx-auto max-w-md md:max-w-2xl px-4 sm:px-6 py-5 md:py-8 pb-16 animate-fadeIn">
        <div className="mb-4 md:mb-6">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#576661]">
            {ROLE_LABELS[profile.role]}
          </span>
          <h1 className="font-editorial mt-1 text-[28px] md:text-[34px] font-bold tracking-tight text-[#0B3D32] leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-[#576661]">{subtitle}</p>
          )}
        </div>
        <div className="space-y-4">{children}</div>
      </main>
    </div>
  );
}

export function PageLoader({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex flex-1 min-h-[60vh] flex-col items-center justify-center gap-3 bg-[#FBF9F4] px-4 text-[#576661]">
      <Loader2 className="h-7 w-7 animate-spin text-[#0B5D4B]" />
      <p className="text-sm font-semibold">{message}</p>
    </div>
  );
}
