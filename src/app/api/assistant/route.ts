import { NextResponse } from "next/server";

const SYSTEM_PROMPT = `You are Khidmat Assistant, a concise, calm medical-information helper for the Khidmat Blood Donation app in Karachi, Pakistan.
Rules:
- Keep answers short (2-4 plain sentences or crisp bullet points).
- Answer general questions about blood group compatibility, standard donor eligibility guidelines (e.g., age 18-65, weight >= 50 kg, 56-90 day interval for whole blood, hydration/eating before donating), and differences between Red cells, Platelets, Plasma, and Whole blood.
- Always remind users that blood bank medical staff make the final decision on eligibility and cross-matching at the hospital.
- For medical emergencies, tell them to contact the hospital directly and never wait for an app response.
- Never ask for or store personal medical records, names, or phone numbers.`;

function fallbackReply(question: string): string {
  const q = question.toLowerCase();
  if (q.includes("o-") || q.includes("o−") || q.includes("universal")) {
    return "O− red blood cells can be given to all 8 blood groups (universal red-cell donor), while AB+ patients can receive red cells from any group. Blood bank staff always run a final cross-match before transfusion.";
  }
  if (q.includes("platelet") || q.includes("red cell")) {
    return "Red cells help patients with anemia, trauma, or surgery. Platelets help stop bleeding (often needed in dengue or oncology care) and have a very short shelf life, so timely blood bank visits matter most.";
  }
  if (q.includes("eligible") || q.includes("can i donate") || q.includes("today")) {
    return "General guidelines: donors are typically 18–65 years old, weigh at least 50 kg, feel well on the day, and wait at least 56–90 days between whole-blood donations. Blood bank medical staff will check your hemoglobin and health at check-in.";
  }
  if (q.includes("prepare") || q.includes("before")) {
    return "Before visiting the blood bank, drink plenty of water, eat a light iron-rich meal, get good rest, and bring a valid CNIC/ID. Avoid heavy exercise right after donating.";
  }
  return "Khidmat connects donors with hospital-verified blood requests in Karachi while keeping personal details private. Blood bank staff always confirm eligibility and cross-matching at the hospital. For emergencies, contact the hospital directly.";
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      message?: string;
    } | null;

    const message = body?.message?.trim();
    if (!message || message.length > 500) {
      return NextResponse.json(
        { error: "Please enter a short question (under 500 characters)." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

    if (!apiKey || apiKey.startsWith("PASTE_")) {
      return NextResponse.json({
        reply: fallbackReply(message),
        source: "guide",
      });
    }

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: "user", parts: [{ text: message }] }],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 220,
            },
          }),
        }
      );

      if (!res.ok) {
        throw new Error(`Gemini HTTP ${res.status}`);
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const text =
        data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";

      if (!text) {
        throw new Error("Empty Gemini response");
      }

      return NextResponse.json({ reply: text, source: "gemini" });
    } catch {
      return NextResponse.json({
        reply: fallbackReply(message),
        source: "guide",
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Could not process your question." },
      { status: 500 }
    );
  }
}
