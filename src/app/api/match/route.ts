import { NextResponse } from "next/server";
import { createUserScopedSupabase } from "@/lib/supabase";
import { haversineKm } from "@/lib/geo";
import type { Area, MatchSuggestion, RequestUrgency } from "@/lib/types";

interface CandidateRow {
  candidate: number;
  requestId: string;
  area: string;
  distanceKm: number;
  householdSize: number;
  urgency: RequestUrgency;
}

const GEMINI_PROMPT =
  'Pick the best request for this food donation. Prefer short distance, then urgency, then servings that cover the household. Reply only with JSON: {"candidate": number, "reason": "one short sentence"}.';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as {
      donationId?: string;
    } | null;

    if (!body?.donationId || typeof body.donationId !== "string") {
      return NextResponse.json(
        { error: "donationId is required" },
        { status: 400 }
      );
    }

    // Create a user-scoped Supabase client so RLS applies directly
    const supabase = createUserScopedSupabase(token);

    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser(token);

    if (userErr || !user) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    }

    // Verify caller is coordinator
    const { data: profile, error: profileErr } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileErr || profile?.role !== "coordinator") {
      return NextResponse.json(
        { error: "Coordinator access required" },
        { status: 403 }
      );
    }

    // Fetch donation, areas, and open food requests (only non-PII columns needed for matching)
    const [donationRes, areasRes, requestsRes] = await Promise.all([
      supabase
        .from("donations")
        .select("id, title, servings, area, pickup_by, status, request_id")
        .eq("id", body.donationId)
        .single(),
      supabase.from("areas").select("name, lat, lng"),
      supabase
        .from("requests")
        .select("id, area, household_size, urgency")
        .eq("status", "open")
        .eq("kind", "food"),
    ]);

    if (donationRes.error || !donationRes.data) {
      return NextResponse.json(
        { error: "Donation not found" },
        { status: 404 }
      );
    }

    const donation = donationRes.data;
    if (
      donation.request_id ||
      !["available", "claimed"].includes(donation.status)
    ) {
      return NextResponse.json(
        { error: "Donation is not available for matching" },
        { status: 400 }
      );
    }

    const openRequests = requestsRes.data ?? [];
    if (openRequests.length === 0) {
      return NextResponse.json({
        suggestion: null,
        message: "No suitable request",
      });
    }

    const areaMap = new Map<string, Area>();
    for (const a of (areasRes.data ?? []) as Area[]) {
      areaMap.set(a.name, a);
    }

    const donorArea = areaMap.get(donation.area);

    // Rank by haversine distance and keep nearest 5
    const ranked: CandidateRow[] = openRequests
      .map((r) => {
        const reqArea = areaMap.get(r.area);
        const distanceKm =
          donorArea && reqArea
            ? haversineKm(donorArea.lat, donorArea.lng, reqArea.lat, reqArea.lng)
            : 999;
        return {
          candidate: 0,
          requestId: r.id as string,
          area: r.area as string,
          distanceKm,
          householdSize: r.household_size as number,
          urgency: r.urgency as RequestUrgency,
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 5)
      .map((item, idx) => ({ ...item, candidate: idx + 1 }));

    const fallbackChoice = ranked[0];
    const buildSuggestion = (
      choice: CandidateRow,
      reason: string,
      isFallback: boolean
    ): MatchSuggestion => ({
      requestId: choice.requestId,
      area: choice.area,
      distanceKm: choice.distanceKm,
      householdSize: choice.householdSize,
      urgency: choice.urgency,
      reason,
      isFallback,
    });

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

    if (!apiKey || apiKey.startsWith("PASTE_")) {
      return NextResponse.json({
        suggestion: buildSuggestion(fallbackChoice, "Nearest match", true),
      });
    }

    // Strictly PII-free payload: NO names, phones, addresses, notes, or UUIDs
    const sanitizedPayload = {
      donation: {
        title: donation.title,
        servings: donation.servings,
        pickup_by: donation.pickup_by,
      },
      candidates: ranked.map((c) => ({
        candidate: c.candidate,
        distance_km: c.distanceKm,
        household_size: c.householdSize,
        urgency: c.urgency,
      })),
    };

    try {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `${GEMINI_PROMPT}\n\nData:\n${JSON.stringify(
                      sanitizedPayload
                    )}`,
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (!geminiRes.ok) {
        throw new Error(`Gemini HTTP ${geminiRes.status}`);
      }

      const geminiJson = (await geminiRes.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const rawText =
        geminiJson.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";

      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();

      const parsed = JSON.parse(cleaned) as {
        candidate?: unknown;
        reason?: unknown;
      };

      const chosenNum = Number(parsed.candidate);
      const chosen = ranked.find((c) => c.candidate === chosenNum);
      const reason =
        typeof parsed.reason === "string" && parsed.reason.trim().length > 0
          ? parsed.reason.trim()
          : null;

      if (!chosen || !reason) {
        throw new Error("Invalid Gemini JSON response");
      }

      return NextResponse.json({
        suggestion: buildSuggestion(chosen, reason, false),
      });
    } catch {
      // Deterministic fallback to nearest request
      return NextResponse.json({
        suggestion: buildSuggestion(fallbackChoice, "Nearest match", true),
      });
    }
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}
