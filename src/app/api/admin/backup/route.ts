import { NextRequest, NextResponse } from "next/server";
import { createUserScopedSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const supabase = createUserScopedSupabase(token);
    const { data: role, error: roleErr } = await supabase.rpc("my_role");
    if (roleErr || role !== "blood_bank") {
      return NextResponse.json({ error: "Blood bank staff only." }, { status: 403 });
    }

    const [hospRes, invRes, reqRes, auditRes] = await Promise.all([
      supabase
        .from("hospitals")
        .select(
          "id, name, area, check_in_desk, verification_status, accreditation_body, license_number, operating_hours, verified_at"
        )
        .order("name"),
      supabase
        .from("blood_inventory")
        .select(
          "id, hospital_id, blood_group, component, units_available, min_threshold, source, updated_at"
        )
        .order("hospital_id"),
      supabase
        .from("blood_requests")
        .select(
          "id, code, hospital_id, blood_group, component, units, needed_by, status, clinical_urgency, crossmatch_required, reviewed_at, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("audit_logs")
        .select("id, actor_role, action, target_table, target_id, metadata, created_at")
        .order("created_at", { ascending: false })
        .limit(500),
    ]);

    await supabase.rpc("record_staff_audit", {
      p_action: "backup_exported",
      p_target_table: "system",
      p_target_id: "anonymized_snapshot",
      p_metadata: {
        hospitals: hospRes.data?.length ?? 0,
        inventory: invRes.data?.length ?? 0,
        requests: reqRes.data?.length ?? 0,
        audit_logs: auditRes.data?.length ?? 0,
      },
    });

    const snapshot = {
      schema_version: "1.0",
      exported_at: new Date().toISOString(),
      pii_included: false,
      note: "Zero-PII operational snapshot for Khidmat disaster recovery & compliance.",
      data: {
        hospitals: hospRes.data ?? [],
        blood_inventory: invRes.data ?? [],
        blood_requests: reqRes.data ?? [],
        audit_logs: auditRes.data ?? [],
      },
    };

    const filename = `khidmat-backup-${new Date().toISOString().slice(0, 10)}.json`;
    return new NextResponse(JSON.stringify(snapshot, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Backup export failed." },
      { status: 500 }
    );
  }
}
