"use client";

import React from "react";

export const Footer: React.FC = () => {
  return (
    <footer className="hidden md:block border-t border-[#E2E8F0] bg-white py-5 mt-auto">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 text-xs text-[#64748B]">
        <span>CodeStorm Karachi · Aun Abbas</span>
        <span>Khidmat Blood Donation · Fictional hospitals &amp; demo data</span>
      </div>
    </footer>
  );
};
