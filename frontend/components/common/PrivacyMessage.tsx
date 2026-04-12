"use client";

/**
 * PrivacyMessage — per design.md shared components spec
 * Variants: 'hero' (prominent), 'form' (below form), 'compact' (inline)
 */

import { ShieldCheck, Lock } from "lucide-react";

interface PrivacyMessageProps {
  variant?: "hero" | "form" | "compact";
  className?: string;
}

export default function PrivacyMessage({
  variant = "compact",
  className = "",
}: PrivacyMessageProps) {
  if (variant === "hero") {
    return (
      <div
        data-testid="privacy-message-hero"
        className={`flex items-center justify-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/80 px-5 py-3 ${className}`}
      >
        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
        <p className="text-xs text-emerald-700 leading-relaxed" style={{ fontWeight: 500 }}>
          Your data is encrypted and private. DPDP Act 2023 compliant. We never sell your information.
        </p>
      </div>
    );
  }

  if (variant === "form") {
    return (
      <div
        data-testid="privacy-message-form"
        className={`flex items-start gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 ${className}`}
      >
        <Lock className="h-3.5 w-3.5 text-slate-400 mt-0.5 shrink-0" />
        <p className="text-[11px] text-slate-500 leading-relaxed">
          Your information is encrypted and protected under the DPDP Act 2023. We never share your data without consent.
        </p>
      </div>
    );
  }

  // compact
  return (
    <div
      data-testid="privacy-message-compact"
      className={`flex items-center gap-1.5 ${className}`}
    >
      <Lock className="h-3 w-3 text-slate-400 shrink-0" />
      <p className="text-[11px] text-slate-400">
        Private &amp; encrypted · DPDP Act 2023 compliant
      </p>
    </div>
  );
}
