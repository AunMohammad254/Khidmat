"use client";

import { useState } from "react";
import { Loader2, MessageSquareText, RotateCcw, Send, X } from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  source?: "gemini" | "guide";
}

const QUICK_PROMPTS = [
  "Who can O− donate to?",
  "Can I donate today?",
  "Red cells vs Platelets",
  "How to prepare for a visit",
];

export function KhidmatAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastSource, setLastSource] = useState<"gemini" | "guide" | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Ask me about blood compatibility, general donor eligibility, or how to prepare for a blood bank visit. For emergencies, contact the hospital directly.",
    },
  ]);

  async function sendQuestion(text: string) {
    const q = text.trim();
    if (!q || loading) return;

    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q }),
      });
      const data = (await res.json()) as {
        reply?: string;
        source?: "gemini" | "guide";
        error?: string;
      };
      if (data.source) setLastSource(data.source);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text:
            data.reply ??
            data.error ??
            "Sorry, I could not answer that right now.",
          source: data.source,
        },
      ]);
    } catch {
      setLastSource("guide");
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Network error. Please try again or ask blood bank staff directly.",
          source: "guide",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Compact floating button: circular on mobile so it never obscures text */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Khidmat Assistant"
          className="fixed bottom-20 right-3 md:bottom-6 md:right-6 z-40 inline-flex h-11 w-11 md:w-auto md:px-4 items-center justify-center gap-2 rounded-full bg-[#A81632] text-xs font-semibold text-white shadow-lg transition hover:bg-[#8B1229] active:scale-95"
        >
          <MessageSquareText className="h-5 w-5 md:h-4 md:w-4" />
          <span className="hidden md:inline">Ask Khidmat</span>
        </button>
      )}

      {/* Opaque Assistant Drawer */}
      {open && (
        <div
          role="dialog"
          aria-label="Khidmat Assistant"
          className="fixed bottom-20 right-3 left-3 md:left-auto md:bottom-6 md:right-6 md:w-[370px] z-50 flex max-h-[70vh] flex-col overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-2xl animate-fadeIn"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#132238] px-4 py-3 text-white">
            <div>
              <p className="text-sm font-bold">Khidmat Assistant</p>
              <p className="text-[11px] text-slate-300">
                {lastSource === "gemini"
                  ? "Powered by Gemini · General guidance only"
                  : lastSource === "guide"
                    ? "Built-in Khidmat guide · General guidance only"
                    : "AI + built-in blood guidance · No PII sent"}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Reset chat"
                onClick={() => {
                  setLastSource(null);
                  setMessages([
                    {
                      role: "assistant",
                      text: "Ask me about blood compatibility, general donor eligibility, or how to prepare for a blood bank visit.",
                    },
                  ]);
                }}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Close assistant"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-white p-3.5 text-[13px]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-xl px-3 py-2.5 leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "ml-8 bg-[#A81632] text-white"
                    : "mr-6 bg-[#EFF4F9] text-[#132238]"
                }`}
              >
                {m.text}
                {m.source && (
                  <p className="mt-1 text-[10px] font-medium text-[#64748B]">
                    Source:{" "}
                    {m.source === "gemini"
                      ? "Gemini AI"
                      : "Built-in Khidmat guide"}
                  </p>
                )}
              </div>
            ))}
            {loading && (
              <div className="mr-6 inline-flex items-center gap-2 rounded-xl bg-[#EFF4F9] px-3 py-2 text-xs text-[#475569]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#A81632]" />
                <span>Checking...</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
            {QUICK_PROMPTS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={loading}
                onClick={() => sendQuestion(chip)}
                className="rounded-full border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-medium text-[#132238] transition hover:border-[#A81632] hover:text-[#A81632] disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="flex items-center gap-2 border-t border-[#E2E8F0] bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about compatibility or visits..."
              maxLength={500}
              className="h-10 flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#132238] outline-none focus:border-[#A81632]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send question"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#A81632] text-white transition hover:bg-[#8B1229] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
