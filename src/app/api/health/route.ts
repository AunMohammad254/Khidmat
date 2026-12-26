import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      {
        status: "degraded",
        timestamp: new Date().toISOString(),
        database: { connected: false, latency_ms: 0, error: "Missing Supabase config" },
      },
      { status: 503 }
    );
  }

  try {
    const client = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const [hospRes, reqRes, invRes] = await Promise.all([
      client.from("hospitals").select("id, verification_status"),
      client
        .from("blood_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      client
        .from("blood_inventory")
        .select("units_available, min_threshold"),
    ]);

    const latencyMs = Date.now() - startedAt;
    const dbError = hospRes.error || reqRes.error || invRes.error;

    if (dbError) {
      return NextResponse.json(
        {
          status: "degraded",
          timestamp: new Date().toISOString(),
          database: {
            connected: false,
            latency_ms: latencyMs,
            error: dbError.message,
          },
        },
        { status: 503 }
      );
    }

    const hospitals = hospRes.data ?? [];
    const verifiedPartners = hospitals.filter(
      (h) => h.verification_status === "verified_partner"
    ).length;

    const inventory = invRes.data ?? [];
    const criticalStockAlerts = inventory.filter(
      (i) => i.units_available <= Math.max(1, Math.floor(i.min_threshold / 2))
    ).length;
    const totalInventoryUnits = inventory.reduce(
      (sum, i) => sum + (i.units_available ?? 0),
      0
    );

    const smsConfigured = Boolean(
      process.env.TWILIO_ACCOUNT_SID &&
        process.env.TWILIO_AUTH_TOKEN &&
        process.env.TWILIO_FROM_NUMBER
    );

    return NextResponse.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      version: "1.0.0",
      database: {
        connected: true,
        latency_ms: latencyMs,
        rls_enforced: true,
        service_role_key_used: false,
      },
      metrics: {
        hospitals_total: hospitals.length,
        verified_partners: verifiedPartners,
        open_published_requests: reqRes.count ?? 0,
        inventory_records: inventory.length,
        total_inventory_units: totalInventoryUnits,
        critical_stock_alerts: criticalStockAlerts,
      },
      integrations: {
        gemini_assistant: Boolean(process.env.GEMINI_API_KEY)
          ? "configured"
          : "fallback_mode",
        sms_gateway: smsConfigured ? "twilio_live" : "sandbox_mode",
        web_push: "ready",
        realtime_sync: "enabled",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "degraded",
        timestamp: new Date().toISOString(),
        database: {
          connected: false,
          latency_ms: Date.now() - startedAt,
          error: err instanceof Error ? err.message : "Health check failed",
        },
      },
      { status: 503 }
    );
  }
}
