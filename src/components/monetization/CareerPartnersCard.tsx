"use client";

import React from "react";

export type PartnerCategory = "resume" | "interview" | "salary" | "remittance";

interface PartnerOffer {
  id: string;
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
  configured: boolean;
}

const DEFAULT_PARTNERS: Record<PartnerCategory, PartnerOffer> = {
  resume: {
    id: "resume_partner",
    badge: "Career Partner",
    title: "Upgrade to ATS-Proof Executive Resume Templates",
    description:
      "Pair your free DecaJobs ATS score with recruiter-tested templates and guided bullet rewrites.",
    ctaLabel: "Explore Resume Templates →",
    href:
      process.env.NEXT_PUBLIC_AFFILIATE_RESUME_URL ||
      "https://decajob.com/subscribe",
    configured: Boolean(process.env.NEXT_PUBLIC_AFFILIATE_RESUME_URL),
  },
  interview: {
    id: "interview_partner",
    badge: "Prep Partner",
    title: "Master System Design & Technical Coding Loops",
    description:
      "Go deeper on distributed systems, SQL, and behavioral mocks with curated engineering prep tracks.",
    ctaLabel: "View Interview Courses →",
    href:
      process.env.NEXT_PUBLIC_AFFILIATE_INTERVIEW_URL ||
      "https://decajob.com/subscribe",
    configured: Boolean(process.env.NEXT_PUBLIC_AFFILIATE_INTERVIEW_URL),
  },
  salary: {
    id: "salary_partner",
    badge: "Global Relocation Partner",
    title: "Zero-Markup Cross-Border Salary Transfers",
    description:
      "Receive USD salaries or send savings back home at real mid-market FX rates instead of bank spreads.",
    ctaLabel: "Compare FX Transfers →",
    href:
      process.env.NEXT_PUBLIC_AFFILIATE_REMITTANCE_URL ||
      "https://decajob.com/subscribe",
    configured: Boolean(process.env.NEXT_PUBLIC_AFFILIATE_REMITTANCE_URL),
  },
  remittance: {
    id: "remittance_partner",
    badge: "Relocation & FX Partner",
    title: "Save More When Sending AED / USD Salaries Home",
    description:
      "Avoid hidden 3%–4% bank conversion markups on international monthly remittances and relocation transfers.",
    ctaLabel: "Check Multi-Currency Rates →",
    href:
      process.env.NEXT_PUBLIC_AFFILIATE_REMITTANCE_URL ||
      "https://decajob.com/subscribe",
    configured: Boolean(process.env.NEXT_PUBLIC_AFFILIATE_REMITTANCE_URL),
  },
};

export interface CareerPartnersCardProps {
  category: PartnerCategory;
  className?: string;
}

/**
 * Contextual career/relocation affiliate card with proper rel="sponsored noopener noreferrer".
 * Reads partner destination URLs from NEXT_PUBLIC_AFFILIATE_* env vars, gracefully pointing to
 * DecaJobs Sprint Pass / Pro until partner tracking URLs are configured.
 */
export function CareerPartnersCard({
  category,
  className = "",
}: CareerPartnersCardProps) {
  const offer = DEFAULT_PARTNERS[category];
  const isExternal = offer.href.startsWith("http") && offer.configured;

  return (
    <aside
      aria-label="Recommended Career Resource"
      className={`rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/70 p-6 shadow-xs ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-800">
              {offer.badge}
            </span>
            {isExternal && (
              <span className="text-[11px] text-neutral-500">Sponsored</span>
            )}
          </div>
          <h3 className="text-base font-bold text-neutral-900">
            {offer.title}
          </h3>
          <p className="text-sm text-neutral-600 max-w-2xl leading-relaxed">
            {offer.description}
          </p>
        </div>

        <a
          href={offer.href}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "sponsored noopener noreferrer" : undefined}
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors min-h-[44px]"
        >
          {offer.ctaLabel}
        </a>
      </div>
    </aside>
  );
}
