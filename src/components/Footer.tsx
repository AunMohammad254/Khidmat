"use client";

import React from "react";
import Link from "next/link";

export const Footer: React.FC = () => {
  return (
    <footer className="hidden md:block border-t border-[#E2E8F0] bg-white py-5 mt-auto">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 text-xs text-[#64748B]">
        <span>CodeStorm Karachi · Aun Abbas</span>
        <div className="flex items-center gap-4">
          <Link href="/status" className="hover:text-[#132238] hover:underline">
            System health &amp; stock
          </Link>
          <Link href="/account" className="hover:text-[#132238] hover:underline">
            Verify ID &amp; alerts
          </Link>
        </div>
      </div>
    </footer>
  );
};
