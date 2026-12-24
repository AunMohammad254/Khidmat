"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ClipboardList,
  Droplet,
  Home,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  UserCircle2,
  X,
} from "lucide-react";
import { getSupabaseBrowser } from "@/lib/supabase";
import { ROLE_LABELS, type Profile } from "@/lib/types";

export function KhidmatDropMark({
  className = "w-6 h-6",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M16 3C16 3 6.5 13.4 6.5 20.2C6.5 25.4 10.75 29.5 16 29.5C21.25 29.5 25.5 25.4 25.5 20.2C25.5 13.4 16 3 16 3Z"
        fill="#A81632"
      />
      <path
        d="M16 23.2C16 23.2 12.1 20.6 12.1 18.1C12.1 16.9 13 16 14.1 16C14.9 16 15.6 16.5 16 17.2C16.4 16.5 17.1 16 17.9 16C19 16 19.9 16.9 19.9 18.1C19.9 20.6 16 23.2 16 23.2Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/donate", label: "Donate", icon: Droplet },
  { href: "/requests", label: "Requests", icon: ClipboardList },
  { href: "/blood-bank", label: "Blood bank", icon: Building2 },
];

export const Navbar: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function loadUser(userId?: string | null) {
      try {
        const supabase = getSupabaseBrowser();
        let uid = userId;
        if (uid === undefined) {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          uid = session?.user.id ?? null;
        }
        if (!uid) {
          if (active) setProfile(null);
          return;
        }
        const { data } = await supabase
          .from("profiles")
          .select("id, role, full_name, phone")
          .eq("id", uid)
          .single();
        if (active) setProfile((data as Profile) ?? null);
      } catch {
        if (active) setProfile(null);
      }
    }

    let sub: { unsubscribe: () => void } | null = null;
    try {
      const supabase = getSupabaseBrowser();
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        loadUser(session?.user.id ?? null);
      });
      sub = data.subscription;
    } catch {
      loadUser();
    }

    return () => {
      active = false;
      sub?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    setDesktopMenuOpen(false);
    setMobileAccountOpen(false);
  }, [pathname]);

  async function handleLogout() {
    setSigningOut(true);
    try {
      const supabase = getSupabaseBrowser();
      await supabase.auth.signOut();
      setProfile(null);
      setDesktopMenuOpen(false);
      setMobileAccountOpen(false);
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      {/* Persistent Demo Notice Banner */}
      <div className="bg-[#132238] px-3 py-1.5 text-center text-[11px] font-medium text-slate-200">
        Demo preview · Fictional Karachi hospitals &amp; sample requests · For
        real emergencies, contact a hospital directly
      </div>

      {/* TOP BAR */}
      <header className="sticky top-0 z-50 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-14 md:h-16 max-w-md md:max-w-3xl items-center justify-between px-4 relative">
          <Link href="/" className="flex items-center gap-2">
            <KhidmatDropMark className="w-6 h-6" />
            <span className="text-[18px] font-bold tracking-tight text-[#132238]">
              Khidmat
            </span>
          </Link>

          {/* Mobile right: Karachi pin + Profile/Account button (no hamburger!) */}
          <div className="md:hidden flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#64748B]">
              <MapPin className="h-3.5 w-3.5" />
              <span>Karachi</span>
            </span>

            {profile ? (
              <button
                type="button"
                onClick={() => setMobileAccountOpen((v) => !v)}
                aria-label="Open account menu"
                aria-expanded={mobileAccountOpen}
                className="inline-flex h-8 items-center gap-1 rounded-full border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 text-[11px] font-semibold text-[#132238]"
              >
                <UserCircle2 className="h-4 w-4 text-[#A81632]" />
                <span>{ROLE_LABELS[profile.role].split(" ")[0]}</span>
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex h-8 items-center rounded-full border border-[#CBD5E1] bg-white px-3 text-[11px] font-semibold text-[#132238]"
              >
                Log in
              </Link>
            )}
          </div>

          {/* Mobile Account Dropdown */}
          {mobileAccountOpen && profile && (
            <div className="md:hidden absolute right-4 top-[58px] w-60 rounded-xl border border-[#E2E8F0] bg-white p-2.5 shadow-lg animate-fadeIn z-50">
              <div className="border-b border-[#E2E8F0] px-2.5 pb-2 mb-1.5">
                <p className="text-sm font-bold text-[#132238]">
                  {profile.full_name}
                </p>
                <p className="text-xs text-[#64748B]">
                  {ROLE_LABELS[profile.role]}
                </p>
              </div>
              <Link
                href="/login"
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-[#132238] hover:bg-[#F8FAFC]"
              >
                <LogIn className="h-4 w-4 text-[#64748B]" />
                <span>Switch account</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-[#A81632] hover:bg-[#FCEEF1] disabled:opacity-60"
              >
                {signingOut ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogOut className="h-4 w-4" />
                )}
                <span>{signingOut ? "Logging out..." : "Log out"}</span>
              </button>
            </div>
          )}

          {/* Desktop right: Karachi + role pill + Hamburger Menu (ONLY on desktop) */}
          <div className="hidden md:flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#64748B]">
              <MapPin className="h-3.5 w-3.5" />
              <span>Karachi</span>
            </span>

            {profile && (
              <span className="inline-flex items-center rounded-full bg-[#EFF4F9] px-3 py-1 text-xs font-semibold text-[#132238]">
                {profile.full_name} · {ROLE_LABELS[profile.role]}
              </span>
            )}

            <button
              type="button"
              onClick={() => setDesktopMenuOpen((v) => !v)}
              aria-label="Toggle desktop menu"
              aria-expanded={desktopMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-white text-[#132238] transition hover:bg-[#F8FAFC]"
            >
              {desktopMenuOpen ? (
                <X className="h-5 w-5 text-[#A81632]" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>

          {/* Desktop Hamburger Dropdown */}
          {desktopMenuOpen && (
            <div className="hidden md:block absolute right-4 top-[68px] w-64 rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-lg animate-fadeIn z-50">
              <div className="space-y-0.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                        active
                          ? "bg-[#FCEEF1] text-[#A81632]"
                          : "text-[#132238] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}

                <div className="my-1.5 border-t border-[#E2E8F0]" />

                <Link
                  href="/login"
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#132238] hover:bg-[#F8FAFC]"
                >
                  <LogIn className="h-4 w-4 text-[#64748B]" />
                  <span>{profile ? "Switch account" : "Log in / Sign up"}</span>
                </Link>

                {profile && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={signingOut}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#A81632] hover:bg-[#FCEEF1] disabled:opacity-60"
                  >
                    {signingOut ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogOut className="h-4 w-4" />
                    )}
                    <span>{signingOut ? "Logging out..." : "Log out"}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* MOBILE BOTTOM NAVIGATION BAR (ONLY on mobile < 768px — exact 4 PDF tabs) */}
      <nav
        aria-label="Bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-[#E2E8F0] bg-white pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
                  active ? "text-[#A81632]" : "text-[#64748B]"
                }`}
              >
                <Icon className="h-5 w-5 stroke-[1.8]" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
};
