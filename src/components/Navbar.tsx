"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  HeartHandshake,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  User as UserIcon,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getSupabaseBrowser } from "@/lib/supabase";
import { ROLE_LABELS, ROLE_ROUTES, type Profile } from "@/lib/types";

export const Navbar: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
      setMobileMenuOpen(false);
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <nav className="sticky top-0 z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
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

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-3 z-10">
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

        {/* Mobile Controls */}
        <div className="md:hidden flex items-center gap-2.5 z-20">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle mobile menu"
            className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5 text-emerald-600" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border-b border-slate-200 dark:border-slate-800 px-5 py-6 space-y-3 animate-fadeIn shadow-2xl">
          {profile ? (
            <>
              <div className="flex items-center justify-between px-4 py-3 bg-emerald-50 dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 rounded-2xl text-xs font-bold">
                <span className="text-slate-900 dark:text-white">
                  {profile.full_name}
                </span>
                <span className="bg-emerald-600 text-white text-[10px] px-2.5 py-0.5 rounded-full uppercase">
                  {ROLE_LABELS[profile.role]}
                </span>
              </div>
              <Link
                href={ROLE_ROUTES[profile.role]}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full bg-slate-900 dark:bg-slate-800 text-white px-4 py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4 text-emerald-400" />
                <span>Open {ROLE_LABELS[profile.role]} Dashboard</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="w-full text-rose-600 dark:text-rose-400 font-bold px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-rose-200 dark:border-slate-700 text-sm flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>{signingOut ? "Logging out..." : "Log out"}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full text-center border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold py-3 rounded-xl text-sm"
              >
                Log in
              </Link>
              <Link
                href="/login?mode=signup"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full text-center bg-emerald-600 text-white font-bold py-3 rounded-xl text-sm shadow-lg shadow-emerald-600/25"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
};
