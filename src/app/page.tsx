"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardTitle, InfoBox } from "@/components/ui";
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
        // Ignore when env vars are not configured
      }
    }
    checkSession();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#111827]">
      <main className="mx-auto flex min-h-screen max-w-[390px] flex-col justify-between px-4 py-8">
        <div className="space-y-5">
          <p className="text-[14px] font-semibold text-[#111827]">Khidmat</p>

          <div>
            <h1 className="text-[28px] font-semibold leading-[1.2] tracking-tight text-[#111827]">
              Share extra food with nearby families in private.
            </h1>
            <p className="mt-2 text-[14px] text-[#4b5563]">
              Donors post extra food, a coordinator matches it to a private
              family request, and a volunteer delivers it.
            </p>
          </div>

          <div className="space-y-2.5">
            {role ? (
              <Link
                href={ROLE_ROUTES[role]}
                className="flex h-[46px] w-full items-center justify-center rounded-[10px] bg-[#1f2937] px-4 text-[14px] font-medium text-[#ffffff] transition hover:bg-[#111827]"
              >
                Open {ROLE_LABELS[role]} page
              </Link>
            ) : (
              <>
                <Link
                  href="/login?mode=signup"
                  className="flex h-[46px] w-full items-center justify-center rounded-[10px] bg-[#1f2937] px-4 text-[14px] font-medium text-[#ffffff] transition hover:bg-[#111827]"
                >
                  Sign up
                </Link>
                <Link
                  href="/login"
                  className="flex h-[46px] w-full items-center justify-center rounded-[10px] border border-[#d5dde5] bg-[#ffffff] px-4 text-[14px] font-medium text-[#111827] transition hover:bg-[#f3f4f6]"
                >
                  Log in
                </Link>
              </>
            )}
          </div>

          <Card className="space-y-3">
            <CardTitle>How it works</CardTitle>
            <div className="space-y-2 text-[14px] text-[#4b5563]">
              <p>
                <span className="font-medium text-[#111827]">1. Post food.</span>{" "}
                Donors share extra meals with servings, area, and pickup time.
              </p>
              <p>
                <span className="font-medium text-[#111827]">
                  2. Match privately.
                </span>{" "}
                A coordinator matches food to a family request without exposing
                family details.
              </p>
              <p>
                <span className="font-medium text-[#111827]">3. Deliver.</span>{" "}
                One volunteer claims the pickup and tracks it through Claimed,
                Picked up, and Delivered.
              </p>
            </div>
          </Card>

          <InfoBox>
            Family addresses and phone numbers are never listed publicly. They
            are shown only to the coordinator and the assigned volunteer.
          </InfoBox>
        </div>

        <footer className="mt-8 text-[12px] text-[#4b5563]">
          Khidmat · Karachi
        </footer>
      </main>
    </div>
  );
}
