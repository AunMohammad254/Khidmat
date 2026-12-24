"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  HeartHandshake,
  Home,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Truck,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { getSupabaseBrowser } from "@/lib/supabase";
import { ROLE_LABELS, ROLE_ROUTES, type Profile } from "@/lib/types";

export function KhidmatBowlMark({
  className = "w-7 h-7",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M18 17.5C18 17.5 11.5 13.4 11.5 9.2C11.5 7.2 13 5.8 14.8 5.8C16.1 5.8 17.3 6.5 18 7.6C18.7 6.5 19.9 5.8 21.2 5.8C23 5.8 24.5 7.2 24.5 9.2C24.5 13.4 18 17.5 18 17.5Z"
        fill="#D96B43"
      />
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
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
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
      // Ignore if env not configured
    }

    return () => {
      active = false;
      sub?.unsubscribe();
    };
  }, [pathname]);

  useEffect(() => {
    setDesktopMenuOpen(false);
  }, [pathname]);

  async function handleLogout() {
    setSigningOut(true);
    try {
      const supabase = getSupabaseBrowser();
      await supabase.auth.signOut();
      setProfile(null);
      setDesktopMenuOpen(false);
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  }

  const dashboardHref = profile ? ROLE_ROUTES[profile.role] : "/login";

  return (
    <>
      {/* TOP BAR (shared theme; hamburger menu ONLY on desktop >= 768px) */}
      <nav className="sticky top-0 z-50 bg-[#FBF9F4]/95 backdrop-blur-md border-b border-[#EAE5DC]">
        <div className="mx-auto flex h-16 md:h-[72px] max-w-5xl items-center justify-between px-4 sm:px-6 relative">
          <Link href="/" className="flex items-center gap-2.5">
            <KhidmatBowlMark className="w-7 h-7 md:w-8 md:h-8" />
            <div className="flex flex-col leading-none">
              <span className="font-editorial text-[22px] md:text-[25px] font-bold tracking-tight text-[#0B3D32]">
                Khidmat
              </span>
              <span className="hidden md:block text-[10px] font-bold uppercase tracking-[0.14em] text-[#576661] mt-0.5">
                Karachi Welfare Network
              </span>
            </div>
          </Link>

          {/* Mobile top-right: compact role pill only (navigation lives in bottom bar) */}
          <div className="md:hidden flex items-center gap-2">
            {profile ? (
              <span className="inline-flex items-center rounded-full border border-[#D4E3DA] bg-[#E6EFEA] px-2.5 py-1 text-[11px] font-bold text-[#0B5D4B]">
                {ROLE_LABELS[profile.role]}
              </span>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-xl border border-[#D4DCD7] bg-white px-3.5 text-xs font-semibold text-[#0B3D32]"
              >
                Log in
              </Link>
            )}
          </div>

          {/* Desktop top-right: Role pill + Hamburger Menu (ONLY on desktop) */}
          <div className="hidden md:flex items-center gap-3">
            {profile && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4E3DA] bg-[#E6EFEA] px-3 py-1 text-xs font-bold text-[#0B5D4B]">
                <span>{profile.full_name}</span>
                <span className="text-[#576661]">·</span>
                <span>{ROLE_LABELS[profile.role]}</span>
              </span>
            )}

            <button
              type="button"
              onClick={() => setDesktopMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={desktopMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4DCD7] bg-white text-[#0B3D32] transition hover:bg-[#E6EFEA] hover:border-[#0B5D4B]"
            >
              {desktopMenuOpen ? (
                <X className="h-5 w-5 text-[#0B5D4B]" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>

          {/* Desktop Hamburger Dropdown Panel */}
          {desktopMenuOpen && (
            <div className="hidden md:block absolute right-6 top-[76px] w-72 rounded-2xl border border-[#E5E2D9] bg-white p-3 shadow-lg animate-fadeIn z-50">
              <div className="space-y-1">
                <Link
                  href="/"
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    pathname === "/"
                      ? "bg-[#E6EFEA] text-[#0B5D4B]"
                      : "text-[#0B3D32] hover:bg-[#F5F1E8]"
                  }`}
                >
                  <Home className="h-4 w-4 text-[#0B5D4B]" />
                  <span>Home</span>
                </Link>

                {profile ? (
                  <>
                    <Link
                      href={dashboardHref}
                      className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                        pathname === dashboardHref
                          ? "bg-[#E6EFEA] text-[#0B5D4B]"
                          : "text-[#0B3D32] hover:bg-[#F5F1E8]"
                      }`}
                    >
                      <LayoutDashboard className="h-4 w-4 text-[#0B5D4B]" />
                      <span>{ROLE_LABELS[profile.role]} workspace</span>
                    </Link>

                    <Link
                      href="/login"
                      className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B3D32] transition hover:bg-[#F5F1E8]"
                    >
                      <LogIn className="h-4 w-4 text-[#576661]" />
                      <span>Switch demo account</span>
                    </Link>

                    <div className="my-2 border-t border-[#EAE5DC]" />

                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={signingOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#9E2A1B] transition hover:bg-[#FDECE8] disabled:opacity-60"
                    >
                      {signingOut ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <LogOut className="h-4 w-4" />
                      )}
                      <span>{signingOut ? "Logging out..." : "Log out"}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/donate"
                      className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B3D32] transition hover:bg-[#F5F1E8]"
                    >
                      <UtensilsCrossed className="h-4 w-4 text-[#0B5D4B]" />
                      <span>Donate food</span>
                    </Link>
                    <Link
                      href="/volunteer"
                      className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B3D32] transition hover:bg-[#F5F1E8]"
                    >
                      <Truck className="h-4 w-4 text-[#0B5D4B]" />
                      <span>Volunteer</span>
                    </Link>
                    <Link
                      href="/help"
                      className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#0B3D32] transition hover:bg-[#F5F1E8]"
                    >
                      <ShieldCheck className="h-4 w-4 text-[#0B5D4B]" />
                      <span>Request help</span>
                    </Link>
                    <div className="my-2 border-t border-[#EAE5DC]" />
                    <Link
                      href="/login"
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#0B5D4B] px-3.5 py-2.5 text-sm font-bold text-white transition hover:bg-[#08493B]"
                    >
                      <LogIn className="h-4 w-4" />
                      <span>Log in / Sign up</span>
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* MOBILE BOTTOM NAVIGATION BAR (ONLY on mobile < 768px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-[#E5E2D9] bg-[#FBF9F4]/98 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 h-16">
          <Link
            href="/"
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
              pathname === "/" ? "text-[#0B5D4B]" : "text-[#576661]"
            }`}
          >
            <Home className="h-5 w-5" />
            <span>Home</span>
          </Link>

          <Link
            href={dashboardHref}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
              profile && pathname === dashboardHref
                ? "text-[#0B5D4B]"
                : "text-[#576661]"
            }`}
          >
            {profile ? (
              <>
                <HeartHandshake className="h-5 w-5" />
                <span>{ROLE_LABELS[profile.role]}</span>
              </>
            ) : (
              <>
                <LayoutDashboard className="h-5 w-5" />
                <span>Join</span>
              </>
            )}
          </Link>

          {profile ? (
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className="flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-[#576661] transition hover:text-[#9E2A1B] disabled:opacity-50"
            >
              {signingOut ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <LogOut className="h-5 w-5" />
              )}
              <span>Log out</span>
            </button>
          ) : (
            <Link
              href="/login"
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
                pathname === "/login" ? "text-[#0B5D4B]" : "text-[#576661]"
              }`}
            >
              <LogIn className="h-5 w-5" />
              <span>Log in</span>
            </Link>
          )}
        </div>
      </nav>
    </>
  );
};
