"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BadgeCheck,
  Bell,
  Building2,
  ClipboardList,
  Droplet,
  Home,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  ShieldCheck,
  UserCircle2,
  X,
} from "lucide-react";
import { getSupabaseBrowser } from "@/lib/supabase";
import {
  ROLE_LABELS,
  type NotificationLog,
  type Profile,
} from "@/lib/types";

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
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const loadNotifications = useCallback(async (uid: string) => {
    try {
      const supabase = getSupabaseBrowser();
      const { data } = await supabase
        .from("notification_logs")
        .select(
          "id, user_id, channel, event_type, title, body, delivery_status, read_at, created_at"
        )
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(10);
      if (data) setNotifications(data as NotificationLog[]);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let active = true;
    let currentUid: string | null = null;
    let pushOptIn = false;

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
        currentUid = uid;
        if (!uid) {
          if (active) {
            setProfile(null);
            setNotifications([]);
          }
          return;
        }
        const { data } = await supabase
          .from("profiles")
          .select(
            "id, role, full_name, phone, verification_level, push_opt_in"
          )
          .eq("id", uid)
          .single();
        if (active) {
          const p = (data as Profile) ?? null;
          setProfile(p);
          pushOptIn = Boolean(p?.push_opt_in);
          await loadNotifications(uid);
        }
      } catch {
        if (active) setProfile(null);
      }
    }

    let sub: { unsubscribe: () => void } | null = null;
    let channel: ReturnType<ReturnType<typeof getSupabaseBrowser>["channel"]> | null =
      null;
    try {
      const supabase = getSupabaseBrowser();
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        loadUser(session?.user.id ?? null);
      });
      sub = data.subscription;

      channel = supabase
        .channel("navbar-notifications-live")
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "notification_logs" },
          (payload) => {
            const row = payload.new as NotificationLog;
            if (currentUid && row.user_id === currentUid) {
              loadNotifications(currentUid);
              if (
                pushOptIn &&
                typeof window !== "undefined" &&
                "Notification" in window &&
                Notification.permission === "granted"
              ) {
                new Notification(row.title, { body: row.body });
              }
            }
          }
        )
        .subscribe();
    } catch {
      loadUser();
    }

    return () => {
      active = false;
      sub?.unsubscribe();
      if (channel) {
        try {
          getSupabaseBrowser().removeChannel(channel);
        } catch {
          // ignore
        }
      }
    };
  }, [loadNotifications]);

  useEffect(() => {
    setDesktopMenuOpen(false);
    setMobileAccountOpen(false);
    setNotifOpen(false);
  }, [pathname]);

  async function markAllRead() {
    if (!profile) return;
    const unreadIds = notifications.filter((n) => !n.read_at).map((n) => n.id);
    if (unreadIds.length === 0) return;
    try {
      const supabase = getSupabaseBrowser();
      await supabase
        .from("notification_logs")
        .update({ read_at: new Date().toISOString() })
        .in("id", unreadIds);
      await loadNotifications(profile.id);
    } catch {
      // ignore
    }
  }

  async function handleLogout() {
    setSigningOut(true);
    try {
      const supabase = getSupabaseBrowser();
      await supabase.auth.signOut();
      setProfile(null);
      setNotifications([]);
      setDesktopMenuOpen(false);
      setMobileAccountOpen(false);
      setNotifOpen(false);
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  }

  const unreadCount = notifications.filter((n) => !n.read_at).length;
  const isVerified =
    profile?.verification_level && profile.verification_level !== "unverified";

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

          {/* Mobile right: Karachi pin + Bell + Profile/Account button */}
          <div className="md:hidden flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#64748B]">
              <MapPin className="h-3.5 w-3.5" />
              <span>Karachi</span>
            </span>

            {profile && (
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setMobileAccountOpen(false);
                }}
                aria-label="Open notifications"
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#CBD5E1] bg-white text-[#132238]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#A81632] px-1 text-[9px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            {profile ? (
              <button
                type="button"
                onClick={() => {
                  setMobileAccountOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-label="Open account menu"
                aria-expanded={mobileAccountOpen}
                className="inline-flex h-8 items-center gap-1 rounded-full border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 text-[11px] font-semibold text-[#132238]"
              >
                <UserCircle2 className="h-4 w-4 text-[#A81632]" />
                <span>{ROLE_LABELS[profile.role].split(" ")[0]}</span>
                {isVerified && (
                  <BadgeCheck className="h-3.5 w-3.5 text-[#15803D]" />
                )}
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

          {/* Notification Center Dropdown (Mobile + Desktop) */}
          {notifOpen && profile && (
            <div className="absolute right-4 top-[58px] md:top-[68px] w-72 sm:w-80 rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-lg animate-fadeIn z-50">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2 mb-2">
                <span className="text-xs font-bold text-[#132238]">
                  Notifications ({unreadCount} unread)
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-[11px] font-semibold text-[#A81632] hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#64748B]">
                  No alerts yet. Visit confirmations and request updates appear
                  here in real time.
                </p>
              ) : (
                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-lg p-2 text-xs ${
                        n.read_at
                          ? "bg-[#F8FAFC] text-[#475569]"
                          : "bg-[#FCEEF1]/60 text-[#132238]"
                      }`}
                    >
                      <p className="font-semibold">{n.title}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#64748B]">
                        {n.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 border-t border-[#E2E8F0] pt-2">
                <Link
                  href="/account"
                  className="block text-center text-[11px] font-semibold text-[#A81632] hover:underline"
                >
                  Manage SMS &amp; Push preferences
                </Link>
              </div>
            </div>
          )}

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
                href="/account"
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-[#132238] hover:bg-[#F8FAFC]"
              >
                <ShieldCheck className="h-4 w-4 text-[#15803D]" />
                <span>Verify ID &amp; alerts</span>
              </Link>
              <Link
                href="/status"
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-[#132238] hover:bg-[#F8FAFC]"
              >
                <Activity className="h-4 w-4 text-[#64748B]" />
                <span>System health &amp; stock</span>
              </Link>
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

          {/* Desktop right: Karachi + Bell + role pill + Hamburger Menu */}
          <div className="hidden md:flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#64748B]">
              <MapPin className="h-3.5 w-3.5" />
              <span>Karachi</span>
            </span>

            {profile && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    setDesktopMenuOpen(false);
                  }}
                  aria-label="Open notifications"
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-white text-[#132238] transition hover:bg-[#F8FAFC]"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#A81632] px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <Link
                  href="/account"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF4F9] px-3 py-1 text-xs font-semibold text-[#132238] hover:bg-[#E2E8F0]"
                >
                  <span>
                    {profile.full_name} · {ROLE_LABELS[profile.role]}
                  </span>
                  {isVerified && (
                    <BadgeCheck className="h-3.5 w-3.5 text-[#15803D]" />
                  )}
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setDesktopMenuOpen((v) => !v);
                setNotifOpen(false);
              }}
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
                  href="/account"
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#132238] hover:bg-[#F8FAFC]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#15803D]" />
                  <span>Verify ID &amp; alerts</span>
                </Link>

                <Link
                  href="/status"
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#132238] hover:bg-[#F8FAFC]"
                >
                  <Activity className="h-4 w-4 text-[#64748B]" />
                  <span>System health &amp; stock</span>
                </Link>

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

      {/* MOBILE BOTTOM NAVIGATION BAR */}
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
