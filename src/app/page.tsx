import React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ChevronRight,
  Globe,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  Users,
  UtensilsCrossed,
} from "lucide-react";

export default function LandingPage() {
  return (
    <>
      {/* MOBILE-ONLY WELCOME SCREEN (< 768px): Exact PDF Screen 01 */}
      <div className="md:hidden flex-1 bg-[#FBF9F4] text-[#0B3D32] px-4 py-5 pb-12">
        <div className="mx-auto max-w-md space-y-5">
          {/* Warm Editorial Illustration Banner */}
          <div className="relative overflow-hidden rounded-2xl border border-[#E8DFD1] bg-[#F5ECE0] px-5 py-6">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#0B5D4B]">
                  <ShieldCheck className="h-3 w-3" />
                  <span>Private &amp; Dignified</span>
                </span>
                <p className="font-editorial text-lg font-bold text-[#0B3D32] leading-snug">
                  A warm meal shared with a neighbour nearby.
                </p>
              </div>
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#0B5D4B] text-white shadow-sm">
                <HeartHandshake className="h-8 w-8" />
              </div>
            </div>
          </div>

          {/* Location + Editorial Heading */}
          <div>
            <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#576661]">
              <MapPin className="h-3.5 w-3.5 text-[#0B5D4B]" />
              <span>Karachi, Pakistan</span>
            </p>
            <h1 className="font-editorial mt-2 text-[32px] font-bold leading-[1.12] tracking-tight text-[#0B3D32]">
              Share a meal.
              <br />
              <span className="italic text-[#C85A2B] underline decoration-[#C85A2B]/40 decoration-2 underline-offset-4">
                Feed a neighbour.
              </span>
            </h1>
            <p className="mt-3 text-[14px] leading-relaxed text-[#576661]">
              Khidmat connects people with extra food to families nearby.
              Volunteers pick up the meals and deliver them.
            </p>
          </div>

          {/* Dual Buttons */}
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href="/login?mode=signup"
              className="flex h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#0B5D4B] px-4 text-[13px] font-bold text-white transition hover:bg-[#08493B]"
            >
              <span>Get started</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="#how-it-works-mobile"
              className="flex h-[46px] items-center justify-center rounded-xl border border-[#D4DCD7] bg-white px-4 text-[13px] font-bold text-[#0B3D32] transition hover:bg-[#F3F6F4]"
            >
              How it works
            </Link>
          </div>

          {/* Join your community */}
          <div id="how-it-works-mobile" className="pt-2 space-y-3">
            <h2 className="font-editorial text-[20px] font-bold text-[#0B3D32]">
              Join your community
            </h2>

            <Link
              href="/login?mode=signup"
              className="flex items-center justify-between rounded-2xl border border-[#EADBC8] bg-[#F6EDE2] p-4 transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#C85A2B] shadow-xs">
                  <UtensilsCrossed className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[15px] font-bold text-[#0B3D32]">
                    Share food
                  </p>
                  <p className="text-[12px] text-[#576661]">
                    Post extra meals for pickup.
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#576661]" />
            </Link>

            <Link
              href="/login?mode=signup"
              className="flex items-center justify-between rounded-2xl border border-[#D4E3DA] bg-[#E6EFEA] p-4 transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#0B5D4B] shadow-xs">
                  <Truck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[15px] font-bold text-[#0B3D32]">
                    Volunteer
                  </p>
                  <p className="text-[12px] text-[#576661]">
                    Deliver a meal nearby.
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#576661]" />
            </Link>

            <Link
              href="/login?mode=signup"
              className="flex items-center justify-between rounded-2xl border border-[#EED8CC] bg-[#F7E8DF] p-4 transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#C85A2B] shadow-xs">
                  <ShoppingBag className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[15px] font-bold text-[#0B3D32]">
                    Request help
                  </p>
                  <p className="text-[12px] text-[#576661]">
                    Ask for food or medical help.
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#576661]" />
            </Link>
          </div>
        </div>
      </div>

      {/* DESKTOP-ONLY LANDING PAGE (>= 768px): BloodMatch-inspired layout */}
      <div className="hidden md:flex flex-col flex-1 relative overflow-hidden bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[560px] bg-gradient-to-b from-emerald-500/15 via-teal-500/5 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-20 left-10 w-72 h-72 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none animate-float" />
        <div className="absolute top-40 right-10 w-72 h-72 bg-teal-400/10 rounded-full blur-3xl pointer-events-none animate-float-delayed" />

        <section className="w-full py-24 px-4 relative z-10 border-b border-slate-100 dark:border-slate-800/80">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-emerald-200/80 dark:border-emerald-900/50 shadow-md mb-8">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-black tracking-wider uppercase text-emerald-900 dark:text-emerald-300">
                Private Food Rescue &amp; Welfare Matching Active
              </span>
              <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 ml-1" />
            </div>

            <div className="relative inline-block mb-8 group">
              <div className="absolute -inset-4 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-3xl blur-xl opacity-30 group-hover:opacity-55 transition-opacity" />
              <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-2xl relative z-10 border-4 border-white dark:border-slate-900">
                <HeartHandshake className="w-12 h-12" />
              </div>
            </div>

            <h1 className="text-6xl md:text-7xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.08] max-w-3xl mx-auto">
              Rescue Food. <br />
              <span className="bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-700 bg-clip-text text-transparent dark:from-emerald-400 dark:to-teal-300">
                Feed Families.
              </span>
            </h1>

            <p className="text-xl text-slate-600 dark:text-slate-400 font-medium mt-6 max-w-2xl mx-auto leading-relaxed">
              Khidmat links food donors, volunteers, and families across Karachi
              —{" "}
              <strong className="text-slate-900 dark:text-white font-extrabold">
                private by Row Level Security, AI-assisted, and 100% free
              </strong>
              .
            </p>

            <div className="mt-10 flex flex-row gap-4 justify-center items-center max-w-md mx-auto">
              <Link
                href="/login?mode=signup"
                className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black px-8 py-4 rounded-2xl shadow-xl shadow-emerald-600/30 active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 text-sm tracking-wider uppercase"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-slate-800 text-emerald-700 dark:text-emerald-400 border-2 border-emerald-600 dark:border-emerald-500 font-black px-8 py-4 rounded-2xl shadow-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-sm tracking-wider uppercase"
              >
                <span>Log in / Demo</span>
              </Link>
            </div>

            <div className="mt-14 pt-8 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-4 gap-6 text-center max-w-3xl mx-auto text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span className="flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> RLS Private
              </span>
              <span className="flex items-center justify-center gap-1.5">
                <Sparkles className="w-4 h-4 text-teal-500" /> Gemini Matching
              </span>
              <span className="flex items-center justify-center gap-1.5">
                <Globe className="w-4 h-4 text-sky-500" /> 10 Karachi Areas
              </span>
              <span className="flex items-center justify-center gap-1.5">
                <Users className="w-4 h-4 text-indigo-500" /> 100% Free
              </span>
            </div>
          </div>
        </section>

        <section className="bg-slate-900 text-white py-5 border-y border-slate-800">
          <div className="max-w-6xl mx-auto px-4 flex items-center justify-between text-xs font-mono font-bold gap-4">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-slate-400">SYSTEM LOG:</span>
              <span className="text-emerald-400">
                Khidmat RLS Privacy Engine Active
              </span>
            </div>
            <div className="flex items-center gap-6 text-slate-400">
              <span>Zero PII Sent to AI</span>
              <span>Atomic 1-Volunteer Claim</span>
              <span className="text-emerald-400 font-sans font-bold">
                Under 2-Minute End-to-End Dispatch
              </span>
            </div>
          </div>
        </section>

        <section className="py-24 px-4 bg-white dark:bg-slate-950">
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <span className="text-xs font-black tracking-widest uppercase text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300 px-3.5 py-1.5 rounded-full inline-block mb-3">
                Dignified Logistics
              </span>
              <h2 className="text-5xl font-black text-slate-900 dark:text-white tracking-tight">
                How Khidmat Works
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400 mt-3 font-medium">
                Surplus meals reach nearby households without exposing a single
                family&apos;s address or phone number to the public.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-6">
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-8 flex flex-col justify-between">
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center text-emerald-600 mb-6 border border-slate-100 dark:border-slate-700">
                    <UtensilsCrossed className="w-7 h-7" />
                  </div>
                  <span className="font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest block mb-1">
                    Step 01
                  </span>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">
                    Donors Post Extra Food
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-2.5 leading-relaxed">
                    Share food title, servings, Karachi area, and pickup
                    deadline. Past times are automatically rejected.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-slate-400">
                  <span>Live Status Tracking</span>
                  <span>4 Stages</span>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-8 flex flex-col justify-between">
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center text-emerald-600 mb-6 border border-slate-100 dark:border-slate-700">
                    <ShieldCheck className="w-7 h-7" />
                  </div>
                  <span className="font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest block mb-1">
                    Step 02
                  </span>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">
                    Private Coordinator Match
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-2.5 leading-relaxed">
                    Families request food or medical help in private. Gemini
                    ranks the nearest 5 anonymized candidates and the
                    coordinator confirms.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-slate-400">
                  <span>Postgres RLS Enforced</span>
                  <span>Zero PII to AI</span>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-8 flex flex-col justify-between">
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center text-emerald-600 mb-6 border border-slate-100 dark:border-slate-700">
                    <Truck className="w-7 h-7" />
                  </div>
                  <span className="font-mono text-xs font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest block mb-1">
                    Step 03
                  </span>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">
                    Volunteer Claim &amp; Deliver
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-2.5 leading-relaxed">
                    Only one volunteer can claim a pickup. Drop-off details
                    unlock only for the assigned volunteer through Claimed,
                    Picked up, and Delivered.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-slate-400">
                  <span>Atomic RPC Locking</span>
                  <span>4-Step Tracker</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-700 text-white">
          <div className="max-w-6xl mx-auto px-4">
            <div className="grid grid-cols-3 gap-10 text-center divide-x divide-emerald-400/40">
              <div>
                <span className="text-5xl font-black tracking-tight block">
                  10 Areas
                </span>
                <span className="text-xs font-black uppercase tracking-widest mt-2 block opacity-90">
                  Karachi Neighborhood Hubs
                </span>
              </div>
              <div>
                <span className="text-5xl font-black tracking-tight block">
                  100% Private
                </span>
                <span className="text-xs font-black uppercase tracking-widest mt-2 block opacity-90">
                  Database-Level RLS Isolation
                </span>
              </div>
              <div>
                <span className="text-5xl font-black tracking-tight block">
                  4 Roles
                </span>
                <span className="text-xs font-black uppercase tracking-widest mt-2 block opacity-90">
                  Donor · Volunteer · Family · Coordinator
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-4 bg-slate-50 dark:bg-slate-900/40 text-center border-t border-slate-200/80 dark:border-slate-800">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-5xl font-black text-slate-900 dark:text-white tracking-tight">
              Good food should never go to waste.
            </h2>
            <p className="text-lg text-slate-600 dark:text-slate-400 font-medium mt-3 max-w-xl mx-auto">
              Join Khidmat as a donor, volunteer, or family — or try the 1-click
              live demo accounts on the login page.
            </p>
            <div className="mt-8 flex justify-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 px-9 rounded-2xl text-sm uppercase tracking-wider shadow-xl shadow-emerald-600/30 transition"
              >
                <Sparkles className="w-4 h-4" />
                <span>Open Khidmat Now</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
