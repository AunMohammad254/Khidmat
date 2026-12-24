"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  HeartHandshake,
  ShieldCheck,
  Truck,
  UtensilsCrossed,
} from "lucide-react";
import { getSupabaseBrowser } from "@/lib/supabase";
import { ROLE_LABELS, ROLE_ROUTES, type AppRole } from "@/lib/types";

export default function HomePage() {
  const [role, setRole] = useState<AppRole | null>(null);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const supabase = getSupabaseBrowser();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session || !active) return;

        const { data } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .single();

        if (active && data?.role) {
          setRole(data.role as AppRole);
        }
      } catch {
        // Env vars not set yet — keep landing page usable
      }
    }
    checkSession();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-between px-5 py-10">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-sm">
              <HeartHandshake className="h-6 w-6" />
            </span>
            <div>
              <span className="text-xl font-bold tracking-tight text-stone-900">
                Khidmat
              </span>
              <p className="text-xs font-medium text-emerald-700">
                Karachi Food &amp; Welfare Network
              </p>
            </div>
          </div>

          <h1 className="mt-10 text-3xl font-extrabold leading-tight tracking-tight text-stone-900">
            Share extra food with nearby families — privately and fast.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-stone-600">
            Donors post surplus meals, coordinators match them privately to
            families in need, and volunteers deliver before food goes to waste.
          </p>

          <div className="mt-8 flex flex-col gap-3">
            {role ? (
              <Link
                href={ROLE_ROUTES[role]}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 text-base font-semibold text-white shadow-sm transition hover:bg-emerald-800"
              >
                <span>Open {ROLE_LABELS[role]} Dashboard</span>
                <ArrowRight className="h-5 w-5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login?mode=signup"
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 text-base font-semibold text-white shadow-sm transition hover:bg-emerald-800"
                >
                  <span>Sign up</span>
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <Link
                  href="/login"
                  className="flex min-h-[52px] w-full items-center justify-center rounded-2xl border border-stone-300 bg-white px-5 text-base font-semibold text-stone-800 transition hover:bg-stone-100"
                >
                  Log in
                </Link>
              </>
            )}
          </div>

          <div className="mt-10 space-y-3">
            <div className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-4">
              <UtensilsCrossed className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <p className="text-sm font-semibold text-stone-900">
                  1. Donors post extra food
                </p>
                <p className="text-xs text-stone-600">
                  List servings, Karachi area, and pickup deadline in seconds.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <p className="text-sm font-semibold text-stone-900">
                  2. Families stay private
                </p>
                <p className="text-xs text-stone-600">
                  Food and medical requests are hidden from other users — only
                  the coordinator and assigned volunteer see drop-off details.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-4">
              <Truck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <p className="text-sm font-semibold text-stone-900">
                  3. Volunteers deliver
                </p>
                <p className="text-xs text-stone-600">
                  One volunteer claims each pickup and tracks it from pickup to
                  handover.
                </p>
              </div>
            </div>
          </div>
        </div>

        <footer className="mt-10 text-center text-xs text-stone-500">
          Khidmat · Built for CodeStorm Karachi
        </footer>
      </div>
    </div>
  );
}
