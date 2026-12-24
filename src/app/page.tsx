"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  BloodGroupTile,
  PageShell,
  PageTitle,
  SafetyBox,
} from "@/components/ui";
import { getSupabaseBrowser } from "@/lib/supabase";
import type { BloodRequest } from "@/lib/types";

export default function HomePage() {
  const [openRequests, setOpenRequests] = useState<BloodRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const supabase = getSupabaseBrowser();
        const { data } = await supabase
          .from("blood_requests")
          .select(
            "id, code, hospital_id, blood_group, component, units, needed_by, status, created_at, hospitals(id, name, area, check_in_desk)"
          )
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .limit(5);

        if (active && data) {
          setOpenRequests(data as unknown as BloodRequest[]);
        }
      } catch {
        // Ignore if env not set
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <PageShell>
      <div className="space-y-5">
        <PageTitle>Blood donation in Karachi</PageTitle>

        <div className="space-y-2.5">
          <Link
            href="/donate"
            className="flex h-[48px] w-full items-center justify-center rounded-[10px] bg-[#A81632] px-4 text-[14px] font-semibold text-white transition hover:bg-[#8B1229]"
          >
            Donate blood
          </Link>
          <Link
            href="/requests"
            className="flex h-[48px] w-full items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-white px-4 text-[14px] font-semibold text-[#132238] transition hover:bg-[#F8FAFC]"
          >
            Request blood
          </Link>
        </div>

        <section className="pt-1">
          <h2 className="mb-2 text-[15px] font-bold text-[#132238]">
            Open requests
          </h2>

          {loading ? (
            <p className="py-4 text-sm text-[#64748B]">Loading requests...</p>
          ) : openRequests.length === 0 ? (
            <p className="py-4 text-sm text-[#64748B]">
              No open hospital requests right now.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0] border-t border-b border-[#E2E8F0]">
              {openRequests.map((req) => (
                <Link
                  key={req.id}
                  href={`/donate?request=${req.id}`}
                  className="flex items-center justify-between gap-3 py-3.5 transition hover:bg-[#F8FAFC]"
                >
                  <div className="flex items-center gap-3.5">
                    <BloodGroupTile group={req.blood_group} />
                    <div>
                      <p className="text-[15px] font-semibold text-[#132238]">
                        {req.hospitals?.name ?? req.hospital_id}
                      </p>
                      <p className="text-[13px] text-[#64748B]">
                        {req.hospitals?.area ?? "Karachi"} · {req.component}
                      </p>
                      <p className="text-[13px] text-[#64748B]">
                        Needed {req.needed_by.toLowerCase()}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                </Link>
              ))}
            </div>
          )}
        </section>

        <SafetyBox>
          For emergencies, contact the hospital directly. Do not wait for an app
          response.
        </SafetyBox>
      </div>
    </PageShell>
  );
}
