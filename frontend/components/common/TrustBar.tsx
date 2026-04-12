"use client";

/**
 * TrustBar — per design.md shared components spec
 * Reusable horizontal strip showing platform trust signals.
 * variant="landing" — full width with icons and values
 * variant="compact" — smaller inline strip
 */

import { ShieldCheck, Users, Star, CheckCircle2 } from "lucide-react";

interface TrustItem {
  icon: React.ReactNode;
  label: string;
  value?: string;
}

interface TrustBarProps {
  variant?: "landing" | "compact";
  items?: TrustItem[];
  className?: string;
}

const DEFAULT_ITEMS: TrustItem[] = [
  { icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />, value: "50+", label: "Verified Doctors" },
  { icon: <Users className="h-4 w-4 text-blue-500" />, value: "10,000+", label: "Patients Helped" },
  { icon: <ShieldCheck className="h-4 w-4 text-violet-500" />, label: "DPDP Act 2023 Compliant" },
  { icon: <Star className="h-4 w-4 text-amber-500" />, label: "RCI / MCI Registered" },
];

export default function TrustBar({
  variant = "compact",
  items = DEFAULT_ITEMS,
  className = "",
}: TrustBarProps) {
  if (variant === "landing") {
    return (
      <div
        data-testid="trust-bar-landing"
        className={`overflow-x-auto border-y border-slate-100 bg-slate-50/80 py-4 ${className}`}
      >
        <div className="flex min-w-max items-center justify-center gap-8 px-6 sm:gap-12">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-2.5 shrink-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-slate-100 shadow-xs">
                {item.icon}
              </span>
              <div>
                {item.value && (
                  <p className="text-sm text-slate-900 leading-none" style={{ fontWeight: 800 }}>
                    {item.value}
                  </p>
                )}
                <p className={`text-xs text-slate-500 ${item.value ? "mt-0.5" : ""}`} style={{ fontWeight: 500 }}>
                  {item.label}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // compact
  return (
    <div
      data-testid="trust-bar-compact"
      className={`flex flex-wrap items-center justify-center gap-3 ${className}`}
    >
      {items.map((item, i) => (
        <div
          key={i}
          className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 shadow-xs"
          style={{ fontWeight: 500 }}
        >
          {item.icon}
          {item.value && <span style={{ fontWeight: 700 }}>{item.value}</span>}
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}
