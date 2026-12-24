"use client";

import React from "react";
import Link from "next/link";
import { Heart, HeartHandshake, ShieldCheck, Sparkles } from "lucide-react";

export const Footer: React.FC = () => {
  return (
    <footer className="hidden md:block bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 py-12 mt-auto">
      <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-12 gap-8 items-center justify-between">
        <div className="md:col-span-5 flex flex-col items-center md:items-start gap-2.5">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-black text-xl text-slate-900 dark:text-white"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <span>Khidmat</span>
          </Link>
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center md:text-left max-w-xs font-medium leading-relaxed">
            Private food rescue and welfare coordination across Karachi. Fast,
            dignified, and 100% free.
          </p>
          <div className="flex items-center gap-2 mt-1">
            <span className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/40 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
              <ShieldCheck className="w-3 h-3" />
              <span>RLS Privacy Enforced</span>
            </span>
            <span className="inline-flex items-center gap-1 bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400 border border-teal-200 dark:border-teal-900/40 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
              <Sparkles className="w-3 h-3" />
              <span>Gemini Matching</span>
            </span>
          </div>
        </div>

        <div className="md:col-span-4 flex flex-wrap items-center justify-center md:justify-end gap-5 text-xs text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider">
          <Link
            href="/"
            className="hover:text-emerald-600 dark:hover:text-emerald-400"
          >
            Home
          </Link>
          <Link
            href="/donate"
            className="hover:text-emerald-600 dark:hover:text-emerald-400"
          >
            Donate
          </Link>
          <Link
            href="/help"
            className="hover:text-emerald-600 dark:hover:text-emerald-400"
          >
            Ask Help
          </Link>
          <Link
            href="/volunteer"
            className="hover:text-emerald-600 dark:hover:text-emerald-400"
          >
            Volunteer
          </Link>
          <Link
            href="/login"
            className="hover:text-emerald-600 dark:hover:text-emerald-400"
          >
            Login
          </Link>
        </div>

        <div className="md:col-span-3 flex flex-col items-center md:items-end justify-center text-xs text-slate-400 dark:text-slate-500 font-bold">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-2 rounded-2xl">
            <span>Built with</span>
            <Heart className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" />
            <span>for CodeStorm Karachi</span>
          </div>
          <span className="text-[10px] mt-2">© 2026 Khidmat Welfare</span>
        </div>
      </div>
    </footer>
  );
};
