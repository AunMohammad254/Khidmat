import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createUserScopedSupabase } from "@/lib/supabase";
import { BLOOD_GROUPS, COMPONENTS } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  const hospitalId = req.nextUrl.searchParams.get("hospital_id");

  const client = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let query = client
    .from("blood_inventory")
    .select(
      "id, hospital_id, blood_group, component, units_available, min_threshold, source, updated_at, hospitals(id, name, area, verification_status)"
    )
    .order("hospital_id")
    .order("blood_group");

  if (hospitalId) {
    query = query.eq("hospital_id", hospitalId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    synced_at: new Date().toISOString(),
    count: data?.length ?? 0,
    inventory: data ?? [],
  });
}

interface SyncItem {
  hospital_id?: string;
  blood_group?: string;
  component?: string;
  units_available?: number;
  min_threshold?: number;
}

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return NextResponse.json(
      { error: "Authorization Bearer token required (blood bank staff)." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as SyncItem | { items?: SyncItem[] };
    const items: SyncItem[] =
      "items" in body && Array.isArray(body.items) ? body.items : [body as SyncItem];

    if (items.length === 0 || items.length > 50) {
      return NextResponse.json(
        { error: "Provide between 1 and 50 inventory items." },
        { status: 400 }
      );
    }

    const supabase = createUserScopedSupabase(token);
    const updated: string[] = [];

    for (const item of items) {
      const { hospital_id, blood_group, component = "Red cells", units_available, min_threshold = 4 } = item;
      if (
        !hospital_id ||
        !blood_group ||
        !(BLOOD_GROUPS as readonly string[]).includes(blood_group) ||
        !(COMPONENTS as readonly string[]).includes(component) ||
        typeof units_available !== "number" ||
        !Number.isInteger(units_available) ||
        units_available < 0 ||
        units_available > 500
      ) {
        return NextResponse.json(
          { error: `Invalid inventory item payload for ${hospital_id ?? "unknown"} ${blood_group ?? ""}`.trim() },
          { status: 400 }
        );
      }

      const { error } = await supabase.rpc("update_blood_inventory", {
        p_hospital_id: hospital_id,
        p_blood_group: blood_group,
        p_component: component,
        p_units_available: units_available,
        p_min_threshold: min_threshold,
        p_source: "api_sync",
      });

      if (error) {
        const status = error.message.includes("Blood bank staff only") ? 403 : 400;
        return NextResponse.json({ error: error.message }, { status });
      }
      updated.push(`${hospital_id}:${blood_group}:${component}`);
    }

    return NextResponse.json({
      ok: true,
      synced_count: updated.length,
      updated,
      synced_at: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Inventory sync failed." },
      { status: 400 }
    );
  }
}
