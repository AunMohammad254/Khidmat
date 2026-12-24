"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  HeartHandshake,
  LayoutDashboard,
  Loader2,
  LogOut,
  User as UserIcon,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getSupabaseBrowser } from "@/lib/supabase";
import { ROLE_LABELS, ROLE_ROUTES, type Profile } from "@/lib/types";

function KhidmatBowlMark({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Terracotta heart */}
      <path
        d="M18 17.5C18 17.5 11.5 13.4 11.5 9.2C11.5 7.2 13 5.8 14.8 5.8C16.1 5.8 17.3 6.5 18 7.6C18.7 6.5 19.9 5.8 21.2 5.8C23 5.8 24.5 7.2 24.5 9.2C24.5 13.4 18 17.5 18 17.5Z"
        fill="#D96B43"
      />
      {/* Deep green bowl */}
      <path
        d="M6.5 19.5H29.5C29.5 24.8 25.3 29 19.8 29H16.2C10.7 29 6.5 24.8 6.5 19.5Z"
        fill="#0B5D4B"
      />
      <rect x="12" y="30" width="12" height="2.4" rx="1.2" fill="#0B5D4B" />
    </svg>
  );
}

export const Navbar: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const supabase = getSupabaseBrowser();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
          if (active) setProfile(null);
          return;
        }
        const { data } = await supabase
          .from("profiles")
          .select("id, role, full_name, phone")
          .eq("id", session.user.id)
          .single();
        if (active) setProfile((data as Profile) ?? null);
      } catch {
        if (active) setProfile(null);
      }
    }

    loadUser();

    let sub: { unsubscribe: () => void } | null = null;
    try {
      const supabase = getSupabaseBrowser();
      const { data } = supabase.auth.onAuthStateChange(() => {
        loadUser();
      });
      sub = data.subscription;
    } catch {
      // Ignore if env not set
    }

    return () => {
      active = false;
      sub?.unsubscribe();
    };
  }, [pathname]);

  async function handleLogout() {
    setSigningOut(true);
    try {
      const supabase = getSupabaseBrowser();
      await supabase.auth.signOut();
      setProfile(null);
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  }

  const isHome = pathname === "/";

  return (
    <>
      {/* MOBILE-ONLY HEADER (< 768px): Exact PDF cream & forest green design */}
      <nav className="md:hidden sticky top-0 z-50 bg-[#FBF9F4]/95 backdrop-blur-md border-b border-[#EAE5DC]">
        <div className="mx-auto flex h-16 max-w-md items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <KhidmatBowlMark className="w-7 h-7" />
            <span className="font-editorial text-[22px] font-bold tracking-tight text-[#0B3D32]">
              Khidmat
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {profile ? (
              <>
                {!isHome && (
                  <Link
                    href="/"
                    className="inline-flex h-9 items-center rounded-xl border border-[#D4DCD7] bg-white px-3.5 text-xs font-semibold text-[#0B3D32] hover:bg-[#F3F6F4]"
                  >
                    Home
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={signingOut}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#D4DCD7] bg-white px-3 text-xs font-semibold text-[#0B3D32] hover:bg-[#F3F6F4] disabled:opacity-60"
                >
                  {signingOut ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LogOut className="h-3.5 w-3.5 text-[#0B5D4B]" />
                  )}
                  <span>{isHome ? "Log out" : "Exit"}</span>
                </button>
              </>
            ) : (
              <Link
                href={isHome ? "/login" : "/"}
                className="inline-flex h-9 items-center rounded-xl border border-[#D4DCD7] bg-white px-4 text-xs font-semibold text-[#0B3D32] hover:bg-[#F3F6F4]"
              >
                {isHome ? "Log in" : "Home"}
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* DESKTOP-ONLY HEADER (>= 768px): BloodMatch dark/light navbar */}
      <nav className="hidden md:block sticky top-0 z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
        <div className="max-w-6xl mx-auto px-4 h-20 flex items-center justify-between relative">
          <div className="absolute -top-10 left-10 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

          <Link
            href="/"
            className="flex items-center gap-3 font-black text-2xl text-slate-900 dark:text-white group z-10"
          >
            <div className="w-11 h-11 rounded-2xl shadow-md bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center group-hover:scale-105 transition-transform">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <span className="tracking-tight leading-none text-xl md:text-2xl font-black text-slate-900 dark:text-white">
                Khidmat
              </span>
              <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mt-0.5">
                Food &amp; Welfare Network
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 z-10">
            {profile ? (
              <>
                <div className="flex items-center gap-2 text-xs text-emerald-950 dark:text-emerald-200 bg-emerald-50 dark:bg-slate-800 border border-emerald-200/80 dark:border-slate-700 px-3.5 py-2 rounded-2xl font-bold">
                  <UserIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{profile.full_name || "Member"}</span>
                  <span className="bg-emerald-600 text-white text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-extrabold">
                    {ROLE_LABELS[profile.role]}
                  </span>
                </div>

                <Link
                  href={ROLE_ROUTES[profile.role]}
                  className="bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2"
                >
                  <LayoutDashboard className="w-4 h-4 text-emerald-400" />
                  <span>My Dashboard</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={signingOut}
                  className="bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-slate-700 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-slate-700 font-bold px-4 py-2.5 rounded-xl text-xs transition flex items-center gap-1.5 disabled:opacity-60"
                >
                  {signingOut ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LogOut className="w-3.5 h-3.5" />
                  )}
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 px-5 py-2.5 rounded-xl text-xs font-extrabold transition"
                >
                  Log in
                </Link>
                <Link
                  href="/login?mode=signup"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-5 py-2.5 rounded-xl text-xs shadow-lg shadow-emerald-600/25 transition"
                >
                  Sign up
                </Link>
              </>
            )}
            <ThemeToggle />
          </div>
        </div>
      </nav>
    </>
  );
};
