"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, Sparkles } from "lucide-react";
import { KhidmatBowlMark } from "@/components/Navbar";

export const Footer: React.FC = () => {
  return (
    <footer className="hidden md:block border-t border-[#EAE5DC] bg-[#F5F1E8] py-10 mt-auto">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-8 px-6">
        <div className="space-y-2">
          <Link href="/" className="flex items-center gap-2">
            <KhidmatBowlMark className="w-6 h-6" />
            <span className="font-editorial text-xl font-bold text-[#0B3D32]">
              Khidmat
            </span>
          </Link>
          <p className="max-w-xs text-xs text-[#576661] leading-relaxed">
            Private food rescue and welfare coordination across Karachi. Built
            for CodeStorm Karachi.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#D4E3DA] bg-[#E6EFEA] px-2.5 py-0.5 text-[11px] font-bold text-[#0B5D4B]">
              <ShieldCheck className="h-3 w-3" />
              <span>RLS Privacy Enforced</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#EADBC8] bg-[#F6EDE2] px-2.5 py-0.5 text-[11px] font-bold text-[#C85A2B]">
              <Sparkles className="h-3 w-3" />
              <span>Zero-PII Gemini Matching</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs font-semibold text-[#576661]">
          <Link href="/" className="hover:text-[#0B5D4B]">
            Home
          </Link>
          <Link href="/donate" className="hover:text-[#0B5D4B]">
            Share food
          </Link>
          <Link href="/volunteer" className="hover:text-[#0B5D4B]">
            Volunteer
          </Link>
          <Link href="/help" className="hover:text-[#0B5D4B]">
            Request help
          </Link>
          <Link href="/login" className="hover:text-[#0B5D4B]">
            Log in
          </Link>
        </div>
      </div>
    </footer>
  );
};
