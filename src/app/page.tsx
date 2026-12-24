import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
  UtensilsCrossed,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="flex-1 bg-[#FBF9F4] text-[#0B3D32] pb-24 md:pb-16">
      <div className="mx-auto max-w-md md:max-w-5xl px-4 sm:px-6 py-6 md:py-16">
        {/* Hero: 1-col mobile, balanced 2-col desktop, unified warm editorial theme */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center">
          <div className="md:col-span-7 space-y-5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#576661]">
              <MapPin className="h-3.5 w-3.5 text-[#0B5D4B]" />
              <span>Karachi, Pakistan · Community Welfare</span>
            </p>

            <h1 className="font-editorial text-[34px] md:text-[52px] font-bold leading-[1.1] tracking-tight text-[#0B3D32]">
              Share a meal.
              <br />
              <span className="italic text-[#C85A2B] underline decoration-[#C85A2B]/35 decoration-2 underline-offset-4">
                Support a neighbour.
              </span>
            </h1>

            <p className="text-[15px] md:text-[17px] leading-relaxed text-[#576661] max-w-xl">
              Khidmat connects extra meals with families in need across Karachi
              — privately coordinated with Row Level Security so family details
              are never exposed publicly.
            </p>

            <div className="grid grid-cols-2 sm:flex sm:flex-row gap-3 pt-1">
              <Link
                href="/login?mode=signup"
                className="flex h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0B5D4B] px-6 text-sm font-bold text-white transition hover:bg-[#08493B]"
              >
                <span>Get started</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="flex h-[48px] items-center justify-center rounded-xl border border-[#D4DCD7] bg-white px-6 text-sm font-bold text-[#0B3D32] transition hover:bg-[#F3F6F4]"
              >
                Log in / Demo
              </Link>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4E3DA] bg-[#E6EFEA] px-3 py-1 text-xs font-semibold text-[#0B5D4B]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Private by Postgres RLS</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EADBC8] bg-[#F6EDE2] px-3 py-1 text-xs font-semibold text-[#9A421E]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Zero-PII Gemini Matching</span>
              </span>
            </div>
          </div>

          {/* Right column: Dignified community role cards (stacked on mobile, right panel on desktop) */}
          <div className="md:col-span-5 space-y-3">
            <h2 className="font-editorial text-[20px] font-bold text-[#0B3D32]">
              Join the network
            </h2>

            <Link
              href="/login?mode=signup"
              className="flex items-center justify-between rounded-2xl border border-[#EADBC8] bg-[#F6EDE2] p-4 transition hover:border-[#C85A2B]/50 active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#C85A2B] shadow-xs">
                  <UtensilsCrossed className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[15px] font-bold text-[#0B3D32]">
                    Donor
                  </p>
                  <p className="text-[13px] text-[#576661]">
                    Share surplus meals with a pickup deadline.
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#576661]" />
            </Link>

            <Link
              href="/login?mode=signup"
              className="flex items-center justify-between rounded-2xl border border-[#D4E3DA] bg-[#E6EFEA] p-4 transition hover:border-[#0B5D4B]/50 active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#0B5D4B] shadow-xs">
                  <Truck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[15px] font-bold text-[#0B3D32]">
                    Volunteer
                  </p>
                  <p className="text-[13px] text-[#576661]">
                    Claim a pickup and deliver with dignity.
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#576661]" />
            </Link>

            <Link
              href="/login?mode=signup"
              className="flex items-center justify-between rounded-2xl border border-[#EED8CC] bg-[#F7E8DF] p-4 transition hover:border-[#C85A2B]/50 active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#C85A2B] shadow-xs">
                  <HeartHandshake className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[15px] font-bold text-[#0B3D32]">
                    Family
                  </p>
                  <p className="text-[13px] text-[#576661]">
                    Request food or medical help in private.
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#576661]" />
            </Link>
          </div>
        </div>

        {/* How privacy works strip */}
        <section className="mt-12 md:mt-16 rounded-2xl border border-[#D4E3DA] bg-[#E6EFEA] p-5 md:p-7">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0B5D4B]">
                01 · Private requests
              </p>
              <p className="mt-1 text-sm text-[#284D42]">
                Families submit food or medical needs that other families,
                donors, and volunteers can never list.
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0B5D4B]">
                02 · Coordinator review
              </p>
              <p className="mt-1 text-sm text-[#284D42]">
                Gemini ranks the 5 nearest anonymized requests by distance,
                urgency, and servings — with zero PII sent.
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0B5D4B]">
                03 · Verified handoff
              </p>
              <p className="mt-1 text-sm text-[#284D42]">
                Only one volunteer can claim a pickup; drop-off details unlock
                after a confirmed match and hide again once delivered.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
