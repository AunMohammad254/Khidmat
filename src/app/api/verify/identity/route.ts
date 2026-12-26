import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { createUserScopedSupabase } from "@/lib/supabase";
import { normalizeCnic, normalizePakistaniPhone } from "@/lib/security";

const OTP_SECRET =
  process.env.OTP_SIGNING_SECRET || "khidmat-dev-otp-signing-key-karachi-2026";
const OTP_TTL_MS = 10 * 60 * 1000;

function signOtpChallenge(userId: string, phone: string, code: string, exp: number): string {
  return crypto
    .createHmac("sha256", OTP_SECRET)
    .update(`${userId}|${phone}|${code}|${exp}`)
    .digest("hex");
}

function hashCnic(normalized13Digits: string): string {
  return crypto
    .createHash("sha256")
    .update(`khidmat-cnic-v1:${normalized13Digits}`)
    .digest("hex");
}

async function dispatchSms(to: string, body: string): Promise<"twilio_live" | "simulated_sandbox"> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  if (!sid || !authToken || !from) {
    return "simulated_sandbox";
  }

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${authToken}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: to, From: from, Body: body }),
    }
  );

  if (!res.ok) {
    throw new Error("SMS gateway delivery failed.");
  }
  return "twilio_live";
}

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const supabase = createUserScopedSupabase(token);
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser(token);

    if (userErr || !user) {
      return NextResponse.json({ error: "Invalid session." }, { status: 401 });
    }

    const body = (await req.json()) as {
      action?: string;
      phone?: string;
      code?: string;
      challenge_token?: string;
      expires_at?: number;
      cnic?: string;
    };

    if (body.action === "send_otp") {
      const normalized = normalizePakistaniPhone(body.phone ?? "");
      if (!normalized) {
        return NextResponse.json(
          { error: "Enter a valid Pakistani mobile number (e.g. 0300-1234567)." },
          { status: 400 }
        );
      }

      const code = String(crypto.randomInt(100000, 999999));
      const expiresAt = Date.now() + OTP_TTL_MS;
      const challengeToken = signOtpChallenge(user.id, normalized, code, expiresAt);

      const delivery = await dispatchSms(
        normalized,
        `Khidmat Blood Verification Code: ${code}. Valid for 10 minutes. Never share this code.`
      );

      return NextResponse.json({
        ok: true,
        phone: normalized,
        delivery_mode: delivery,
        challenge_token: challengeToken,
        expires_at: expiresAt,
        // Only expose sandbox OTP when Twilio is not configured
        ...(delivery === "simulated_sandbox" ? { sandbox_code: code } : {}),
      });
    }

    if (body.action === "verify_otp") {
      const normalized = normalizePakistaniPhone(body.phone ?? "");
      const code = (body.code ?? "").trim();
      const challengeToken = (body.challenge_token ?? "").trim();
      const expiresAt = Number(body.expires_at ?? 0);

      if (!normalized || !/^[0-9]{6}$/.test(code) || !challengeToken || !expiresAt) {
        return NextResponse.json({ error: "Invalid verification payload." }, { status: 400 });
      }

      if (Date.now() > expiresAt) {
        return NextResponse.json(
          { error: "Verification code expired. Please request a new code." },
          { status: 400 }
        );
      }

      const expected = signOtpChallenge(user.id, normalized, code, expiresAt);
      const valid =
        expected.length === challengeToken.length &&
        crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(challengeToken));

      if (!valid) {
        return NextResponse.json(
          { error: "Incorrect 6-digit verification code." },
          { status: 400 }
        );
      }

      const { error: rpcErr } = await supabase.rpc("update_my_verification", {
        p_phone_verified: true,
      });
      if (rpcErr) {
        return NextResponse.json({ error: rpcErr.message }, { status: 400 });
      }

      return NextResponse.json({ ok: true, verification_level: "phone_verified" });
    }

    if (body.action === "verify_cnic") {
      const normalized = normalizeCnic(body.cnic ?? "");
      if (!normalized) {
        return NextResponse.json(
          { error: "Enter a valid 13-digit Pakistani CNIC (e.g. 42101-1234567-1)." },
          { status: 400 }
        );
      }

      const last4 = normalized.slice(-4);
      const cnicHash = hashCnic(normalized);

      const { error: rpcErr } = await supabase.rpc("update_my_verification", {
        p_cnic_last4: last4,
        p_cnic_hash: cnicHash,
      });
      if (rpcErr) {
        return NextResponse.json({ error: rpcErr.message }, { status: 400 });
      }

      return NextResponse.json({
        ok: true,
        cnic_last4: last4,
        verification_level: "cnic_verified",
      });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification error." },
      { status: 400 }
    );
  }
}
