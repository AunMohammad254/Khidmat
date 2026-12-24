"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import {
  BloodGroupTile,
  Button,
  KeyValueRow,
  PageLoader,
  PageShell,
  PageTitle,
  SafetyBox,
  StatusDot,
} from "@/components/ui";
import { buildWhatsAppShareUrl } from "@/lib/blood";
import { getSupabaseBrowser } from "@/lib/supabase";
import { formatBloodGroup, type BloodRequest } from "@/lib/types";

export default function ShareRequestPage() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params?.code ?? "").toUpperCase();

  const [request, setRequest] = useState<BloodRequest | null>(null);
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
          .eq("code", code)
          .eq("status", "published")
          .maybeSingle();

        if (active && data) {
          setRequest(data as unknown as BloodRequest);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    if (code) load();
    else setLoading(false);
    return () => {
      active = false;
    };
  }, [code]);

  async function handleCopy() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Share link copied");
    } catch {
      toast.info(url);
    }
  }

  function handleWhatsApp() {
    if (!request) return;
    const waUrl = buildWhatsAppShareUrl({
      code: request.code,
      bloodGroup: formatBloodGroup(request.blood_group),
      component: request.component,
      units: request.units,
      hospitalName: request.hospitals?.name ?? request.hospital_id,
      area: request.hospitals?.area ?? "Karachi",
      neededBy: request.needed_by,
      shareUrl: window.location.href,
    });
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }

  if (loading) return <PageLoader message="Loading request..." />;

  if (!request) {
    return (
      <PageShell>
        <div className="space-y-4">
          <PageTitle>Request not available</PageTitle>
          <SafetyBox>
            This blood request ({code || "unknown"}) is either not published yet
            or no longer open.
          </SafetyBox>
          <Link
            href="/donate"
            className="flex h-[48px] w-full items-center justify-center rounded-[10px] bg-[#A81632] px-4 text-sm font-semibold text-white hover:bg-[#8B1229]"
          >
            Browse open requests
          </Link>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="space-y-5">
        <PageTitle>Hospital blood request</PageTitle>

        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#64748B]">
            {request.code}
          </span>
          <StatusDot tone="green" label="Demo · Reviewed by blood bank" />
        </div>

        <div className="flex items-center gap-3.5 border-b border-[#E2E8F0] pb-4">
          <BloodGroupTile group={request.blood_group} />
          <div>
            <p className="text-[16px] font-bold text-[#132238]">
              {request.hospitals?.name ?? request.hospital_id}
            </p>
            <p className="text-[13px] text-[#64748B]">
              {request.hospitals?.area ?? "Karachi"}, Karachi
            </p>
          </div>
        </div>

        <div>
          <KeyValueRow label="Component" value={request.component} />
          <KeyValueRow label="Units requested" value={request.units} />
          <KeyValueRow label="Needed" value={request.needed_by} />
          <KeyValueRow
            label="Check in at"
            value={request.hospitals?.check_in_desk ?? "Blood bank reception"}
          />
        </div>

        <SafetyBox>
          Only the hospital, blood group, component, units and timing are
          shared. No patient name or phone number is collected.
        </SafetyBox>

        <div className="space-y-2.5">
          <Link
            href={`/donate?request=${request.id}`}
            className="flex h-[48px] w-full items-center justify-center rounded-[10px] bg-[#A81632] px-4 text-[14px] font-semibold text-white transition hover:bg-[#8B1229]"
          >
            Offer a blood bank visit
          </Link>

          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="secondary" onClick={handleWhatsApp}>
              <Share2 className="h-4 w-4" />
              <span>WhatsApp</span>
            </Button>
            <Button type="button" variant="secondary" onClick={handleCopy}>
              <Copy className="h-4 w-4" />
              <span>Copy link</span>
            </Button>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
