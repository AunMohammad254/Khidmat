"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BadgeCheck,
  ChevronRight,
  Droplets,
  ShieldCheck,
} from "lucide-react";
import {
  BloodGroupTile,
  PageShell,
  PageTitle,
  SafetyBox,
} from "@/components/ui";
import { getInventoryStatus } from "@/lib/security";
import { getSupabaseBrowser } from "@/lib/supabase";
import {
  formatBloodGroup,
  type BloodInventoryItem,
  type BloodRequest,
} from "@/lib/types";

export default function HomePage() {
  const [openRequests, setOpenRequests] = useState<BloodRequest[]>([]);
  const [criticalStock, setCriticalStock] = useState<BloodInventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const supabase = getSupabaseBrowser();
        const [reqRes, invRes] = await Promise.all([
          supabase
            .from("blood_requests")
            .select(
              "id, code, hospital_id, blood_group, component, units, needed_by, status, clinical_urgency, reviewed_at, created_at, hospitals(id, name, area, check_in_desk, verification_status, accreditation_body, license_number, operating_hours)"
            )
            .eq("status", "published")
            .order("created_at", { ascending: false })
            .limit(5),
          supabase
            .from("blood_inventory")
            .select(
              "id, hospital_id, blood_group, component, units_available, min_threshold, source, updated_at, hospitals(id, name, area, verification_status)"
            )
            .order("units_available", { ascending: true })
            .limit(12),
        ]);

        if (active && reqRes.data) {
          setOpenRequests(reqRes.data as unknown as BloodRequest[]);
        }
        if (active && invRes.data) {
          const allInv = invRes.data as unknown as BloodInventoryItem[];
          setCriticalStock(
            allInv
              .filter(
                (i) =>
                  getInventoryStatus(i.units_available, i.min_threshold) ===
                  "critical"
              )
              .slice(0, 4)
          );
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
        <div className="flex items-start justify-between gap-2">
          <div>
            <PageTitle>Blood donation in Karachi</PageTitle>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Medically reviewed requests from verified Karachi partner blood
              banks.
            </p>
          </div>
        </div>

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

        {/* Live Critical Inventory Strip */}
        {criticalStock.length > 0 && (
          <section className="rounded-[12px] border border-[#FECACA] bg-[#FEF2F2]/70 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#991B1B]">
                <Droplets className="h-3.5 w-3.5" />
                <span>Live Blood Bank Critical Stock</span>
              </div>
              <Link
                href="/status"
                className="text-[11px] font-semibold text-[#A81632] hover:underline"
              >
                Full status
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {criticalStock.map((item) => (
                <Link
                  key={item.id}
                  href={`/donate`}
                  className="flex items-center justify-between rounded-lg border border-[#FECACA]/80 bg-white px-2.5 py-2 transition hover:border-[#A81632]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#132238]">
                      {item.hospitals?.name ?? item.hospital_id}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {item.component} ·{" "}
                      <span className="font-semibold text-[#A81632]">
                        {item.units_available} left
                      </span>
                    </p>
                  </div>
                  <span className="ml-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#FCEEF1] text-xs font-bold text-[#A81632]">
                    {formatBloodGroup(item.blood_group)}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="pt-1">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-[#132238]">
              Open requests
            </h2>
            <Link
              href="/donate"
              className="text-xs font-semibold text-[#A81632] hover:underline"
            >
              Open Blood Radar
            </Link>
          </div>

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
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[15px] font-semibold text-[#132238]">
                          {req.hospitals?.name ?? req.hospital_id}
                        </p>
                        {req.hospitals?.verification_status ===
                          "verified_partner" && (
                          <span
                            title={`Verified partner (${req.hospitals.accreditation_body ?? "SBTA"})`}
                            className="inline-flex items-center gap-0.5 rounded-full bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-semibold text-[#166534]"
                          >
                            <BadgeCheck className="h-3 w-3" />
                            <span>Verified</span>
                          </span>
                        )}
                        {req.clinical_urgency === "critical" && (
                          <span className="inline-flex items-center rounded-full bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-bold text-[#991B1B]">
                            Critical
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] text-[#64748B]">
                        {req.hospitals?.area ?? "Karachi"} · {req.component}
                      </p>
                      <p className="text-[13px] text-[#64748B]">
                        Needed {req.needed_by.toLowerCase()}
                        {req.hospitals?.operating_hours
                          ? ` · ${req.hospitals.operating_hours}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Production Trust & System Status Quick Links */}
        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/account"
            className="flex items-center gap-2 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#132238] transition hover:border-[#A81632]"
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803D]" />
            <span>Verify ID &amp; Alerts</span>
          </Link>
          <Link
            href="/status"
            className="flex items-center gap-2 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#132238] transition hover:border-[#A81632]"
          >
            <Activity className="h-4 w-4 shrink-0 text-[#A81632]" />
            <span>Live Stock &amp; Health</span>
          </Link>
        </div>

        <SafetyBox>
          For emergencies, contact the hospital directly. Do not wait for an app
          response.
        </SafetyBox>
      </div>
    </PageShell>
  );
}
