import { NextRequest, NextResponse } from "next/server";
import { createUserScopedSupabase } from "@/lib/supabase";
import { normalizePakistaniPhone } from "@/lib/security";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const supabase = createUserScopedSupabase(token);
    const { data: role } = await supabase.rpc("my_role");
    if (role !== "blood_bank") {
      return NextResponse.json(
        { error: "Blood bank staff only." },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      to?: string;
      message?: string;
      event_type?: string;
    };

    const normalized = normalizePakistaniPhone(body.to ?? "");
    const message = (body.message ?? "").trim();

    if (!normalized || !message || message.length > 320) {
      return NextResponse.json(
        { error: "Valid Pakistani mobile number and message (max 320 chars) required." },
        { status: 400 }
      );
    }

    const sid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_FROM_NUMBER;

    let deliveryStatus: "delivered" | "simulated_sandbox" = "simulated_sandbox";

    if (sid && authToken && from) {
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${Buffer.from(`${sid}:${authToken}`).toString("base64")}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({ To: normalized, From: from, Body: message }),
        }
      );
      if (!res.ok) {
        return NextResponse.json(
          { error: "Upstream SMS gateway rejected the message." },
          { status: 502 }
        );
      }
      deliveryStatus = "delivered";
    }

    await supabase.rpc("record_staff_audit", {
      p_action: "sms_dispatched",
      p_target_table: "notification_logs",
      p_target_id: body.event_type ?? "staff_alert",
      p_metadata: { delivery_status: deliveryStatus },
    });

    return NextResponse.json({
      ok: true,
      delivery_status: deliveryStatus,
      sent_at: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "SMS dispatch failed." },
      { status: 400 }
    );
  }
}
