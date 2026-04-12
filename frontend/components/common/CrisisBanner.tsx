"use client";

/**
 * CrisisBanner — per design.md §6 AI Chat
 * Variants: 'inline' (collapsed strip), 'expanded' (full card), 'floating' (fixed overlay)
 * Triggered by crisis detection in chat. Always shows iCall + AASRA + Emergency.
 */

import { useState, useEffect } from "react";
import { PhoneCall, ShieldAlert, X, ChevronDown, ChevronUp } from "lucide-react";

interface CrisisBannerProps {
  variant?: "inline" | "expanded" | "floating";
  onDismiss?: () => void;
}

const HELPLINES = [
  { name: "iCall", number: "9152987821", hours: "Mon–Sat 8am–10pm", href: "tel:9152987821" },
  { name: "Vandrevala Foundation", number: "1860-2662-345", hours: "24/7", href: "tel:18002662345" },
  { name: "Emergency", number: "112", hours: "24/7", href: "tel:112" },
];

export default function CrisisBanner({ variant = "inline", onDismiss }: CrisisBannerProps) {
  const [expanded, setExpanded] = useState(variant === "expanded");

  // Sync expanded state if variant prop changes (e.g. parent switches from inline to expanded)
  useEffect(() => {
    if (variant === "expanded") setExpanded(true);
  }, [variant]);

  if (variant === "floating") {
    return (
      <div
        data-testid="crisis-banner-floating"
        className="fixed bottom-24 left-4 right-4 z-50 rounded-2xl border border-rose-200 bg-white shadow-xl shadow-rose-100/60 md:left-auto md:right-6 md:w-80"
        role="alert"
        aria-live="assertive"
      >
        <div className="flex items-start gap-3 p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-900">You're not alone</p>
            <p className="mt-0.5 text-xs text-slate-500">Immediate support is available right now.</p>
            <div className="mt-3 space-y-2">
              {HELPLINES.map((h) => (
                <a
                  key={h.name}
                  href={h.href}
                  data-testid={`crisis-helpline-${h.name.toLowerCase().replace(/\s+/g, "-")}`}
                  className="flex items-center justify-between rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 hover:bg-rose-100 transition-colors"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">{h.name}</p>
                    <p className="text-[10px] text-slate-400">{h.hours}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-rose-600">{h.number}</span>
                    <PhoneCall className="h-3 w-3 text-rose-500" />
                  </div>
                </a>
              ))}
            </div>
          </div>
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400 hover:bg-slate-200 transition-colors"
              aria-label="Dismiss crisis banner"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  if (variant === "expanded") {
    return (
      <div
        data-testid="crisis-banner-expanded"
        className="rounded-2xl border border-rose-200 bg-rose-50/80 p-4"
        role="alert"
        aria-live="assertive"
      >
        <div className="flex items-center gap-2 mb-3">
          <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0" />
          <p className="text-sm font-bold text-rose-800">You're not alone — support is here</p>
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="ml-auto flex h-6 w-6 items-center justify-center rounded-lg text-rose-400 hover:text-rose-600 transition-colors"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <p className="text-xs text-rose-700 mb-3 leading-relaxed">
          It sounds like you're going through something really difficult. Please reach out to a trained counselor right now — they're here for you.
        </p>
        <div className="space-y-2">
          {HELPLINES.map((h) => (
            <a
              key={h.name}
              href={h.href}
              data-testid={`crisis-helpline-${h.name.toLowerCase().replace(/\s+/g, "-")}`}
              className="flex items-center justify-between rounded-xl border border-rose-200 bg-white px-3 py-2.5 hover:bg-rose-50 transition-colors"
            >
              <div>
                <p className="text-xs font-bold text-slate-900">{h.name}</p>
                <p className="text-[10px] text-slate-400">{h.hours}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-rose-600">{h.number}</span>
                <PhoneCall className="h-3 w-3 text-rose-500" />
              </div>
            </a>
          ))}
        </div>
      </div>
    );
  }

  // inline — collapsible strip
  return (
    <div
      data-testid="crisis-banner-inline"
      className="rounded-2xl border border-rose-200 bg-rose-50/60"
      role="alert"
    >
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-2 px-4 py-2.5 text-left"
        aria-expanded={expanded}
        aria-label="Toggle crisis support resources"
      >
        <ShieldAlert className="h-3.5 w-3.5 text-rose-500 shrink-0" />
        <span className="flex-1 text-xs font-semibold text-rose-700">Crisis support available</span>
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5 text-rose-400" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-rose-400" />
        )}
      </button>
      {expanded && (
        <div className="border-t border-rose-100 px-4 pb-3 pt-2 space-y-2">
          {HELPLINES.map((h) => (
            <a
              key={h.name}
              href={h.href}
              data-testid={`crisis-helpline-${h.name.toLowerCase().replace(/\s+/g, "-")}`}
              className="flex items-center justify-between rounded-xl border border-rose-100 bg-white px-3 py-2 hover:bg-rose-50 transition-colors"
            >
              <div>
                <p className="text-xs font-bold text-slate-900">{h.name}</p>
                <p className="text-[10px] text-slate-400">{h.hours}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-rose-600">{h.number}</span>
                <PhoneCall className="h-3 w-3 text-rose-500" />
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
